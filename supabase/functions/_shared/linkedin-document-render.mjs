// The only document author is the already approved post copy. This template does
// not summarize, invent a headline, add claims, or choose another editorial angle.
export const LINKEDIN_DOCUMENT_TEMPLATE_VERSION = 'LINKEDIN-APPROVED-COPY-PDF-v1';
export const LINKEDIN_DOCUMENT_MAX_BYTES = 8 * 1024 * 1024;
export const LINKEDIN_DOCUMENT_MIN_PAGES = 2;
export const LINKEDIN_DOCUMENT_MAX_PAGES = 12;
const channels = new Set(['linkedin_personal', 'linkedin_company']);
const width = 1080, height = 1350, margin = 96;
const linkFontSize = 32;
const styles = {
  cover:{fontSize:70,lineHeight:88,maxLines:10,startY:1120,bold:true},
  thought:{fontSize:48,lineHeight:70,maxLines:15,startY:1160,bold:false},
  closing:{fontSize:58,lineHeight:80,maxLines:12,startY:1120,bold:false}
};

async function sha256(bytes) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
    .map(byte => byte.toString(16).padStart(2, '0')).join('');
}
function wrapParagraph(paragraph, font, fontSize) {
  const lines = [], fits = text => font.widthOfTextAtSize(text, fontSize) <= width - 2 * margin;
  for (const originalLine of paragraph.split('\n')) {
    if (!originalLine.trim()) continue;
    let line = '';
    for (const word of originalLine.trim().split(/\s+/u)) {
      if (fits(line ? line + ' ' + word : word)) {
        line = line ? line + ' ' + word : word; continue;
      }
      if (line) { lines.push(line); line = ''; }
      if (fits(word)) { line = word; continue; }
      // A long URL/word is line-wrapped without adding a hyphen or deleting copy.
      let segment = '';
      for (const character of Array.from(word)) {
        if (!fits(segment + character)) {
          if (!segment) throw new Error('LINKEDIN_DOCUMENT_GLYPH_TOO_WIDE');
          lines.push(segment); segment = '';
        }
        segment += character;
      }
      line = segment;
    }
    if (line) lines.push(line);
  }
  return lines;
}
function pageFor(paragraph, kind, fonts) {
  const style = styles[kind], font = style.bold ? fonts.bold : fonts.regular;
  const lines = wrapParagraph(paragraph, font, style.fontSize);
  return lines.length > 0 && lines.length <= style.maxLines ? {kind,lines} : null;
}
function splitLongThought(paragraph, fonts) {
  // Deterministic sentence boundary, not a model rewrite. If a single sentence
  // cannot fit, fail closed instead of slicing a thought across arbitrary lines.
  const sentences = paragraph.split(/(?<=[.!?…])\s+(?=[\p{Lu}\p{N}“‘"'(])/u);
  if (sentences.length < 2) throw new Error('LINKEDIN_DOCUMENT_THOUGHT_TOO_LONG');
  const pages = []; let current = '';
  for (const sentence of sentences) {
    const combined = current ? current + ' ' + sentence : sentence;
    if (pageFor(combined,'thought',fonts)) { current = combined; continue; }
    if (current) pages.push(pageFor(current,'thought',fonts));
    if (!pageFor(sentence,'thought',fonts)) throw new Error('LINKEDIN_DOCUMENT_SENTENCE_TOO_LONG');
    current = sentence;
  }
  if (current) pages.push(pageFor(current,'thought',fonts));
  return pages;
}
function layoutApprovedCopy(copy, fonts) {
  // An authored paragraph is the smallest available thought boundary. Preserve
  // the complete opening and existing closing/CTA, without duplicating either.
  const paragraphs = copy.split(/\n\s*\n/u).map(value => value.trim()).filter(Boolean);
  if (paragraphs.length < 2) throw new Error('LINKEDIN_DOCUMENT_APPROVED_COPY_TOO_SHORT');
  const cover = pageFor(paragraphs[0],'cover',fonts);
  if (!cover) throw new Error('LINKEDIN_DOCUMENT_OPENING_PARAGRAPH_TOO_LONG');
  const closing = pageFor(paragraphs.at(-1),'closing',fonts) || pageFor(paragraphs.at(-1),'thought',fonts);
  if (!closing) throw new Error('LINKEDIN_DOCUMENT_CLOSING_PARAGRAPH_TOO_LONG');
  const pages = [cover];
  for (const paragraph of paragraphs.slice(1,-1)) {
    // A paragraph that is only a link closes the previous thought on one line,
    // instead of filling its own page with a broken address.
    const previous = pages.at(-1);
    if (/^https:\/\/\S+$/u.test(paragraph) && previous.kind === 'thought' && !previous.link
      && previous.lines.length <= styles.thought.maxLines - 2
      && fonts.regular.widthOfTextAtSize(paragraph,linkFontSize) <= width - 2 * margin) {
      previous.link = paragraph; continue;
    }
    const whole = pageFor(paragraph,'thought',fonts);
    pages.push(...(whole ? [whole] : splitLongThought(paragraph,fonts)));
  }
  pages.push(closing);
  if (pages.length > LINKEDIN_DOCUMENT_MAX_PAGES) throw new Error('LINKEDIN_DOCUMENT_APPROVED_COPY_PAGE_LIMIT');
  if (pages.flatMap(page => [...page.lines,page.link || '']).join('').replace(/\s/gu,'') !== copy.replace(/\s/gu,''))
    throw new Error('LINKEDIN_DOCUMENT_APPROVED_COPY_LAYOUT_MISMATCH');
  return pages;
}

export async function renderApprovedLinkedInDocument({body, runDate, channel, pdfLib} = {}) {
  const copy = typeof body === 'string' ? body.trim() : '';
  if (!channels.has(channel) || !/^\d{4}-\d{2}-\d{2}$/.test(runDate || '')
    || !Number.isFinite(Date.parse(runDate + 'T00:00:00Z'))
    || new Date(runDate + 'T00:00:00Z').toISOString().slice(0, 10) !== runDate)
    throw new Error('LINKEDIN_DOCUMENT_RENDER_BINDING_REQUIRED');
  if (!copy || copy.length > 24000 || /[\u0000-\u0009\u000b-\u001f\u007f]/u.test(copy))
    throw new Error('LINKEDIN_DOCUMENT_APPROVED_COPY_INVALID');
  if (typeof pdfLib?.PDFDocument?.create !== 'function' || !pdfLib.StandardFonts?.Helvetica
    || !pdfLib.StandardFonts?.HelveticaBold || typeof pdfLib.rgb !== 'function')
    throw new Error('LINKEDIN_DOCUMENT_PINNED_PDF_RUNTIME_REQUIRED');

  const textHash = await sha256(new TextEncoder().encode(copy));
  const title = Array.from(copy.split('\n').find(line => line.trim()).trim()).slice(0, 200).join('');
  const pdf = await pdfLib.PDFDocument.create();
  const fonts = {regular:await pdf.embedFont(pdfLib.StandardFonts.Helvetica),
    bold:await pdf.embedFont(pdfLib.StandardFonts.HelveticaBold)};
  // Do not silently remove approved emoji or substitute unsupported characters.
  try { fonts.regular.encodeText(copy.replace(/\n/g,'')); fonts.bold.encodeText(copy.replace(/\n/g,'')); }
  catch { throw new Error('LINKEDIN_DOCUMENT_UNSUPPORTED_APPROVED_GLYPH'); }
  const layout = layoutApprovedCopy(copy,fonts), pageCount = layout.length;
  const fixedDate = new Date(runDate + 'T00:00:00Z');
  pdf.setTitle(title);
  pdf.setSubject([LINKEDIN_DOCUMENT_TEMPLATE_VERSION, channel, runDate, textHash].join('|'));
  pdf.setCreator(LINKEDIN_DOCUMENT_TEMPLATE_VERSION);
  pdf.setProducer('pdf-lib@1.17.1');
  pdf.setCreationDate(fixedDate);
  pdf.setModificationDate(fixedDate);

  for (let index=0;index<pageCount;index++) {
    const item = layout[index], style = styles[item.kind], isCover = item.kind === 'cover';
    const font = style.bold ? fonts.bold : fonts.regular;
    const page = pdf.addPage([width,height]);
    const ink = isCover ? pdfLib.rgb(1,1,1) : pdfLib.rgb(0.06,0.12,0.18);
    const background = isCover ? pdfLib.rgb(0.06,0.12,0.18)
      : item.kind === 'closing' ? pdfLib.rgb(0.91,0.96,0.96) : pdfLib.rgb(0.975,0.980,0.985);
    page.drawRectangle({x:0,y:0,width,height,color:background});
    page.drawRectangle({x:margin,y:height-100,width:isCover?112:64,height:8,
      color:isCover?pdfLib.rgb(0.25,0.83,0.78):pdfLib.rgb(0.04,0.42,0.48)});
    item.lines.forEach((text,line) => page.drawText(text,{x:margin,y:style.startY-line*style.lineHeight,
      size:style.fontSize,font,color:ink}));
    if (item.link) page.drawText(item.link,{x:margin,y:style.startY-(item.lines.length+0.5)*style.lineHeight,
      size:linkFontSize,font:fonts.regular,color:pdfLib.rgb(0.04,0.42,0.48)});
    page.drawText(String(index+1)+' / '+String(pageCount),{x:margin,y:62,size:18,font:fonts.regular,
      color:isCover?pdfLib.rgb(0.65,0.75,0.79):pdfLib.rgb(0.35,0.42,0.48)});
  }
  const bytes = await pdf.save({useObjectStreams:false,addDefaultPage:false,updateFieldAppearances:false});
  if (!(bytes instanceof Uint8Array) || bytes.length > LINKEDIN_DOCUMENT_MAX_BYTES
    || pdf.getPageCount() !== pageCount || pageCount < LINKEDIN_DOCUMENT_MIN_PAGES)
    throw new Error('LINKEDIN_DOCUMENT_RENDER_BOUNDS_FAILED');
  return {bytes,title,page_count:pageCount,template_version:LINKEDIN_DOCUMENT_TEMPLATE_VERSION,
    final_text_hash:textHash,final_media_sha256:await sha256(bytes)};
}
