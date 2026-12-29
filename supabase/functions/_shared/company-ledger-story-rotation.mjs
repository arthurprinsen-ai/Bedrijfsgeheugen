// A ledger topic slug ("debiteuren") rarely appears literally in a post, so the slug check
// alone kept picking the same article and the global duplicate guard refused every draft.
// This compares the source excerpt itself with what was recently posted.
export const LEDGER_STORY_SHARED_WORDS = 5;

const distinctiveWords = (text) => new Set(
  String(text || '').toLowerCase().match(/\p{L}{7,}/gu) || []
);

export function ledgerStoryRecentlyUsed(summary, recentPosts = []) {
  const source = [...distinctiveWords(summary)];
  if (!source.length) return false;
  return recentPosts.some((post) => {
    const words = distinctiveWords(post);
    return source.filter((word) => words.has(word)).length >= LEDGER_STORY_SHARED_WORDS;
  });
}

// Topics that must not be told again: refused earlier today, or posted in the last week.
// A refused draft is never "published", so the post history alone cannot know about it.
export function toldLedgerTopics({refusedToday=false,todayEvidence=null,publishedEvidence=[]}={}) {
  const topic = (value) => String(value ?? '').trim().toLowerCase();
  const refused = refusedToday
    ? [...(Array.isArray(todayEvidence?.refused_ledger_topics) ? todayEvidence.refused_ledger_topics : []), todayEvidence?.company_ledger_topic]
    : [];
  const unique = (values) => [...new Set(values.map(topic).filter(Boolean))];
  return {refused:unique(refused),posted:unique((publishedEvidence||[]).map((x) => x?.company_ledger_topic))};
}
