import apiClient from '@/lib/axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const authService = {
  async getCurrentUser() {
    const { data } = await apiClient.get('/auth/me');
    return data.user;
  },

  async updateProfile(payload) {
    const { data } = await apiClient.patch('/auth/profile', payload);
    return data;
  },

  async login(payload) {
    const { data } = await apiClient.post('/auth/login', payload);
    return data;
  },

  async register(payload) {
    const { data } = await apiClient.post('/auth/register', payload);
    return data;
  },

  async logout() {
    const { data } = await apiClient.post('/auth/logout');
    return data;
  },

  async forgotPassword(email) {
    const { data } = await apiClient.post('/auth/forgot-password', { email });
    return data;
  },

  async resetPassword(token, password) {
    const { data } = await apiClient.post('/auth/reset-password', {
      token,
      password,
    });
    return data;
  },

  async verifyEmail(token) {
    const { data } = await apiClient.post('/auth/verify-email', { token });
    return data;
  },

  async resendVerification() {
    const { data } = await apiClient.post('/auth/resend-verification');
    return data;
  },

  getOAuthUrl(provider) {
    return `${API_BASE_URL}/auth/oauth/${provider}`;
  },
};
