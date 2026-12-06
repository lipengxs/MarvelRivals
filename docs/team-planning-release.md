# Team-planning release — December 6, 2026

## Included scope

The reviewed addition consists of the ten pages listed in `scripts/planning-pages.mjs`, their four explicit assets, task links on the public home and guide index, and a planning link after Last Slot's rules. The old source checkout is not used as a complete production baseline. Existing public pages, the public `heroes.html` alias and `sw.js`, Tracker and Last Slot remain in the complete package.

Team Composer uses accessible hero checkboxes, search/role filters, six-slot validation and three named role-pattern examples. All 51 generated hero links are checked, including Cloak & Dagger. Role counts map to editorial team jobs; there is no hero-specific ability, synergy or performance model. Only a successful explicit review emits `team_composer_submit`; loading an example or an invalid selection does not. Lineups are not saved.

The roster registry retains its recorded July 28, 2026 review. July patch articles and Thebes launch details are marked historical. December 6 is an editorial maintenance date, not a new roster or live-patch verification. Before adding a new current-season statement, verify the relevant official source and record its original date and scope.

## Repeatable checks and packaging

```sh
node --test tests/*.test.mjs
node scripts/check-last-slot.mjs
node scripts/build-release.mjs artifacts/release-planning-next --planning
node scripts/check-release.mjs artifacts/release-planning-next
python3 scripts/package-upload.py artifacts/cloudflare-upload-2026-12-06 artifacts/release-planning-next/game artifacts/MarvelRivals-complete-next
```

Choose new output directories each time. The release builder captures fresh public HTML and keeps a rollback snapshot. Without `--planning`, it continues to build the original scoped Tracker/game overlays. An overlay is not a complete standalone deployment.

The package script accepts a previously verified full-site snapshot (`site/` plus `upload-report.json`) and a checked planning release (`overlay/` plus `manifest.json`). It verifies hashes, copies the full baseline, overlays reviewed changes, keeps existing daily puzzle IDs/calendar, rewrites references to the baseline's lossless WebP images, verifies sitemap preservation and HTML link targets, and checks the ZIP CRC and 25 MiB limit. No image is resampled. Old PNG redirects stay in `_redirects`.

The December 6 package calendar is December 6–19 UTC, preserved from the earlier unpublished deployment package. The source's original launch-calendar fixture is unchanged. A later actual launch must review the calendar explicitly rather than silently recycle old daily dates or rule IDs.

Upload the resulting ZIP, or the contents of its `site/` folder, using the existing Cloudflare Pages direct-upload process. The ZIP root contains `index.html`; never upload the entire repository, development reports, or an overlay by itself. This tooling does not publish to Cloudflare.

## Browser acceptance

Check empty-submit feedback; search; role filter with hidden selections retained; six checked heroes and all other picks disabled; chip removal; clear; all three examples; one valid review per action; partial-lineup open slots; missing-support feedback; valid Cloak & Dagger link; keyboard Space selection; and visible focus. Confirm no page overflow at 360, 390, 768 and 1280 pixels. Tables scroll inside labelled, keyboard-focusable regions. Test Last Slot and Tracker links after the update.

Use the same GA bootstrap as Tracker (`static/site-analytics.js`) exactly once. Preview hosts do not load the remote GA script. Review events report counts and destination paths, without account or match information.

## Maintenance

- Recheck official roster/role assignments after documented game changes before updating the composer snapshot date.
- Recheck editorial examples after affected game rules change and at least every 90 days.
- Keep historical versions and source dates attached to archived claims.
- Verify route status, sitemap, image redirects and the published HTML after a manual deployment; keep the prior Cloudflare deployment for rollback.
- Existing Last Slot human-playtesting and traffic targets remain separate launch checks; automated tests do not establish human completion or retention rates.
