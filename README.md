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
schema migrations, and provides repositories plus development reset/seed
utilities. Migration version 2 adds saved custom reminder messages.

## M3 Activities

The Activities screen supports listing active, inactive, and archived
activities. Add/edit routes cover names, descriptions, optional targets,
weekday schedules, presets, lifecycle changes, and prospective configuration
versions.

## M8 Reminders

Android reminders use `expo-notifications` and a dedicated
`commitment-reminders` channel. Settings let users enable reminders, choose a
daily time window and interval, and add, edit, or remove custom notification
text. Saved custom messages are used sequentially in their configured order,
wrapping back to the first message after the last. When no custom messages
exist, a summary of today's completed activities is used. The title remains
"Commit".

The app schedules one-off reminders for the current local day and reconciles
them when it opens or returns to the foreground, after activity changes, after
settings are saved, and at midnight while it remains active. If the app is
closed over midnight, it refreshes the next day's schedule on the next launch.
Delivery is best-effort and may be affected by notification permission,
force-stop, Do Not Disturb, or device battery policies. Rebuild the Android
development app after adding or changing the native notifications module or
its Expo config plugin. A short interval schedules one separate notification
for every interval within the configured window, so shorter intervals create
more pending Android alarms.
