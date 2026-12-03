# Approved implementation: Tracker growth and Last Slot

The user approved this design and explicitly requested implementation on 2026-12-03. Deliver reviewable code and a local preview; do not publish unrelated local pages or deploy without a separate release step.

## Tracker
- Keep /guides/rivals-tracker, title “Marvel Rivals Tracker Guide: Player Stats & Match History”, H1 “Marvel Rivals Tracker”. Answer tasks before methodology: verified external tool, platform/feature scope table, player lookup, history, hero statistics, troubleshooting, FAQ, related guides, then game.
- Add /guides/marvel-rivals-player-stats and /guides/marvel-rivals-match-history. Statically render their complete content and metadata; add sitemap and contextual links.
- Browser-check RivalsMeta. Publish only observed steps and qualify unsupported/unknown coverage. Tracker.gg requires browser verification; a bot challenge is not evidence of downtime. No invented statistics, downloads or account lookup.
- Share the homepage GA4 stream on changed pages, one config/event listener. Add homepage task entry and relevant links on the eight game hero pages. Correct site terms and privacy to describe this fan site, its analytics, ads and local puzzle storage.

## Last Slot
- English mobile-first static game at /play/last-slot/, original red/black comic styling. 7×7 board, maximum 3 actions, no countdown. Five locked teammates: one rescue object on board, four in the roster bar. Pick one of three candidates; only this sixth hero is controlled.
- Ordinary move: straight orthogonal path of 1–2 cells; walls and fixed turrets block. Ordinary smash destroys an adjacent wall without moving. Touching the rescue object on a traversed floor cell automatically carries it. Teleport only touches its destination.
- Resolve action, pickup, turret fire, victory, then turn-limit failure. Turrets fire in fixed cardinal directions, stopped by walls. A hit fails immediately unless protected for that phase. Survive on exit with the rescued ally within 3 actions to win. Invalid actions consume nothing; show legal destinations and consequences before confirmation.
- Each hero has one skill use: Strange Manhattan-3 teleport; Spider-Man straight-3 vault across at most one wall; Hulk smash adjacent wall and step into it; Invisible Woman ordinary move plus immunity to that fire phase; Groot create wall on unoccupied non-exit floor within Manhattan-2; Magneto pull rescue from an unobstructed straight distance ≤3; Jeff orthogonal floor path ≤3 with bends; Rocket recall to unblocked spawn carrying ally. Turrets cannot be crossed/occupied. For Jeff, expose multiple shortest paths when they differ in pickup; do not silently discard a rescue path.
- Reference puzzle: player (6,4), ally (3,4), exit (2,4), wall (4,4), west-facing turret (4,7), candidates Strange/Spider-Man/Hulk. Strange and Spider-Man can rescue; Hulk moving to (5,4) then smash-stepping into (4,4) is shot.

## Daily, practice and compatibility
- Ship 5 teaching + 14 authored daily puzzles. Every puzzle has a replayable witness; ≥7 daily puzzles have two distinct winning action sequences. Validate all candidate actions via the same engine and bounded search.
- UTC date maps explicitly to a puzzle. Freeze a running puzzle across midnight. Preserve old puzzle IDs, data and rule versions. Exhausted schedule shows archive practice, never relabels an old puzzle as new.
- On first valid action create/persist first attempt. Persist action history and restore on reload. Restart after first action finalizes first result as abandoned. Practice permits undo/retry; first attempt permits previews only. Save immutable first result and subsequent retry count.
- localStorage failure must not prevent play; corrupt/unreplayable records recover visibly. Share puzzle ID/version in fragment; show hero, first result, completion turns/retries without solution. Native share then clipboard, then selectable text fallback. At most 2 related hero links on result.
- Accessible DOM grid and keyboard controls. Original geometric pieces, not extracted game models/audio. No login, server API, leaderboard, multiplayer or live stats. Scripts load only on game page.

## Boundaries and tests
- Pure versioned rule module, data separate from rendering, explicit immutable schedule, small persistence/share helpers. Use Node built-in tests and browser verification; no framework or new production package dependency.
- Test eight skills, pickup en route, line occlusion after edits, multi-ray shield, third-turn ordering, invalid actions, witnesses/multiple solutions, reload/reset/practice, UTC rollover, old/unknown fragment, corrupt/unavailable storage, share fallback, mouse/keyboard and 360/390/768/1280 widths.
- Use static metadata/schema and one analytics stream. Track starts, completions, retries, share clicks, referrals, related-guide clicks and next-UTC-day returns, without game account data.
- Provide a scoped staged release manifest, preview command, original GSC export baseline with honest missing 28-day page/query detail, maintenance instructions and rollback. Human usability test and real GA/GSC receiving-side checks must be reported as pending if not performed.
