import { ENGLISH_SYNONYM_GROUPS, LOCAL_TERMS } from "../data/search-synonyms";

/**
 * Typo-tolerant product search ranking for Africa Trade.
 *
 * Pure functions (no I/O) so behaviour is unit-tested directly. The ranker
 * works on pre-tokenised index entries (see server/search-index.ts) and
 * orders matches as: exact product name → strong partial (prefix) →
 * close spelling → category → supplier / description. Every query word must
 * match something (AND); if nothing matches that way, single-word title
 * matches are returned as a softer fallback so buyers are never left with a
 * dead end for a slightly different phrasing.
 */

/**
 * Units that are often written glued to a number ("100HP", "50kg"). Splitting
 * them on both the query and the listing makes "100 hp" and "100HP" the same
 * words. Restricted to real units so codes like "df8ee5a5" stay intact.
 */
const NUMBER_UNIT = /(\d)(kgs?|g|mt|t|tons?|tonnes?|hp|kw|kva|kwh|w|v|l|ltrs?|ml|cm|mm|m|lbs?|oz|ft|pcs|pc)(?![a-z])/g;

/**
 * Ge'ez (Ethiopic) script letters kept by normalisation, so Amharic queries
 * and titles are searchable: Ethiopic U+1200–137F (minus its punctuation
 * U+1360–1368, ፡ ። ፣ …, which separates words like a space), Ethiopic
 * Supplement U+1380–139F, Extended U+2D80–2DDF and Extended-A U+AB00–AB2F.
 */
export const GEEZ_LETTERS = "\u1200-\u135F\u1369-\u137F\u1380-\u139F\u2D80-\u2DDF\uAB00-\uAB2F";
const NOT_SEARCHABLE = new RegExp(`[^a-z0-9${GEEZ_LETTERS}]+`, "g");

/**
 * Latin letters with no accent to strip, spelled out as PostgreSQL's unaccent
 * does (so the SQL twin `search_normalize()` gives the same text): "straße" →
 * "strasse", "Æ" → "ae".
 */
const SPELLED_LETTERS: Record<string, string> = { æ: "ae", œ: "oe", ø: "o", ß: "ss", đ: "d", ð: "d", þ: "th", ł: "l", ı: "i" };
const SPELLED_LETTER = /[æœøßđðþłı]/g;

/** Lower-case, strip accents and punctuation, split number+unit, collapse whitespace. Keeps Ge'ez letters. */
export function normalizeText(text: string | null | undefined): string {
  return (text ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(SPELLED_LETTER, (letter) => SPELLED_LETTERS[letter] ?? letter)
    .replace(/&/g, " and ")
    .replace(NOT_SEARCHABLE, " ")
    .replace(NUMBER_UNIT, "$1 $2")
    .trim();
}

const STOP_WORDS = new Set(["and", "the", "of", "for", "with", "a", "an", "in", "to", "from", "by"]);

/** Words that look plural but are not (or mean something else in the singular). */
const STEM_EXCEPTIONS = new Set([
  "news", "series", "species", "glasses", "sunglasses", "scissors", "trousers", "shorts",
  "means", "canvas", "atlas", "bias", "chassis", "physics", "mathematics", "always", "lens",
]);
/** "-oes" plurals whose singular ends in "o"; every other "-oes" word just drops the "s" (shoes → shoe). */
const OES_TO_O = new Set(["potatoes", "tomatoes", "mangoes", "cargoes", "avocadoes", "buffaloes", "echoes", "heroes", "volcanoes", "torpedoes"]);

/** Very light singularisation so "beans"/"bean", "nuts"/"nut", "potatoes"/"potato", "shoes"/"shoe" meet. */
export function stem(token: string): string {
  if (token.length <= 3 || /^\d+$/.test(token) || STEM_EXCEPTIONS.has(token)) return token;
  if (token.endsWith("ies") && token.length > 4) return `${token.slice(0, -3)}y`;
  if (token.endsWith("oes")) return OES_TO_O.has(token) ? token.slice(0, -2) : token.slice(0, -1);
  if (token.endsWith("ches") || token.endsWith("shes") || token.endsWith("sses") || token.endsWith("xes")) return token.slice(0, -2);
  // "-ss", "-us" and "-is" endings (glass, cactus, analysis) are not plurals.
  if (token.endsWith("s") && !token.endsWith("ss") && !token.endsWith("us") && !token.endsWith("is")) return token.slice(0, -1);
  return token;
}

export function tokenize(text: string | null | undefined): string[] {
  return normalizeText(text)
    .split(" ")
    .filter((token) => token.length > 0 && !STOP_WORDS.has(token))
    .map(stem);
}

/**
 * Synonyms, built once from data/search-synonyms.ts (the only place to edit
 * them). Terms are normalised and singularised like any other text.
 *  - SYNONYMS: single word ↔ single word.
 *  - PHRASE_SYNONYMS: a single (local) word → English phrases it stands for
 *    ("jebena" → "coffee pot"): the listing must contain the whole phrase.
 *  - WORDS_FOR_PHRASE: the reverse, an English phrase in a query → the local
 *    words that also satisfy it ("coffee pot" → jebena, ጀበና).
 */
const SYNONYMS = new Map<string, Set<string>>();
const PHRASE_SYNONYMS = new Map<string, string[][]>();
const WORDS_FOR_PHRASE: Array<{ phrase: string[]; words: string[] }> = [];

function linkSynonyms(a: string, b: string) {
  if (a === b) return;
  for (const [from, to] of [[a, b], [b, a]]) {
    const set = SYNONYMS.get(from) ?? new Set<string>();
    set.add(to);
    SYNONYMS.set(from, set);
  }
}

/** A term as one word, or null when it is a phrase (or empty after normalising). */
function singleWord(term: string): string | null {
  const words = tokenize(term);
  return words.length === 1 ? words[0] : null;
}

for (const group of ENGLISH_SYNONYM_GROUPS) {
  const words = group.map(singleWord).filter((word): word is string => Boolean(word));
  for (const a of words) for (const b of words) linkSynonyms(a, b);
}
for (const entry of LOCAL_TERMS) {
  const locals = entry.local.map(singleWord).filter((word): word is string => Boolean(word));
  for (const a of locals) for (const b of locals) linkSynonyms(a, b);
  for (const name of entry.english) {
    const phrase = tokenize(name);
    if (phrase.length === 1) {
      for (const local of locals) linkSynonyms(local, phrase[0]);
    } else if (phrase.length > 1) {
      for (const local of locals) PHRASE_SYNONYMS.set(local, [...(PHRASE_SYNONYMS.get(local) ?? []), phrase]);
      WORDS_FOR_PHRASE.push({ phrase, words: locals });
    }
  }
}

/** Single-word synonyms of a (normalised, singular) word, for the PostgreSQL query planner. */
export function synonymsOf(word: string): string[] {
  return [...(SYNONYMS.get(word) ?? [])];
}

/** True when `words` contains `phrase` as consecutive words. */
function containsPhrase(words: readonly string[], phrase: readonly string[]): boolean {
  outer: for (let i = 0; i + phrase.length <= words.length; i += 1) {
    for (let j = 0; j < phrase.length; j += 1) if (words[i + j] !== phrase[j]) continue outer;
    return true;
  }
  return false;
}

/** Optimal-string-alignment (Damerau-Levenshtein) distance, stopping early above `max`. */
export function editDistance(a: string, b: string, max = 2): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const rows = a.length + 1;
  const cols = b.length + 1;
  let prevPrev: number[] = [];
  let prev = Array.from({ length: cols }, (_, j) => j);
  for (let i = 1; i < rows; i += 1) {
    const current = [i];
    let rowMin = current[0];
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(prev[j] + 1, current[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, prevPrev[j - 2] + 1);
      }
      current.push(value);
      rowMin = Math.min(rowMin, value);
    }
    if (rowMin > max) return max + 1;
    prevPrev = prev;
    prev = current;
  }
  return prev[cols - 1];
}

/**
 * Typos allowed for a query word: none up to 4 letters (so "rice" never
 * becomes "price", "salt" never "malt", "corn" never "cord"), 1 for 5–7
 * letters, 2 from 8 letters.
 */
export function allowedTypos(length: number): number {
  if (length <= 4) return 0;
  if (length <= 7) return 1;
  return 2;
}

/** Starts-with matching needs at least this many letters ("co" would match cocoa, coffee, cotton…). */
export const MIN_PREFIX_LENGTH = 3;

export type MatchKind = "exact" | "prefix" | "synonym" | "typo";

/**
 * How well one query word matches one document word (null = no match).
 * `allowTypos: false` is used for descriptions, where a near-miss is far more
 * likely to be a different word than a misspelling.
 */
export function wordMatch(
  queryWord: string,
  docWord: string,
  { allowTypos = true }: { allowTypos?: boolean } = {},
): { score: number; kind: MatchKind } | null {
  if (queryWord === docWord) return { score: 1, kind: "exact" };
  if (queryWord.length >= MIN_PREFIX_LENGTH && docWord.startsWith(queryWord)) return { score: 0.85, kind: "prefix" };
  if (SYNONYMS.get(queryWord)?.has(docWord)) return { score: 0.8, kind: "synonym" };
  // Typos must keep the first letter: people rarely mistype it, and allowing
  // it turns "salt" into "malt" and "rice" into "price".
  if (!allowTypos || queryWord[0] !== docWord[0]) return null;
  const max = allowedTypos(queryWord.length);
  if (max > 0) {
    const distance = editDistance(queryWord, docWord, max);
    if (distance <= max) return { score: 0.75 - 0.1 * (distance - 1), kind: "typo" };
    // A typo inside a prefix ("machi" vs "machinery" is prefix; "macin" → "machinery").
    if (docWord.length > queryWord.length) {
      const head = docWord.slice(0, queryWord.length);
      const headDistance = editDistance(queryWord, head, max);
      if (headDistance <= max) return { score: 0.6, kind: "typo" };
    }
  }
  return null;
}

function bestMatch(queryWord: string, words: readonly string[], allowTypos = true) {
  let best: { score: number; kind: MatchKind } | null = null;
  for (const word of words) {
    const match = wordMatch(queryWord, word, { allowTypos });
    if (match && (!best || match.score > best.score)) {
      best = match;
      if (match.score === 1) break;
    }
  }
  return best;
}

export interface SearchableDoc {
  /** Normalised title, used for whole-phrase checks. */
  titleNorm: string;
  titleWords: readonly string[];
  categoryWords: readonly string[];
  supplierWords: readonly string[];
  /** A bounded set of description / attribute words. */
  detailWords: readonly string[];
}

/**
 * One thing the listing must match. Usually a single query word; an English
 * phrase from the synonym list ("coffee pot") becomes one term so that the
 * local word for it ("jebena", "ጀበና") can satisfy it as a whole.
 */
export interface QueryTerm {
  /** One word, or the words of a phrase that must appear together. */
  words: string[];
  /** Phrases that also satisfy a single-word term ("jebena" → "coffee pot"). */
  phrases: string[][];
  /** Single words that also satisfy a phrase term ("coffee pot" → jebena). */
  alternatives: string[];
}

export interface PreparedQuery {
  raw: string;
  norm: string;
  words: string[];
  /** Ways to read the query; a listing's score is its best reading (usually just one). */
  variants: QueryTerm[][];
}

export function prepareQuery(raw: string): PreparedQuery {
  const norm = normalizeText(raw);
  const words = tokenize(raw);
  const perWord: QueryTerm[] = words.map((word) => ({ words: [word], phrases: PHRASE_SYNONYMS.get(word) ?? [], alternatives: [] }));
  const variants = [perWord];

  // A synonym phrase written in the query ("coffee pot") as one term.
  const collapsed: QueryTerm[] = [];
  let found = false;
  for (let i = 0; i < words.length; ) {
    const hit = WORDS_FOR_PHRASE.find(({ phrase }) => containsPhrase(words.slice(i, i + phrase.length), phrase));
    if (hit) {
      collapsed.push({ words: hit.phrase, phrases: [], alternatives: hit.words });
      i += hit.phrase.length;
      found = true;
    } else {
      collapsed.push(perWord[i]);
      i += 1;
    }
  }
  if (found) variants.push(collapsed);
  return { raw, norm, words, variants };
}

/** Field weights: product name ≫ category > supplier > description. */
const WEIGHTS = { title: 10, category: 5, supplier: 4, detail: 2 } as const;

/** Best match of one term in one field (0–1). */
function termFieldScore(term: QueryTerm, fieldWords: readonly string[], allowTypos: boolean): number {
  let score = term.words.length === 1
    ? bestMatch(term.words[0], fieldWords, allowTypos)?.score ?? 0
    : containsPhrase(fieldWords, term.words) ? 1 : 0;
  if (score < 0.8 && term.phrases.some((phrase) => containsPhrase(fieldWords, phrase))) score = 0.8;
  if (score < 0.8 && term.alternatives.some((word) => fieldWords.includes(word))) score = 0.8;
  return score;
}

/** Score of one reading of the query; matched = number of terms that matched. */
function scoreVariant(terms: readonly QueryTerm[], doc: SearchableDoc, requireAll: boolean): { total: number; matched: number } {
  let total = 0;
  let matched = 0;
  for (const term of terms) {
    const best = Math.max(
      termFieldScore(term, doc.titleWords, true) * WEIGHTS.title,
      termFieldScore(term, doc.categoryWords, true) * WEIGHTS.category,
      termFieldScore(term, doc.supplierWords, true) * WEIGHTS.supplier,
      // Descriptions: exact, starts-with and synonyms only, never typos.
      termFieldScore(term, doc.detailWords, false) * WEIGHTS.detail,
    );
    if (best > 0) {
      matched += 1;
      total += best;
    } else if (requireAll) {
      return { total: 0, matched: 0 };
    }
  }
  return { total, matched };
}

/**
 * Relevance score for one document, or 0 when it does not match. With
 * `requireAll` every query term must match some field (AND semantics).
 */
export function scoreDocument(query: PreparedQuery, doc: SearchableDoc, requireAll = true): number {
  if (!query.words.length) return 0;
  let total = 0;
  let matched = 0;
  for (const variant of query.variants) {
    const result = scoreVariant(variant, doc, requireAll);
    if (result.total > total) ({ total, matched } = result);
  }
  if (!matched) return 0;

  // Whole-phrase bonuses keep exact product names above everything else.
  if (query.norm && doc.titleNorm === query.norm) total += 100;
  else if (query.norm.length >= 3 && doc.titleNorm.startsWith(query.norm)) total += 40;
  else if (query.norm.length >= 3 && doc.titleNorm.includes(query.norm)) total += 25;

  // Prefer matches where most of the title is about the query (short, focused titles).
  total += Math.min(5, (matched / Math.max(doc.titleWords.length, 1)) * 5);
  return total;
}

export interface RankedHit<T> {
  item: T;
  score: number;
}

/**
 * Ranks documents for a query. Strict (all words) first; if that finds
 * nothing, falls back to documents whose *title* matches at least one word,
 * so a long or partly-wrong phrase still returns the closest products.
 */
export function rankDocuments<T>(query: PreparedQuery, items: readonly T[], doc: (item: T) => SearchableDoc): { hits: RankedHit<T>[]; fallback: boolean } {
  const strict: RankedHit<T>[] = [];
  for (const item of items) {
    const score = scoreDocument(query, doc(item), true);
    if (score > 0) strict.push({ item, score });
  }
  if (strict.length || query.words.length < 2) {
    return { hits: strict.sort((a, b) => b.score - a.score), fallback: false };
  }
  const loose: RankedHit<T>[] = [];
  for (const item of items) {
    const d = doc(item);
    const titleHits = query.words.filter((word) => bestMatch(word, d.titleWords)).length;
    if (titleHits > 0) loose.push({ item, score: scoreDocument(query, d, false) });
  }
  return { hits: loose.sort((a, b) => b.score - a.score), fallback: true };
}

/** [start, end) character ranges in `text` to highlight for the query words (for autocomplete). */
export function highlightRanges(text: string, query: PreparedQuery): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  const pattern = new RegExp(`[A-Za-zÀ-ÿ0-9${GEEZ_LETTERS}]+`, "g");
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) {
    const word = stem(normalizeText(match[0]));
    if (!word) continue;
    for (const queryWord of query.words) {
      const hit = wordMatch(queryWord, word);
      if (hit) {
        // Highlight the typed prefix for prefix matches, the whole word otherwise.
        const length = hit.kind === "prefix" ? Math.min(queryWord.length, match[0].length) : match[0].length;
        ranges.push([match.index, match.index + length]);
        break;
      }
    }
  }
  return ranges;
}
