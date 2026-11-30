import { parseFragment } from 'parse5';

// Text evidence only, not HTML sanitization and not a browser visibility engine.
// Never serialize the parsed tree or execute input. Keep text boundaries separate
// (as the old extractors did) so adjacent elements cannot fabricate a keyword.
export function extractHtmlEvidenceText(input) {
  const root = parseFragment(String(input ?? ''));
  const pending = [...root.childNodes].reverse();
  const chunks = [];
  while (pending.length) {
    const node = pending.pop();
    if (['script', 'style', 'template', 'noscript'].includes(node.tagName)) continue;
    if (node.nodeName === '#text') chunks.push(node.value);
    for (let i = (node.childNodes?.length || 0) - 1; i >= 0; i--) pending.push(node.childNodes[i]);
  }
  return chunks.join(' ').replace(/\s+/g, ' ').trim();
}
