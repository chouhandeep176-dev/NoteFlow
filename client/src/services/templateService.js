import apiClient from '@/lib/axios';

export const templateService = {
  async listTemplates() {
    const { data } = await apiClient.get('/templates');
    return data.templates || [];
  },

  async getTemplateById(id) {
    const { data } = await apiClient.get(`/templates/${id}`);
    return data.template;
  },

  async createTemplate(payload) {
    const { data } = await apiClient.post('/templates', payload);
    return data.template;
  },

  async deleteTemplate(id) {
    const { data } = await apiClient.delete(`/templates/${id}`);
    return data;
  },
};
