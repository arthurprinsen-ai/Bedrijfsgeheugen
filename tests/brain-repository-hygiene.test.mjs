import test from "node:test";
import assert from "node:assert/strict";
import {
  candidateFamily,
  filesAreDiscardable,
  isControlledWriterBranch,
  mayDeleteOrphanBranch
} from "../scripts/brain/repository-hygiene.mjs";

const policy = {
  candidate_families: [
    {
      id: "paginacontrole",
      title_prefix: "Paginacontrole candidate ",
      branch_prefix: "writer/paginacontrole/",
      auto_close_when_superseded: true,
      discardable_files: ["seo-status.json"]
    }
  ],
  orphan_branch_cleanup_prefixes: ["writer/paginacontrole/", "writer/seo-controle/"],
  protected_prefixes: ["main", "archive/", "backup/"]
};

test("classifies generated candidate family", () => {
  assert.equal(candidateFamily({ title: "Paginacontrole candidate 123" }, policy)?.id, "paginacontrole");
});

test("only exact discardable file set is auto-close eligible", () => {
  const family = policy.candidate_families[0];
  assert.equal(filesAreDiscardable([{ filename: "seo-status.json" }], family), true);
  assert.equal(filesAreDiscardable([{ filename: "netlify.toml" }], family), false);
  assert.equal(filesAreDiscardable([{ filename: "seo-status.json" }, { filename: "netlify.toml" }], family), false);
});

test("recognizes only controlled writer prefixes", () => {
  assert.equal(isControlledWriterBranch("writer/paginacontrole/abc", policy), true);
  assert.equal(isControlledWriterBranch("brain/important-unique-work", policy), false);
});

test("deletes orphan writer branch only when it has no unique commits", () => {
  assert.equal(mayDeleteOrphanBranch({
    branch: "writer/paginacontrole/abc",
    openHeads: new Set(),
    aheadBy: 0,
    policy
  }), true);
  assert.equal(mayDeleteOrphanBranch({
    branch: "writer/paginacontrole/abc",
    openHeads: new Set(),
    aheadBy: 1,
    policy
  }), false);
  assert.equal(mayDeleteOrphanBranch({
    branch: "writer/paginacontrole/abc",
    openHeads: new Set(["writer/paginacontrole/abc"]),
    aheadBy: 0,
    policy
  }), false);
});

// Regression 2026-12-27: a run that closed a superseded candidate deleted its branch, then
// compared that same (already deleted) branch from the stale branch list, got a 404 and failed
// before it wrote a report. Three of three runs with closing work failed this way.
import { buildPlan, isNotFound } from "../scripts/brain/repository-hygiene.mjs";

function fakeGithub({ prs, branches, filesByPr, missing = new Set() }) {
  const calls = [];
  const json = (status, body) => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body)
  });
  globalThis.fetch = async (url, init = {}) => {
    const path = String(url).replace("https://api.github.com", "");
    const method = init.method ?? "GET";
    calls.push(`${method} ${path}`);
    const page = new URL(String(url)).searchParams.get("page");
    if (/\/pulls\?state=open/.test(path)) return json(200, page === "1" ? prs : []);
    if (/\/branches\?/.test(path)) return json(200, page === "1" ? branches : []);
    const files = path.match(/\/pulls\/(\d+)\/files/);
    if (files) return json(200, page === "1" ? filesByPr[files[1]] : []);
    if (method === "PATCH") return json(200, {});
    if (method === "DELETE") return { ok: true, status: 204, json: async () => null, text: async () => "" };
    const cmp = decodeURIComponent(path.split("...")[1]?.split("?")[0] ?? "");
    if (/\/compare\//.test(path)) {
      return missing.has(cmp) ? json(404, { message: "Not Found" }) : json(200, { ahead_by: 0, behind_by: 3 });
    }
    return json(500, {});
  };
  return calls;
}

test("a branch deleted in this run is not compared again and the run completes", async () => {
  process.env.GITHUB_TOKEN = "test-token";
  const prs = [
    { number: 12, title: "Paginacontrole candidate 2", head: { ref: "writer/paginacontrole/new" }, user: { login: "github-actions[bot]" } },
    { number: 11, title: "Paginacontrole candidate 1", head: { ref: "writer/paginacontrole/old" }, user: { login: "github-actions[bot]" } }
  ];
  const branches = [{ name: "writer/paginacontrole/new" }, { name: "writer/paginacontrole/old" }];
  const filesByPr = { 11: [{ filename: "seo-status.json" }], 12: [{ filename: "seo-status.json" }] };
  // the deleted branch answers 404, as on GitHub
  const calls = fakeGithub({ prs, branches, filesByPr, missing: new Set(["writer/paginacontrole/old"]) });
  const report = await buildPlan({ repo: "o/r", policy: { ...policy, default_branch: "main", version: "t" }, apply: true });
  assert.equal(report.totals.superseded_candidates, 1);
  assert.equal(report.closed_candidates[0].branch_deleted, true);
  assert.equal(calls.filter(c => c.includes("/compare/") && c.includes("old")).length, 0);
  assert.equal(report.totals.branch_evaluations, 0);
});

test("a branch removed by someone else after the list was read is recorded, not fatal", async () => {
  process.env.GITHUB_TOKEN = "test-token";
  const branches = [{ name: "writer/paginacontrole/gone" }, { name: "writer/paginacontrole/orphan" }];
  fakeGithub({ prs: [], branches, filesByPr: {}, missing: new Set(["writer/paginacontrole/gone"]) });
  const report = await buildPlan({ repo: "o/r", policy: { ...policy, default_branch: "main", version: "t" }, apply: false });
  assert.deepEqual(report.branches_already_gone.map(b => b.branch), ["writer/paginacontrole/gone"]);
  assert.equal(report.removable_orphan_writer_branches.length, 1);
});

test("only a 404 counts as already gone; other errors still fail the run", async () => {
  assert.equal(isNotFound({ status: 404 }), true);
  assert.equal(isNotFound({ status: 403 }), false);
  assert.equal(isNotFound(new Error("boom")), false);
});
