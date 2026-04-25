import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../supabase';
import type { User, UserRole } from '../types';

interface AuthState {
  user: User | null;
  role: UserRole | null;
  isLoading: boolean;
  error: string | null;
  signInWithPersonalId: (personalId: string) => Promise<void>;
  signOut: () => Promise<void>;
  loadSession: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      role: null,
      isLoading: false,
      error: null,

      clearError: () => set({ error: null }),

      signInWithPersonalId: async (personalId: string) => {
        set({ isLoading: true, error: null });
        try {
          // Look up user by personal_id
          const { data: userRow, error: userErr } = await supabase
            .from('users')
            .select('*')
            .eq('personal_id', personalId)
            .eq('active', true)
            .single();

          if (userErr || !userRow) {
            set({ error: 'מספר אישי לא נמצא. פנה למנהל המערכת.', isLoading: false });
            return;
          }

          // Sign in via Supabase Auth using personal_id as identifier
          // Users are stored in auth.users with email = personal_id@unit.local
          const email = `${personalId}@unit.local`;
          const password = personalId; // personal_id is also the password for simplicity

          const { error: authErr } = await supabase.auth.signInWithPassword({
            email,
            password,
          });

          if (authErr) {
            set({ error: 'שגיאה בכניסה. פנה למנהל המערכת.', isLoading: false });
            return;
          }

          set({ user: userRow as User, role: userRow.role as UserRole, isLoading: false });
        } catch {
          set({ error: 'שגיאת רשת. בדוק חיבור לאינטרנט.', isLoading: false });
        }
      },

      signOut: async () => {
        set({ isLoading: true });
        try {
          await supabase.auth.signOut();
        } finally {
          set({ user: null, role: null, isLoading: false, error: null });
        }
      },

      loadSession: async () => {
        set({ isLoading: true });
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) {
            set({ user: null, role: null, isLoading: false });
            return;
          }

          const { data: userRow, error } = await supabase
            .from('users')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (error || !userRow) {
            await supabase.auth.signOut();
            set({ user: null, role: null, isLoading: false });
            return;
          }

          set({ user: userRow as User, role: userRow.role as UserRole, isLoading: false });
        } catch {
          set({ user: null, role: null, isLoading: false });
        }
      },
    }),
    {
      name: 'auth-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ user: state.user, role: state.role }),
    }
  )
);
