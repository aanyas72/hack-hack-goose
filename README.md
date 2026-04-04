# Wild Goose Chase

Mobile app built with [Expo](https://expo.dev) and [React Native](https://reactnative.dev), using [Expo Router](https://docs.expo.dev/router/introduction/) for file-based routing and [Supabase](https://supabase.com) for the backend.

## Requirements

- Node.js (LTS recommended)
- npm

For device testing: [Expo Go](https://expo.dev/go), or a local [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/) / [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/).

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure environment variables. Create a `.env` file in the project root with:

   - `EXPO_PUBLIC_SUPABASE_URL` — your Supabase project URL
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY` — your Supabase anonymous (publishable) key

   The app reads these in `lib/supabase.ts`.

## Run the app

```bash
npx expo start
```

Or use `npm start`. From the dev server UI you can open the app in Expo Go, a simulator/emulator, or a [development build](https://docs.expo.dev/develop/development-builds/introduction/).

Platform-specific shortcuts:

```bash
npm run android
npm run ios
npm run web
```

## Project layout

- `app/` — screens and routes (Expo Router)
- `lib/` — shared clients and utilities (including Supabase)
- `supabase/` — SQL schema and migrations for the database

Edit files under `app/` to change UI and navigation.

## Scripts

| Command | Description |
|--------|-------------|
| `npm start` | Start the Expo dev server |
| `npm run android` / `ios` / `web` | Start with a specific platform |
| `npm run lint` | Run ESLint (Expo config) |
| `npm run reset-project` | Move starter code to `app-example` and create a fresh `app/` directory |

## Learn more

- [Expo documentation](https://docs.expo.dev/)
- [Expo Router](https://docs.expo.dev/router/introduction/)
- [Supabase JavaScript client](https://supabase.com/docs/reference/javascript/introduction)

## Community

- [Expo on GitHub](https://github.com/expo/expo)
- [Expo Discord](https://chat.expo.dev)
