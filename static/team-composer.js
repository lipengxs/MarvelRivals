import { analyzeLineup, examples, heroSlug, roles } from './team-composer-rules.mjs';

const $ = id => document.getElementById(id);
const registry = (window.officialHeroesData || []).slice().sort((a, b) => a.name.localeCompare(b.name));
const chosen = new Set();
const cards = [];
const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};
function message(text) { $('selection-message').textContent = text; }
function resetResult() {
  $('composer-output').replaceChildren(element('h2', 'Your coverage review'), element('p', 'Choose your heroes, then review the lineup. Changing a selection clears the previous result.'));
}
function filterCards() {
  const query = $('hero-search').value.trim().toLowerCase();
  const filter = $('role-filter').value;
  for (const { hero, label } of cards) label.hidden = !hero.name.toLowerCase().includes(query) || (filter !== 'all' && hero.careerIconName.trim() !== filter);
  const visible = cards.filter(card => !card.label.hidden).length;
  $('filter-count').textContent = `${visible} ${visible === 1 ? "hero" : "heroes"} shown. Filtering keeps your selected heroes.`;
}
function updateSelection() {
  $('selection-count').textContent = `${chosen.size} / 6 heroes selected`;
  for (const { hero, input } of cards) {
    input.checked = chosen.has(hero.name);
    input.disabled = chosen.size === 6 && !input.checked;
  }
  const chips = [];
  for (const name of chosen) {
    const chip = element('button', `${name} ×`, 'hero-chip');
    chip.type = 'button'; chip.setAttribute('aria-label', `Remove ${name}`);
    chip.addEventListener('click', () => {
      chosen.delete(name); updateSelection(); resetResult(); message(`${name} removed.`);
      ($('selected-heroes').querySelector('button') || $('hero-search')).focus();
    });
    chips.push(chip);
  }
  $('selected-heroes').replaceChildren(...chips);
  $('clear-lineup').disabled = chosen.size === 0;
}
function renderResult() {
  let result;
  try { result = analyzeLineup(registry, [...chosen]); }
  catch (error) { message(error.message); $('selection-message').focus(); return; }
  const output = $('composer-output');
  const heading = element('h2', result.openSlots ? `Partial lineup · ${result.openSlots} open ${result.openSlots === 1 ? 'slot' : 'slots'}` : 'Six heroes. One shared plan.');
  const intro = element('p', 'This checks the role categories in the dated roster snapshot. Two heroes of the same role contribute the same labels here; abilities, skill, Team-Up availability and match results are not calculated.');
  const grid = element('div', undefined, 'coverage-grid');
  for (const [key, role] of Object.entries(roles)) {
    const card = element('section', undefined, 'coverage-card');
    card.append(element('h3', `${role.name} × ${result.counts[key]}`), element('p', role.jobs.join(' + ')), element('p', result.counts[key] ? role.question : `No ${role.name} selected. Check how your team will cover these jobs.`, result.counts[key] ? 'small' : 'gap'));
    grid.append(card);
  }
  const missing = element('p', result.missingJobs.length ? `Jobs to discuss: ${result.missingJobs.join(', ')}.${result.openSlots ? ' Your open slots can be used to discuss these gaps.' : ' Consider whether a role change would help, then test it in play.'}` : 'Every role category is represented. This does not establish sufficient healing, damage, survivability, synergy or an optimal lineup.', 'callout');
  const list = element('ul', undefined, 'hero-guide-links');
  for (const hero of result.heroes) {
    const item = element('li'); const link = element('a', `${hero.name} guide ↗`);
    link.href = `/heroes/${heroSlug(hero.name)}/`; link.dataset.analyticsEvent = 'team_composer_guide_click'; item.append(link); list.append(item);
  }
  output.replaceChildren(heading, intro, grid, missing, element('h3', 'Before locking in'), element('p', 'Name your entry route, first pressure target and retreat signal. Check the current official roster and Team-Up state in-game. Try the plan for a fight, then change one observed weakness.'), element('h3', 'Read your selected hero guides'), list);
  message('Coverage review ready.'); output.focus();
  window.marvelDecisionTrack?.('team_composer_submit', { selected_hero_count: chosen.size, missing_role_count: result.missingRoles.length, source_page: location.pathname });
}

if (!registry.length) {
  message('The roster could not load. Reload, or use the static role guide below.');
  $('review-lineup').disabled = true;
} else {
  for (const hero of registry) {
    const label = element('label', undefined, 'hero-choice');
    const input = document.createElement('input'); input.type = 'checkbox'; input.name = 'hero'; input.value = hero.name;
    const text = element('span'); text.append(element('b', hero.name), element('small', roles[hero.careerIconName.trim()].name));
    label.append(input, text); $('hero-choices').append(label); cards.push({ hero, label, input });
    input.addEventListener('change', () => {
      if (input.checked && chosen.size >= 6) { input.checked = false; message('Six heroes selected. Remove one before choosing another.'); return; }
      if (input.checked) chosen.add(hero.name); else chosen.delete(hero.name);
      updateSelection(); resetResult(); $('example-note').textContent = '';
      message(chosen.size === 6 ? 'Six heroes selected. Remove one to change a pick.' : `${hero.name} ${input.checked ? 'selected' : 'removed'}.`);
    });
  }
  for (const example of examples) {
    const button = element('button', example.label, 'example-button'); button.type = 'button';
    button.addEventListener('click', () => {
      chosen.clear(); example.names.forEach(name => chosen.add(name));
      $('hero-search').value = ''; $('role-filter').value = 'all'; filterCards(); updateSelection(); resetResult();
      $('example-note').textContent = example.note; message('Example loaded. Review it below, or remove a hero to adjust it.');
    });
    $('lineup-examples').append(button);
  }
  $('hero-search').addEventListener('input', filterCards);
  $('role-filter').addEventListener('change', filterCards);
  $('clear-lineup').addEventListener('click', () => {
    chosen.clear(); updateSelection(); resetResult(); $('example-note').textContent = ''; message('Lineup cleared.'); $('hero-search').focus();
  });
  $('composer-form').addEventListener('submit', event => { event.preventDefault(); renderResult(); });
  filterCards(); updateSelection();
}
