# Lumina Atelier

An interactive Grade 10 studio for prism optics, colour and the atmosphere. All 13 experiments share one local application. No login, service keys, analytics, remote image requests or publication steps.

## Run locally

Use a current Chrome or Edge with WebGL 2. The installed project and production build are ready. From PowerShell in this folder run

```powershell
npm run preview -- --host 127.0.0.1 --port 4173
```

Open [the studio](http://127.0.0.1:4173/). The first visit without a fragment presents B2. Direct links skip the intro. Serve the directory over HTTP because ES modules need a browser origin. The portable [release archive](Lumina-Atelier.zip) has index.html at its root. Extract into an empty folder and serve it with any local static HTTP server. Resource paths are relative.

## Demonstrate a lesson

Use the experiment name in the header for navigation. Drag across the stage or use the sliders, arrow keys or numeric boxes. On phones open All controls, then More controls for secondary settings. Choose Why? for the cause, deeper maths and classroom slides where available. Open Notebook for a printable labelled section. Compare locks A and B except the chosen setting. Compare variable freezes a fresh A at the current value. Restart restores the initial setup. Reset view returns to Experience. The slider icon opens classroom settings. Escape closes dialogs.

### Run a guided comparison

Open **Guided question**. The class can predict the result or go straight to **Test both**. Two frozen observations use the same solver and scene as the experiment. Choose **Teacher reveal** for the explanation and **Print comparison** for a paper copy. **Try again** clears the prediction. **Return to lab** or Escape preserves the original settings. **Explore A** or **Explore B** loads that condition into the lab, paused for inspection.

For a whole class, the [13-page teacher booklet](Lumina-Teacher-Notes.pdf) has one page for each experiment. The booklet is a separate local file. The ZIP contains the interactive studio with its own per-trial print option.

| Deep link | One change to try | Observe |
|---|---|---|
| [B1](http://127.0.0.1:4173/#B1) | Normal incidence | The first face passes the ray straight. The exit bends it. |
| [B2](http://127.0.0.1:4173/#B2) | Narrowband or tap the screen strip | Isolate one wavelength. Follow colour carries its value into a new water-drop model. |
| [B3](http://127.0.0.1:4173/#B3) | Align prisms and then block blue | Inspect the central patch and the two edges under Why? |
| [B4](http://127.0.0.1:4173/#B4) | Raise the Sun to 50° | Watch the ordinary primary leave the visible sky. |
| [B5](http://127.0.0.1:4173/#B5) | Click each bow or use More controls to set Reflections and Around the bow. | Inspect the reflection count, return to the coast, then try Dry rain cover. |
| [B6](http://127.0.0.1:4173/#B6) | Clear both | Compare side and end signals. |
| [C1](http://127.0.0.1:4173/#C1) | Play 4×, then turn refraction off | The first rim disappears at the same time setting. |
| [C2](http://127.0.0.1:4173/#C2) | Rim contact | Compare the last rim with the geometric time. |
| [C3](http://127.0.0.1:4173/#C3) | No heat | The selected line now reaches the asphalt. |
| [C4](http://127.0.0.1:4173/#C4) | Inversion | Find the three paths to the 12 m mark. |
| [C5](http://127.0.0.1:4173/#C5) | Set turbulence to zero | The flux becomes constant. |
| [C6](http://127.0.0.1:4173/#C6) | Shrink the planet to 0″ | The traces agree. |
| [C7](http://127.0.0.1:4173/#C7) | At dusk, then Airless | Check the two spectra independently of refraction. |

## Develop and check

Tested with Node 26 on Windows. Node 24+ is recommended for native TypeScript module support in the test scripts. For a clean checkout use `npm ci` with the included lockfile. Browser checks use an installed Chrome via Playwright.

- `npm run dev -- --port 5174` starts the editable development version.
- `npm test` writes the numerical evidence. `npm run build` checks types and builds dist.
- `npm run release` runs the numerical suite, build, ZIP creation, extraction and case-sensitive /lumina/ browser verification. The script creates a fresh directory in tmp for each extraction.
- `npm run classroom` uses dist to check the optional guided lessons with Playwright and regenerate Lumina-Teacher-Notes.pdf. The test writes docs/classroom.json and docs/trials.
- `node scripts/perf.mjs --prism` repeats just the three instrumented prism trials and writes docs/prism-motion.json.
- `npm run perf` runs nine warm production trials in headless Chrome, about five minutes. Keep the machine idle. It overwrites docs/performance.json.
- With the production preview on port 4173, `npm run zoom` tests native Chrome at 200% in a temporary profile. It writes docs/zoom.json and the full viewport captures in docs/zoom.
- `npm run compositor` records headless Chrome display submissions alongside callback timing for three 30-second trials per workload. See docs/compositor.json.
- `node scripts/review.cjs` makes review sheets from the captures. `node scripts/inspect.cjs` inventories the trusted original files. `node scripts/assets.cjs` prepares local derivatives. Existing derivatives are sufficient to build.
- The app loads images as needed and bundles the local fonts. Three.js is in the main bundle because the opening view uses it immediately. Vite prints a chunk-size advisory.

## Files

- [Evidence and limitations](RELEASE.md)
- [Model checks and sources](PHYSICS_VALIDATION.md)
- [Asset decisions](ASSET_MANIFEST.md) and [generation notes](docs/imagen.md)
- [Continuation checkpoint](RESUME.md)

Keep the source tree, input PDF, original imagery, scripts and documentation local. Only dist contents belong in the static package. Classroom settings use optional local storage. Experimental state is held per tab and resets on reload.
