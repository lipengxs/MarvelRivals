import { analytics } from './release-pages.mjs';

export const planningPages = [
  'season/index.html', 'season/data-sources.html', 'team-composer.html',
  'guides/team-composition.html', 'guides/hero-role-guide.html',
  'guides/ranked-team-comps.html', 'guides/marvel-rivals-map-guide.html',
  'guides/thebes-map-guide.html', 'patches/20260723-patch-notes.html',
  'patches/official-source-review-2026-07.html'
];
export const planningAssets = [
  'static/decision-guide.css', 'static/team-composer.js',
  'static/team-composer-rules.mjs', 'static/heroes-official-data.js'
];
export const planningRoute = file => file.endsWith('/index.html') ? '/' + file.slice(0, -10) : '/' + file.replace(/\.html$/, '');

// Add reviewed entry points; preserve the rest of the captured public HTML.
export function patchPlanningLinks(html) {
  if (!html.includes('class="planning-links"')) {
    const block = '<section class="planning-links" aria-labelledby="planning-heading"><h2 id="planning-heading">Turn six picks into a shared plan.</h2><p>Check role coverage, assign the first entry, and agree on a reset before your next match.</p><nav aria-label="Team planning"><a href="/team-composer" data-analytics-event="team_composer_entry">Check a lineup →</a><a href="/guides/team-composition" data-analytics-event="planning_guide_click">Build a team plan →</a><a href="/season/" data-analytics-event="planning_guide_click">Explore planning guides →</a></nav></section>';
    html = html.replace('</main>', block + '</main>');
  }
  if (!html.includes('href="/static/decision-guide.css"')) html = html.replace('</head>', '<link rel="stylesheet" href="/static/decision-guide.css"></head>');
  return analytics(html);
}
