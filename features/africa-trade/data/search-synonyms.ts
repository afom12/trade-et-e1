/**
 * Search synonyms for Africa Trade — the single place to add or change them.
 * Used by lib/fuzzy.ts; terms are normalised and singularised there, so write
 * them naturally ("beans", "coffee pot").
 *
 * Two kinds of entry:
 *
 * 1. ENGLISH_SYNONYM_GROUPS — trade names for the same thing. Every term in a
 *    group matches every other ("corn" finds "maize" and back).
 *
 * 2. LOCAL_TERMS — Amharic words, their common Latin transliterations, and the
 *    English product names they correspond to. The local spellings match each
 *    other and every English name in the entry, in both directions ("ቡና",
 *    "buna" and "bunna" find "coffee"; "coffee" finds listings titled "ቡና").
 *    The English names of one entry are NOT made synonyms of each other, so
 *    berbere → chili / pepper / spice does not make "pepper" match every
 *    "spice" listing. English names may be phrases ("coffee pot").
 *
 * Keep entries to genuine names for the same product: a weak synonym adds
 * wrong results to every search for either word.
 */

export const ENGLISH_SYNONYM_GROUPS: readonly (readonly string[])[] = [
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

export interface LocalTermEntry {
  /** Amharic (Ge'ez script) spellings and Latin transliterations. */
  local: readonly string[];
  /** English product names; empty when the local name is used as-is (injera, shiro). */
  english: readonly string[];
}

export const LOCAL_TERMS: readonly LocalTermEntry[] = [
  { local: ["ቡና", "buna", "bunna"], english: ["coffee"] },
  { local: ["ጤፍ", "teff", "tef", "taf"], english: ["teff"] },
  { local: ["በርበሬ", "berbere"], english: ["chili", "pepper", "spice"] },
  { local: ["ሚጥሚጣ", "mitmita"], english: ["chili", "spice"] },
  { local: ["ኮረሪማ", "korerima"], english: ["cardamom"] },
  { local: ["ማር", "mar"], english: ["honey"] },
  { local: ["ሰሊጥ", "selit"], english: ["sesame"] },
  { local: ["ቅቤ", "kibe", "kebe"], english: ["butter"] },
  { local: ["ዘይት", "zeyit"], english: ["oil"] },
  { local: ["ስንዴ", "sinde"], english: ["wheat"] },
  { local: ["ገብስ", "gebs"], english: ["barley"] },
  { local: ["በቆሎ", "bekolo"], english: ["maize", "corn"] },
  { local: ["ምስር", "misir"], english: ["lentil"] },
  { local: ["ሽምብራ", "shimbra"], english: ["chickpea"] },
  { local: ["ቦሎቄ", "boloke"], english: ["beans"] },
  { local: ["ሽንኩርት", "shinkurt"], english: ["onion"] },
  { local: ["ጨው", "chew"], english: ["salt"] },
  { local: ["ዕጣን", "etan"], english: ["incense"] },
  { local: ["ጥጥ", "tit"], english: ["cotton"] },
  { local: ["ቆዳ", "koda"], english: ["leather"] },
  { local: ["ሞሰብ", "mesob"], english: ["basket"] },
  { local: ["ጀበና", "jebena"], english: ["coffee pot"] },
  { local: ["እንጀራ", "injera"], english: [] },
  { local: ["ሽሮ", "shiro"], english: [] },
];
