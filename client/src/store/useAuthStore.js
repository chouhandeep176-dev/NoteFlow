import { create } from 'zustand';
import { authService } from '@/services/authService';

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  isInitializing: true,

  initAuth: async () => {
    set({ isInitializing: true });
    try {
      const user = await authService.getCurrentUser();
      set({ user, isAuthenticated: true, isInitializing: false });
    } catch {
      set({ user: null, isAuthenticated: false, isInitializing: false });
    }
  },

  setUser: (user) =>
    set({
      user,
      isAuthenticated: Boolean(user),
      isInitializing: false,
    }),

  logout: async () => {
    try {
      await authService.logout();
    } finally {
      set({ user: null, isAuthenticated: false, isInitializing: false });
    }
  },
}));
