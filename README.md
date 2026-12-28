# VisionLab – personal visual training PWA

VisionLab is a mobile-first Progressive Web App (React + TypeScript + Vite) with seven adaptive visual exercises, a
progress dashboard, a symptom log, a clinical records section and CSV export. It works offline and can be installed on
an iPhone home screen.

> **Not a medical device.** VisionLab offers experimental exercises inspired by perceptual-learning research. It is not
> a diagnosis or a clinically validated therapy, and it does not promise any improvement in vision. Results are measured
> on an uncalibrated phone screen and are **never** converted to Snellen, logMAR or any other acuity value.

## What's included

| Area | Details |
|---|---|
| Exercises | Tumbling E, Landolt C, Gabor orientation, crowding and odd-symbol, contrast discrimination, moving target, adaptive reading (12 original passages: chemistry, law, psychology, history) |
| Adaptive difficulty | 3-correct-up / 1-wrong-down staircase (settles near 80% correct). "Can't see clearly" makes it easier and is not counted as wrong. "Make it easier" drops 2 steps. Each session starts 2 steps below the saved level as a warm-up. |
| What adapts | E: size · C: size, then contrast · Gabor: tilt angle · Crowding: size + spacing + grid density · Contrast: contrast difference · Moving: size + speed · Reading: font size, then contrast |
| Rendering | SVG optotypes (E on a 5×5 grid, Landolt C with 1/5 gap), canvas Gabor and gratings at device-pixel resolution, canvas animation for moving targets |
| Sessions | Daily mixed session (rotating exercises) or a single exercise. Configurable length (5–30 min), comfort check-in interval, trials per exercise. Auto-pause when the app is backgrounded. Screen wake-lock. |
| Eye-specific modes | **Mode 1, one-eye (right-eye) training:** the standard exercises with the stronger eye covered; optional size multiplier, contrast floor and spacing floor; results and difficulty levels kept separately for the trained eye. **Mode 2, dichoptic games (red-cyan glasses):** separate left-eye and right-eye colour channels with independent contrast; split-view odd symbol, two-half objects and a split-view block-drop game, all needing information from both eyes. **Mode 3, binocular integration:** random-dot depth task (disparity range set by the user) and a fusion check. Each mode needs a one-time settings screen (session minutes, daily maximum, occlusion method, contrasts, disparity range). The app never fills in these therapy values itself. Every change is kept in a settings history. |
| Study reading (Dhaara) | Read Dhaara's daily case briefs (English or Hindi) or any bare-act section with the trained eye, under the one-eye mode's own session length and daily maximum. Large text (16 to 48 px, default 26 px), Atkinson Hyperlegible, serif or sans fonts, three spacing levels, paper, night or high-contrast pages, and an optional sentence guide that highlights one sentence and dims the rest. Briefs end with their multiple-choice questions and the mains question. Same STOP, pause, comfort check-ins and symptom form as the other modes. Logged as a one-eye session (words read, questions right, text size). Dhaara links straight in with `#study/brief/<date>/<subject>` or `#study/act/<ACT>/<section>`. Content is fetched from Dhaara's GitHub Pages site (GitHub's raw host as fallback) and cached for offline use. |
| Leakage safeguard | Before every dichoptic or integration session, a glasses check shows one word per eye channel. Each eye is tested alone and the session only starts if each eye sees only its own word. |
| Safety | First-run consent, mode-specific pre-session checklist (correction worn, which eye covered / red lens position, no current symptoms), always-visible red **STOP** button, pause, "Make it easier", periodic comfort check-ins, daily time cap per mode, post-session symptom form, red-flag screen and rest day if double vision, pain or a new visual change is reported (including "doubled" on the fusion check). |
| Dashboard | Today / week minutes, streak, 14-day minutes chart, weekly (8 weeks) and monthly (6 months) table, per-exercise accuracy, response time, level, stimulus size, contrast, spacing or reading speed, level and accuracy trend charts, symptom history |
| Records | Clinical records entered from clinic visits: BCVA right / left / both and chart, refraction (sphere, cylinder, axis, add) for each eye with a cycloplegic flag, stereopsis (arcsec + test), suppression assessment, eye alignment, diagnosis, notes. Current treatment settings for each mode. Manual symptom entries. |
| Export | Combined CSV report for the ophthalmologist (with a "not acuity" note at the top, training-mode and eye columns, and the settings history), plus separate CSVs for exercise results, daily summary, symptoms and clinical records. JSON backup and restore. |
| Data | Stored on the device in `localStorage`; persistent-storage permission is requested. Optional Google sign-in backs it up to the user's own Firestore document. No tracking or analytics. |
| Design | Navy and gold "premium" theme shared with Dhaara (Source Serif 4 + Inter, bundled for offline use), hero header with floating stats, light (ivory) and dark (night navy) themes. |

## Run locally

Requires Node.js 18 or newer.

```bash
npm install
npm run dev        # development server at http://localhost:5173
npm run build      # type-check and production build into dist/
npm run preview -- --host   # serve dist/ on your local network
```

To try it on your iPhone from your computer, run `npm run preview -- --host` and open the "Network" URL on the phone
(same Wi-Fi). Note that service workers (offline mode) only work over HTTPS or on `localhost`, so for full offline and
installed use, deploy it to one of the hosts below.

## Hosting: GitHub Pages + Firebase (same setup as Dhaara)

Two workflows in `.github/workflows/` deploy on every push to `main`:

| Workflow | Address | Needs |
|---|---|---|
| `github-pages.yml` | `https://<github-user>.github.io/visionlab/` | Repo Settings → Pages → Source: **GitHub Actions** |
| `firebase-hosting.yml` | `https://<project-id>.web.app/` | `.firebaserc` project id + repo secret `FIREBASE_SERVICE_ACCOUNT` (skips itself until both exist) |

**One-time Firebase setup**
1. [Firebase console](https://console.firebase.google.com) → Add project (e.g. `visionlab`).
2. Project settings → Your apps → **Web app** → copy the `firebaseConfig` values into `src/lib/firebaseConfig.ts`
   (public identifiers, not secrets). Put the project id in `.firebaserc`.
3. For cloud backup: Build → **Authentication** → Sign-in method → enable **Google**; Authentication → Settings →
   Authorized domains → add `<github-user>.github.io`. Build → **Firestore Database** → Create (production mode), then
   paste `firestore.rules` into the Rules tab (or `npx firebase-tools deploy --only firestore:rules`).
4. Project settings → **Service accounts** → Generate new private key. In GitHub: repo Settings → Secrets and
   variables → Actions → New secret `FIREBASE_SERVICE_ACCOUNT` = the whole JSON file. Never commit this file.

**Cloud backup** (optional): when `firebaseConfig.ts` has an apiKey, Settings shows "Sign in with Google". Data is
stored as one document per user at `users/{uid}/backup/main`, and the rules allow only that user to read or write it.
Each device keeps a full local copy; on sign-in the two copies are merged (history lists combined, settings from the
newer copy). Prefer installing from the `web.app` address: Google sign-in is most reliable on Firebase's own domain in
iOS home-screen apps.

Other static hosts (Netlify, Vercel, Cloudflare Pages) also work: build command `npm run build`, output `dist`.

## Install on iPhone

1. Open the deployed HTTPS link in **Safari** (home-screen install requires Safari on iOS; on iOS 16.4+ other browsers'
   "Add to Home Screen" also works).
2. Tap the **Share** button, then **Add to Home Screen**, then **Add**.
3. Open VisionLab from the home-screen icon. It runs full-screen, and works offline after the first launch.
4. Tips: turn off Night Shift and True Tone during sessions if possible, use a comfortable fixed brightness, and hold
   the phone at a steady reading distance (about 40 cm).

**Back up your data.** iOS keeps home-screen app data separately from Safari. Deleting the icon erases it. Use
Settings → Back up all data (JSON) regularly, and Records → Export to share CSV files with your clinician.

## Project structure

```
src/
  App.tsx                 tabs, data state, persistence
  lib/                    types, storage, adaptive staircase, colour/contrast, stats, CSV
  modules/                the seven exercises + reading passages
  components/             optotypes, session runner, pre-session check, symptom form, charts, safety text
  screens/                Home, Progress, Records, Settings, About, Consent, SessionFlow
public/                   manifest, icons
vite.config.ts            build + generated offline service worker (sw.js)
```

## Assumptions and limitations

- **Uncalibrated display.** Sizes are CSS pixels and contrasts are nominal (sRGB-encoded linear luminance against a
  white or mid-grey background). Real luminance depends on the screen, brightness, True Tone, ambient light and viewing
  distance. This is why nothing is converted to acuity units.
- **Letters** in the crowding task use the system sans-serif font, not the licensed Sloan typeface.
- **Eye-specific modes are unlocked** at the user's request (their eye doctor agreed to right-eye training). The app
  still never proposes therapy values: session time, daily maximum, occlusion method, per-eye contrasts and disparity
  range must be entered before a mode can run.
- **Red-cyan separation only.** Dichoptic and integration tasks rely on red-cyan glasses on a black background (red
  light reaches the red-lens eye, cyan light the cyan-lens eye). Screens and glasses leak to some degree; the glasses
  check catches obvious leakage but is not a calibration. Stereoscopic headsets are not supported in this version.
- **Random-dot depth** is practice within the user's disparity range in screen pixels, not a stereoacuity measurement.
- **Block-drop scoring:** each placed piece counts as one trial; "correct" means it left no new covered gaps.
- **Contrast discrimination** records the *difference* in contrast between the two patches (reference 20%), shown as
  "Contrast difference" on the dashboard and in the CSV.
- **Response time** for reading includes reading the passage and answering; reading speed (words per minute) is recorded
  separately.
- **Streak** counts consecutive days with at least 1 minute of practice.
- **Storage** is `localStorage` with per-session summaries (not every single trial), which keeps years of data well
  under the browser's quota.
- The 12 reading passages are original general-interest summaries written for this app, not legal or medical advice.
