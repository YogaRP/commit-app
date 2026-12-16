# Commit --- Project Summary & Technical Blueprint

**Document version:** 1.0\
**Product version:** MVP\
**Platform:** Android\
**Status:** Product decisions and initial technical direction
consolidated\
**Last updated:** 2026-11-30

------------------------------------------------------------------------

## 1. Product overview

**Commit** is a local-first personal accountability app. It helps a user
maintain recurring commitments---such as language learning, programming
study, exercise, and reading---through daily checklists, recurring
visual reminders, and streak tracking.

The goal is not to create a complex habit-tracking game. Commit should
make it easy to see what needs to be done today, record completion, and
understand consistency over time.

### Product principle

> Consistency should reflect reality, not force users to fake progress.

When a user's circumstances change, they should be able to adjust or
archive commitments without rewriting past records or pretending that
old commitments were completed.

## 2. Target use cases

Initial example activities:

  Activity                    Active days                 Optional target
  --------------------------- --------------------------- -----------------
  Japanese learning           Every day                   30 minutes
  IT / programming learning   Monday--Friday              1 hour
  Exercise                    Monday, Wednesday, Friday   30 minutes
  Reading                     Every day                   10 pages

Users can create their own activities and schedules.

## 3. Confirmed product decisions

  -----------------------------------------------------------------------
  Area                                Decision
  ----------------------------------- -----------------------------------
  Platform                            Android only for MVP

  Theme                               Dark mode only

  Navigation                          Bottom navigation

  Main dashboard focus                Today's activities and progress

  Dashboard streaks                   Show both Individual and Together
                                      streak summaries

  Completion interaction              Direct check; tap to complete

  Completion correction               Allow undo while the day is still
                                      open

  Activity deletion                   Archive / soft delete

  Archive recovery                    Archived activities can be restored

  Timezone                            Follow the device's local timezone

  History retention                   Keep history indefinitely unless
                                      app data is deleted

  Data architecture                   Local-first; SQLite; no backend or
                                      account

  Activity targets                    Optional and informational, not a
                                      completion requirement

  Completion entry                    Inside the app, not from
                                      notification actions

  Backdated completion                Out of MVP scope

  Together groups                     Multiple groups; an activity may
                                      belong to multiple groups

  Group members                       Minimum two activities

  Group schedule                      Automatic intersection by default,
                                      or custom override

  Configuration changes               Apply prospectively from an
                                      effective date; preserve history
  -----------------------------------------------------------------------

## 4. Core features

### 4.1 Activities

Each activity has: - Name (required). - Description (optional). - Active
days (at least one required). - Target value and unit (optional). -
Lifecycle status: active, inactive, or archived.

Users can create, edit, deactivate, archive, and restore activities.
Historical records remain available after archiving.

### 4.2 Daily commitments

At the start of each local calendar day, Commit determines which active
activities are scheduled for that day and creates daily records for
them.

Daily statuses: - `pending` - `completed` - `missed`

Unscheduled or inactive days do not create failed commitments and do not
break streaks.

If the app was not open at midnight, it reconciles missing dates the
next time it runs. Reconciliation must be idempotent and process every
date that was missed, not just the current date.

### 4.3 Completion

-   Tap a pending checklist item to mark it completed.
-   Store `completed_at`.
-   Update relevant individual and group streak records transactionally.
-   Allow undo/correction while the commitment day is still open.
-   No notification action button for completion in MVP.
-   No backdated completion in MVP.

### 4.4 Reminders and notifications

Users configure the start time, end time, and reminder interval. Users may
also add, edit, or remove custom notification text.

An hourly interval is a suggested default, not a fixed requirement.

Saved custom messages are used sequentially in their configured order, wrapping
back to the first message after the last.
When no custom messages exist, it uses a summary of today's progress. The
notification title remains "Commit". Reminders repeat according to the
configured interval. Dismissing a notification must not permanently disable
future reminders. Stop reminders when all scheduled activities are completed.
Do not send reminders when there are no scheduled activities, or before the
start time or after the end time. Visual reminders are prioritized;
sound/vibration and DND bypass are not required. An ongoing notification may be
explored, but Android does not guarantee an app can make a notification
impossible to dismiss. Test behavior on real devices, including app
termination, reboot, battery restrictions, notification permissions, and Do
Not Disturb.

### 4.5 Individual streak

-   Increment when an activity is completed on a scheduled day.
-   Unscheduled days do not break the streak.
-   A scheduled day missed at the end of that local day resets current
    streak to zero.
-   Longest streak is retained.
-   Streak history must be traceable to daily activity records.

### 4.6 Together Streak

A Together Streak evaluates a group of at least two activities.

Schedule modes: - **Automatic:** intersection of the active days of all
current group members. - **Custom:** user-selected days that override
automatic scheduling.

Recommended validation: custom evaluation days must be within the
intersection of all members' active days. If the intersection is empty,
require the user to adjust activity schedules or group membership rather
than silently creating impossible evaluations.

Rules: - All group members must be completed on the same evaluation
date. - If all are completed, group streak increments. - If any member
remains incomplete at the end of an evaluation date, current group
streak resets to zero. - Dates outside the group's evaluation schedule
do not break the streak. - Each group is evaluated independently. -
Preserve the current streak when a configuration change becomes
effective; subsequent evaluations use the new configuration.

### 4.7 History and statistics

MVP history includes: - Date. - Activity name snapshot. - Status. -
Completion timestamp. - Configuration version applicable to that date. -
Individual and group streak snapshots.

Basic statistics: - Current and longest streak per activity. - Current
and longest streak per group. - Total completed activities. - Historical
daily records.

No advanced analytics or complex calendar visualization is required for
MVP.

## 5. Navigation and user journeys

### 5.1 Bottom navigation

Four primary destinations:

1.  **Home** --- today's progress, checklist, Individual and Together
    streak summaries, quick add.
2.  **Activities** --- list, create, edit, archive, restore, and
    deactivate activities.
3.  **Groups** --- manage Together Streak groups and their schedules.
4.  **History** --- inspect past daily commitments and outcomes.

Settings is accessible from the dashboard header or a secondary menu. It
contains reminder preferences.

### 5.2 Main user journeys

**First-time setup** 1. Open Commit. 2. See an empty dashboard. 3. Add
activities and select active days. 4. Optionally add targets. 5.
Configure reminder times and interval. 6. Create Together Streak groups
if desired.

**Daily use** 1. Open Home. 2. Review today's progress and scheduled
activities. 3. Complete activities with direct checklist taps. 4. Review
updated streaks. 5. Reminders stop once all today's commitments are
complete.

**Manage commitments** 1. Open Activities or Groups. 2. Edit schedules,
membership, or status. 3. Confirm the effective date. 4. Keep all
earlier history unchanged. 5. Use the new configuration for future
dates.

## 6. Screen inventory and wireframe direction

### Home / Dashboard

Recommended content order: 1. Date and settings shortcut. 2. Today's
progress count and progress bar. 3. Today's activity checklist. 4.
Individual streak summary. 5. Together Streak summary. 6. Quick Add
Activity shortcut.

The daily checklist is visually more prominent than streak numbers.

### Activities

-   List active activities.
-   Add button.
-   Per-item menu: Edit, Deactivate/Activate, Archive.
-   Archived section or filter with Restore action.

### Add / Edit Activity

-   Activity name.
-   Description.
-   Active day selector.
-   Optional target value and unit.
-   Save action.

### Groups

-   List groups.
-   Current and longest streak.
-   Member activity summary.
-   Evaluation schedule.
-   Create/edit/archive group actions.

### Group form

-   Group name.
-   Select at least two activities.
-   Automatic or custom schedule.
-   Validate custom days against all members' active days.

### History

-   Select date or browse calendar.
-   Show that date's scheduled activities and statuses.
-   Show completion times where applicable.

### Settings

-   Reminder enabled.
-   Start time.
-   End time.
-   Interval.

Design direction: minimalist, dark-only, neutral surfaces, clear
typography, low visual distraction.

## 7. Data model and SQLite schema

### 7.1 Design principles

-   Version activity and group configuration instead of overwriting it.
-   Store daily snapshots so historical records remain understandable.
-   Use local calendar dates for commitment/evaluation dates.
-   Use UTC ISO timestamps for event times such as `completed_at`.
-   Use transactions for completion and day-boundary reconciliation.
-   Use unique constraints to make generation idempotent.
-   Keep referenced historical configuration versions; do not
    hard-delete them.

### 7.2 Tables

The proposed schema has ten tables:

  -----------------------------------------------------------------------
  Table                               Responsibility
  ----------------------------------- -----------------------------------
  `activities`                        Stable activity identity

  `activity_config_versions`          Versioned name, description,
                                      target, status, effective dates

  `activity_config_days`              Active weekdays per activity
                                      version

  `together_groups`                   Stable group identity

  `group_config_versions`             Versioned group name, schedule
                                      mode, status, effective dates

  `group_config_members`              Activity membership per group
                                      version

  `group_config_days`                 Explicit evaluation days per group
                                      version

  `daily_activity_records`            One scheduled activity commitment
                                      per local date

  `daily_group_records`               One group evaluation per evaluation
                                      date

  `daily_group_record_items`          Snapshot of each activity included
                                      in a group evaluation

  `app_settings`                      Local reminder preferences and
                                      timezone
  -----------------------------------------------------------------------

### 7.3 Schema details

#### `activities`

-   `id TEXT PRIMARY KEY`
-   `created_at TEXT NOT NULL`
-   `updated_at TEXT NOT NULL`

This is a stable identity. User-editable properties live in
configuration versions.

#### `activity_config_versions`

-   `id TEXT PRIMARY KEY`
-   `activity_id TEXT NOT NULL REFERENCES activities(id)`
-   `version INTEGER NOT NULL`
-   `name TEXT NOT NULL`
-   `description TEXT NULL`
-   `target_value REAL NULL`
-   `target_unit TEXT NULL`
-   `status TEXT NOT NULL` --- `active`, `inactive`, `archived`
-   `effective_from TEXT NOT NULL` --- local `YYYY-MM-DD`
-   `effective_to TEXT NULL` --- exclusive end date
-   `created_at TEXT NOT NULL`
-   Unique: `(activity_id, version)`

Use non-overlapping effective date ranges. When a new version starts on
date D, close the old version with `effective_to = D`; the new version
applies on D.

#### `activity_config_days`

-   `id TEXT PRIMARY KEY`
-   `config_version_id TEXT NOT NULL REFERENCES activity_config_versions(id)`
-   `day_of_week INTEGER NOT NULL` --- 1 Monday through 7 Sunday
-   Unique: `(config_version_id, day_of_week)`

#### `together_groups`

-   `id TEXT PRIMARY KEY`
-   `created_at TEXT NOT NULL`
-   `updated_at TEXT NOT NULL`

#### `group_config_versions`

-   `id TEXT PRIMARY KEY`
-   `group_id TEXT NOT NULL REFERENCES together_groups(id)`
-   `version INTEGER NOT NULL`
-   `name TEXT NOT NULL`
-   `schedule_mode TEXT NOT NULL` --- `automatic` or `custom`
-   `status TEXT NOT NULL` --- `active`, `inactive`, `archived`
-   `effective_from TEXT NOT NULL`
-   `effective_to TEXT NULL` --- exclusive end date
-   `created_at TEXT NOT NULL`
-   Unique: `(group_id, version)`

#### `group_config_members`

-   `id TEXT PRIMARY KEY`
-   `config_version_id TEXT NOT NULL REFERENCES group_config_versions(id)`
-   `activity_id TEXT NOT NULL REFERENCES activities(id)`
-   Unique: `(config_version_id, activity_id)`

#### `group_config_days`

-   `id TEXT PRIMARY KEY`
-   `config_version_id TEXT NOT NULL REFERENCES group_config_versions(id)`
-   `day_of_week INTEGER NOT NULL`
-   Unique: `(config_version_id, day_of_week)`

For automatic mode, calculate the intersection from member activity
schedules. For custom mode, persist selected days here. It can also be
useful to persist the resolved evaluation days for each version, so the
exact schedule is auditable.

#### `daily_activity_records`

-   `id TEXT PRIMARY KEY`
-   `activity_id TEXT NOT NULL REFERENCES activities(id)`
-   `config_version_id TEXT NOT NULL REFERENCES activity_config_versions(id)`
-   `commitment_date TEXT NOT NULL` --- local `YYYY-MM-DD`
-   `activity_name_snapshot TEXT NOT NULL`
-   `target_value_snapshot REAL NULL`
-   `target_unit_snapshot TEXT NULL`
-   `status TEXT NOT NULL` --- `pending`, `completed`, `missed`
-   `completed_at TEXT NULL` --- UTC ISO 8601 timestamp
-   `current_streak_after INTEGER NULL`
-   `longest_streak_after INTEGER NULL`
-   `created_at TEXT NOT NULL`
-   `updated_at TEXT NOT NULL`
-   Unique: `(activity_id, commitment_date)`

Only create a record when the activity is scheduled and active on that
date. The configuration version reference and snapshots preserve
historical meaning.

#### `daily_group_records`

-   `id TEXT PRIMARY KEY`
-   `group_id TEXT NOT NULL REFERENCES together_groups(id)`
-   `config_version_id TEXT NOT NULL REFERENCES group_config_versions(id)`
-   `evaluation_date TEXT NOT NULL`
-   `status TEXT NOT NULL` --- `pending`, `completed`, `missed`
-   `completed_member_count INTEGER NOT NULL`
-   `total_member_count INTEGER NOT NULL`
-   `current_streak_after INTEGER NULL`
-   `longest_streak_after INTEGER NULL`
-   `created_at TEXT NOT NULL`
-   `updated_at TEXT NOT NULL`
-   Unique: `(group_id, evaluation_date)`

Only create a record on an evaluation date.

#### `daily_group_record_items`

-   `id TEXT PRIMARY KEY`
-   `group_record_id TEXT NOT NULL REFERENCES daily_group_records(id)`
-   `activity_id TEXT NOT NULL REFERENCES activities(id)`
-   `daily_activity_record_id TEXT NOT NULL REFERENCES daily_activity_records(id)`
-   `activity_name_snapshot TEXT NOT NULL`
-   `status_snapshot TEXT NOT NULL`
-   Unique: `(group_record_id, activity_id)`

This records exactly which activity records were evaluated for the
group.

#### `app_settings`

A single-row table is sufficient: -
`id INTEGER PRIMARY KEY CHECK (id = 1)` -
`reminder_enabled INTEGER NOT NULL DEFAULT 1` -
`reminder_start_time TEXT NOT NULL` -
`reminder_end_time TEXT NOT NULL` -
`reminder_interval_minutes INTEGER NOT NULL` -
`timezone_id TEXT NOT NULL` - `updated_at TEXT NOT NULL`

### 7.4 Important schema implementation notes

1.  Enable SQLite foreign keys on every database connection:
    `PRAGMA foreign_keys = ON`.
2.  Use `PRAGMA user_version` or a migration library/table to version
    schema changes.
3.  Add indexes for:
    -   `daily_activity_records(commitment_date)`
    -   `daily_activity_records(activity_id, commitment_date)`
    -   `daily_group_records(evaluation_date)`
    -   `daily_group_records(group_id, evaluation_date)`
    -   configuration version effective-date lookups.
4.  Use transactions for:
    -   Creating a new configuration version and closing the previous
        version.
    -   Creating a day's activity and group records.
    -   Completing or undoing an activity and updating affected group
        evaluations.
    -   Finalizing missed records at day boundary.
5.  Do not rely only on `current_streak_after` values without the
    underlying daily records. Daily records remain the source of truth.
6.  Define a clear correction policy for undoing completion: recompute
    affected streak snapshots and group outcomes from the earliest
    changed date forward. Since backdating is out of MVP, this is
    bounded to the current open day.
7.  Keep archived activities and groups in the database so they can be
    restored. Archive is a status/configuration change, not a
    destructive delete.

## 8. Streak evaluation and date handling

### Individual streak

For each activity: - Evaluate only scheduled dates with active
configuration. - Completed scheduled date increments current streak. -
Missed scheduled date resets current streak. - Unscheduled/inactive
dates are skipped. - Longest streak is the maximum reached and never
decreases.

### Together streak

For each group: - Evaluate only its resolved evaluation dates. - All
members must have a matching daily activity record and be completed. -
If any member is not completed at the end of the evaluation date, mark
the group missed and reset current streak. - Non-evaluation dates are
skipped. - Preserve the streak baseline when a new group configuration
takes effect.

### Day boundary and timezone

-   Device local timezone determines the current commitment date.
-   Persist timezone ID such as `Asia/Jakarta`.
-   Store date keys as `YYYY-MM-DD`.
-   Store event timestamps in UTC ISO 8601.
-   On app launch/resume and scheduled background execution, reconcile
    dates since the last successful processing point.
-   Define behavior for timezone travel and manual clock changes during
    implementation; never silently rewrite completed history.

## 9. Technical architecture --- React Native + Expo

### 9.1 Recommended stack

  -----------------------------------------------------------------------
  Concern                             Recommendation
  ----------------------------------- -----------------------------------
  Framework                           React Native with Expo

  Language                            TypeScript

  Navigation                          Expo Router

  Local database                      `expo-sqlite`

  Notifications                       `expo-notifications`, with native
                                      Android integration if required

  Forms                               React Hook Form + Zod (optional,
                                      useful for validation)

  UI state                            React state/context initially;
                                      Zustand only if shared state
                                      becomes cumbersome

  Date utilities                      `date-fns` or equivalent

  Build                               EAS Build with an Android
                                      development build

  Native extensions                   Kotlin only where Expo modules do
                                      not meet a verified requirement
  -----------------------------------------------------------------------

Avoid adding TanStack Query for the MVP: there is no remote server or
API to query. Avoid Redux unless complexity later justifies it.

### 9.2 Expo workflow

Use an Expo development build rather than depending on Expo Go for the
complete app. Native notification configuration and any Kotlin
integration require a build that includes the native code.

Suggested workflow: 1. Create an Expo TypeScript project. 2. Configure
Expo Router. 3. Install and configure `expo-sqlite`. 4. Implement schema
migrations and repositories. 5. Configure notifications and Android
permissions. 6. Use an Android development build for device testing. 7.
Configure EAS Build for repeatable APK/AAB builds.

### 9.3 Suggested project structure

``` text
commit/
├── app/
│   ├── (tabs)/
│   │   ├── index.tsx              # Home
│   │   ├── activities.tsx
│   │   ├── groups.tsx
│   │   └── history.tsx
│   ├── activities/
│   │   ├── new.tsx
│   │   └── [id].tsx               # Activity detail/edit
│   ├── groups/
│   │   ├── new.tsx
│   │   └── [id].tsx
│   └── settings.tsx
├── src/
│   ├── components/
│   ├── features/
│   │   ├── activities/
│   │   ├── commitments/
│   │   ├── groups/
│   │   ├── history/
│   │   ├── reminders/
│   │   └── streaks/
│   ├── db/
│   │   ├── client.ts
│   │   ├── migrations/
│   │   ├── repositories/
│   │   └── types.ts
│   ├── services/
│   │   ├── day-boundary.service.ts
│   │   ├── notification.service.ts
│   │   ├── commitment.service.ts
│   │   └── streak.service.ts
│   ├── hooks/
│   ├── utils/
│   └── theme/
├── assets/
├── app.json
├── eas.json
└── package.json
```

Keep business logic out of screen components. Screens should call
feature services or hooks; services coordinate repositories and domain
rules.

### 9.4 Architectural responsibilities

-   **Screens:** display data and capture user interactions.
-   **Feature services:** implement use cases such as complete activity,
    archive activity, or create group.
-   **Repositories:** encapsulate SQLite reads and writes.
-   **Database migrations:** evolve schema safely.
-   **Day-boundary service:** reconcile dates and finalize missed
    commitments.
-   **Streak service:** calculate individual and group streak results.
-   **Notification service:** schedule, update, and cancel reminders
    based on current commitments.

### 9.5 Notification caveat

Do not assume JavaScript timers or a continuously running background
process can keep reminders alive. Android controls background execution.
Use OS-scheduled notifications where possible, reconcile schedules
whenever the app launches/resumes, and validate real behavior on target
devices. If the desired persistent/ongoing behavior cannot be delivered
reliably through Expo APIs, investigate a small native Kotlin module
only after the basic reminder flow is working.

## 10. Explicitly out of scope

-   Backend API and cloud database.
-   Authentication and user accounts.
-   Cloud or multi-device sync.
-   iOS.
-   Social features and leaderboards.
-   AI assistant.
-   Rewards, badges, and gamification.
-   Notification action buttons for completion.
-   Automatic activity tracking from other apps.
-   Advanced analytics.
-   Backdated completion.

## 11. Key risks and open technical validations

These are implementation questions, not reasons to expand MVP scope:

1.  What notification scheduling behavior is reliable on the target
    Android versions and manufacturers?
2.  What happens after device reboot, app force-stop, battery
    optimization, and permission revocation?
3.  How should timezone changes and manual clock changes affect an open
    commitment day?
4.  How should the app recover if it was not opened for several days?
5.  How should an activity be handled if it is archived while still
    belonging to an active group? Recommended behavior: create a new
    group configuration effective on the same date that removes it, or
    require the user to update the group before archiving.
6.  How should a group behave if the intersection of active days becomes
    empty? Recommended behavior: block saving and explain the conflict.

------------------------------------------------------------------------

## 12. Definition of MVP done

Commit MVP is ready for release when a user can:

1.  Create, edit, deactivate, archive, and restore activities.
2.  Configure active days and optional targets.
3.  See the correct daily checklist.
4.  Complete and undo an activity within the open day.
5.  Receive configured reminders within Android's actual system
    limitations.
6.  Create and manage multiple Together Streak groups.
7.  See correct individual and group streaks across scheduled and
    unscheduled dates.
8.  Review historical records.
9.  Change configurations prospectively without rewriting history.
10. Use the app offline without an account or backend.

**End of document.**
