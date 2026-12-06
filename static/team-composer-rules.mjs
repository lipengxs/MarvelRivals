// Editorial role coverage only. No ability, Team-Up, or performance model.
export const roles = {
  VANGUARD: { name: 'Vanguard', jobs: ['frontline space', 'objective presence'], question: 'Who enters first, and where can the team fall back?' },
  DUELIST: { name: 'Duelist', jobs: ['pressure', 'finishing'], question: 'Which angle or target will the team pressure together?' },
  STRATEGIST: { name: 'Strategist', jobs: ['protection', 'reset support'], question: 'Who needs protection, and can support keep sight of them?' }
};

export function heroSlug(name) {
  return String(name).replace(/&/g, ' and ').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export const examples = [
  { id: 'balanced', label: '2 / 2 / 2 · shared coverage', names: ['Doctor Strange', 'Magneto', 'The Punisher', 'Hela', 'Luna Snow', 'Rocket Raccoon'], note: 'Two of each role gives you a starting conversation. Decide who takes the first entry and who protects the retreat; role balance alone cannot answer that.' },
  { id: 'single-frontline', label: '1 / 3 / 2 · one frontline', names: ['Doctor Strange', 'The Punisher', 'Hela', 'Spider-Man', 'Luna Snow', 'Rocket Raccoon'], note: 'One Vanguard has fewer same-role substitutes for the opening. Check who follows that entry and whether a separate pressure angle leaves support exposed.' },
  { id: 'missing-support', label: '2 / 4 / 0 · find the gap', names: ['Doctor Strange', 'Magneto', 'The Punisher', 'Hela', 'Spider-Man', 'Iron Man'], note: 'This example omits Strategists. The coverage check should flag protection and reset support, rather than claim that a specific hero swap guarantees a win.' }
];

export function analyzeLineup(registry, names) {
  if (!Array.isArray(names) || names.length < 1 || names.length > 6) throw new Error('Choose between one and six heroes.');
  if (new Set(names).size !== names.length) throw new Error('Choose each hero only once.');
  const heroes = names.map(name => {
    const hero = registry.find(item => item.name === name);
    if (!hero) throw new Error('A selected hero is not in this roster snapshot.');
    if (!roles[String(hero.careerIconName).trim().toUpperCase()]) throw new Error('A selected hero has no recognised role in this roster snapshot.');
    return hero;
  });
  const counts = Object.fromEntries(Object.keys(roles).map(role => [role, 0]));
  for (const hero of heroes) counts[hero.careerIconName.trim().toUpperCase()]++;
  const missingRoles = Object.keys(roles).filter(role => counts[role] === 0);
  return {
    heroes, counts, openSlots: 6 - heroes.length, missingRoles,
    coveredJobs: Object.keys(roles).filter(role => counts[role]).flatMap(role => roles[role].jobs),
    missingJobs: missingRoles.flatMap(role => roles[role].jobs)
  };
}
