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

/** Lower-case, strip accents and punctuation, split number+unit, collapse whitespace. */
export function normalizeText(text: string | null | undefined): string {
  return (text ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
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
 * Small, explicitly maintained synonym groups for African trade goods. Each
 * group is symmetric; terms are stored stemmed. Kept short on purpose: a
 * synonym should be a genuine trade name for the same thing.
 */
const SYNONYM_GROUPS: string[][] = [
  ["maize", "corn"],
  ["groundnut", "peanut"],
  ["cocoa", "cacao"],
  ["shea", "karite"],
  ["cassava", "manioc"],
  ["sesame", "simsim"],
  ["chili", "chilli", "pepper"],
  ["hibiscus", "bissap", "roselle"],
  ["fabric", "textile", "cloth"],
  ["machinery", "machine", "equipment"],
  ["hide", "leather", "skin"],
  ["pv", "solar"],
  ["timber", "wood", "lumber"],
  ["coffee", "arabica", "robusta"],
];
const SYNONYMS = new Map<string, Set<string>>();
for (const group of SYNONYM_GROUPS) {
  for (const term of group) {
    const set = SYNONYMS.get(term) ?? new Set<string>();
    for (const other of group) if (other !== term) set.add(other);
    SYNONYMS.set(term, set);
  }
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

export interface PreparedQuery {
  raw: string;
  norm: string;
  words: string[];
}

export function prepareQuery(raw: string): PreparedQuery {
  const norm = normalizeText(raw);
  return { raw, norm, words: tokenize(raw) };
}

/** Field weights: product name ≫ category > supplier > description. */
const WEIGHTS = { title: 10, category: 5, supplier: 4, detail: 2 } as const;

/**
 * Relevance score for one document, or 0 when it does not match. With
 * `requireAll` every query word must match some field (AND semantics).
 */
export function scoreDocument(query: PreparedQuery, doc: SearchableDoc, requireAll = true): number {
  if (!query.words.length) return 0;
  let total = 0;
  let matched = 0;

  for (const word of query.words) {
    const title = bestMatch(word, doc.titleWords);
    const category = bestMatch(word, doc.categoryWords);
    const supplier = bestMatch(word, doc.supplierWords);
    // Descriptions: exact, starts-with and synonyms only, never typos.
    const detail = bestMatch(word, doc.detailWords, false);
    const best = Math.max(
      (title?.score ?? 0) * WEIGHTS.title,
      (category?.score ?? 0) * WEIGHTS.category,
      (supplier?.score ?? 0) * WEIGHTS.supplier,
      (detail?.score ?? 0) * WEIGHTS.detail,
    );
    if (best > 0) {
      matched += 1;
      total += best;
    } else if (requireAll) {
      return 0;
    }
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
  const pattern = /[A-Za-zÀ-ÿ0-9]+/g;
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
