import { create } from 'zustand';
import { supabase } from '../supabase';
import type { Task, TaskType, UnitSettings } from '../types';

interface TaskState {
  tasks: Task[];
  taskTypes: TaskType[];
  unitSettings: UnitSettings | null;
  isLoading: boolean;
  error: string | null;

  fetchTaskTypes: () => Promise<void>;
  fetchTasks: () => Promise<void>;
  fetchUnitSettings: () => Promise<void>;

  createTaskType: (data: Omit<TaskType, 'id' | 'created_at' | 'created_by'>) => Promise<void>;
  updateTaskType: (id: string, data: Partial<TaskType>) => Promise<void>;

  createTask: (data: Omit<Task, 'id' | 'created_at' | 'updated_at' | 'created_by'>) => Promise<void>;
  updateTask: (id: string, data: Partial<Task>) => Promise<void>;

  saveUnitSettings: (date: string, updatedBy: string) => Promise<void>;

  clearError: () => void;
}

export const useTaskStore = create<TaskState>()((set, get) => ({
  tasks: [],
  taskTypes: [],
  unitSettings: null,
  isLoading: false,
  error: null,

  clearError: () => set({ error: null }),

  fetchTaskTypes: async () => {
    set({ isLoading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('task_types')
        .select('*')
        .order('name');
      if (error) throw error;
      set({ taskTypes: data ?? [], isLoading: false });
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  fetchTasks: async () => {
    set({ isLoading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('*, task_type:task_types(*)')
        .order('shift_start_time');
      if (error) throw error;
      set({ tasks: (data as Task[]) ?? [], isLoading: false });
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  fetchUnitSettings: async () => {
    try {
      const { data, error } = await supabase
        .from('unit_settings')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();
      if (error && error.code !== 'PGRST116') throw error;
      set({ unitSettings: data as UnitSettings | null });
    } catch (e: unknown) {
      set({ error: (e as Error).message });
    }
  },

  createTaskType: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const { data: created, error } = await supabase
        .from('task_types')
        .insert(data)
        .select()
        .single();
      if (error) throw error;
      set((state) => ({
        taskTypes: [...state.taskTypes, created as TaskType],
        isLoading: false,
      }));
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  updateTaskType: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const { error } = await supabase
        .from('task_types')
        .update(data)
        .eq('id', id);
      if (error) throw error;
      set((state) => ({
        taskTypes: state.taskTypes.map((t) => (t.id === id ? { ...t, ...data } : t)),
        isLoading: false,
      }));
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  createTask: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const { data: created, error } = await supabase
        .from('tasks')
        .insert(data)
        .select('*, task_type:task_types(*)')
        .single();
      if (error) throw error;
      set((state) => ({
        tasks: [...state.tasks, created as Task],
        isLoading: false,
      }));
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  updateTask: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const { error } = await supabase
        .from('tasks')
        .update(data)
        .eq('id', id);
      if (error) throw error;
      set((state) => ({
        tasks: state.tasks.map((t) => (t.id === id ? { ...t, ...data } : t)),
        isLoading: false,
      }));
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  saveUnitSettings: async (date, updatedBy) => {
    set({ isLoading: true, error: null });
    try {
      const existing = get().unitSettings;
      if (existing) {
        const { error } = await supabase
          .from('unit_settings')
          .update({ operational_start_date: date, updated_by: updatedBy, updated_at: new Date().toISOString() })
          .eq('id', existing.id);
        if (error) throw error;
        set({ unitSettings: { ...existing, operational_start_date: date }, isLoading: false });
      } else {
        const { data, error } = await supabase
          .from('unit_settings')
          .insert({ operational_start_date: date, updated_by: updatedBy })
          .select()
          .single();
        if (error) throw error;
        set({ unitSettings: data as UnitSettings, isLoading: false });
      }
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },
}));
