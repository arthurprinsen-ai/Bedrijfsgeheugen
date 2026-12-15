const sentenceSegmenter = new Intl.Segmenter('nl', { granularity: 'sentence' });

export function spaceDenseLinkedInParagraphs(commentary) {
  return commentary.split(/(\r?\n)/).map(line => {
    if (line.length <= 420) return line;
    const sentences = Array.from(sentenceSegmenter.segment(line), part => part.segment);
    if (sentences.length < 3) return line;

    const paragraphs = [];
    let paragraph = '';
    for (const sentence of sentences) {
      if (paragraph.trimEnd().length >= 160 && paragraph.length + sentence.length > 360) {
        paragraphs.push(paragraph.trimEnd());
        paragraph = '';
      }
      paragraph += sentence;
    }
    paragraphs.push(paragraph);
    return paragraphs.join('\n\n');
  }).join('');
}
