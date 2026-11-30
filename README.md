# Commit

Commit is an offline-first Android accountability app built with Expo,
React Native, Expo Router, and SQLite.

## MVP documentation

- [Project summary](./Commit_Project_Summary.md)
- [MVP roadmap](./Commit_MVP_Roadmap.md)

## M2 SQLite setup

Before running or testing M2, install and link the SDK-compatible SQLite
dependency:

```sh
npx expo install expo-sqlite
npm install
```

Then run:

```sh
npx expo start
npx expo run:android
npm run lint
npm run typecheck
```

The M2 database module initializes `commit.db`, enables foreign keys, applies
schema migration version 1, and provides repositories and a development seed
utility. Database tests and device verification still require the dependency
and Android runtime to be available.

## M3 activity management

The Activities screen now lists active, inactive, and archived activities.
Add and edit routes support names, descriptions, targets, weekday schedules,
presets, lifecycle changes, and prospective effective dates. Configuration
edits create versioned snapshots rather than deleting previous history.

## Confirmed MVP defaults

- Platform: Android only
- Minimum Android SDK: API 26 (Android 8.0)
- Android application ID: `com.commitapp.commit`
- Initial app version: `1.0.0`
- Theme: dark-only
- Storage: local SQLite; no account or backend

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
