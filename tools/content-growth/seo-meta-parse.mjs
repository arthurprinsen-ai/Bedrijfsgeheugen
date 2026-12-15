// Reads the content of a meta tag whatever quote style it uses, so an apostrophe inside a
// double-quoted value does not cut the text short, and decodes the common entities once.
export function decodeEntities(s) {
  return String(s)
    .split('&quot;').join('"')
    .split('&#39;').join("'")
    .split('&#x27;').join("'")
    .split('&lt;').join('<')
    .split('&gt;').join('>')
    .split('&amp;').join('&');
}

export function metaContent(tag) {
  const m = String(tag || '').match(/\bcontent=(["'])([\s\S]*?)\1/i);
  return m ? decodeEntities(m[2]) : '';
}
