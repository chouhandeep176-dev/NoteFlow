import apiClient from '@/lib/axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
const RESOLVED_API_BASE =
  API_BASE_URL === '/api' || API_BASE_URL.endsWith('/api')
    ? API_BASE_URL
    : `${API_BASE_URL}/api`;

async function getCsrfTokenForFetch() {
  if (typeof document !== 'undefined') {
    const match = document.cookie.match(/(^| )nf_csrf_token=([^;]+)/);
    if (match) return decodeURIComponent(match[2]);
  }
  const { data } = await apiClient.get('/auth/csrf-token');
  return data?.csrfToken || '';
}

async function readSseStream(response, handlers) {
  if (!response.ok) {
    let errBody = {};
    try {
      errBody = await response.json();
    } catch {
      // ignore
    }
    const err = new Error(errBody.message || `Request failed (${response.status})`);
    err.status = response.status;
    err.retryable = errBody.retryable !== false;
    err.userMessage = errBody.userMessage;
    throw err;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n\n');
    buffer = lines.pop() || '';

    for (const block of lines) {
      const dataLine = block
        .split('\n')
        .find((l) => l.startsWith('data: '));
      if (!dataLine) continue;
      try {
        const evt = JSON.parse(dataLine.slice(6));
        if (evt.type === 'user_saved') handlers.onUserSaved?.(evt);
        else if (evt.type === 'chunk') handlers.onChunk?.(evt.delta);
        else if (evt.type === 'done') handlers.onDone?.(evt);
        else if (evt.type === 'error') handlers.onError?.(evt);
      } catch {
        // ignore malformed chunk
      }
    }
  }
}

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

  async streamMessage(conversationId, payload, handlers = {}) {
    const csrfToken = await getCsrfTokenForFetch();
    const response = await fetch(
      `${RESOLVED_API_BASE}/ai/conversations/${conversationId}/messages/stream`,
      {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
        },
        body: JSON.stringify(payload),
      }
    );
    await readSseStream(response, handlers);
  },

  async runQuickAction(payload) {
    const { data } = await apiClient.post('/ai/quick-action', payload);
    return data;
  },

  async streamQuickAction(payload, handlers = {}) {
    const csrfToken = await getCsrfTokenForFetch();
    const response = await fetch(`${RESOLVED_API_BASE}/ai/quick-action/stream`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
      },
      body: JSON.stringify(payload),
    });
    await readSseStream(response, handlers);
  },
};
