// Restrict this veto to explicit editorial notes at a sentence boundary.
export function hasLinkedInInternalEditorialNote(text) {
  return /(?:^|[.!?]\s+|\n\s*)(?:geen claims? over (?:uitgevoerde projecten|behaalde resultaten)|no claims? (?:about|of) (?:completed projects|achieved results))\b[^.!?\n]*(?:[.!?]|$)/iu.test(text);
}
