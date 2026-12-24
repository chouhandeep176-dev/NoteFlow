import { create } from 'zustand';
import { authService } from '@/services/authService';
import { setUnauthorizedHandler } from '@/lib/axios';
import { useNotebookStore } from '@/store/useNotebookStore';

export const useAuthStore = create((set) => {
  const clearSession = () => {
    useNotebookStore.setState({ notebooks: [], hasLoaded: false, isLoading: false });
    set({ user: null, isAuthenticated: false, isInitializing: false });
  };

  setUnauthorizedHandler(clearSession);

  return {
    user: null,
    isAuthenticated: false,
    isInitializing: true,

    initAuth: async () => {
      set({ isInitializing: true });
      try {
        const user = await authService.getCurrentUser();
        set({ user, isAuthenticated: true, isInitializing: false });
        return user;
      } catch {
        clearSession();
        return null;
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
        clearSession();
      }
    },
  };
});
