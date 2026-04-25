import { create } from 'zustand';
import { supabase } from '../supabase';
import type { Assignment, Availability, User, CompetencyEntry } from '../types';

interface AssignmentState {
  assignments: Assignment[];
  availability: Availability[];
  soldiers: User[];
  competencyMatrix: CompetencyEntry[];
  isLoading: boolean;
  error: string | null;

  fetchAssignments: (dateFrom: string, dateTo: string) => Promise<void>;
  fetchAvailability: (dateFrom: string, dateTo: string) => Promise<void>;
  fetchSoldiers: () => Promise<void>;
  fetchCompetencyMatrix: () => Promise<void>;

  addAssignment: (data: {
    task_id: string;
    soldier_id: string;
    assignment_date: string;
    assigned_by: string;
    notes?: string;
  }) => Promise<Assignment | null>;

  cancelAssignment: (assignmentId: string) => Promise<void>;

  setUnavailable: (data: {
    soldier_id: string;
    unavailable_date: string;
    reason?: string;
    set_by: string;
  }) => Promise<void>;

  removeUnavailable: (id: string) => Promise<void>;

  updateCompetency: (
    soldierId: string,
    taskTypeId: string,
    isQualified: boolean,
    updatedBy: string
  ) => Promise<void>;

  clearError: () => void;
}

export const useAssignmentStore = create<AssignmentState>()((set, get) => ({
  assignments: [],
  availability: [],
  soldiers: [],
  competencyMatrix: [],
  isLoading: false,
  error: null,

  clearError: () => set({ error: null }),

  fetchAssignments: async (dateFrom, dateTo) => {
    set({ isLoading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('assignments')
        .select('*, task:tasks(*, task_type:task_types(*)), soldier:users!assignments_soldier_id_fkey(*)')
        .gte('assignment_date', dateFrom)
        .lte('assignment_date', dateTo)
        .order('assignment_date');
      if (error) throw error;
      set({ assignments: (data as Assignment[]) ?? [], isLoading: false });
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  fetchAvailability: async (dateFrom, dateTo) => {
    try {
      const { data, error } = await supabase
        .from('availability')
        .select('*, soldier:users(*)')
        .gte('unavailable_date', dateFrom)
        .lte('unavailable_date', dateTo);
      if (error) throw error;
      set({ availability: (data as Availability[]) ?? [] });
    } catch (e: unknown) {
      set({ error: (e as Error).message });
    }
  },

  fetchSoldiers: async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'SOLDIER')
        .eq('active', true)
        .order('full_name');
      if (error) throw error;
      set({ soldiers: (data as User[]) ?? [] });
    } catch (e: unknown) {
      set({ error: (e as Error).message });
    }
  },

  fetchCompetencyMatrix: async () => {
    try {
      const { data, error } = await supabase
        .from('competency_matrix')
        .select('*, soldier:users(*), task_type:task_types(*)');
      if (error) throw error;
      set({ competencyMatrix: (data as CompetencyEntry[]) ?? [] });
    } catch (e: unknown) {
      set({ error: (e as Error).message });
    }
  },

  addAssignment: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const { data: created, error } = await supabase
        .from('assignments')
        .insert({ ...data, status: 'ACTIVE' })
        .select('*, task:tasks(*, task_type:task_types(*)), soldier:users!assignments_soldier_id_fkey(*)')
        .single();
      if (error) throw error;
      set((state) => ({
        assignments: [...state.assignments, created as Assignment],
        isLoading: false,
      }));
      return created as Assignment;
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
      return null;
    }
  },

  cancelAssignment: async (assignmentId) => {
    set({ isLoading: true, error: null });
    try {
      const { error } = await supabase
        .from('assignments')
        .update({ status: 'CANCELLED' })
        .eq('id', assignmentId);
      if (error) throw error;
      set((state) => ({
        assignments: state.assignments.map((a) =>
          a.id === assignmentId ? { ...a, status: 'CANCELLED' as const } : a
        ),
        isLoading: false,
      }));
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  setUnavailable: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const { data: created, error } = await supabase
        .from('availability')
        .upsert({ ...data }, { onConflict: 'soldier_id,unavailable_date' })
        .select('*, soldier:users(*)')
        .single();
      if (error) throw error;
      set((state) => {
        const filtered = state.availability.filter(
          (a) => !(a.soldier_id === data.soldier_id && a.unavailable_date === data.unavailable_date)
        );
        return { availability: [...filtered, created as Availability], isLoading: false };
      });
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  removeUnavailable: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const { error } = await supabase.from('availability').delete().eq('id', id);
      if (error) throw error;
      set((state) => ({
        availability: state.availability.filter((a) => a.id !== id),
        isLoading: false,
      }));
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  updateCompetency: async (soldierId, taskTypeId, isQualified, updatedBy) => {
    set({ isLoading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('competency_matrix')
        .upsert(
          { soldier_id: soldierId, task_type_id: taskTypeId, is_qualified: isQualified, updated_by: updatedBy, updated_at: new Date().toISOString() },
          { onConflict: 'soldier_id,task_type_id' }
        )
        .select('*, soldier:users(*), task_type:task_types(*)')
        .single();
      if (error) throw error;
      set((state) => {
        const filtered = state.competencyMatrix.filter(
          (c) => !(c.soldier_id === soldierId && c.task_type_id === taskTypeId)
        );
        return { competencyMatrix: [...filtered, data as CompetencyEntry], isLoading: false };
      });
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },
}));
