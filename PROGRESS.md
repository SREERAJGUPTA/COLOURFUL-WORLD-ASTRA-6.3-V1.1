# Work log
- Inspected 25 files, backed up originals in tmp/source-originals.zip. See docs/contact.jpg and docs/sources.json.
- Read complete 21-page supplied PDF. Installed dependencies. Generated 6 clean plates using native ImageGen.
- Optics, atmosphere and UI built. B1–3 passed initial type check. Reviewed 1366 and 390 captures and revised detector/controls. Guided B3 Δxy 0.00103. C4 inversion has three roots at 8 km.
- B4 through C7 implemented. Production type check and build succeeded. First full-size scene reviews saved to tmp. Corrected chamber glare, sunset controls and scale transitions.
- All 13 numerical suites passed. Nine motion trials started using production output. Reviewed first round of scene screenshots. Wrote source manifest and scientific reference record.
- Corrected B1 to use a real ideal-index fixture and 41° transmitting shortcut. Repaired comparison, phone and spectrum labels. The test harness now waits for the first painted frame after Restart.
- Final npm run release passed 13/13 at the case-sensitive archive subpath. Node numerical assertions, type check, build, original hash comparison, ZIP extraction, font and slide decoding, WebGL recovery, fallback and 84 capture files verified. See RELEASE.md.
- Three 30 s runs per workload and three short rechecks recorded. Final listener, memory and touch checks passed. Local preview on 127.0.0.1:4173. No publication.

## Follow-up verification

- Made B4/B5 use one 3D antisolar cone, fixed shower and finite solar profile. Fixed branch choice, selection and blocked sightline reporting. Added checks for keyboard navigation to a below-horizon drop, family selection, dry coverage and return to the coast.
- Corrected stale hidden controls when navigating and label spacing in compact views. Tested Chrome at 200% in an isolated profile. All 39 layouts passed, with full-viewport images in docs/zoom. Reviewed the two-reflection diagram from 320 px to desktop.
- Rebuilt the local ZIP and retested the extraction on /lumina/. All 13 workflows passed with 88 standard screenshots. Rechecked the 25 source hashes, the match between ZIP and dist, 65 scene changes and touch emulation. No remote publication.
- Nine instrumented trials measured 58.20–59.97 compositor draws per second and 16.8 ms p95 callback spacing. The 20 draw gaps over 50 ms and the physical display limitation are documented in RELEASE.md.

## Guided classroom release

- Replaced the generic question with 13 controlled pairs. Added optional predictions, hints, paired readings, reveal, retry, printable results and explicit transfer into the live lesson.
- Corrected the emergence angle drawing, based detector picks on arriving light, and automated checks for dark pixels, blocked bands and finite prism hits.
- npm run release, review, integrity, endurance, zoom and classroom checks passed. The 13 new teaching sheets reproduce the measured observations in Lumina-Teacher-Notes.pdf. Rendered all pages with Poppler and reviewed them.
- Short recheck on index-EScEDYJ7.js recorded 59.85, 59.55 and 59.85 callbacks/s. Local preview remains on 127.0.0.1:4173 and publishing remains off.
- The three new prism trials passed the 20 ms callback p95 goal. See docs/prism-motion.json. A physical classroom screen remains unverified.
