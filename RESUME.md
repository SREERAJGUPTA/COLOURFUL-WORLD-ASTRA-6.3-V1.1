# Lumina Atelier · Local handoff

All thirteen IDs are implemented. The verified release is Lumina-Atelier.zip, matching dist and the case-sensitive extraction tmp/archive-q3rP6p. Original files in assets/source and the input PDF remain intact. No publishing. The supplied PDF contains 21 pages, read in full, with extracted text in tmp/master.txt. An initial source backup is in tmp/source-originals.zip.

## Continue

1. Read README.md and RELEASE.md. For the production view open http://127.0.0.1:4173/ or start it again with npm run preview -- --host 127.0.0.1 --port 4173. For work on source use npm run dev -- --port 5174. Dependencies and the lockfile are installed.
2. The last npm run release succeeded. It runs npm test, npm run build, npm run package and npm run verify. Review docs/models.json, docs/browser.json and docs/screens. Run node scripts/review.cjs after generating screenshots. With preview running on 4173, use node scripts/integrity.mjs and node scripts/endurance.mjs. Run npm run zoom with the preview active for the native Chrome matrix. Performance is separate via npm run perf or npm run compositor. The short retest is node scripts/perf.mjs --quick.
3. No failed release assertions remain. For the next validation session measure presented frames on an actual 60 Hz classroom device and test physical touch. Chrome zoom uses a temporary test profile. See RELEASE.md and PHYSICS_VALIDATION.md for the approximate atmospheric, photometric and cinematic treatments.
4. Asset decisions and regeneration instructions are in ASSET_MANIFEST.md and docs/imagen.md. Six native generated visuals are active. assets/generated/ship.png is the rejected first attempt. Keep it out of the production build. Never overwrite the source collection.

## Guided classroom release

The baseline from before the guided trials is in tmp/before-guided.zip. Start in src/trials.ts for the physical conditions and measurements, src/guide.ts for interaction and scripts/teacher.mjs for the teacher copy. Running npm run classroom against the built dist regenerates Lumina-Teacher-Notes.pdf, docs/classroom.json and docs/trials. This PDF stays outside the web ZIP.

The local release and guide checks passed on index-EScEDYJ7.js. Both normal-incidence rays reach the screen. The exit arc uses the outside normal and dark spectral regions no longer select light. All 25 original hashes match. Verified all 13 browser workflows, guided question pairs, 39 native 200% zoom layouts and a 65-switch endurance run. The short recheck recorded 59.55–59.85 callbacks/s. The 13-page A4 teacher PDF was rendered and visually reviewed. The three final 30-second B2 trials via node scripts/perf.mjs --prism measured 58.60–59.97 compositor draws/s with six draw gaps over 50 ms. See docs/prism-motion.json. Local verification is complete for this release.
