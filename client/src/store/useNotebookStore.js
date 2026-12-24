import { create } from 'zustand';
import { notebookService } from '@/services/notebookService';

export const useNotebookStore = create((set) => ({
  notebooks: [],
  isLoading: false,
  hasLoaded: false,

  fetchNotebooks: async () => {
    set({ isLoading: true });
    try {
      const data = await notebookService.listNotebooks({ limit: 50 });
      set({
        notebooks: data.items || [],
        isLoading: false,
        hasLoaded: true,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  addNotebook: (notebook) =>
    set((state) => ({
      notebooks: [notebook, ...state.notebooks.filter((n) => n._id !== notebook._id)],
    })),
}));
