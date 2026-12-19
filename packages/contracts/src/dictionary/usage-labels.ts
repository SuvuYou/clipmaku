export const USAGE_TAG_LABELS: Readonly<Record<string, string>> = {
  formal: "formal",
  informal: "informal",
  colloquial: "colloquial",
  slang: "slang",
  vulgar: "vulgar",
  derogatory: "derogatory",
  pejorative: "derogatory",
  offensive: "offensive",
  humorous: "humorous",
  euphemistic: "euphemism",
  literary: "literary",
  poetic: "poetic",
  figuratively: "figurative",
  dated: "dated",
  archaic: "archaic",
  obsolete: "obsolete",
  rare: "rare",
  regional: "regional",
  dialectal: "dialect",
  Austria: "Austrian",
  Switzerland: "Swiss",
  "Southern-Germany": "Southern Germany",
  "Northern-Germany": "Northern Germany",
  Bavaria: "Bavarian",
  Berlin: "Berlin",
};

export function usageLabels(tags: readonly string[]): string[] {
  return [
    ...new Set(
      tags.flatMap((tag) =>
        Object.hasOwn(USAGE_TAG_LABELS, tag) ? [USAGE_TAG_LABELS[tag]!] : [],
      ),
    ),
  ];
}
