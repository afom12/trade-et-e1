import { AFRICA_TRADE_CATEGORIES } from "../data/categories";
import { GEEZ_LETTERS, MIN_PREFIX_LENGTH, normalizeText, stem, synonymsOf, tokenize, wordMatch, type PreparedQuery, type QueryTerm } from "./fuzzy";

/**
 * Turns a prepared query into what PostgreSQL needs to FIND CANDIDATES
 * (server/search-postgres.ts). Pure, so it is unit-tested directly.
 *
 * The contract: every listing the TypeScript ranker (lib/fuzzy.ts) would
 * accept must be a candidate. Candidates may include extra listings — the
 * ranker re-scores them with the unchanged Batch 1–3 rules and drops what
 * does not match — but must never miss one. Each query term becomes a
 * full-text query over `to_tsvector('simple', search_normalize(...))`, whose
 * words are normalised but NOT singularised, so a term expands to:
 *  - itself, as a prefix from MIN_PREFIX_LENGTH letters (covers starts-with
 *    matches and plurals: "shoe:*" finds "shoes"), exact below that;
 *  - the "-ies" plural of a "-y" word ("berry" → "berri:*" finds "berries");
 *  - each synonym from data/search-synonyms.ts, expanded the same way;
 *  - the vocabulary words the typo rule accepts (same wordMatch as the
 *    ranker), exact — so "cooca" sends "cocoa";
 *  - for phrase synonyms ("jebena" → "coffee pot"), the phrase in order.
 * Category matches ("machinary" → machinery) are returned as category keys.
 */

const SAFE_LEXEME = new RegExp(`^[a-z0-9${GEEZ_LETTERS}]+$`);

/** A tsquery operand, or null if the word holds anything but safe letters (never sent to SQL). */
function operand(word: string, prefix: boolean): string | null {
  if (!SAFE_LEXEME.test(word)) return null;
  return prefix ? `'${word}':*` : `'${word}'`;
}

/** Operands for one stemmed word: itself (prefix from 3 letters) and its "-ies" plural form. */
export function wordOperands(word: string): string[] {
  const prefix = word.length >= MIN_PREFIX_LENGTH;
  const result = [operand(word, prefix)];
  if (word.length >= 4 && word.endsWith("y")) result.push(operand(`${word.slice(0, -1)}ie`, true));
  return result.filter((value): value is string => Boolean(value));
}

/**
 * A phrase as all of its words: ('coffee':* & 'pot':*). Deliberately AND, not
 * the phrase operator (<->): the index cannot check word order, so <-> makes
 * PostgreSQL re-normalise every row containing the words (measured: 1.7 s at
 * 50k listings). AND is a superset the index answers directly; the ranker
 * still requires the words to be adjacent.
 */
function phraseOperand(words: readonly string[]): string | null {
  const parts = words.map((word) => operand(word, word.length >= MIN_PREFIX_LENGTH));
  if (!parts.length || parts.some((part) => !part)) return null;
  return parts.length === 1 ? parts[0] : `(${parts.join(" & ")})`;
}

/** Vocabulary grouped by first letter, so typo checks only compare plausible words. */
export type Vocabulary = ReadonlyMap<string, readonly string[]>;

export function groupVocabulary(words: Iterable<string>): Vocabulary {
  const groups = new Map<string, string[]>();
  for (const word of words) {
    if (!word || !SAFE_LEXEME.test(word)) continue;
    const list = groups.get(word[0]) ?? [];
    list.push(word);
    groups.set(word[0], list);
  }
  return groups;
}

/** Vocabulary words (as stored, not singularised) that the ranker would accept as a typo of `word`. */
export function typoWords(word: string, vocabulary: Vocabulary): string[] {
  const result: string[] = [];
  for (const candidate of vocabulary.get(word[0]) ?? []) {
    if (wordMatch(word, stem(candidate))?.kind === "typo") result.push(candidate);
  }
  return result;
}

/**
 * Full-text operands that find catalogue rows of a category: each alias of the
 * category as all of its words ("agriculture & agro" → 'agriculture' & 'and'
 * & 'agro'; AND rather than <-> for the reason given at phraseOperand). The
 * catalogue document contains the row's category text, so
 * this uses the search index instead of a separate, unindexable comparison.
 * "other" has no aliases (it means "none of the others") and returns [].
 */
export function categoryAliasOperands(key: string): string[] {
  const category = AFRICA_TRADE_CATEGORIES.find((item) => item.key === key);
  if (!category || key === "other") return [];
  const result = new Set<string>();
  for (const alias of category.aliases) {
    const words = normalizeText(alias).split(" ").filter(Boolean);
    const parts = words.map((word) => operand(word, false));
    if (!parts.length || parts.some((part) => !part)) continue;
    result.add(parts.length === 1 ? parts[0]! : `(${parts.join(" & ")})`);
  }
  return [...result];
}

/** Category keys whose name the word matches (typos allowed, as in the ranker's category field). */
export function matchingCategoryKeys(word: string): string[] {
  return AFRICA_TRADE_CATEGORIES.filter((category) =>
    tokenize(category.label).some((labelWord) => wordMatch(word, labelWord)),
  ).map((category) => category.key);
}

export interface TermPlan {
  /** to_tsquery('simple', …) text for this term; operands are only safe letters. */
  tsquery: string;
  /** Categories this term names; a listing in one of them satisfies the term. */
  categoryKeys: string[];
}

export interface SearchPlan {
  /** One AND-list of terms per reading of the query (OR between readings). */
  variants: TermPlan[][];
  /** Every operand of the first reading, OR-ed: used for the loose fallback and to order candidates. */
  anyTerm: string;
  /**
   * The query words as typed (no synonyms or typos), all required. Orders
   * candidates when there are more than the limit: titles with the typed words
   * first, as the ranker scores exact and prefix matches above synonyms and typos.
   */
  direct: string;
}

function termPlan(term: QueryTerm, vocabulary: Vocabulary): TermPlan | null {
  const operands = new Set<string>();
  let categoryKeys: string[] = [];
  if (term.words.length === 1) {
    const [word] = term.words;
    for (const value of wordOperands(word)) operands.add(value);
    for (const synonym of synonymsOf(word)) for (const value of wordOperands(synonym)) operands.add(value);
    for (const typo of typoWords(word, vocabulary)) {
      const value = operand(typo, false);
      if (value) operands.add(value);
    }
    for (const phrase of term.phrases) {
      const value = phraseOperand(phrase);
      if (value) operands.add(value);
    }
    categoryKeys = matchingCategoryKeys(word);
  } else {
    const value = phraseOperand(term.words);
    if (value) operands.add(value);
  }
  for (const alternative of term.alternatives) for (const value of wordOperands(alternative)) operands.add(value);
  if (!operands.size && !categoryKeys.length) return null;
  return { tsquery: operands.size ? [...operands].join(" | ") : "", categoryKeys };
}

/** The candidate plan for a query, or null when there is nothing searchable. */
export function buildSearchPlan(query: PreparedQuery, vocabulary: Vocabulary): SearchPlan | null {
  if (!query.words.length) return null;
  const variants: TermPlan[][] = [];
  for (const terms of query.variants) {
    const plans = terms.map((term) => termPlan(term, vocabulary));
    if (plans.every((plan): plan is TermPlan => Boolean(plan))) variants.push(plans);
  }
  if (!variants.length) return null;
  const anyTerm = variants[0].map((plan) => plan.tsquery).filter(Boolean).join(" | ");
  const directParts = query.words.map((word) => wordOperands(word).join(" | ")).filter(Boolean);
  const direct = directParts.map((part) => `(${part})`).join(" & ");
  return { variants, anyTerm, direct };
}
