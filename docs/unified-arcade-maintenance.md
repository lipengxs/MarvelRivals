# Unified navigation and fan arcade

## Adsterra coverage update — December 6, 2026

At the user's request the added pages now include the existing Adsterra banner:
ten planning/source pages, both Tracker tutorials and five game/hub pages, 17
pages in total. The Tracker main guide and previously configured ads remain
unchanged. `scripts/adsterra-pages.mjs` inserts one labelled iframe immediately
after each intro; `static/site-ad.css` reserves 104px outside forms and games.
The shared shell and arcade generator apply this policy during regeneration.

All units reuse `/static/tracker-ad.html`, the existing 468×60 publisher key and
the `highperformanceformat.com` script. The original payload is byte-identical;
preview hosts do not request paid ads. Real production fill was not tested.

The ads-inclusive package contains 750 files, retains all 749 paths from the
complete arcade package and preserves its published calendar and 78 sitemap
routes. All 49 automated tests pass. Browser checks covered all 17 pages at
360/390/768/1280px, with exactly one 104px ad slot per page, no document overflow
and no placement inside game/form controls. Hero Signal remains playable and
Last Slot's rules fragment stays below the sticky header. The in-app browser
reported anonymous MutationObserver errors with an Electron sandbox stack;
no site script contains such an observer. Details are recorded in ignored
`artifacts/adsterra-review-2026-12-06/`, alongside layout checks and screenshots.

Build from the verified complete arcade package, using a new output directory:

```sh
node scripts/build-unified-release.mjs artifacts/MarvelRivals-unified-arcade-final-2026-12-06 artifacts/NEW-AD-RELEASE
python3 scripts/archive-site.py artifacts/NEW-AD-RELEASE NEW-AD-RELEASE.zip
```

The builder/archiver also check the 17-page ad coverage. Use the new
`MarvelRivals-with-Adsterra-2026-12-06.zip` for this update. It is copied to
Downloads and has `index.html` at its root. The earlier ZIP remains available
for rollback. Upload to the existing host manually.

## Original unified-shell release

Reviewed and implemented December 6, 2026. The deployed site had separate legacy,
Tracker, planning and Last Slot shells. That caused different logos, menus,
backgrounds and mobile navigation. A Last Slot rules fragment also scrolled
before the asynchronous board had finished expanding.

## Shared shell

`scripts/site-shell.mjs` is the source for the static header and footer.
`static/site-shell.css` loads last and supplies the common red/black identity,
typography, spacing, focus styles and mobile menu. Content is not injected by
JavaScript. Existing article bodies, metadata, IDs and rules are preserved.

Normal pages use Heroes, Guides, Teams, Tracker, Games and Download. `/play/`
pages use All Games, Last Slot, Hero Signal, Rescue Relay and Last Pick. Both use
the same shell styling. Mobile links have a minimum 44px height. The logo returns
to the website home. The old Last Slot board retains its own functional styling.
Its startup now positions `#how-to-play` after rendering, with an instant scroll
and space for the sticky menu.

Do not edit copied headers separately. Apply `unifyPage(html, route)` when building
or refreshing a page. It is idempotent. Verification files and static resources
are excluded. `scripts/generate-arcade-pages.mjs` regenerates the hub and new
game pages from the same shell.

## Four games

| Route | Gameplay |
| --- | --- |
| `/play/last-slot/` | Existing three-turn tactical rescue; original eight abilities and saves retained. |
| `/play/hero-signal/` | Eight hero candidates, four guesses, role/name-length/initial clues. |
| `/play/rescue-relay/` | Rotate a 5×5 circuit to connect start, ally and exit in six moves. |
| `/play/last-pick/` | Five rounds of selecting the sixth hero to meet an explicit role-count target. |

New games are native HTML/CSS/JS. `static/arcade/rules-v1.mjs` freezes names,
roles, seed strings and route templates. Hero roles are explicitly labelled as
the July 28, 2026 snapshot; these are puzzle cards, not live meta recommendations.
Do not change published v1 seeds/rules. Add a new version and retain v1 for old
links if game behavior changes. Three counterclockwise scrambled circuit tiles
have a replayable clockwise solution; decoys cannot make an initial board solved.

UTC date and rule version determine the new daily challenges. Shared fragments
contain only date/version/referral, without answers or action sequences. Dates
stay fixed during an active run. There is no server, account or global leaderboard.
Results are local to this browser. Saved actions are replay-validated. Restarting
after an action records the first run as abandoned and opens practice; repeated
restarts alone do not increase practice starts. First results survive practice.
Unavailable/corrupt/full storage gives a visible notice and leaves play available.

Share uses the system share API, clipboard and selectable-text fallback. New
games also offer a separate Copy result button. Cancelling sharing preserves the
run. `arcade_view/start/complete/retry/share_click/referral_start` use the existing
analytics adapter. Referral starts count actual first actions, not link opens.
Separate practice starts/results when calculating player completion.

## Build and upload

From this repository:

```sh
node scripts/generate-arcade-pages.mjs
node --test tests/*.test.mjs
node scripts/check-last-slot.mjs
node scripts/build-unified-release.mjs artifacts/MarvelRivals-complete-2026-12-06 artifacts/NEW-RELEASE
python3 scripts/archive-site.py artifacts/NEW-RELEASE NEW-RELEASE.zip
```

Use a new output directory and ZIP name. The release builder verifies the complete
baseline, captures current deployed sitemap HTML, normalizes that public content,
and adds only the reviewed arcade resources. It does not replace public bodies
with unrelated local drafts. The source checkout contains additional local blog
and related-games drafts; their shell is unified for preview, but this release
does not publish those bodies or add their routes. Do not ZIP the whole checkout.

The existing deployed Last Slot calendar remains December 6–19; published puzzle
dates/IDs must not be shifted. The 740 baseline files, 51 hero pages, planning
pages, lossless WebP resources and old-image redirects are retained. The new
package has 749 files, 78 sitemap routes and 80 unified HTML pages including
aliases/404. Search verification documents are untouched.

Upload the generated ZIP or the contents of `site/` to the existing host. ZIP root
must contain `index.html`. Keep the old ZIP for rollback. Build reports, Git data,
scripts and documentation do not belong in the upload. Source commits/pushes are
separate from this manual hosting upload.

## Verification recorded for this release

- 46 automated tests pass, including existing Last Slot/session/planning tests.
- 360 daily circuit boards start unsolved and have a legal winning witness;
  360 draft sets each have one valid pick per round. V1 seed regression checks pass.
- All 19 authored Last Slot solutions pass, with 10 multi-solution daily puzzles.
- Browser play completed all three new games; keyboard rotation, reload recovery,
  first-result preservation, practice counts and Copy result were checked.
- Eight representative pages were checked at 360/390/768/1280px without document
  overflow; the final mobile menu has 44px targets. Last Slot rules remain below
  the sticky header. Unsupported shared versions show an error and Today recovers.
- All 78 final-package routes return 200; modules have JavaScript MIME. The archive
  validator checks manifest hashes, dependencies, menus, retained files/calendar,
  ZIP CRC and the upload size limit. Final ZIP: 22.61 MiB.
- Screenshots and detailed build/HTTP/archive reports are in ignored `artifacts/`.

No production upload or human playtesting panel was performed. System-share
fallbacks/cancellation and disabled-storage cases have automated coverage;
browser testing verified the independent clipboard path. After upload, check
Tracker, the game hub, Last Slot's rules fragment and each new game on the real
domain, including module loading and first-action analytics.
