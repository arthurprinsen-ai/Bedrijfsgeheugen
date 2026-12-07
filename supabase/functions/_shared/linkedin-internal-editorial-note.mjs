// Veto explicit editorial metadata, not ordinary uncertainty in reader-facing prose.
const internalNote = /(?:^|[.!?]\s+|\n\s*)(?:geen claims? over (?:uitgevoerde projecten|behaalde resultaten)|no claims? (?:about|of) (?:completed projects|achieved results))\b[^.!?\n]*(?:[.!?]|$)/iu;
const internalRubric = /(?:^|[.!?]\s+|\n[ \t]*)(?:feit(?:en)?|mening|observatie|hypothese|ambitie|gemeten resultaat|mijn keuze\s*\(mening\)|hypothetisch voorbeeld(?:\s*\([^)\n]+\))?|zakelijk gevolg(?:\s*\(observatie\))?|mijn praktische les(?:\s*\(ontwerpkeuze\))?|beperking van het bewijs|eerlijk alternatief|volgende stap die ik aanhoud)\s*:/iu;

export function hasLinkedInInternalEditorialNote(text) {
  const value=String(text??'');
  return internalNote.test(value)||internalRubric.test(value);
}
