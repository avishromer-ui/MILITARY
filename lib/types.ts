// ============================================================
// Domain types mirroring the Supabase schema
// ============================================================

export type UserRole = 'ADMIN' | 'COMMANDER' | 'SOLDIER';
export type AssignmentStatus = 'ACTIVE' | 'CANCELLED';

export interface User {
  id: string;
  personal_id: string;
  full_name: string;
  role: UserRole;
  active: boolean;
  created_at: string;
}

export interface UnitSettings {
  id: string;
  operational_start_date: string; // ISO date string
  updated_by: string | null;
  updated_at: string;
}

export interface TaskType {
  id: string;
  name: string;
  description: string | null;
  default_soldiers_required: number;
  active: boolean;
  created_by: string | null;
  created_at: string;
}

export interface Task {
  id: string;
  task_type_id: string;
  title: string;
  soldiers_required: number;
  shift_start_time: string; // "HH:mm"
  shift_end_time: string;   // "HH:mm"
  active_days: boolean[];   // [Sun, Mon, Tue, Wed, Thu, Fri, Sat]
  valid_from: string;       // ISO date
  valid_until: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  task_type?: TaskType;
}

export interface CompetencyEntry {
  id: string;
  soldier_id: string;
  task_type_id: string;
  is_qualified: boolean;
  updated_by: string | null;
  updated_at: string;
  // Joined
  soldier?: User;
  task_type?: TaskType;
}

export interface Assignment {
  id: string;
  task_id: string;
  soldier_id: string;
  assignment_date: string; // ISO date
  assigned_by: string | null;
  assigned_at: string;
  status: AssignmentStatus;
  notes: string | null;
  // Joined
  task?: Task;
  soldier?: User;
  assigned_by_user?: User;
}

export interface Availability {
  id: string;
  soldier_id: string;
  unavailable_date: string; // ISO date
  reason: string | null;
  set_by: string | null;
  created_at: string;
  // Joined
  soldier?: User;
}

// ── View models ──────────────────────────────────────────────

export interface TaskBoardEntry {
  task: Task;
  taskType: TaskType;
  assignments: Assignment[];
  shortage: number; // soldiers_required - active assignments count
}

export interface ShortageAlert {
  task: Task;
  taskType: TaskType;
  date: string;
  required: number;
  assigned: number;
  missing: number;
}

export type DayWeekMode = 'daily' | 'weekly';
