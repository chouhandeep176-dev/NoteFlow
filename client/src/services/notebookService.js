import apiClient from '@/lib/axios';

export const notebookService = {
  async listNotebooks(params = {}) {
    const { data } = await apiClient.get('/notebooks', { params });
    return data;
  },

  async getNotebookById(id) {
    const { data } = await apiClient.get(`/notebooks/${id}`);
    return data;
  },

  async createNotebook(payload) {
    const { data } = await apiClient.post('/notebooks', payload);
    return data;
  },

  async getPageById(pageId) {
    const { data } = await apiClient.get(`/pages/${pageId}`);
    return data;
  },

  async updatePage(pageId, payload) {
    const { data } = await apiClient.patch(`/pages/${pageId}`, payload);
    return data;
  },
};
