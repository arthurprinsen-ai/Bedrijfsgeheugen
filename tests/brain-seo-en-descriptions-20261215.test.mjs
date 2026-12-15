import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const wanted = [
 "Where AI in BI delivers real value, where it costs money without results, and which step to take first. For SMEs with 3 to 250 employees.",
 "AI marketing for SMEs: LinkedIn, reels, Instagram and blogs created, published and tuned on the numbers. Live in two weeks, from € 690 a month.",
 "AanZET 2026 opens on 29 September. How to avoid treating subsidy, vehicle choice, charging and grid capacity as separate decisions.",
 "Bedrijfsgeheugen stops crucial knowledge from disappearing when people leave or the business grows. Spot knowledge loss early and limit it.",
 "Step-by-step plan for SMEs to prepare administration and processes for mobile payment integration: readiness audit, mapping, proof of concept and risks.",
 "Circular Plastics NL: the CPNL grant has a €40 million budget, up to €1.5 million per research project and €7.5 million per showcase project.",
 "The Circular Plastics NL (CPNL) subsidy: €40 million, up to €1.5 million per research project and €7.5 million per showcase project. Deadline 6 October.",
 "Prevent duplicate data entry between CRM, accounting, planning and webshop. Save time, reduce errors and choose which integration to build first.",
 "Transparency obligations apply since 2 August 2026; high-risk rules take effect in December 2027. What SMEs need to put in place now, in plain language.",
 "Step-by-step plan for SMEs: connect mobile payment apps to your bookkeeping automatically, with clear responsibilities, controls and a pilot.",
 "Preserving knowledge in SMEs stops process knowledge, customer agreements and workarounds from leaving with a person. See your risk and what to secure first.",
 "Two-thirds of entrepreneurs face staff shortages (CBS). This step-by-step plan links that signal to concrete decisions: detection, owners and follow-up.",
 "Following up quotes without a CRM? Build follow-up into Microsoft 365 or your current system, with the calculation that proves it and the pitfalls.",
 "Practical guide for SMEs to prepare integrations between accounting and mobile payment apps: step-by-step plan, roles, responsibilities and risks.",
 "Circular Plastics NL (CPNL) closes on 6 October 2026 at 17:00. Up to €7.5 million per showcase project from a €40 million budget. See who qualifies.",
 "Twinfield and mobile payments: step-by-step plan for SMEs with readiness signals, impact analysis, a 30-day pilot and the KPIs to measure.",
 "Secure AI for your bookkeeping: step-by-step plan to connect AI to Exact, Twinfield or AFAS with audit logs, human review and clear owners.",
 "AI assistants and your accounting software: step-by-step plan for entrepreneurs to connect them safely, with a timely pilot and clear controls.",
 "Practical guide for business owners on preparing an integration: risk analysis, data management and a concrete approach, including the Frisse Blik Scan.",
 "Retaining knowledge prevents duplicated work, search time and dependency on individuals. Learn to measure and systematically reduce hidden knowledge costs.",
 "Knowledge retention stops crucial process knowledge from disappearing when someone is ill, leaves or retires. Make knowledge part of everyday work.",
 "Customer agreements in one inbox, the schedule in one head, quotes in an Excel list. Why knowledge leaks away in SMEs, what it costs and how to get a grip.",
 "Two complete work instruction examples for office processes, the eight elements to include and how they differ from a procedure. Ready to use.",
 "DBA Act for self-employed professionals: what active enforcement means, when false self-employment applies and which arrangements to review.",
 "Connect Shopify, WooCommerce or Lightspeed to your accounting: orders, invoices and customer data flow between your webshop, AFAS and Exact.",
 "Connect software for industry and manufacturing. Bring orders, production, inventory, planning, finance and quality together in one portal, tested safely.",
 "Connect software for healthcare and social care. Bring care, planning, HR, finance and management information together in one portal, tested safely."
];

function allValues() {
  const files = [new URL("../config/bg-static-i18n-en.json", import.meta.url), ...readdirSync(new URL("../config/bg-static-i18n-en.d/", import.meta.url)).map(f => new URL("../config/bg-static-i18n-en.d/" + f, import.meta.url))];
  const values = new Set();
  for (const f of files) for (const v of Object.values(JSON.parse(readFileSync(f, "utf8")))) values.add(v);
  return values;
}

test("English meta descriptions of 27 pages fit a search result (70 to 160 characters)", () => {
  const values = allValues();
  assert.equal(wanted.length, 27);
  for (const d of wanted) {
    assert.ok(d.length >= 70 && d.length <= 160, d.length + " " + d);
    assert.ok(values.has(d), "missing in English cache: " + d);
  }
});
