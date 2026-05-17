# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm start` — start Metro in LAN mode (prints QR for Expo Go); requires phone on same Wi-Fi
- `npx expo start --tunnel` — start Metro via ngrok tunnel (works across networks; `@expo/ngrok` is already installed as a devDependency)
- `npm run android` / `npm run ios` / `npm run web` — launch in the corresponding target
- `npm run lint` — ESLint via `expo lint` (flat config in `eslint.config.js`, extends `eslint-config-expo/flat`)
- `npx tsc --noEmit` — type-check the whole project (no `typecheck` script is wired up)
- `npm run reset-project` — **destructive**: moves `app/` and `components/` to `app-example/` and rebuilds a blank `app/`. Confirm with the user before running.
- Installing native modules: use `npx expo install <pkg>`, not `npm install` — it pins to SDK-compatible versions.

No test framework is configured.

## Architecture

**Stack.** Expo SDK 54 + Expo Router 6 (file-based routing) + React 19 + React Native 0.81 + TypeScript strict. New Architecture and React Compiler are both enabled (`app.json` → `experiments.reactCompiler`, `newArchEnabled: true`). `typedRoutes` is on, so Expo Router generates types from the `app/` tree — restart Metro if route types go stale after renames.

**Path alias.** `@/*` resolves to repo root (`tsconfig.json`). Imports are `@/components/...`, `@/lib/...`, etc.

**Routing.** The router tree lives entirely under `app/`:
- `app/_layout.tsx` — root `Stack` wrapping a `ThemeProvider` (React Navigation light/dark theme). Declares `(tabs)` and `modal` screens. `unstable_settings.anchor = '(tabs)'` so deep-linking falls back to the tab group.
- `app/(tabs)/_layout.tsx` — bottom `Tabs`. Tab labels/icons are defined per `<Tabs.Screen>` and `name` must match the file name in `app/(tabs)/`.
- `app/modal.tsx` — modal-presentation screen registered in the root stack.

**State (habits store).** `lib/habits-store.ts` is a **module-singleton store** consumed via `useSyncExternalStore`. There is no Provider — just import the actions (`addHabit`, `removeHabit`, `toggleToday`) and the hook (`useHabitsStore`) anywhere. Notes when extending it:
- State is `{ loaded, habits, completions }` where `completions` is `Record<habitId, YYYY-MM-DD[]>`.
- Every mutation calls `setState` → `emit()` to wake subscribers, then `persist()` to write the `habits.v1` AsyncStorage key. If you add new state fields, update both the `State` type and the `persist`/`loadHabits` round-trip.
- `loadHabits()` is idempotent (guards on `state.loaded`) and seeds three demo habits on first run when storage is empty. Each screen calls it from a `useEffect` — keep that pattern when adding new screens that need habits.
- Date keys come from `todayKey()` (local time, `YYYY-MM-DD`). Don't substitute `toISOString().slice(0,10)` — that's UTC and will flip a day around midnight in some timezones.

**Theming.** `constants/theme.ts` holds the `Colors.light` / `Colors.dark` palette and platform-specific `Fonts`. UI code reads colors through `useThemeColor` (returns one color per call) or `useColorScheme()` + `Colors[scheme]`. `ThemedText` / `ThemedView` are the preferred primitives for anything that needs to flip with the system theme.

**Icons.** `components/ui/icon-symbol.tsx` is the cross-platform icon component (SF Symbols on iOS, Material Icons elsewhere via a manual `MAPPING` object). **Before using a new icon name, add it to that `MAPPING`** — there is no automatic fallback. Web/Android will render nothing for unmapped names.

**Persistence.** AsyncStorage (`@react-native-async-storage/async-storage`) is the only persistence layer. All app data is under a single namespaced key (`habits.v1`); bump the suffix when introducing breaking schema changes and add a migration path in `loadHabits`.
