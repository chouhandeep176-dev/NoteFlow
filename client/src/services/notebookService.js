import apiClient from '@/lib/axios';

export const notebookService = {
  async getDashboardSummary() {
    const { data } = await apiClient.get('/notebooks/dashboard');
    return data;
  },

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

  async updateNotebook(id, payload) {
    const { data } = await apiClient.patch(`/notebooks/${id}`, payload);
    return data;
  },

  async deleteNotebook(id, permanent = false) {
    const { data } = await apiClient.delete(`/notebooks/${id}`, {
      params: permanent ? { permanent: true } : undefined,
    });
    return data;
  },

  async restoreNotebook(id) {
    const { data } = await apiClient.patch(`/notebooks/${id}/restore`);
    return data;
  },

  async archiveNotebook(id) {
    const { data } = await apiClient.patch(`/notebooks/${id}/archive`);
    return data;
  },

  async unarchiveNotebook(id) {
    const { data } = await apiClient.patch(`/notebooks/${id}/unarchive`);
    return data;
  },

  async togglePinNotebook(id) {
    const { data } = await apiClient.patch(`/notebooks/${id}/pin`);
    return data;
  },

  async createPage(payload) {
    const { data } = await apiClient.post('/pages', payload);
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
