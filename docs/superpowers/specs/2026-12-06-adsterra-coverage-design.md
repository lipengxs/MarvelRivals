# Adsterra coverage for the added pages

The user confirmed that all the newly added pages should include the existing
Adsterra banner. This applies the already used banner; it introduces no new ad
provider, ad format, account, game mechanic or navigation design. The authorized
implementation is one labelled, reserved-size banner after each page's intro,
outside menus, forms and game controls.

## Scope and implementation

- Cover the ten pages in `planningPages`, both Tracker tutorials and all five
  `/play/` pages (hub, Last Slot and the three new games): 17 pages total.
- Preserve the Tracker main guide's existing banner, existing ads on old public
  pages, `ads.txt`, the ad service worker and the shared navigation.
- Reuse `/static/tracker-ad.html` with the existing `highperformanceformat.com`
  script, key `e371e526578fca5481ea1fd0dd0b78f6`, iframe format, 468×60.
  The existing payload's localhost suppression remains intact; do not create
  production ad impressions during local layout tests.
- A small pure build helper inserts static labelled iframe HTML after the intro
  and adds a scoped CSS file. Fixed frame/wrapper space prevents late ad loading
  from moving controls. The frame is lazy loaded and width-limited for mobile.
  There is no floating layer, pop-up addition, new runtime or framework.
- Hook the helper into the existing shared-page build so regenerated game pages
  and captured public HTML retain ads. Insertion must be idempotent and must not
  duplicate the main Tracker banner or change unrelated pages. A missing intro
  on a scoped page is an explicit build error, not a silent omission.

## Verification and delivery

Check all 17 routes for exactly one banner, correct frame target, ad stylesheet,
preserved H1/canonical/content and isolation from game controls. Check mobile
widths, hash navigation, keyboard focus and a playable game after insertion.
Check old ad references remain unchanged and payload bytes match the baseline.
Existing automated tests remain required; add a small meaningful coverage and
idempotence check. Actual third-party ad fill is not established by a local
preview, which deliberately suppresses production requests.

Build from the verified complete arcade package, capture current public HTML
without substituting unrelated drafts, preserve all 749 baseline paths and the
published Last Slot calendar. Produce a new ZIP with a distinct ads-inclusive
name under 25 MiB, verify manifest/CRC/internal links, and copy it to Downloads.
Keep older ZIPs. Commit/sync to main under the existing authorization; production
upload remains manual.

## Workflow record

Context and existing banner inspected. Reusing the iframe is selected over
duplicating third-party scripts in each page (shared maintenance/isolation) or
client-injected ads (unnecessary runtime and late layout changes). The user has
already authorized applying the existing banner to all added pages. No new
approval is required for this implementation. Review the written scope before
editing, then implement, check responsive layouts, build and package.
