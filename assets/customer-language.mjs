// Customer-facing presentation vocabulary, shared by the existing build and CMS.
// This does not rename route slugs, API identifiers, CMS keys, or stored data.
export function customerLanguage(value, locale='nl', route='') {
  const en=String(locale).toLowerCase().startsWith('en');
  const s=String(value??'');
  const insight=en?'Business insights':'Bedrijfsinzicht';
  const guide=en?'Decision guidance':'Keuzekompas';
  const assistants=en?'Smart assistants':'Slimme assistenten';
  const integrations=en?'System integrations':'Systeemkoppelingen';
  const radar=en?'Business radar':'Bedrijfsradar';
  const outcome=en?'Results check':'Resultaatcheck';
  const comparison=/\/(?:company-brain|bedrijfsgeheugen)(?:\/|$)/i.test(route);
  const knowledge=comparison?(en?'Knowledge platform':'Kennisplatform'):insight;
  const plans=en?'Bedrijfsgeheugen plans':'Bedrijfsgeheugen abonnementen';
  const rules=[
    [/\bbedrijfsgeheugen\s*[/·]\s*powerhouse\b/gi,'Bedrijfsgeheugen'],
    [/\bpowerhouse[ \u00a0]+(?:saas|prijzen|pricing)\b/gi,plans],
    [/\bpowerhouse\s*·\s*dagelijkse learning\b/gi,'Bedrijfsgeheugen · Dagelijks inzicht'],
    [/\bpowerhouse dagelijkse learning\b/gi,'Dagelijks inzicht van Bedrijfsgeheugen'],
    [/\b(?:powerhouse[ \u00a0]+)?intelligence\s*,\s*(?:powerhouse\s+)?agents\s+(?:en|and|&)\s+(?:powerhouse\s+)?connect\b/gi,`${guide}, ${assistants}${en?' and ':' en '}${integrations}`],
    [/\bpowerhouse[ \u00a0]+intelligence\b/gi,guide],
    [/\bpowerhouse[ \u00a0]+agents\b/gi,assistants],
    [/\bpowerhouse[ \u00a0]+connect\b/gi,integrations],
    [/\b(?:one[ \u00a0]+brain|ai[ \u00a0]+brain)\b/gi,insight],
    [/\bcompany[ \u00a0]+brain\b/gi,match=>comparison&&match===match.toLowerCase()?knowledge.toLowerCase():knowledge],
    [/\bheartbeat\b/gi, /\b(?:resultaat|effect|opvolg\w*|outcome|follow.up|result)\b/i.test(s)?outcome:radar],
    [/\bbrein\b/gi,insight],
    [/\bpowerhouse\b/gi,'Bedrijfsgeheugen'],
  ];
  // Preserve literal URLs when the text itself displays them as a reference.
  return s.split(/(https?:\/\/[^\s<>"']+)/gi).map((part,i)=>i%2?part:rules.reduce((text,[pattern,replacement])=>text.replace(pattern,replacement),part)).join('');
}
export function isCustomerMeta(name) {
  return /^(?:description|keywords|author|application-name|apple-mobile-web-app-title|og:(?:title|description|site_name)|twitter:(?:title|description)|article:tag)$/i.test(String(name??''));
}
export function isCustomerAttribute(name,tag='') {
  return /^(?:title|alt|aria-label|aria-description|placeholder|aria-valuetext)$/i.test(name);
}
