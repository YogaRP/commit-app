# Commit --- MVP Development Roadmap & Task Breakdown

**Roadmap version:** 1.0\
**Platform:** Android\
**Approach:** Milestone-based, testable delivery\
**Rule:** Do not start the next milestone until the current milestone's
acceptance criteria pass.

------------------------------------------------------------------------

## How to use this roadmap

-   Complete tasks in order unless a dependency is explicitly noted.
-   Keep each milestone small enough to build and verify independently.
-   Prefer a working vertical slice over building every screen before
    connecting data.
-   Test on a real Android device regularly, especially notification
    behavior.
-   Keep the product scope aligned with the Commit MVP summary. Put new
    ideas into a post-MVP backlog instead of adding them mid-milestone.

## Milestone overview

**Current implementation progress:** M0 ready; M1 complete; M2–M7 implementation
added; M8 implementation added, Android validation outstanding; M9 QA and M10
release remain.

  -----------------------------------------------------------------------
  Milestone               Focus                   Deliverable
  ----------------------- ----------------------- -----------------------
  M0                      Project preparation     Decisions, repo,
                                                  tooling ready

  M1                      Expo foundation         App boots with
                                                  navigation and theme

  M2                      SQLite foundation       Database, migrations,
                                                  repositories

  M3                      Activity management     Create, edit, archive,
                                                  restore activities

  M4                      Daily commitments       Date-based checklist
                                                  generation and
                                                  completion

  M5                      Streak engine           Individual and Together
                                                  Streak calculations

  M6                      Groups management       Group CRUD and schedule
                                                  validation

  M7                      History and dashboard   Real data shown in core
                                                  screens

  M8                      Reminder system         Configurable recurring
                                                  Android reminders

  M9                      Reliability and QA      Recovery, edge cases,
                                                  device testing

  M10                     Release preparation     Production APK/AAB and
                                                  release checklist
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# M0 --- Project preparation

**Status:** Repository and in-workspace decisions are ready. Android SDK,
emulator, physical-device, and issue-board setup remain external
development-machine tasks.

**Goal:** Confirm the MVP contract and prepare the development
environment before writing application features.

### Tasks

-   [x] Create Git repository for Commit.
-   [x] Add README with project purpose and setup instructions.
-   [x] Add the PRD / project summary document.
-   [x] Add this roadmap document.
-   [x] Confirm Android target device and minimum supported Android
    version.
-   [x] Install Node.js LTS and package manager.
-   [ ] Install Android Studio and Android SDK.
-   [ ] Configure emulator and verify a physical Android device can be
    used for debugging.
-   [ ] Create a basic issue/task board using these milestones.
-   [x] Decide package name / Android application ID.
-   [x] Decide initial app version and naming conventions.

### Acceptance criteria

-   Repository is created and documented.
-   Development machine can build and run a minimal Android app.
-   Product scope and known Android notification limitations are
    documented.

**Do not build:** backend, authentication, cloud database, or sync.

------------------------------------------------------------------------

# M1 --- Expo foundation and navigation

**Status:** Complete in the current scaffold. `lint` and `typecheck` pass.

**Goal:** Create the app shell and make the primary navigation usable.

### Tasks

-   [x] Initialize Expo project with TypeScript.
-   [x] Configure Expo Router.
-   [x] Create Home, Activities, Groups, and History tab routes.
-   [x] Create Settings route outside the tab bar.
-   [x] Configure dark-only theme and shared design tokens.
-   [x] Add reusable layout primitives: screen container, card, and
    empty state.
-   [x] Configure safe areas.
-   [ ] Configure keyboard handling.
-   [x] Add app icon and splash placeholder.
-   [x] Add linting and formatting.
-   [x] Add an error boundary / basic error presentation.
-   [ ] Create an Android development build workflow.

### Acceptance criteria

-   App launches on Android.
-   All four tabs navigate correctly.
-   Settings is reachable.
-   Dark theme is consistent.
-   No business logic or database dependency is required yet.

------------------------------------------------------------------------

# M2 --- SQLite foundation and migrations

**Status:** Complete from the user's completed setup and implementation.

**Status:** In progress. Schema, domain types, repositories, migration,
transaction helpers, and seed/reset utilities are added. Dependency installation,
tests, and Android runtime verification remain.

**Goal:** Establish reliable local persistence before implementing
feature screens.

### Tasks

-   [ ] Install and configure `expo-sqlite` (package manifest and app plugin
    prepared; run `npx expo install expo-sqlite`).
-   [x] Create database initialization module.
-   [x] Enable SQLite foreign key enforcement on connections.
-   [x] Implement schema migration mechanism using `PRAGMA user_version`
    or a migrations table.
-   [x] Create tables:
    -   [x] `activities`
    -   [x] `activity_config_versions`
    -   [x] `activity_config_days`
    -   [x] `together_groups`
    -   [x] `group_config_versions`
    -   [x] `group_config_members`
    -   [x] `group_config_days`
    -   [x] `daily_activity_records`
    -   [x] `daily_group_records`
    -   [x] `daily_group_record_items`
    -   [x] `app_settings`
-   [x] Add foreign keys, unique constraints, and useful indexes.
-   [x] Add TypeScript domain types.
-   [x] Add repositories for activities, activity configurations,
    groups, group configurations, daily records, and settings.
-   [x] Add transaction helpers.
-   [ ] Add database tests for migrations, constraints, and repository
    operations.
-   [x] Add a development-only database reset/seed utility.

### Acceptance criteria

-   Database initializes on a fresh install.
-   Migrations can be applied safely.
-   Foreign keys and unique constraints work.
-   Repositories can create and retrieve test records.
-   Reopening the app preserves persisted data.

------------------------------------------------------------------------

# M3 --- Activity management

**Status:** Complete implementation; acceptance verification remains under
the user's milestone-end validation.

**Goal:** Let users manage the commitments that drive the rest of the
app.

### Tasks

-   [x] Build Activities list screen.
-   [x] Build Add Activity form.
-   [x] Build Edit Activity form.
-   [x] Validate required activity name.
-   [x] Require at least one active day.
-   [x] Add optional description.
-   [x] Add optional target value and unit.
-   [x] Add weekday selector and useful presets (weekdays, weekend,
    every day).
-   [x] Implement activity configuration version creation.
-   [x] Implement effective-date handling for edits.
-   [x] Implement deactivate and reactivate.
-   [x] Implement archive.
-   [x] Implement restore from archive.
-   [x] Keep old configuration versions available for historical
    records.
-   [x] Add empty states and validation/error states.

### Acceptance criteria

-   User can create, edit, deactivate, archive, and restore an activity.
-   Schedule changes create a new version rather than rewriting old
    configuration.
-   Archived activities no longer generate future commitments after
    their effective date.
-   Historical configuration remains queryable.
-   Duplicate or invalid schedules are rejected.

------------------------------------------------------------------------

# M4 --- Daily commitment engine and completion

**Status:** Implemented local-date reconciliation, scheduled checklist
generation, direct completion, undo, and previous-day missed finalization.

**Goal:** Generate the correct daily checklist and support direct
completion.

### Tasks

-   [x] Implement local date and timezone utility.
-   [x] Define local commitment date format (`YYYY-MM-DD`).
-   [x] Define UTC timestamp format for events.
-   [x] Implement lookup of the activity configuration effective on a
    given date.
-   [x] Implement scheduled-day detection.
-   [x] Generate daily activity records for active activities scheduled
    on each date.
-   [x] Add unique constraint handling so generation is idempotent.
-   [x] Implement reconciliation for dates missed while the app was
    closed.
-   [x] Finalize previous-day pending activity records as missed.
-   [x] Build Today's Activities checklist.
-   [x] Implement direct completion.
-   [x] Store completion timestamp.
-   [x] Implement undo/correction before the day closes.
-   [x] Wrap completion and related record updates in a SQLite
    transaction.
-   [x] Refresh dashboard progress after completion.
-   [x] Ensure unscheduled and inactive days do not create missed
    records.

### Acceptance criteria

-   Today's checklist contains only activities scheduled for the local
    date.
-   Running daily generation more than once creates no duplicates.
-   Completion persists after app restart.
-   Undo works while the day is open.
-   A pending scheduled activity becomes missed after its day ends.
-   Unscheduled days do not break streaks or create failed records.
-   App recovery after several closed days reconciles every affected
    date.

------------------------------------------------------------------------

# M5 --- Streak calculation engine

**Status:** Pure individual streak calculation and current-daily snapshot
recalculation are implemented. Together Streak remains after M6 group
configuration.

**Goal:** Implement correct, testable individual and group streak rules
before polishing the UI.

### Tasks

-   [x] Define a pure individual streak calculation function.
-   [x] Increment current streak for a completed scheduled date.
-   [x] Reset current streak for a missed scheduled date.
-   [x] Skip unscheduled and inactive dates.
-   [x] Preserve longest streak.
-   [x] Persist streak snapshots on daily records.
-   [x] Define behavior when a current-day completion is undone.
-   [x] Implement group evaluation calculation using the group
    configuration effective on the evaluation date.
-   [x] Require every group member's daily record to be completed.
-   [x] Reset group current streak when an evaluation date is missed.
-   [x] Skip non-evaluation dates.
-   [x] Persist group streak snapshots.
-   [x] Recalculate affected current-day results after completion is
    undone.
-   [ ] Add unit tests for streak sequences and configuration
    transitions.

### Acceptance criteria

-   Individual streak handles consecutive scheduled days correctly.
-   Unscheduled days do not break individual streaks.
-   Longest streak never decreases.
-   Together Streak increments only when every member is completed on
    the same evaluation date.
-   Non-evaluation dates do not break Together Streak.
-   A missed evaluation date resets current group streak.
-   Configuration changes preserve the previous streak baseline.
-   Undoing today's completion produces correct updated streak results.

------------------------------------------------------------------------

# M6 --- Together Streak group management

**Status:** Create/list flows, automatic intersection, custom-day validation,
and versioned group persistence are implemented. Edit/archive flows are also
included.

**Goal:** Let users create and manage groups with automatic or custom
evaluation schedules.

### Tasks

-   [x] Build Groups list screen.
-   [x] Build Create Group form.
-   [x] Build Edit Group form.
-   [x] Add group name validation.
-   [x] Require at least two selected activities.
-   [x] Allow an activity to belong to multiple groups.
-   [x] Implement automatic schedule calculation as the intersection of
    member active days.
-   [x] Implement custom evaluation schedule selection.
-   [x] Validate custom days against all member schedules.
-   [x] Explain and block an empty automatic intersection.
-   [x] Create versioned group configurations.
-   [x] Implement effective-date changes for group name, membership,
    schedule, and status.
-   [x] Implement group deactivation/archive and restoration if included
    in the group lifecycle UI.
-   [x] Handle activity archive/deactivation when the activity is still
    a group member.
-   [x] Preserve prior group evaluation records and membership
    snapshots.

### Acceptance criteria

-   User can create multiple groups.
-   Every group has at least two members.
-   An activity can be in multiple groups.
-   Automatic schedule is calculated correctly.
-   Custom schedule is validated.
-   Group edits do not rewrite past evaluations.
-   Group evaluation after a configuration change uses the new version
    on its effective date.
-   The app explains conflicts instead of silently creating impossible
    group schedules.

------------------------------------------------------------------------

# M7 --- Dashboard, history, and settings

**Status:** Real dashboard summaries, date history records, and persisted
reminder settings UI are implemented.

**Goal:** Connect persisted domain data to the user-facing screens.

### Tasks

## Dashboard

-   [x] Show local date.
-   [x] Show today's completion count and progress.
-   [x] Show today's activity checklist.
-   [x] Show Individual Streak summary.
-   [x] Show Together Streak summary.
-   [x] Add Quick Add Activity shortcut.
-   [x] Add navigation to settings and relevant detail screens.
-   [x] Add empty state for a user with no activities.

## Activities and groups

-   [ ] Show current streak and schedule in activity list.
-   [ ] Show group current/longest streak and member summary.
-   [x] Add archive/restore views or filters.

## History

-   [x] Build date selection / basic calendar navigation.
-   [x] Show daily activity records for selected date.
-   [x] Show status and completion time.
-   [x] Show group evaluation results and member outcomes.
-   [x] Ensure historical names and targets use snapshots, not current
    configuration.

## Settings

-   [x] Build reminder settings UI.
-   [x] Persist reminder enabled state.
-   [x] Persist start time, end time, and interval.
-   [x] Persist device timezone identifier.

### Acceptance criteria

-   Dashboard reflects database state after app restart.
-   Home prioritizes today's checklist and progress.
-   Both streak types are visible in summary form.
-   History shows the configuration and activity names that applied at
    the time.
-   Settings survive app restarts.

------------------------------------------------------------------------

# M8 --- Reminder and Android notification system

**Goal:** Deliver useful recurring visual reminders within Android's
actual scheduling and background limits.

### Tasks

-   [x] Configure `expo-notifications`.
-   [x] Configure Android notification channel(s).
-   [x] Request notification permission at an appropriate point in
    onboarding/settings.
-   [x] Build notification permission/status UI.
-   [x] Implement calculation of reminder times from start, end, and
    interval.
-   [x] Schedule or update reminders based on today's outstanding
    commitments.
-   [x] Use one summary notification rather than one notification per
    activity.
-   [x] Stop/cancel reminders when all today's commitments are complete.
-   [x] Ensure dismissing a notification does not permanently disable
    future reminders.
-   [x] Reconcile notification schedules on app launch/resume and after
    settings changes.
-   [x] Handle no scheduled activities.
-   [x] Handle notification permission revocation.
-   [x] Add, edit, and remove custom notification text; choose a saved
    message randomly for each scheduled reminder.
-   [ ] Test app process termination and device reboot behavior.
-   [ ] Test battery optimization and Do Not Disturb behavior.
-   [ ] Investigate ongoing notification only after standard reminders
    work.
-   [ ] Add Kotlin native integration only if a tested requirement
    cannot be met with Expo APIs.

**Implementation status:** Core scheduling and settings are implemented but
have not yet been validated on an Android device. One-off reminders are
scheduled for the current local day and reconciled on launch, resume, activity
changes, settings saves, and local midnight while the app remains active. If
the app is closed over midnight, the next day's schedule is created when it is
opened again. Custom text is chosen when reminders are scheduled; if no custom
messages are saved, the body uses a completion summary. Android delivery is
best-effort and can be affected by force-stop, Do Not Disturb, and device
battery policies.

### Acceptance criteria

-   User can configure reminder start, end, and interval.
-   Reminders respect configured time boundaries.
-   With no custom message configured, one summary notification reflects
    current progress; otherwise, the body uses a randomly selected saved
    message and the title remains "Commit".
-   Future reminders remain scheduled after a notification is dismissed,
    subject to Android behavior.
-   Reminders stop when all scheduled activities are complete.
-   No reminder is sent if there are no scheduled commitments.
-   Limitations caused by Android permissions, DND, force-stop, and OEM
    battery policies are documented.
-   No claim is made that notifications are impossible to dismiss or
    guaranteed under every system condition.

------------------------------------------------------------------------

# M9 --- Reliability, edge cases, and QA

**Goal:** Verify that the app remains correct across date boundaries,
configuration changes, and real Android behavior.

### Functional test checklist

-   [ ] First launch with no activities.
-   [ ] Create an activity with every day selected.
-   [ ] Create an activity with weekdays only.
-   [ ] Create an activity with one active day.
-   [ ] Edit activity schedule effective tomorrow.
-   [ ] Deactivate and reactivate an activity.
-   [ ] Archive and restore an activity.
-   [ ] Complete and undo today's activity.
-   [ ] Miss a scheduled activity.
-   [ ] Skip an unscheduled date.
-   [ ] Create a group with automatic schedule.
-   [ ] Create a group with custom schedule.
-   [ ] Reject a group with fewer than two members.
-   [ ] Reject an invalid custom schedule.
-   [ ] Remove a member from a group prospectively.
-   [ ] Archive an activity that is currently a group member.
-   [ ] Verify individual and group streak after every case.
-   [ ] Verify history is unchanged after configuration updates.

### Date and recovery tests

-   [ ] App remains closed across midnight.
-   [ ] App remains closed for several days.
-   [ ] Device reboots.
-   [ ] Device timezone changes.
-   [ ] Device clock changes manually.
-   [ ] Daylight-saving transition, where applicable.
-   [ ] User changes timezone while a day is open.
-   [ ] Duplicate reconciliation attempts.
-   [ ] Database migration from previous schema version.

### Notification tests

-   [ ] Permission granted.
-   [ ] Permission denied.
-   [ ] Permission revoked later.
-   [ ] Notification dismissed.
-   [ ] App process terminated.
-   [ ] Device rebooted.
-   [ ] DND enabled.
-   [ ] Battery optimization enabled.
-   [ ] All activities completed.
-   [ ] No activity scheduled.
-   [ ] Reminder settings changed during the day.

### Acceptance criteria

-   No duplicate daily or group records.
-   No historical records are silently rewritten.
-   Streak results match documented rules.
-   App recovers correctly after being closed.
-   Notification behavior and limitations are verified on at least one
    physical Android device; test additional manufacturers if possible.
-   No critical crash or data-loss issue remains.

------------------------------------------------------------------------

# M10 --- Release preparation

**Goal:** Produce a stable installable Android release.

### Tasks

-   [ ] Set app name, package ID, version, and build number.
-   [ ] Finalize app icon and splash screen.
-   [ ] Review app permissions and remove unnecessary permissions.
-   [ ] Configure EAS production build profile.
-   [ ] Build release APK for direct testing.
-   [ ] Build AAB if preparing for Google Play.
-   [ ] Test clean install.
-   [ ] Test upgrade from previous build.
-   [ ] Verify database persists through app updates.
-   [ ] Verify archive and history behavior after upgrade.
-   [ ] Add user-facing privacy/data note explaining local storage and
    data deletion on app removal.
-   [ ] Prepare release notes.
-   [ ] Tag release in Git.

### Acceptance criteria

-   A production build installs and launches on the target Android
    device.
-   Core MVP journeys pass.
-   Data survives normal app restarts and app updates.
-   No unnecessary permissions are requested.
-   Release artifact and source tag are recorded.

------------------------------------------------------------------------

## Suggested implementation order

The critical path is:

``` text
M0 Project preparation
  ↓
M1 Expo foundation
  ↓
M2 SQLite foundation
  ↓
M3 Activity management
  ↓
M4 Daily commitments
  ↓
M5 Streak engine
  ↓
M6 Together groups
  ↓
M7 Dashboard and history
  ↓
M8 Notifications
  ↓
M9 Reliability and QA
  ↓
M10 Release
```

Some UI work in M7 can be developed earlier with mock data, but it
should not be considered complete until connected to real repositories
and domain services.

## Recommended development discipline

For every milestone:

1.  Create a branch or a focused set of commits.
2.  Implement the smallest complete behavior.
3.  Add tests for business rules before polishing UI.
4.  Run on Android emulator.
5.  Verify on a physical device for OS-sensitive behavior.
6.  Update README and this roadmap if decisions change.
7.  Mark the milestone complete only when acceptance criteria pass.

## Post-MVP backlog (do not implement yet)

-   Cloud backup and synchronization.
-   iOS support.
-   Notification action buttons.
-   Advanced analytics and heatmaps.
-   Activity icons and customization.
-   Gamification and rewards.
-   AI assistant.
-   Widgets.
-   Export/import of history.
-   Multiple reminder profiles.

**MVP completion means the user can manage commitments, complete daily
activities, receive practical reminders, track both streak types, and
trust that historical records remain consistent---all without an account
or backend.**
### Tasks

-   [x] Define a pure individual streak calculation function.
-   [x] Increment current streak for completed scheduled dates.
-   [x] Reset current streak for missed scheduled dates.
-   [x] Skip unscheduled dates.
-   [x] Preserve longest streak.
-   [x] Persist individual streak snapshots on daily records.
-   [x] Recalculate the current-day result after undo.
-   [ ] Implement Together Streak calculation (deferred to M6).
-   [ ] Add unit tests for streak sequences (final validation).
