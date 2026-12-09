import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
export function matchesOpenObligation(pages, id, branch) {
  if (!Array.isArray(pages) || !id.startsWith('approved-central-blog|') || !branch) throw Error('BLOG_DEDUPE_INVALID');
  const matches = [];
  for (const page of pages) {
    if (!Array.isArray(page)) throw Error('BLOG_DEDUPE_PROVIDER_PAGE_INVALID');
    for (const pr of page) {
      if (!Number.isInteger(pr?.number) || typeof pr?.head?.ref !== 'string') throw Error('BLOG_DEDUPE_PROVIDER_IDENTITY_INVALID');
      const lines = String(pr.body || '').split(/\r?\n/).filter(s => s.startsWith('Obligation-ID: '));
      if (lines.length > 1) throw Error('BLOG_DEDUPE_AMBIGUOUS_PR:' + pr.number);
      if (lines[0] === 'Obligation-ID: ' + id) matches.push(pr);
    }
  }
  if (matches.length > 1 || matches.some(pr => pr.head.ref !== branch)) throw Error('BLOCKED_DUPLICATE_OBLIGATION:' + matches.map(pr => pr.number).join(','));
  return matches;
}
if (process.argv[1]?.endsWith('/approved-blog-obligation-dedupe.mjs')) {
  try {
    const lines = readFileSync('/tmp/publish-result.txt', 'utf8').trim().split(/\r?\n/);
    const result = JSON.parse(lines.at(-1)), source = String(result.content_id || '').trim(), page = String(result.queue_page || '').trim();
    if (!/^[a-z0-9._:-]+$/.test(source) || !/^[0-9a-f-]{36}$/i.test(page)) throw Error('BLOG_DEDUPE_SOURCE_INVALID');
    const json = execFileSync('gh', ['api', '--paginate', '--slurp', 'repos/' + process.env.GITHUB_REPOSITORY + '/pulls?state=open&per_page=100'], {encoding:'utf8'});
    matchesOpenObligation(JSON.parse(json), 'approved-central-blog|' + source + '|' + page, process.argv[2]);
    console.log('BLOG_DEDUPE_PREFLIGHT_OK');
  } catch (e) { console.error('::error::' + e.message); process.exitCode = 1; }
}
