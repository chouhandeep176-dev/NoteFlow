import apiClient from '@/lib/axios';

export const templateService = {
  async listTemplates() {
    const { data } = await apiClient.get('/templates');
    return data.templates || [];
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
