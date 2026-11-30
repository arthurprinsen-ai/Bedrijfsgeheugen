import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const workflowPath = new URL('../.github/workflows/unified-brain-delivery.yml', import.meta.url);

test('production handoff fails closed when live main protection is not verified', async () => {
  const yaml = await readFile(workflowPath, 'utf8');

  assert.match(yaml, /Certify live main protection before production handoff/);
  const inventory = yaml.split('# BEGIN PROTECTED_PROVIDER_INVENTORY_READ')[1]?.split('# END PROTECTED_PROVIDER_INVENTORY_READ')[0];
  if (inventory) {
    assert.match(inventory, /gh api "repos\/\$\{GITHUB_REPOSITORY\}\/\$\{endpoint\}"/);
    assert.match(inventory, /read_promotion_inventory branches\/main \.artifacts\/main-branch-promotion\.json/);
    assert.match(inventory, /read_promotion_inventory rulesets \.artifacts\/main-rulesets-promotion\.json/);
    assert.match(inventory, /return 78/);
    assert.match(inventory, /mainProtectionReady:false/);
    assert.doesNotMatch(inventory, /printf ['"]\[\]/);
  } else {
    assert.match(yaml, /repos\/\$\{GITHUB_REPOSITORY\}\/branches\/main/);
    assert.match(yaml, /repos\/\$\{GITHUB_REPOSITORY\}\/rulesets/);
  }
  assert.match(yaml, /main-protection-certification\.mjs/);
  assert.match(yaml, /MAIN_PROTECTION_BLOCKED/);
  assert.match(yaml, /main-protection-promotion-block/);

  const protectionGate = yaml.indexOf('Certify live main protection before production handoff');
  const bg169Handoff = yaml.indexOf('BG169 GitHub-native production transport');
  assert.ok(protectionGate >= 0 && bg169Handoff >= 0 && protectionGate < bg169Handoff,
    'live main protection must be verified before BG169 transport');
});

test('verification-only delivery remains non-promoting and does not require protected main', async () => {
  const yaml = await readFile(workflowPath, 'utf8');
  assert.match(yaml, /Record verification-only non-promotion evidence/);
  assert.match(yaml, /inputs\.verification_only == true/);
  assert.match(yaml, /inputs\.verification_only != true/);
});

// Execute the actual inventory block with controlled provider responses. No live credentials.
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

test('native inventory transport distinguishes successful reads from denied rulesets and fails closed', async () => {
  const yaml = await readFile(workflowPath, 'utf8');
  const match = yaml.match(/          # BEGIN PROTECTED_PROVIDER_INVENTORY_READ\n([\s\S]*?)          # END PROTECTED_PROVIDER_INVENTORY_READ/);
  assert.ok(match, 'protected inventory helper required');
  const block = match[1].split('\n').map(line => line.startsWith('          ') ? line.slice(10) : line).join('\n');
  const tmp = mkdtempSync(join(tmpdir(), 'promotion-inventory-'));
  try {
    const cwd = join(tmp, 'repo'); mkdirSync(cwd); mkdirSync(join(cwd, 'tools/delivery'), {recursive:true});
    const helper = 'tools/delivery/github-admission-rate-limit.mjs';
    writeFileSync(join(cwd, helper), readFileSync(new URL('../' + helper, import.meta.url)));
    const env = {...process.env, GIT_AUTHOR_NAME:'CI Fixture', GIT_AUTHOR_EMAIL:'ci@example.invalid', GIT_COMMITTER_NAME:'CI Fixture', GIT_COMMITTER_EMAIL:'ci@example.invalid', RUNNER_TEMP:tmp, GITHUB_REPOSITORY:'fixture/repo', GITHUB_RUN_ID:'123'};
    const git = (...args) => execFileSync('git', args, {cwd,env,encoding:'utf8'}).trim();
    git('init','-q'); git('add','.'); git('commit','-qm','trusted classifier');
    env.GITHUB_WORKFLOW_SHA = git('rev-parse','HEAD');
    // Candidate content must not supply the trusted provider classification.
    writeFileSync(join(cwd,helper), 'throw new Error("untrusted candidate classifier");');
    const mock = `set -euo pipefail\nmkdir -p .artifacts\ngh() {\n  case "$2" in\n    repos/fixture/repo/branches/main) printf '{"name":"main","protected":true}\\n';;\n    repos/fixture/repo/rulesets) if [ "$DENY" = 1 ]; then printf 'gh: Resource not accessible by integration (HTTP 403)\\n' >&2; return 1; else printf '[]\\n'; fi;;\n    *) return 99;;\n  esac\n}\n`;
    for (const deny of ['0','1']) {
      rmSync(join(cwd,'.artifacts'),{recursive:true,force:true});
      const result = spawnSync('bash',['-c',mock+block+'\nprintf "HANDOFF_REACHED\\n"\n'],{cwd,env:{...env,DENY:deny},encoding:'utf8'});
      const evidence = join(cwd,'.artifacts/main-protection-promotion-block.json');
      if (deny === '0') {
        assert.equal(result.status,0,result.stderr); assert.match(result.stdout,/HANDOFF_REACHED/); assert.equal(existsSync(evidence),false);
        assert.deepEqual(JSON.parse(readFileSync(join(cwd,'.artifacts/main-rulesets-promotion.json'),'utf8')),[]);
      } else {
        assert.equal(result.status,78,result.stderr); assert.doesNotMatch(result.stdout,/HANDOFF_REACHED/);
        assert.equal(existsSync(join(cwd,'.artifacts/main-rulesets-promotion.json')),false);
        const proof=JSON.parse(readFileSync(evidence,'utf8')); assert.equal(proof.mainProtectionReady,false); assert.equal(proof.truth_status,'BLOCKED'); assert.equal(proof.endpoint,'rulesets'); assert.equal(proof.retry_immediately,false);
        assert.deepEqual(proof.blockers,['CONTROL_PLANE_ADMISSION_ERROR']);
      }
    }
  } finally {rmSync(tmp,{recursive:true,force:true});}
});
