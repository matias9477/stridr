# TODO

Living roadmap. Anything under **Critical path to v1.0** has to land before v1.0 ships; **v1.1+** is the post-launch backlog. Update as part of normal commits (`docs(todo): ...`). Completed work moves to **Shipped** rewritten as 1–3 sentences of outcome prose — what it does and why — not commit subjects. Unresolved product decisions get their own `## Open:` section naming the conflict, with checkboxes to resolve it. Order feature phases **easiest → hardest**, and do the Pro/monetization pivot early so later features ship already gated correctly.

## Shipped (for reference)

- Scaffolded with create-mt-app: Expo Router, NativeWind tokens, Drizzle+expo-sqlite with generated migrations, Zod+RHF forms, i18n (en/es), expo-widgets widget, RevenueCat purchases module with custom paywall, skippable onboarding, review prompts, dark mode.
- Privacy policy published at https://www.matiasturra.dev/privacy/stridr: step count only, on-device, RevenueCat for Pro, no ads or analytics.
- Steps core (docs/spec-steps-core.md): HealthKit step totals (statistics-collection queries, so iPhone + Watch never double count), manual steps and estimated walks in SQLite, goal history, and every statistic (7-day average, week total, peak, record, streaks, 30-day trend) as tested pure functions. Today / Stats / Settings tabs built from the Stitch "Monochrome Cadence" designs with per-card loading/empty/error states, Space Mono + Geist, light and dark palettes. Home-screen widgets (2×2, 4×2, 4×4 with 24h cadence and the Today bento) and lock-screen widgets (circular gauge, rectangular, inline above the clock) fed by one app-pushed timeline with HealthKit background delivery; CSV export.
- Share card (docs/spec-share-card.md): Today's share button opens a preview of a designed 1080×1920 Story image — the step count as hero, today's hourly bars on a ruler (last 7 days when there's no hourly data), distance / active time / streak, and the stridr lockup — then shares the PNG through the system sheet. Free, follows the theme, replaces the old text-only share.
- Custom Stats range (docs/spec-custom-range.md): a fifth range chip that expands an editor between the switch and the chart — last N days (rolls forward daily) or two fixed dates via the native date picker — applied on Save and remembered across launches; the chip reads "13D" or "3/4–4/2". The chart, range total and daily average follow it. Pro.
- Pro split (docs/spec-pro-split.md): Stridr Pro is a single lifetime unlock. It opens the 90D / All / Custom Stats ranges, and the widgets; free keeps Today, 7D/30D, manual activities, nudges, the share card and CSV export (your own data is never paywalled). Gates route to `/paywall?variant=stats|widgets` (per-gate headline, store price, restore). Free users' widgets show "Pro unlocks widgets" and deep-link to the paywall, and onboarding ends with the Pro offer (the paywall's copy and screenshots) with "Continue free". Onboarding also asks for a daily target (step 3, the Settings ruler, the 7-day median one tap away once Health has data). The `MOCK_PRO` dev bypass is gone, so gates lock for real; DeveloperSection → "Simulate free tier" stages the locked states on a build that owns Pro.
- Verified on device (2026-10-28): HealthKit totals match the Health app, background delivery refreshes the widget, pace nudges fire and cancel correctly, the share card posts cleanly. Final icon + splash are in `assets/images/`. Spec decisions reviewed after real use: manual steps add on top, no-data days are skipped, cadence stays 100 spm, the stride default dropped to 0.70 m, the record's "since" line only shows for limited access, and turning the goal off pauses a streak instead of ending it. Decided 2026-10-28: light mode stays a color swap of the dark design (same shapes and fonts) — `DESIGN_light mode.md`'s square corners and Space Grotesk are not planned; the activity log's per-day distance follows the current stride on purpose, like Today and Stats. RevenueCat is live: the lifetime product, `pro` entitlement and `default` offering are set up and a sandbox purchase unlocks Pro.
- Daily target picker: a scrub ruler (100 steps per tick) plus tap-the-number to type an exact goal, replacing the ±500 stepper that took 10 taps to reach 5K and couldn't land on odd values.

- Last known numbers (docs/spec-fresh-today.md §1): the app opens on the last successful Health read instead of skeletons or an error, a read that fails in the background (locked phone) leaves the widgets and the nudge untouched, and background delivery is configured before subscribing so later wakes still reach the app.

- Pull to refresh (docs/spec-fresh-today.md §2): Today and Stats re-read Health on a pull, keeping the numbers on screen, with one tap at the threshold and one at the end. The native iOS control stays; the read starts on release.

- Hourly view (docs/spec-fresh-today.md §3): tapping Today's cadence card opens a 24-hour chart with exact steps per bar and a list of hours, with hand-logged steps shown apart so it adds up. Only the busiest hour is highlighted and a dot marks the current one.

- Legible Today cards (docs/spec-fresh-today.md §4): the peak card reads "Busiest hour" with its range and steps, active time says what counts, and each card opens a screen with the numbers behind it (the distance one changes step length and unit).

## Verify on a physical iPhone

- [ ] Today cards (#5): VoiceOver reads each card as one button, and labels fit with larger text on the smallest supported iPhone.
- [ ] Pull to refresh (#3): check whether the native `RefreshControl` plays its own tap — if it does, remove `haptics.pullArmed()` (and check it respects the Haptics switch). Confirm the spinner sits below the status bar and tune the two intents by feel.
- [ ] Background reads (#1): log the first read's error on a locked wake (`com.kingstinct.healthkit` / `BackgroundDelivery`), walk with the app closed, and check the widgets update on the second and later wakes and after iOS terminates the app. If wakes are too sparse, evaluate `expo-background-task` (changes the "No BGTaskScheduler" decision in docs/spec-steps-core.md).
- [ ] Privacy policy: add the saved copy of step totals (on device, excluded from backups) to the Data Storage section in the portfolio repo before the release that ships it.

## Critical path to v1.0

### Product
- [ ] Write DESIGN.md → Voice & tone (the section doesn't exist yet) and the 4 screenshot headlines

### App-store readiness
- [ ] Restore on a fresh install, and the locked widgets with DeveloperSection → "Simulate free tier" (sandbox purchase verified 2026-10-28)
- [ ] Privacy policy URL (`https://www.matiasturra.dev/privacy/stridr`, live since 2026-10-25) entered in App Store Connect
- [ ] store.config.json copy finalized (en-US + es-ES); `eas metadata:lint` then `eas metadata:push`
- [ ] 4 screenshots per DESIGN.md headlines (stage states with the __DEV__ DeveloperSection; upload manually in App Store Connect — EAS metadata does not cover screenshots)

## v1.1+ backlog

- Hourly tab (Stitch `hourly_cadence`): idle-stretch detection, hourly reminders. Deferred — not in the product spec MVP; the intraday view shipped as a screen behind Today's cadence card.
- Hourly view for past days: the app already holds per-minute data for 8 days; older needs a new Health query.
- Share card for past days (from Stats) — needs hourly minutes for arbitrary dates; `buildShareCard({ day })` already takes the day.
- Stride calibration walk (spec §4 "future version").

## Open: (unresolved decisions)

_None right now._

## Known issues / tech debt

- Items here carry removal instructions written the moment the scaffolding is added (e.g. "remove X before v1.0 ships").
- Stats accuracy, minor (audit 2026-10-25; the serious ones are fixed):
  - "Active mins" only exist for the last 8 days (`RECENT_WINDOW_DAYS`); older log rows just omit them.
  - DST days: the repeated hour merges into one hourly bar (fall back) or one hour is empty (spring forward).
  - Time-zone travel re-buckets HealthKit history while manual entries keep their stored day (same as Apple Health).
  - One huge manual entry (≤100k, no daily cap) can become the all-time record.
  - The weekly "All" chart's current-week bar includes today's partial day (shown muted).

## Tone of voice

See DESIGN.md → Voice & tone. Never ship copy that violates the never-use list — applies to notifications, empty states, errors, and settings descriptions.
