# Team-planning content completion

Approved scope: the user asked to complete the reviewed recommendation on 2026-12-06. Preserve the current public site, Tracker and Last Slot. Supplement useful local team-planning features without publishing the entire old checkout or unrelated promotions.

## Pages and truthful freshness

Publish `/season/`, `/season/data-sources`, `/team-composer`, `/guides/team-composition`, `/guides/hero-role-guide`, `/guides/ranked-team-comps`, `/guides/marvel-rivals-map-guide`, `/guides/thebes-map-guide`, `/patches/20260723-patch-notes`, and `/patches/official-source-review-2026-07` with complete dependencies. Retain the July patch as a dated historical record, including its official source. Thebes launch details are historical. Neither is labelled the latest live version. The planning hub must provide useful routes into tools and guides and distinguish the December editorial update from the July roster/source snapshot. Do not invent new patch, rank, performance or Team-Up facts.

## Composer

Keep the existing 51-hero registry unchanged and explicitly show its recorded review date. Add accessible checkbox hero cards with search, role filtering, a visible six-slot limit, selected chips, clear, and named example lineups. Hidden selected cards must remain selected. No login, persistence, backend, images, or framework is necessary. A pure module normalizes hero slugs (including Cloak & Dagger) and evaluates role counts and missing coverage, validating 1–6 unique, known heroes. The tool is an editorial role-coverage check, not a hero-specific synergy calculator. Partial lineups identify open slots; complete lineups identify missing roles and concrete questions to check in play. A full set of roles is not a claim of optimal strength. Only successful reviews emit a submit event. Add `<noscript>` guidance linking the static role guide.

## Content and navigation

Add concrete role-pattern examples and entry/hold/reset planning scenarios to the static ranked, map and team guides. Add a selected-strategy link from Last Slot after the primary game task, without changing game rules or results. Add task links on the public home and guide index; use a shared compact navigation for this new cluster. All principal content is static HTML; one H1, canonical, useful description, visible breadcrumbs, and accurate WebPage/Article + BreadcrumbList schema. Use the existing analytics bootstrap exactly once on each supplemented page. Do not import old promotion/footer dependencies or unrelated blog/related-games pages.

## Packaging and preservation

Make the existing scoped overlay release builder support an explicit `--planning` addition. Default Tracker/game release remains scoped. Build a new complete direct-upload artifact from the already captured public baseline, approved Tracker/game output, and reviewed planning additions. Preserve all 61 captured sitemap pages plus the verified public `heroes.html` and `sw.js`. Preserve lossless WebP transformations and old PNG redirects. All new page and resource links resolve; every old sitemap URL remains. The new ZIP has `index.html` at its root, excludes Git/dev files and nested ZIPs, passes CRC, and remains below 25 MiB. Keep the previous download ZIP intact and issue a new clearly named ZIP. Source changes go to main under the user's existing push authorization; no production deployment.

## Validation

Use Node tests for role coverage, limits/duplicates/unknown heroes, all 51 hero destinations, missing/full role patterns, and no mutation of registry inputs. Browser checks cover checkbox selection, filters retaining selection, examples, clear, submit/errors, analytics counts, keyboard focus, and 360/390/768/1280 layouts. Validate all new static routes and linked assets through the preview server, sitemap preservation, manifests and archive integrity. Run the existing Last Slot tests and puzzle replay to guard the retained experience. Do not claim human playtesting or production release.
