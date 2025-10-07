import axios from 'axios';

export const adminApi = axios.create({
  baseURL: process.env.ADMIN_API_URL || 'http://localhost:5000/api/admin',
  withCredentials: true,
});

export async function loginAdmin(email: string, password: string) {
  const res = await adminApi.post('/auth/login', { email, password });
  return res.data;
}

export async function getPendingKyc(page = 1, limit = 20) {
  const res = await adminApi.get(`/kyc/pending?page=${page}&limit=${limit}`);
  return res.data;
}

export async function getKycDetail(userId: string | number) {
  const res = await adminApi.get(`/kyc/${userId}`);
  return res.data;
}

export async function approveKyc(userId: string | number) {
  const res = await adminApi.post(`/kyc/approve/${userId}`);
  return res.data;
}

export async function rejectKyc(userId: string | number, reason: string, notes?: string) {
  const res = await adminApi.post(`/kyc/reject/${userId}`, { reason, notes });
  return res.data;
}


