const structures = {
  linkedin_personal: [
    ['keuze', 'Open met de brongebonden keuze, leg de afweging uit en sluit af met de gedachte die blijft hangen.'],
    ['moment', 'Begin bij één concreet bronmoment, beschrijf wat opviel en geef het inzicht zonder een ervaring toe te voegen.'],
    ['inzicht', 'Geef het belangrijkste inzicht eerst en werk het uit met één detail uit de bron.'],
    ['dilemma', 'Laat één echte afweging zien via twee opties uit de bron. Rond af met de overweging die de doorslag geeft als die is vastgesteld.']
  ],
  linkedin_company: [
    ['situatie', 'Open met een herkenbare situatie en maak de consequentie en een haalbare vervolgstap concreet.'],
    ['praktische_stap', 'Open met een concreet probleem en werk één praktische handeling uit die de lezer meteen kan toepassen.'],
    ['beslisvraag', 'Open met een zakelijke keuze waar de lezer tegenaan loopt. Geef één bruikbaar criterium voor de beslissing.'],
    ['vroeg_signaal', 'Open met een concreet vroeg signaal en laat zien wat de lezer daaraan kan herkennen en beoordelen.']
  ]
};

export function linkedinDailyTextStructure({channel, runDate, experimentOwner} = {}) {
  const options = Object.hasOwn(structures, channel) ? structures[channel] : null;
  if (!options || typeof runDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(runDate)) return null;
  if (channel === 'linkedin_company' && experimentOwner !== 'NO_NEW_EXPERIMENT') return null;

  const day = Date.parse(runDate + 'T00:00:00Z');
  if (!Number.isFinite(day) || new Date(day).toISOString().slice(0, 10) !== runDate) return null;
  const offset = ((day / 86400000) % options.length + options.length) % options.length;
  const [key, instruction] = options[offset];
  return {key, instruction};
}

const postTypes = {
  keuze: 'geverifieerde ontwerpkeuze',
  moment: 'brongebonden moment of reflectie',
  inzicht: 'praktische kennisdeling',
  dilemma: 'onderbouwd dilemma',
  situatie: 'herkenbare bedrijfssituatie',
  praktische_stap: 'praktische tip',
  beslisvraag: 'keuzehulp voor een ondernemer',
  vroeg_signaal: 'brongebonden vroeg signaal'
};

export function linkedinTextEditorialBrief(channel, structure) {
  if (!Object.hasOwn(structures, channel)) return null;
  const personal = channel === 'linkedin_personal';
  return {
    content_type: structure ? postTypes[structure.key] : 'bestaande teksttest',
    delivery_format: 'tekstpost',
    visual_layout: 'Zet de kern in de eerste twee regels. Gebruik korte alinea’s met witruimte en één hoofdgedachte.',
    text_outline: structure?.instruction || null,
    reader_takeaway: personal
      ? 'Geef één eigen inzicht dat binnen de bron blijft. Een inhoudelijke vraag is optioneel.'
      : 'Geef de ondernemer één bruikbare vervolgstap en respecteer het bestaande linkbeleid.',
    measurement: personal
      ? ['impressies', 'reacties', 'inhoudelijke commentaren']
      : ['impressies', 'reacties', 'inhoudelijke commentaren', 'herleidbaar websitebezoek']
  };
}
