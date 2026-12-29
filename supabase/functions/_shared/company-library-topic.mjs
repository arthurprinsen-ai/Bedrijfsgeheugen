// Eleven external ledger topics cannot fill a daily page that never repeats a topic within
// 21 days. When all are told, the company page uses our own library of entrepreneur problems.
// A library problem is a general friction, never proof of a source, number or customer result.
import {MIRA_CASES} from './mira-entrepreneur-caption.mjs';

// Same story as an external ledger topic, so it would return through a second door.
const LEDGER_TWINS = new Set(['PH-P001','PH-P002','PH-P003','PH-P005','PH-P006','PH-P007','PH-P008','PH-P010','PH-P012','PH-P013','PH-P025','PH-P027']);
// Illness, personnel files, team conflict and safety ask for care, not for a daily tip.
const NOT_FOR_A_DAILY_TIP = new Set(['PH-P031','PH-P032','PH-P038','PH-P039','PH-P040']);
export const COMPANY_LIBRARY_TOPICS = Object.freeze(MIRA_CASES.filter((x) => !LEDGER_TWINS.has(x.id) && !NOT_FOR_A_DAILY_TIP.has(x.id)));

export function companyLibraryAnchor(runDate,told={}) {
  const used = new Set([...(told.refused||[]),...(told.posted||[])].map((x) => String(x).toLowerCase()));
  const open = COMPANY_LIBRARY_TOPICS.filter((x) => !used.has(x.id.toLowerCase()));
  const day = Math.floor(Date.parse(runDate + 'T00:00:00Z') / 86400000);
  if (!open.length || !Number.isFinite(day)) return null;
  const problem = open[day % open.length];
  return {signal_id:problem.id,topic_key:problem.id.toLowerCase(),topic_name:problem.name,source_url:null,source_published_at:null,
    source_type:'own_problem_library',problem_summary:`${problem.description} Herkenbaar aan: ${problem.signal}. Mogelijke eerste stap: ${problem.action}. Te volgen aan: ${problem.metric}.`,
    evidence_role:'OWN_PROBLEM_LIBRARY_NO_EXTERNAL_PROOF',proof_of_arthur_experience:false,representative_statistic:false};
}
export function companyLibraryBrief(anchor) {
  return `Schrijf één bedrijfspost over het ondernemersprobleem '${anchor.topic_name}'. ${anchor.problem_summary} `
    + 'Dit komt uit onze eigen probleembibliotheek en niet uit een externe bron: noem geen bron, onderzoek, cijfer of klantvoorbeeld. '
    + 'Vertaal alles naar gewone ondernemerstaal zonder Engelse vaktermen, met één herkenbare situatie, het gevolg en één haalbare eerste stap. ';
}
