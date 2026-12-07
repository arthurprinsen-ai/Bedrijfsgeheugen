const OWNER = 'agent:agent-growth-market';
const TENANT = 'bedrijfsgeheugen';
const HEARTBEAT = 'powerhouse-commercial-intelligence-heartbeat-v5';
const CONTRACT = 'original-daily-growth-source-one-loop-v1';
const SHA = /^[a-f0-9]{64}$/;
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const ACK_STAGE = 'ORIGINAL_BRAIN_INPUT_ACCEPTED_WAIT_CRO_OUTCOME';
const TASK_KEY = 'cro_current_source_measurement_followup_v1';
const amsterdamDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam' });

function taskFor(operation) {
  const task = operation?.evidence?.[TASK_KEY];
  const decision = operation?.evidence?.original_owner_decision;
  if (operation?.capability_id !== OWNER ||
      operation.change_id !== 'growth:cro-measurement-reconciliation:20261029' ||
      operation.operation_type !== 'INNOVATION_INTAKE' || operation.status !== 'PLANNED' ||
      operation.remote_ref || !UUID.test(operation.id ?? '') ||
      !Number.isSafeInteger(operation.version) || operation.version < 1 ||
      decision?.decision !== 'CRO_MEASUREMENT_AND_HOLDOUT_DESIGN_REQUIRED' ||
      !SHA.test(decision.fingerprint ?? '') ||
      task?.status !== 'EVIDENCE_ATTACHED_AWAIT_ORIGINAL_OWNER' ||
      task.original_cro_operation_id !== operation.id || task.original_owner !== OWNER ||
      task.original_decision_fingerprint !== decision.fingerprint || task.tenant_id !== TENANT ||
      !UUID.test(task.latest_daily_obligation_id ?? '') || !SHA.test(task.latest_daily_source_revision ?? '') ||
      task.consumer_ack_verified !== false || task.assignment_verified !== false ||
      task.customer_outcome_verified !== false) return null;
  return task;
}

function sourceProof(brain, heartbeat, day) {
  const source = brain?.evidence;
  const ack = source?.consumer_ack;
  const proof = heartbeat?.evidence;
  const revision = source?.source_revision;
  if (!UUID.test(brain?.id ?? '') || brain.business_period !== day || brain.state !== 'OPEN' ||
      source?.tenant_id !== TENANT || source.contract !== CONTRACT || source.stage !== ACK_STAGE ||
      !SHA.test(revision ?? '') || !Number.isSafeInteger(source.source_count) || source.source_count < 8 ||
      ack?.consumer !== 'original powerhouse-content-orchestrator-140' ||
      ack.accepted !== true || ack.consumed_revision !== revision ||
      heartbeat?.source !== HEARTBEAT || heartbeat.dedupe_key !== 'commercial-intelligence-heartbeat:' + day ||
      !UUID.test(heartbeat.event_id ?? '') || !Number.isFinite(Date.parse(heartbeat.occurred_at)) ||
      amsterdamDay.format(new Date(heartbeat.occurred_at)) !== day ||
      !Number.isFinite(Date.parse(ack.consumed_at)) || Date.parse(heartbeat.occurred_at) < Date.parse(ack.consumed_at) ||
      proof?.daily_source_brain_ack_verified !== true || proof.daily_source_current_raw_manifest_sha256 !== revision ||
      proof.daily_source_current_source_count !== source.source_count ||
      proof.daily_source_brain_stage !== ACK_STAGE) return null;
  return { revision, eventId: heartbeat.event_id };
}

export async function rebindAcceptedGrowthSource({ config, operation, fetchImpl = fetch, now = new Date() }) {
  const task = taskFor(operation);
  if (!task) return { status: 'NO_ELIGIBLE_ORIGINAL_GROWTH_TASK', operation };
  const day = amsterdamDay.format(now);
  const headers = { apikey: config.key, Authorization: 'Bearer ' + config.key, Accept: 'application/json' };
  const rest = config.origin + '/rest/v1/';
  const get = async (table, filters) => {
    const response = await fetchImpl(rest + table + '?' + new URLSearchParams({ ...filters, limit: '2' }),
      { headers, signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw Error('GROWTH_SOURCE_READ_HTTP_' + response.status);
    const rows = await response.json();
    return Array.isArray(rows) && rows.length === 1 ? rows[0] : null;
  };
  const readBrain = () => get('brain_obligations', {
    select: 'id,business_period,state,evidence',
    obligation_type: 'eq.GROWTH_SOURCE_DAILY_HANDOFF',
    capability_id: 'eq.website-seo-dataforseo-ai-cro',
    business_entity: 'eq.bedrijfsgeheugen.nl:bedrijfsgeheugen',
    business_period: 'eq.' + day,
    business_timezone: 'eq.Europe/Amsterdam'
  });
  let brain, heartbeat;
  try {
    [brain, heartbeat] = await Promise.all([
      readBrain(),
      get('powerhouse_runtime_events', {
        select: 'event_id,source,dedupe_key,occurred_at,evidence',
        source: 'eq.' + HEARTBEAT,
        dedupe_key: 'eq.commercial-intelligence-heartbeat:' + day
      })
    ]);
  } catch {
    return { status: 'GROWTH_SOURCE_READ_UNAVAILABLE', operation };
  }
  const proof = sourceProof(brain, heartbeat, day);
  if (!proof) return { status: 'EXACT_GROWTH_SOURCE_ACK_DUE', operation };
  if (task.latest_daily_obligation_id === brain.id && task.latest_daily_source_revision === proof.revision) {
    return { status: 'GROWTH_SOURCE_ALREADY_LINKED', operation };
  }

  const followup = {
    ...task,
    latest_daily_obligation_id: brain.id,
    latest_daily_source_revision: proof.revision,
    daily_source_ack_verified: true,
    heartbeat_event_id: proof.eventId,
    source_confirmed_at: heartbeat.occurred_at
  };
  const previous = {
    obligation_id: task.latest_daily_obligation_id,
    source_revision: task.latest_daily_source_revision
  };
  const response = await fetchImpl(rest + 'rpc/brain_transition_operation', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({
      p_operation_id: operation.id,
      p_expected_version: operation.version,
      p_status: 'PLANNED',
      p_dispatch_generation: null,
      p_remote_ref: null,
      p_evidence: {
        ...operation.evidence,
        [TASK_KEY]: { ...followup, prior_source: previous }
      }
    })
  });
  if (!response.ok) throw Error('GROWTH_SOURCE_CAS_HTTP_' + response.status);
  const saved = await response.json();
  const [freshBrain, readback] = await Promise.all([
    readBrain(),
    get('brain_operations', {
      select: 'id,operation_type,capability_id,change_id,correlation_id,idempotency_key,status,version,remote_ref,payload_sha256,evidence',
      id: 'eq.' + operation.id
    })
  ]);
  if (freshBrain?.id !== brain.id || sourceProof(freshBrain, heartbeat, day)?.revision !== proof.revision) {
    throw Error('GROWTH_SOURCE_CHANGED_DURING_REBIND');
  }
  const rebased = taskFor(readback);
  if (saved?.id !== operation.id || saved.version !== operation.version + 1 ||
      readback?.id !== operation.id || readback.version !== saved.version ||
      !rebased || rebased.latest_daily_obligation_id !== brain.id ||
      rebased.latest_daily_source_revision !== proof.revision || rebased.heartbeat_event_id !== proof.eventId) {
    throw Error('GROWTH_SOURCE_REBIND_READBACK_UNVERIFIED');
  }
  return { status: 'GROWTH_SOURCE_REBOUND_OWNER_ACK_DUE', operation: readback };
}
