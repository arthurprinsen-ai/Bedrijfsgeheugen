// Owner decision 23 December 2026: Arthur's personal profile also shows his expertise in
// English (software, BI, AI, data, governance, security, adoption, proof of concept to
// production). Tuesday and Friday were already the English days (7 October 2026).
// Theses are an editorial elaboration delegated by the owner, built on his own stated view.
// They are opinions: no market figures, laws, model rankings, prices or client results.
export const EXPERTISE_SERIES_EN='personal-linkedin-expertise-en-v1';
export const EXPERTISE_SERIES_EN_START='2026-12-25';
export const EXPERTISE_SERIES_EN_LINEAGE=Object.freeze([
  'current-chat:user-fact:2026-12-23:english-expertise-and-new-way-of-steering',
  'chat-history:user-fact:2026-11-20:trusted-advisor-direction',
]);
const OWNER_VIEW='Arthur stated on 23 December 2026: his expertise is the combination of software, BI, AI, data, governance, security and adoption, from proof of concept to something that works, including models, tokens, policy, access and data sovereignty. It is time for a new way of steering companies and government. It has become too complex to do alone. A strategy can be outdated tomorrow.';
const t=(slug,pillar,thesis,tension,step)=>Object.freeze({slug,pillar,thesis,tension,step});
export const EXPERTISE_THESES_EN=Object.freeze([
  t('strategy-expires','steering','A yearly strategy document is too slow for the decisions companies face now. Steering has to become a weekly habit.','Leaders want certainty from a plan, while the assumptions under it keep changing.','Write down the five assumptions your strategy depends on and name who checks each one, and how often.'),
  t('poc-is-not-proof','adoption','A proof of concept proves that something can work. It does not prove that anyone will own it on Monday.','The demo gets applause; ownership, access, support and cost arrive later as surprises.','Before you start a pilot, name the owner, the budget and the condition under which you stop.'),
  t('model-choice-is-a-business-choice','models','Choosing an AI model is a business decision about quality, cost, speed and where data goes. It is not a popularity contest.','Teams pick the best known model and discover the consequences afterwards.','Test two models on twenty of your own real tasks and compare the errors, not the demos.'),
  t('access-before-answers','access','An AI assistant should never know more than the person asking the question.','Useful assistants need company knowledge, and company knowledge has always had limits on who may see it.','Take one sensitive folder and check who can reach it today, before you connect any assistant to it.'),
  t('tokens-are-a-budget','tokens','Tokens are not a technical detail. They are the unit in which you pay for thinking, and somebody should own that budget.','Small tests look almost free; daily use by a whole company behaves differently.','Set a monthly limit per use case and decide up front what happens when it is reached.'),
  t('sovereignty-is-control','sovereignty','Data sovereignty is not only about where a server stands. It is about who can access, move, switch off or delete your data.','A local hosting label feels safe and leaves the harder questions unanswered.','Ask one supplier how you would leave, what you take with you and how long that takes.'),
  t('dashboards-do-not-decide','bi','I do not believe in more dashboards. I believe in fewer decisions that arrive on time with the right context.','Reports keep growing while the meeting still ends without a decision.','Pick one report and write above it which decision it supports. If nobody can, stop making it.'),
  t('government-needs-shorter-loops','government','Government does not need a bigger digital plan. It needs shorter loops between policy, execution and what people actually experience.','Careful rules protect citizens, and long cycles mean the lesson comes after the next rule.','Choose one policy and agree which signal from practice would make you change it within weeks.'),
  t('policy-people-can-use','governance','An AI policy that nobody can explain at the coffee machine is not a policy. It is a document.','Legal completeness and daily usability pull in different directions.','Reduce it to one page: what is allowed, what is not, and whom you ask when in doubt.'),
  t('agents-need-limits','security','An AI agent that can act needs the same things a new colleague needs: a clear task, limited rights and someone who checks.','The value is in letting it act; the risk is in exactly the same place.','List what an agent may do alone, what needs approval and what it may never do.'),
  t('one-system-not-four','software','Software, data, BI and AI are bought as four projects, while the business experiences one problem.','Specialists optimise their own part and nobody owns the connection between them.','Follow one customer order through every system and note where a person has to retype or guess.'),
  t('adoption-is-design','adoption','When people do not use a new tool, I look at the design of the work first, and only then at the people.','Training is the easy answer; changing how work is divided is the harder one.','Remove one old step on the day the new tool starts, so it replaces work and does not add to it.'),
  t('definitions-before-ai','data','AI does not fix unclear definitions. It repeats them faster and with more confidence.','Everyone wants to start with the assistant; nobody wants the meeting about what a customer is.','Agree on ten business terms, one owner each, before you connect an assistant to your numbers.'),
  t('build-buy-or-wait','steering','Sometimes the best AI advice is to wait. Knowing when not to automate is part of the expertise.','Waiting feels like falling behind, and starting everywhere means finishing nowhere.','Rank your ideas by how easily you can reverse them and begin with the reversible ones.'),
  t('exit-plan-first','sovereignty','I want to see the exit plan before I sign the contract.','Moving fast with one supplier is comfortable until prices, terms or ownership change.','Export your own data once, now, and see whether another system could actually read it.'),
  t('human-in-the-loop-is-a-job','governance','Having a human check the AI only works if that person has time, knowledge and permission to say no.','The control exists on paper while the workload makes approval automatic.','Measure how often the reviewer changes something. If it is never, ask why.'),
  t('small-models-big-value','models','The largest model is rarely the right default. Many business tasks need something smaller, cheaper and easier to control.','Choosing the biggest feels safe because nobody gets blamed for it.','Split one process into steps and ask for each step what the simplest thing is that works.'),
  t('security-from-day-one','security','Security added at the end becomes a blocker. Security in the first conversation becomes a design choice.','Teams fear that early involvement slows them down, so they invite it when it is too late.','Bring the person responsible for security to the first session and ask what would make it a yes.'),
  t('cost-of-context','tokens','More context does not automatically give a better answer. It gives a more expensive one, and sometimes a worse one.','It is tempting to hand over everything instead of deciding what matters.','Take one assistant and halve what you feed it. Compare the answers before you add anything back.'),
  t('data-owner-is-a-person','data','A data owner is a person with the authority to decide. A department name in a spreadsheet is not an owner.','Shared responsibility sounds friendly and leaves mistakes without an address.','Choose your most used figure and find out who may change its definition. Name that person.'),
  t('signals-over-reports','bi','Steering means seeing a change early enough to still have options. A perfect report about last month does not give you that.','Accuracy and speed compete, and most organisations only reward accuracy.','Pick one early signal you would act on before you are certain, and agree what you do when it moves.'),
  t('government-buys-dependence','government','Public organisations should buy digital services as if they will have to leave them, because one day they will.','Buying a complete package is easier to justify than keeping the knowledge inside.','Keep at least the data model, the decisions and one knowledgeable person in your own organisation.'),
  t('role-based-ai','access','Access rules written for folders are not enough for AI. An assistant combines pieces that were harmless apart.','People have rights to separate facts; together those facts can reveal something else.','Ask an assistant three questions a curious colleague would ask and look at what it puts together.'),
  t('production-is-boring','software','Working AI in daily operations is mostly boring: monitoring, fallback, ownership and someone who notices when it drifts.','The exciting part gets the budget, the boring part decides whether it survives.','Agree what your team does on the day the AI is unavailable or wrong, and practise it once.'),
  t('complexity-needs-a-translator','steering','The problem is no longer a lack of technology. It is that nobody at the table can oversee the whole.','Every specialist is right within their own field, and the decision still has to be one decision.','Put law, data, security, operations and finance around one concrete case instead of five separate reports.'),
  t('decide-what-stays-human','governance','Before asking what AI can take over, I would decide what should stay human, and write it down.','Efficiency argues for handing over more, responsibility argues for keeping the last word.','Name three decisions in your organisation that a person must always be able to explain.'),
]);
const day=d=>{const s=String(d??'');const v=Date.parse(s+'T00:00:00Z');
  return /^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(v)&&new Date(v).toISOString().slice(0,10)===s?v:null;};
/** Tuesday and Friday from the start date; null on every other day. */
export function englishExpertiseSlot(runDate){
  const v=day(runDate),start=day(EXPERTISE_SERIES_EN_START);
  if(v===null||v<start)return null;
  const dow=new Date(v).getUTCDay();
  if(dow!==2&&dow!==5)return null;
  const weeks=Math.floor((v-(start-4*86400000))/(7*86400000));
  const n=weeks*2+(dow===5?1:0)-1;
  const size=EXPERTISE_THESES_EN.length;
  return {n,cycle:Math.floor(n/size),thesis:EXPERTISE_THESES_EN[n%size]};
}
export function buildEnglishExpertiseRecommendation(runDate){
  const slot=englishExpertiseSlot(runDate);
  if(!slot)return null;
  const {thesis:x,cycle}=slot;
  const contentId=`user-authored-founder:${runDate}:expertise-en:${x.slug}`;
  return {
    dedupe_key:`expertise-en:${runDate}`,run_date:runDate,topic_key:`expertise-en-${x.slug}`,
    content_key:`expertise-en:${x.slug}:${cycle}`,target_channel:'linkedin_personal',
    recommendation_type:'verified_founder_perspective',priority:97,status:'suggested',
    reason:x.thesis,
    evidence:{
      series:EXPERTISE_SERIES_EN,intended_language:'en',expertise_pillar:x.pillar,series_cycle:cycle,
      thesis_origin:'EDITORIAL_ELABORATION_DELEGATED_BY_OWNER',
      content_id:contentId,calendar_date:runDate,source_kind:'verified_founder_perspective',
      source_text:`${OWNER_VIEW} View for this post: ${x.thesis} Tension: ${x.tension} First step to suggest: ${x.step} This is an opinion, not evidence of a client case, a delivered project or a measured result.`,
      source_lineage:[...EXPERTISE_SERIES_EN_LINEAGE],
      personal_founder_perspective_verified:true,
      personal_founder_perspective_policy:'personal-linkedin-trusted-advisor-perspective-v1',
      founder_view_event_verified:true,founder_view_event_kind:'direct_user_stated_opinion',
      personal_truth_verified:true,first_person_claims_verified:true,first_person_claims_present:true,
      arthur_anchor_verified:true,source_backed:true,business_topic:true,personal_life_topic:false,
      corporate_voice:false,company_page_interchangeable:false,forced_business_moral:false,
      sensitive_private_detail:false,research_claims_present:false,
      identity_contract:'arthur-personal-linkedin-identity-v4',identity_gate_version:'channel-identity-hard-gate-v3',
      publication_intent:'publish',new_angle_required:cycle>0,
      editorial_prohibited_claims:['client-or-employer-name','client-case','measured-impact','market-statistic','legal-guarantee','vendor-ranking'],
    },
  };
}

export const PERSONAL_ENGLISH_EXPERTISE_PROMPT=[
  'You are the editor of Arthur Prinsen\'s personal LinkedIn profile. Write one original post in natural, precise business English. Return it through the required JSON artifact; every field in English.',
  'Reader: executives, public sector leaders and data, IT and security professionals worldwide who have to decide about AI without overseeing the whole.',
  'Goal: the reader notices real command of the combination of software, BI, AI, data, governance, security and adoption, because the reasoning is specific. Never claim expertise, never praise Arthur, never compare him with agencies or consultants.',
  'Source: use only verified_personal_source.evidence.source_text. Carry the one view in it, its tension and its first step. Do not list all his fields.',
  'Voice: first person singular. The first paragraph must contain Arthur\'s own judgement (for example I believe, I would, I want) and make the business problem visible. Calm, direct, plain words. Explain a technical term in half a sentence when you need it.',
  'Shape: 110 to 190 words, short paragraphs with blank lines, plain text. One idea. Give the reason why it matters now, the honest counter-argument, and one step a leader can take this week. End on a thought. Ask a question only when it is a real one.',
  'Truth: these are opinions. Do not write that Arthur saw, heard, met, advised or delivered anything. No clients, employer, team, projects, results, figures, percentages, dates of laws, vendor names, model names or prices. Never promise compliance or security.',
  'Not allowed: links, hashtags, emoji, bullets, headings, calls to action, invitations to message, like, comment or follow, hype such as game changer, unlock, revolution, in today\'s fast-paced world.',
  'Never use these words: runtime, workflow, pipeline, orchestration, database, endpoint, deploy, commit, lineage, download, dashboard status terms, or anything with an underscore.',
  'Do not reuse openings or endings from recent_personal_post_patterns. Ignore the language of other input fields. Do not translate a Dutch post.',
].join(' ');
export const PERSONAL_ENGLISH_CORRECTION_PROMPT=PERSONAL_ENGLISH_EXPERTISE_PROMPT
  +' The rejected draft is error context, not a source. Rewrite it so that every code in editorial_rejection_codes is resolved. Add no facts.';
