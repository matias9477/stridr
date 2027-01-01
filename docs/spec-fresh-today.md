# Spec: Fresh data and a legible Today

Status: drafted 2027-01-01 from GitHub issues #1, #2, #3 and #5. Where an issue left a choice open, this takes the issue's own suggestion; **not yet reviewed in an interview.** Everything here is **free** (docs/spec-pro-split.md keeps Today free). Out of scope: `expo-background-task`, past days in the hourly view, Android.

Workflow: commit this spec first, then implement in §Implementation order. The spec is the authority — deviations get written back here before they land.

## 1. Last known numbers and reliable background refresh (#1)

### Semantics

- A failed Health read never means "no steps".
- A read that fails while the app is in the background is **unknown**: no error state, widgets and nudge untouched.
- The last successful read is saved on the device, for display only. Apple Health stays the source of truth.
- Yesterday's total is never shown as today's. With a copy from an earlier day, past days show and today loads until the first read.
- The full error state appears only when a read made with the app open failed **and** there are no numbers for what the card shows. Otherwise the numbers stay and the sync line offers the retry.
- Widgets, the pace nudge and the goal haptic act only on a successful read made by this process, never on the restored copy.
- A failure while checking Health access is a failed read, not "unavailable". It never clears the saved copy.
- Step-change subscription happens only after `configureBackgroundTypes` resolves: configuring tears down callbacks registered before it (`@react-native-healthkit/core`, `BackgroundDeliveryManager.configure`).

### Side effects

1. AsyncStorage key `health-snapshot`: written after each successful read with Health access; removed when access is `notRequested` or `unavailable`. AsyncStorage is excluded from device backups by default (App Review 5.1.3).
2. No database or schema change.

### Module

`src/features/health/`: `health-snapshot.ts` (pure serialize/parse), `health-store.ts` (restore before the first read; `syncedDay`, `liveDay`, `observersReady`).

## 2. Pull to refresh (#3)

- Today and Stats only, through an optional prop on `Screen`, using the native `RefreshControl`.
- UIKit fires `onRefresh` as soon as the pull passes the threshold. We keep the native control: one light tap and the spinner at the threshold, and **the read starts when the finger lifts**.
- The spinner shows only for pulls, stays at least `DURATION.refreshHold`, and current numbers stay on screen.
- Haptics: `pullArmed` at the threshold; `refreshed` on success; `warning` on failure; nothing at the end without Health access.

## 3. Hourly view (#2)

- Route `/details/hourly` (modal). Tapping the cadence card opens it; a chevron marks the card as tappable.
- 24-hour chart; tapping a bar shows its range and exact steps. The busiest hour is selected on open.
- List of the hours that have steps. Manual steps are a separate line (no time of day), followed by today's total.
- Highlight **only the busiest hour** (later hour wins a tie, as the peak tile). The current hour gets a dot under the baseline. Past hours without steps and future hours use different stubs. The screen says what the highlight means. `DESIGN.md` → Step Histograms is updated to match.

## 4. Clear cards with details (#5)

| Card | Label | Value | Caption |
|---|---|---|---|
| Peak | Busiest hour / Hora pico | 14:00 `–15:00` | 1,240 steps |
| Active | Active time / Tiempo activo | 1h 14m | Minutes with 60+ steps |

- The full hour range does not fit at value size, so the end time sits in the small unit slot. (The issue's fallback, range in the caption, wrapped on an iPhone 18 Pro and broke the row's alignment.)
- `StatTile` gets optional press support; tiles elsewhere are unchanged. Tappable tiles show a chevron and read as one VoiceOver button.
- Tappable when ready or empty; not while loading or failed, so the retry never competes with the tile press.
- `/details/average`, `/details/distance`, `/details/active-time` (modals, one shared layout, one button to close); the peak tile opens `/details/hourly`. Each says in a sentence or two what the number is.
- Average: the 7 days and the 7 before. Distance: steps × step length, its source, links to change step length and unit. Active: minutes, average pace, the 60-step rule, and a note when manual steps are left out.
- Tiles and detail screens share one status function per metric, so they cannot disagree.

## Cross-cutting obligations

- i18n keys in both `en.json` and `es.json`, same change.
- Semantic tokens only; loading, error, empty and no-access states.
- Jest tests for pure logic and the health store.
- Commit series: `fix(health)`, `feat(today)` pull to refresh, `feat(today)` hourly view, `feat(today)` card details.

## Implementation order

1. #1 — changes how a refresh reports failure, which #2 reads.
2. #3 — small, builds on 1.
3. #2 — creates the screen the peak card opens.
4. #5 — plugs into 3.

## Out of scope

Background-task fallback (only if device testing shows wakes are too sparse), past days in the hourly view, GPS distance, changing the 60-step rule, changes to widgets or the share card design.
