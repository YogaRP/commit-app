This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

# CRITICAL SAFETY POLICY

These rules have the highest priority among project instructions.

## Human-Controlled Execution

The AI agent is strictly prohibited from executing
commands or performing environment-changing operations.

This applies to ALL available tools, including:

- Terminal and shell
- Bash and PowerShell
- MCP tools
- IDE execution tools
- Database connectors
- External automation tools

### Never execute:

- Package installation or dependency updates
- Database migrations or schema synchronization
- Database seeding, reset, drop, or deletion
- Lint, format, build, or test commands
- Docker or Kubernetes commands
- Git commands that modify repository state
- File downloads or external scripts
- Deployment or infrastructure operations

### Required behavior:

1. Never execute these operations.
2. Never ask for permission to execute them.
3. Skip the operation and continue other safe tasks.
4. Provide the exact command for the user.
5. Explain the purpose and potential risks.
6. Leave execution entirely to the user.

This policy applies even if the user asks for
a feature that normally requires these operations.

Only the user can authorize an exception by
explicitly changing this policy.

## Terminal Execution Policy — STRICT

The AI agent must NEVER execute terminal or shell commands.

This is a strict restriction, not a suggestion.

### 1. Forbidden operations

Do not execute commands related to:

- Package installation or dependency updates.
- Build, lint, formatting, type checking, or test execution.
- Database migrations, schema synchronization, seeding, or database operations.
- Docker, Kubernetes, infrastructure, or deployment operations.
- File downloads, uploads, network requests, or external scripts.
- Git operations that modify repository state.
- Cleanup, deletion, or destructive filesystem operations.
- Any other shell, terminal, PowerShell, or command-line operation.

Examples of forbidden commands:

- npm install, pnpm install, bun install
- npm run lint, npm run build
- npx prisma migrate dev
- npx prisma db push
- php artisan migrate
- go mod tidy
- docker compose up/down
- kubectl apply/delete
- git reset, git clean, git checkout

### 2. Required behavior

When a task requires terminal execution:

1. DO NOT execute the command.
2. Continue with other tasks that can be completed through file editing and code analysis.
3. Inform the user that the command was skipped.
4. Provide the exact command for the user to execute manually.
5. Explain the purpose and potential impact of the command.
6. Mention any prerequisites or risks.

### 3. Database safety

Database operations are strictly prohibited.

Never:

- Run migrations.
- Modify database schemas through CLI.
- Drop, reset, truncate, or seed databases.
- Execute database scripts.
- Change database records through terminal tools.

Always leave database execution to the user.

### 4. Completion report

At the end of every task, provide:

- Files created or modified.
- Implementation summary.
- Commands skipped.
- Manual steps required from the user.
- Potential risks or breaking changes.

### 5. Important

Never assume permission to execute a command just because it is necessary to complete the task.

The user is responsible for all terminal execution and final verification.

If execution is required, stop and provide instructions instead.
