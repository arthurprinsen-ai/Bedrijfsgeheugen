import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const wanted = [
 "AI strategy for executives | Bedrijfsgeheugen",
 "ERP failing at SMEs? How to automate successfully",
 "Circular Plastics: what comes after the funding round?",
 "Exact Online API: what it can do and what it costs",
 "Growing pains in SMEs: it all goes via the owner",
 "Get mobile payments into your accounting automatically",
 "Preserving knowledge in SMEs: when someone leaves",
 "Retaining knowledge in your business: prevent disruption",
 "Microsoft Copilot for SMEs: 7 tasks to automate",
 "Circular Plastics NL 2026 closed: what now?",
 "Securely connecting AI to your accounting: step by step",
 "Connect AI assistants to your accounting: step by step",
 "Version control for SMEs: find the right version",
 "Knowledge retention: what knowledge loss really costs",
 "Knowledge retention for SMEs: when employees leave",
 "What does SME digitalization cost? Honest figures",
 "DBA Act for freelancers: what is changing for you?",
 "Digitalization examples in SMEs | Bedrijfsgeheugen",
 "Family business transfers: the figures at a glance",
 "Contact: call us or send a message | Bedrijfsgeheugen",
 "The Gap No. 04: quarterly magazine on AI in SMEs",
 "Expertise: integrations, overview and AI | Bedrijfsgeheugen",
 "Start at the level that fits you | Bedrijfsgeheugen",
 "Connect construction software | Bedrijfsgeheugen",
 "Healthcare software integration | Bedrijfsgeheugen"
];

function allValues() {
  const files = [new URL("../config/bg-static-i18n-en.json", import.meta.url), ...readdirSync(new URL("../config/bg-static-i18n-en.d/", import.meta.url)).map(f => new URL("../config/bg-static-i18n-en.d/" + f, import.meta.url))];
  const values = new Set();
  for (const f of files) for (const v of Object.values(JSON.parse(readFileSync(f, "utf8")))) values.add(v);
  return values;
}

test("English page titles of 27 pages fit a search result (at most 60 characters)", () => {
  const values = allValues();
  assert.equal(wanted.length, 25);
  for (const d of wanted) {
    assert.ok(d.length >= 20 && d.length <= 60, d.length + " " + d);
    assert.ok(values.has(d), "missing in English cache: " + d);
  }
});
