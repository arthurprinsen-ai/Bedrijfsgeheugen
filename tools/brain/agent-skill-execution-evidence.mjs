/**
 * Agent skill execution evidence: pure validation for the existing Brain/Heartbeat lane.
 * No scheduler, network writes, release bypass or automatic skill activation.
 */
import { createHash } from 'node:crypto';

export const sha256 = (value) => createHash('sha256').update(value, 'utf8').digest('hex');
const validId = (value) => typeof value === 'string' && /^[a-zA-Z0-9._:/-]{1,180}$/.test(value);
const validHash = (value) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const unique = (values) => new Set(values).size === values.length;
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const validTime = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
const runKey = record => validId(record?.agentId) && validId(record?.runId)
  ? JSON.stringify([record.agentId, record.runId]) : null;

/**
 * The caller must supply:
 * - trusted manifest: skill IDs, pinned versions and independently hashed content,
 * - loader receipts: emitted by the instrumented loader, not the agent's prose,
 * - decision evidence: evaluated against required machine-checkable assertions,
 * - verifier: independent evaluator's decision for this exact run.
 * A valid shape is not proof that an external provider executed anything.
 */
export function validateSkillExecutionEvidence(record, manifest) {
  const errors = [];
  if (!isRecord(record) || !validId(record.runId) || !validId(record.agentId)) {
    return { status: 'UNPROVEN', errors: ['RUN_IDENTITY_MISSING'] };
  }
  if (!isRecord(manifest) || !Array.isArray(manifest.requiredSkills) || !manifest.requiredSkills.length) {
    return { status: 'UNPROVEN', errors: ['TRUSTED_MANIFEST_MISSING'] };
  }
  const skills = manifest.requiredSkills;
  if (!unique(skills.map(s => s?.id))) errors.push('DUPLICATE_REQUIRED_SKILL');
  const receipts = Array.isArray(record.loaderReceipts) ? record.loaderReceipts : [];
  const applications = Array.isArray(record.applications) ? record.applications : [];
  if (receipts.some(r => !isRecord(r)) || applications.some(a => !isRecord(a))) {
    errors.push('MALFORMED_SKILL_EVIDENCE');
  }
  for (const skill of skills) {
    if (!isRecord(skill) || !validId(skill.id) || !validHash(skill.contentSha256) || !validId(skill.version)) {
      errors.push('INVALID_SKILL_MANIFEST'); continue;
    }
    const matched = receipts.filter(r => r?.skillId === skill.id);
    if (matched.length !== 1) { errors.push(`LOAD_RECEIPT_COUNT:${skill.id}`); continue; }
    const receipt = matched[0];
    if (receipt.runId !== record.runId || receipt.agentId !== record.agentId ||
      receipt.version !== skill.version || receipt.contentSha256 !== skill.contentSha256 ||
      receipt.loaded !== true || !validId(receipt.loaderId) || receipt.loaderId === record.agentId ||
      !validTime(receipt.loadedAt)) {
      errors.push(`SKILL_LOAD_UNPROVEN:${skill.id}`);
    }
    const applied = applications.filter(a => a?.skillId === skill.id);
    if (applied.length !== 1 || applied[0].runId !== record.runId || applied[0].agentId !== record.agentId ||
      !Array.isArray(applied[0].assertions) || !applied[0].assertions.length ||
      !applied[0].assertions.every(a => isRecord(a) && validId(a.id) && a.passed === true && validId(a.evidenceRef))) {
      errors.push(`SKILL_APPLICATION_UNPROVEN:${skill.id}`);
    }
  }
  const verifier = record.verifier;
  if (!isRecord(verifier) || verifier.runId !== record.runId || verifier.agentId !== record.agentId || verifier.independent !== true ||
      verifier.passed !== true || !validId(verifier.evidenceRef) || !validId(verifier.verifierId) ||
      verifier.verifierId === record.agentId || receipts.some(r => r?.loaderId === verifier.verifierId)) {
    errors.push('INDEPENDENT_VERIFICATION_MISSING');
  }
  if (record.innovation && record.innovation.activationRequested === true &&
      (!record.innovation.reviewApproved || !validId(record.innovation.reviewEvidenceRef))) {
    errors.push('INNOVATION_APPROVAL_REQUIRED');
  }
  return { status: errors.length ? 'UNPROVEN' : 'VERIFIED_EVIDENCE', errors };
}

/**
 * manifests is the caller's complete, trusted in-scope agent roster for the
 * observation window. A subset of runs must not attest the entire roster.
 * This is still structural evidence, never authority or provider readback.
 */
export function summarizeAgentCoverage(records, manifests) {
  const errors = [];
  const roster = isRecord(manifests) ? Object.keys(manifests).sort() : [];
  if (!roster.length || roster.some(id => !validId(id))) errors.push('TRUSTED_AGENT_ROSTER_MISSING_OR_INVALID');
  const rows = Array.isArray(records) ? records : [];
  if (!Array.isArray(records)) errors.push('RUN_INVENTORY_INVALID');
  const occurrences = new Map();
  for (const record of rows) {
    const key = runKey(record);
    if (key !== null) occurrences.set(key, (occurrences.get(key) ?? 0) + 1);
  }
  const observed = new Set(rows.filter(r => runKey(r) !== null).map(r => r.agentId));
  const missingAgentIds = roster.filter(id => !observed.has(id));
  const unexpectedAgentIds = [...observed].filter(id => !roster.includes(id)).sort();
  if (missingAgentIds.length) errors.push('EXPECTED_AGENT_RUN_MISSING');
  if (unexpectedAgentIds.length) errors.push('UNEXPECTED_AGENT_RUN');
  if ([...occurrences.values()].some(count => count > 1)) errors.push('DUPLICATE_AGENT_RUN_IDENTITY');
  const results = rows.map(record => {
    const manifest = validId(record?.agentId) && isRecord(manifests) && Object.hasOwn(manifests, record.agentId)
      ? manifests[record.agentId] : undefined;
    const verdict = validateSkillExecutionEvidence(record, manifest);
    if ((occurrences.get(runKey(record)) ?? 0) > 1) {
      verdict.status = 'UNPROVEN';
      verdict.errors.push('DUPLICATE_AGENT_RUN_IDENTITY');
    }
    return { runId: record?.runId ?? null, agentId: record?.agentId ?? null, ...verdict };
  });
  return {
    status: !errors.length && results.length && results.every(x => x.status === 'VERIFIED_EVIDENCE')
      ? 'VERIFIED_EVIDENCE' : 'UNPROVEN',
    checkedRuns: results.length,
    verifiedRuns: results.filter(x => x.status === 'VERIFIED_EVIDENCE').length,
    expectedAgents: roster.length,
    observedAgents: observed.size,
    missingAgentIds,
    unexpectedAgentIds,
    errors,
    results
  };
}
