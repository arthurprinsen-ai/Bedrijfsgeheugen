# Review-only activation preflight V2

Obligation: delivery|recovery|provider-activation-preflight|20261130-v2; related P0 #4198. Existing PRs #6237, #6242 and #6230 remain untouched; no extra PR is opened while native protection is unavailable.

The preflight directly validates canonical ruleset bytes and digest and binds the read-only receipt to the exact main SHA, repository, GitHub App and installation. No caller assertion confers authority. All outcomes permanently return activationAuthorized:false, mutationAuthority:false and providerEnforced:false. Sixteen isolated mocked tests passed (Composio log_kD4oJwQcDAQk). The receipt itself is not authenticated by this pure helper; independent provider readback remains mandatory. No ruleset, grant, ref or production writes claimed. The provider entitlement issue must be resolved before protected review and runtime integration.
