# Commit

Commit is an offline-first Android accountability app built with Expo,
React Native, Expo Router, and SQLite.

## MVP documentation

- [Project summary](./Commit_Project_Summary.md)
- [MVP roadmap](./Commit_MVP_Roadmap.md)

## Confirmed MVP defaults

- Platform: Android only
- Minimum Android SDK: API 26 (Android 8.0)
- Android application ID: `com.commitapp.commit`
- Initial app version: `1.0.0`
- Theme: dark-only
- Storage: local SQLite; no account or backend

## Get started

Install dependencies and refresh the Metro cache:

```sh
npm install
npx expo start --clear
```

For Android development builds:

```sh
npx expo run:android
```

## Styling

The app uses NativeWind v5 (release candidate) with Tailwind CSS v4. Screen
styles use `className` utilities. Shared UI components are in `src/components`,
and file-based routes are in `src/app`.

NativeWind v5 is pre-release software. Its documented compatibility baseline
may differ from this project's Expo SDK, so verify the app on Android after
installing and before continuing feature work.

## M2 SQLite

The database module initializes `commit.db`, enables foreign keys, applies
schema migration version 1, and provides repositories plus development
reset/seed utilities.

## M3 Activities

The Activities screen supports listing active, inactive, and archived
activities. Add/edit routes cover names, descriptions, optional targets,
weekday schedules, presets, lifecycle changes, and prospective configuration
versions.
