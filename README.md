# מנהל משימות פלוגה — Platoon Task Manager

React Native (Expo) mobile app for managing tasks and soldier assignments in a military platoon.  
All UI is in Hebrew with full RTL support. Internal distribution only (TestFlight + APK).

---

## Stack

| Layer | Technology |
|---|---|
| Framework | React Native + Expo SDK 54 (managed workflow) |
| Navigation | Expo Router (file-based) |
| State | Zustand + persist middleware |
| Backend | Supabase (PostgreSQL + Realtime + Auth + RLS) |
| UI | React Native Paper (Material Design 3) |
| Forms | React Hook Form + Zod |
| Date/Time | date-fns with Hebrew locale |
| TypeScript | strict mode |

---

## Quick Start

### 1. Clone & Install

```bash
git clone <repo-url>
cd platoon-task-manager
npm install --legacy-peer-deps
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:
```
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
```

### 3. Set Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. In the SQL Editor, run `supabase/migrations/001_schema.sql`
3. Create auth users for each person (see **Auth Setup** below)
4. Run `supabase/migrations/002_seed.sql` to load sample data

### 4. Auth Setup

Users log in with their 7-digit personal ID. Supabase Auth is used as the session layer.  
For each user in the `users` table, create a corresponding Supabase Auth user:

```
Email: <personal_id>@unit.local
Password: <personal_id>   (same 7 digits)
```

You can automate this via the Supabase Service Role key in a one-time script:

```js
const { supabaseAdmin } = require('./scripts/supabase-admin');

for (const user of users) {
  await supabaseAdmin.auth.admin.createUser({
    email: `${user.personal_id}@unit.local`,
    password: user.personal_id,
    user_metadata: { personal_id: user.personal_id },
    // Set the UUID to match the users table id:
    // Note: Supabase auto-generates UUIDs for auth.users.
    // After creating auth users, update your users table with the correct auth UUIDs.
  });
}
```

### 5. Start Development

```bash
npx expo start
```

Scan the QR code with Expo Go (Android/iOS) or press `a`/`i` for emulator.

---

## Build for Distribution

### Install EAS CLI

```bash
npm install -g eas-cli
eas login
```

### Configure EAS

```bash
eas build:configure
```

Update `app.json` → replace `YOUR_EAS_PROJECT_ID` with the project ID from `eas.expo.dev`.

### Build Android APK

```bash
eas build --platform android --profile preview
```

Profile `preview` produces a `.apk` for direct install. Add to `eas.json`:

```json
{
  "build": {
    "preview": {
      "android": {
        "buildType": "apk"
      }
    }
  }
}
```

### Build iOS (TestFlight)

Requires macOS + Apple Developer account.

```bash
eas build --platform ios --profile production
eas submit --platform ios
```

---

## Project Structure

```
app/
  _layout.tsx              — Root layout (RTL init, PaperProvider, session load)
  index.tsx                — Redirect to login or tabs
  (auth)/
    login.tsx              — Personal ID login screen
  (tabs)/
    _layout.tsx            — Bottom tab navigator (role-filtered tabs)
    board/index.tsx        — Task board (daily/weekly) — Admin + Commander
    my-schedule/index.tsx  — Personal schedule — all roles
    shortages/index.tsx    — Shortage dashboard — Admin + Commander
    assignments/
      index.tsx            — Task list for assignment — Admin + Commander
      [taskId]/[date].tsx  — Assign soldiers to specific task+date
    management/
      index.tsx            — Admin hub
      users/[id].tsx       — Create/edit users
      matrix/index.tsx     — Competency matrix editor
      task-types/[id].tsx  — Task type + shift editor
      availability/index   — Mark soldier unavailability
      settings/index.tsx   — Unit operational start date

components/
  shared/                  — RoleGuard, SoldierChip, DayWeekToggle, EmptyState, etc.
  board/                   — TaskRow, WeeklyBoardGrid
  assignments/             — (reused from screens)

lib/
  supabase.ts              — Supabase client with SecureStore session
  types.ts                 — All TypeScript domain types
  store/
    useAuthStore.ts        — Auth state (login, session, role)
    useTaskStore.ts        — Task types + tasks + unit settings
    useAssignmentStore.ts  — Assignments, availability, soldiers, competency
  hooks/
    useAvailableSoldiers   — Filtered soldier list for a task/date
    useShortages           — Shortage alerts across date range
  utils/
    dateHe.ts              — date-fns helpers with Hebrew locale

i18n/
  he.ts                    — ALL Hebrew UI strings (no hardcoded text in components)

supabase/
  migrations/
    001_schema.sql         — Full PostgreSQL schema + RLS policies
    002_seed.sql           — Sample data (1 admin, 3 commanders, 15 soldiers, 5 task types)
```

---

## Roles & Permissions

| Feature | Admin | Commander | Soldier |
|---|:---:|:---:|:---:|
| View task board | ✅ | ✅ | ❌ |
| View own schedule | ✅ | ✅ | ✅ |
| View shortage dashboard | ✅ | ✅ | ❌ |
| Assign soldiers | ✅ | ✅ | ❌ |
| Mark unavailability | ✅ | ✅ | ❌ |
| Manage users | ✅ | ❌ | ❌ |
| Edit competency matrix | ✅ | ❌ | ❌ |
| Manage task types | ✅ | ❌ | ❌ |
| Unit settings | ✅ | ❌ | ❌ |

---

## Environment Variables

| Variable | Description |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/public key |

---

## Database Schema Summary

```sql
users           — personal_id, full_name, role, active
unit_settings   — operational_start_date
task_types      — name, description, default_soldiers_required, active
tasks           — task_type_id, title, soldiers_required, shift times, active_days, valid_from/until
competency_matrix — soldier_id × task_type_id → is_qualified
assignments     — task_id, soldier_id, assignment_date, status (ACTIVE|CANCELLED)
availability    — soldier_id, unavailable_date, reason
```

Full Row Level Security is enabled on all tables.

---

## Development Notes

- RTL is forced via `I18nManager.forceRTL(true)` in `app/_layout.tsx`
- All Hebrew strings live in `i18n/he.ts` — never hardcode Hebrew text in components
- Every screen handles: loading skeleton → error state → empty state → data
- Assignments are never deleted — only set to `CANCELLED` for history preservation
- Shortage logic: `soldiers_required - active_assignments_count > 0`
- Availability filtering: not unavailable AND qualified in competency matrix AND not already assigned
