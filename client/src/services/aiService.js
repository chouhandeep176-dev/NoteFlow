import apiClient from '@/lib/axios';

export const aiService = {
  async getStatus() {
    const { data } = await apiClient.get('/ai/status');
    return data.data;
  },

  async listConversations(params = {}) {
    const { data } = await apiClient.get('/ai/conversations', { params });
    return data.conversations || [];
  },

  async createConversation(payload = {}) {
    const { data } = await apiClient.post('/ai/conversations', payload);
    return data.conversation;
  },

  async getConversation(id) {
    const { data } = await apiClient.get(`/ai/conversations/${id}`);
    return data;
  },

  async deleteConversation(id) {
    const { data } = await apiClient.delete(`/ai/conversations/${id}`);
    return data;
  },

  async sendMessage(conversationId, payload) {
    const { data } = await apiClient.post(
      `/ai/conversations/${conversationId}/messages`,
      payload
    );
    return data;
  },

  async runQuickAction(payload) {
    const { data } = await apiClient.post('/ai/quick-action', payload);
    return data;
  },
};
