import { createDeliveryPlan } from '../brain-delivery-system.mjs';
import { deriveRequiredTestSuites } from '../delivery-required-test-suites.mjs';

export const NETLIFY_GOVERNANCE_PREFIXES = Object.freeze([
  'docs/',
  '.agents/',
  'tests/',
  '.github/',
  'brain/learning/',
  'brain/policies/',
  'tools/delivery/',
  'tools/ci/',
]);

// Build command changes are executable Netlify production code, NOT governance.
// They must execute full production-parity CI even when under tools/ci/.
export const NETLIFY_BUILD_RUNTIME_EXACT = Object.freeze(new Set([
  'tools/ci/netlify-build-entry.mjs',
  // Modifies shipped Portal V2 browser assets during the same original Netlify build.
  // Governance-only classification here would skip the real security-scoped fix.
  'tools/ci/build-portal-public-runtime.mjs',
]));

export const NETLIFY_GOVERNANCE_EXACT = Object.freeze(new Set([
  'AGENTS.md',
  'config/delivery-prevention-rules.json',
  'config/powerhouse-agent-delivery-scheduler-v1.json',
  'platform/system-map/canonical-system-map.mjs',
  'tools/brain-delivery-system.mjs',
  'site/website-release-risk.json',
  'tools/site-shell/verify-targeted-website-routes.mjs',
  'tools/site-shell/contracts.mjs',
  'tools/site-shell/test-shell-components.mjs',
  'tools/site-shell/live-contract.mjs',
  'tools/site-shell/test-live-contract.mjs',
  'tools/site-shell/production-supersession.mjs',
  'tools/site-shell/standalone-visibility-check.mjs',
  'brain/contracts/production-readback-v1.json',
]));

export const NETLIFY_RUNTIME_PREFIXES = Object.freeze([
  'netlify/functions/',
  'platform/api/',
  'platform/saas/',
  'platform/connectors/',
  'platform/read-models/',
  // Imported by netlify/functions/brain-operating-loop.mjs via store.mjs.
  'brain/operating-loop/',
]);

// These modules are imported transitively by Netlify's tenant-ai-inference and
// data-sovereignty functions. Backend lane != no hosted runtime impact.
export const NETLIFY_RUNTIME_EXACT = Object.freeze(new Set([
  // Portal V2 regulatory-baseline.js fetches this public projection at runtime.
  'data/regulatory-source-state.json',
  // Changing function bundling/runtime config requires a real Netlify build.
  'netlify.toml',
  'platform/runtime/attested-cloud-ai.mjs',
  'platform/runtime/attested-vertex-adapter.mjs',
  'platform/brain/verified-ai-runtime.mjs',
  'platform/brain/production-ai.mjs',
  'platform/policy/customer-ai-deployment.mjs',
  // Imported by Netlify _cost-projection-store and _powerhouse-compound-improvement-proof.
  // A change to the canonical agent roster affects live server code, not only governance.
  'platform/agents/agent-team.mjs',
  // The hosted compound-improvement read model imports this assignment projection.
  'brain/self-improvement/all-agent-innovation-duties.mjs',
  // Imported by the authenticated /api/powerhouse-control-plane Netlify function.
  // The admin source-read model is live bundled server code, not governance-only.
  'platform/portal/powerhouse-existing-integration-read-model.mjs',
  // Server-bundled by netlify/functions/powerhouse-observability.mjs.
  // It changes the authenticated portal API even though it lives under brain/.
  'brain/observability/publication-evidence-readback.mjs',
  // Imported into Netlify's authenticated /api/powerhouse-one-loop-assurance.
  // Without this exact dependency, a protected main merge can leave the live
  // portal displaying stale cause/action codes even while Supabase is current.
  'brain/observability/one-loop-guard-diagnostics.mjs',
  'brain/observability/one-loop-assurance-readback.mjs',
  'brain/observability/agent-collaboration-readback.mjs',
  'brain/observability/failure-coverage-projection.mjs',
  'brain/observability/cycle-evidence-coverage.mjs',
]));

const unique = values => [...new Set((values || []).map(value => String(value).trim()).filter(Boolean))];

// A Netlify-deployed Brain source path can require authenticated tenant proof
// even when the generic delivery lane is 'backend' rather than 'portal'.
export function requiresBrainRuntimeAuthenticatedProof(changedPaths = []) {
  return unique(changedPaths).some(path =>
    path.startsWith('brain/operating-loop/') ||
    path === 'netlify/functions/brain-operating-loop.mjs' ||
    path === 'platform/api/brain-operating-loop-handler.mjs' ||
    path === 'platform/api/portal-authenticated-production-proof-core.mjs' ||
    path === 'netlify/functions/portal-authenticated-production-proof.mjs' ||
    path === 'netlify/functions/portal-ondernemersdata.mjs' ||
    path === 'netlify/functions/_portal-supabase-store.mjs' ||
    path === 'platform/agents/agent-team.mjs' ||
    path === 'brain/observability/publication-evidence-readback.mjs' ||
    path === 'brain/observability/one-loop-guard-diagnostics.mjs' ||
    path === 'brain/observability/one-loop-assurance-readback.mjs' ||
    path === 'brain/observability/agent-collaboration-readback.mjs' ||
    path === 'netlify/functions/powerhouse-one-loop-assurance.mjs' ||
    path === 'netlify/functions/powerhouse-observability.mjs'
  );
}

export function deriveNetlifyDeploymentApplicability({
  changedPaths=[],
  headSha,
  policy,
  forceDeployment=false,
  forceBrowser=false,
  skipDeployment=false,
}={}) {
  const changed=unique(changedPaths);
  const runtimeChangedPaths=changed.filter(path =>
    NETLIFY_BUILD_RUNTIME_EXACT.has(path) || (
      !NETLIFY_GOVERNANCE_EXACT.has(path) &&
      !NETLIFY_GOVERNANCE_PREFIXES.some(prefix => path.startsWith(prefix))
    )
  );

  if(skipDeployment){
    return Object.freeze({
      changedPaths:Object.freeze(changed),
      runtimeChangedPaths:Object.freeze(runtimeChangedPaths),
      deliveryLanes:Object.freeze([]),
      requiredSuites:deriveRequiredTestSuites({lanes:[]}),
      websiteRequired:false,
      portalRequired:false,
      browserRequired:false,
      netlifyRuntimeRequired:false,
      deploymentRequired:false,
      reason:'explicit-no-deploy',
    });
  }

  const plan=runtimeChangedPaths.length
    ? createDeliveryPlan({changedPaths:runtimeChangedPaths,headSha,policy})
    : {lanes:[]};
  const deliveryLanes=plan.lanes.map(lane => lane.id);
  const requiredSuites=deriveRequiredTestSuites({lanes:deliveryLanes});
  const websiteRequired=requiredSuites.website === true;
  const portalRequired=requiredSuites.portal === true;
  const browserRequired=forceBrowser || websiteRequired || portalRequired;
  const netlifyRuntimeRequired=runtimeChangedPaths.some(path =>
    NETLIFY_BUILD_RUNTIME_EXACT.has(path) ||
    NETLIFY_RUNTIME_EXACT.has(path) || NETLIFY_RUNTIME_PREFIXES.some(prefix => path.startsWith(prefix))
  );
  const deploymentRequired=forceDeployment || websiteRequired || portalRequired || netlifyRuntimeRequired;

  return Object.freeze({
    changedPaths:Object.freeze(changed),
    runtimeChangedPaths:Object.freeze(runtimeChangedPaths),
    deliveryLanes:Object.freeze(deliveryLanes),
    requiredSuites,
    websiteRequired,
    portalRequired,
    browserRequired,
    netlifyRuntimeRequired,
    deploymentRequired,
    reason:deploymentRequired?'netlify-impact':'non-netlify-impact',
  });
}

/**
 * Classify production evidence separately from source-level release success.
 * A governance-only change does not require a new Netlify deploy, so differing
 * provider/main SHAs are expected and must not be called a deployment failure.
 * This function never treats an unverified provider response as LIVE.
 */
export function classifyNetlifyDeploymentEvidence({applicability,headSha,providerCommitSha,providerState}={}) {
  if (!applicability || typeof applicability.deploymentRequired !== 'boolean') {
    return Object.freeze({status:'UNKNOWN',reason:'missing-applicability'});
  }
  if (applicability.reason === 'explicit-no-deploy') {
    return Object.freeze({status:'UNKNOWN',reason:'explicit-deployment-skip-requires-independent-proof'});
  }
  if (!applicability.deploymentRequired) {
    return Object.freeze({status:'NOT_REQUIRED',reason:'governance-only-change',productionVerified:false});
  }
  const target=String(headSha||'').trim().toLowerCase();
  const observed=String(providerCommitSha||'').trim().toLowerCase();
  if (!/^[0-9a-f]{40}$/.test(target) || !/^[0-9a-f]{40}$/.test(observed)) {
    return Object.freeze({status:'UNKNOWN',reason:'missing-exact-commit-evidence',productionVerified:false});
  }
  if (providerState !== 'ready' && providerState !== 'current') {
    return Object.freeze({status:'PENDING',reason:'provider-deploy-not-ready',productionVerified:false});
  }
  if (target !== observed) {
    return Object.freeze({status:'PENDING',reason:'production-sha-mismatch',productionVerified:false});
  }
  return Object.freeze({status:'SHA_MATCHED',reason:'provider-sha-match-needs-runtime-readback',productionVerified:false});
}
