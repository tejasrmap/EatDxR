# MADEATER editorial mobile redesign — review candidate

## Scope and audit

The source is the existing React 19 / Vite / Capacitor Android application
(`com.madeater.app`, package version 1.1.4). Supabase and Firebase fallback
authentication, native services, API functions, data types, database schema,
existing route paths, app identifiers and user preference keys were retained.
This branch does not migrate the database or build/sign/publish an APK.

| Area | Audit finding / implementation |
|---|---|
| App shell | Layered ambient effects and a transformed page wrapper complicated fixed overlays. Warm editorial palette, simpler background, non-transform page entrance, persistent navigation and safe-area-aware spacing. |
| Feed / stories / reviews | Compact labels and small photography; improved header hierarchy, selected filter state, image proportions, action target sizes, loading cards and image error recovery. |
| Navigation | Radar was the only direct discovery destination on mobile. Explore now groups existing dishes, restaurants, radar, critics, guides, trails and diary. All routes are retained, including Radar. |
| Create | Existing auth gate, meal logging, craving upload, matcher, trails, lists and taste quiz preserved; sheet now scrolls on short screens and has a close action, Escape handling and route-change dismissal. |
| Cravings | Full-screen video with dark media chrome, larger chips and clearer controls; intersection-based playback threshold, deferred video preload and bottom spacing. |
| Profile | Existing profile, logs, taste, saves and guides retained; larger actions, readable identity and compact four-column statistics. Profile-triggered chat listener stays mounted while the redundant header bar is hidden. |
| Discovery/detail screens | Shared app-scoped editorial typography, warmer surfaces and mobile spacing for dish directory/detail, restaurants, maps, guides, trails and food recap. |
| Auth | Existing signin/signup/reset/verification/OAuth handlers unchanged; more readable typography, shorter sheet and inputs, reduced background blur and pinch zoom restored. |
| Performance | Lazy loading for 13 feature routes, less continuous decorative motion/blur, reduced-motion CSS and lighter image/video handling. |

## Verification and acceptance

- Original dependency lockfile restored exactly before `npm ci --ignore-scripts`.
- `npm run lint` (TypeScript) and `npm run build` passed.
- Exact-lockfile baseline initial JS: 2,099.22 kB minified / 544.24 kB gzip.
  Redesign candidate: 1,656.29 kB minified / 443.07 kB gzip (approximately
  21% smaller minified and 19% smaller gzip). These are build output sizes,
  not measured startup time or device frame rate. A >500 kB warning remains.
- Isolated Chromium: 8 routes at 320, 390 and 768 CSS pixels (24 combinations):
  feed, explore, cravings, restaurants, lists, trails, critics, map. No detected
  document overflow or application error-boundary screen. External traffic was
  blocked/mocked to avoid production writes; this is not a live-account test.
- Visually inspected feed, Explore, Cravings and sign-in screens after splash.
  Remote food images were intentionally unavailable in isolated smoke tests.
  Confirmed light mode, search overlay, and guest create-to-sign-in gate.
- Release gating: verify signed-in production-like Supabase session, login
  providers, feed interactions including hidden-food preferences, profile and
  settings, DM/notifications, meal logging, story and reel upload, map/location,
  list CRUD, offline queue, device back navigation, accessibility and low-end
  Android playback/scroll performance on a physical device. Build and sign
  Android bundle only after QA. Do not merge or deploy this draft until approved.

No new backend credentials, packages or database changes are required.
