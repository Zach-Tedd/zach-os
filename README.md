# Zach OS

**An offline-first app that structures your day, with a co-worker who works beside you.**

I kept losing time between flexible commitments: classwork, a startup, portfolio projects, applications and training. Calendar apps and Notion boards never stuck because they felt like admin. Zach OS turns the day into something you *play*: swipeable blocks, a focus ritual, and **Home Girl**, an animated companion who does whatever you're doing (working out, eating, studying, on a call) and keeps you going.

Everything runs on the phone. No account, no server, no data leaves the device.

## What it does

| Area | Features |
|---|---|
| **Today** | Full-day timeline (05:00–22:00) of colour-coded blocks. Swipe right = done, swipe left = push. Push to any time, shrink to a minimum version, or skip with a one-tap reason. 10-second undo. A **Day Dial** view where you drag arcs to move blocks. A live "Now" card with a per-second countdown. |
| **Home Girl** | Original animated character with a scene for every activity, encouragement that rotates while you work, milestone nudges ("halfway there"), celebrations when you finish. |
| **Lock in** | Focus sessions (25/5, 45/10, 90 min) with breaks. **Flip to focus**: phone face down starts the timer; picking it up pauses and asks what pulled you away. Home Girl takes the full screen while you work. Wake lock, interval reminders. |
| **Week** | Done vs planned per area, missed-block reasons, a pattern to act on, an 8-week consistency heatmap, area levels, and a **Wrapped**-style story recap. Exports a Markdown report and a **week fingerprint** artwork generated from your real week. |
| **Plan** | Modes (Build, Exam, Business sprint, Job hunt) that reshape new days, a monthly budget (planned vs used, no per-spend logging), a weekly meal plan, JSON backup and validated restore. |
| **More** | Projects & ideas (idea → planned → building → shipped), events and meetups that appear on the day's timeline, voice capture (hold +), and five colour themes. |

## How it's built

- **React + TypeScript + Vite**, animations with **Framer Motion**
- **IndexedDB via Dexie** for on-device storage, with versioned schema migrations
- **Progressive Web App** (vite-plugin-pwa / Workbox): installable, works offline
- Web platform APIs: DeviceOrientation (flip to focus), Web Speech (voice capture), Vibration, Wake Lock, Notifications, Web Audio (synthesised sounds, no audio files)
- All scheduling, focus-timer and weekly-report logic is pure TypeScript in `src/core/`, covered by unit tests (Vitest)

Design decisions worth noting:
- **Times come from saved timestamps, not a ticking counter**, so the focus timer stays correct after the phone sleeps, and missed phase changes are replayed in order.
- **Every change is logged** (append-only), and each block keeps its original plan beside what actually happened, so the weekly report reflects reality.
- **Lost time is measured** from real pauses, not estimated.
- **Backups are validated** before anything is written, and restore asks for confirmation.

## Run it locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests
npm run build      # production build in dist/
```

Requires Node 22.

## Install on a phone

Open the live site, then:
- **Android (Chrome):** menu → *Install app*.
- **iPhone (Safari):** Share → *Add to Home Screen*. Install before relying on stored data; Safari can clear data for sites that aren't installed.

## Privacy

All data stays in the browser's storage on your device. Back up from **Plan → Your data**.

## Roadmap

- Reminders when the app is fully closed (Web Push via a free worker)
- Google Calendar export and sync
- An optional AI planning assistant
- Editable areas and templates

## License

MIT © Zachary Odhiambo
