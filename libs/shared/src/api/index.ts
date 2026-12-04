import axios from 'axios';
import { getToken } from '../auth/index';

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.EXPO_PUBLIC_API_URL ||
  'http://localhost:3001';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

interface ApiErrorBody {
  message?: string | string[];
  error?: string;
  statusCode?: number;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = 'Une erreur est survenue. Veuillez réessayer.',
): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    const message = error.response?.data?.message;

    if (Array.isArray(message)) {
      return message.join(', ');
    }

    if (typeof message === 'string' && message.length > 0) {
      return message;
    }

    if (error.code === 'ERR_NETWORK') {
      return 'Impossible de joindre le serveur. Vérifiez votre connexion.';
    }
  }

  return fallback;
}

export const authApi = {
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  register: (data: Record<string, unknown>) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
};

export const offersApi = {
  getAll: (params?: {
    cityId?: string;
    categoryId?: string;
    businessId?: string;
    q?: string;
  }) => api.get('/offers', { params }),
  getOne: (id: string) => api.get(`/offers/${id}`),
  getCategories: () => api.get('/offers/categories'),
  getCities: () => api.get('/offers/cities'),
  create: (data: Record<string, unknown>) => api.post('/offers', data),
  update: (id: string, data: Record<string, unknown>) =>
    api.patch(`/offers/${id}`, data),
  remove: (id: string) => api.delete(`/offers/${id}`),
};

export const reservationsApi = {
  create: (data: {
    offerId: string;
    quantity: number;
    paymentMethod: 'ONLINE' | 'CASH_ON_PICKUP';
  }) => api.post('/reservations', data),
  getMy: () => api.get('/reservations/my'),
  getOne: (id: string) => api.get(`/reservations/${id}`),
  validateQr: (qrCode: string) => api.post(`/reservations/validate/${qrCode}`),
};

export const businessApi = {
  getStats: () => api.get('/business/stats'),
  getMyOffers: () => api.get('/business/offers'),
  getOffer: (id: string) => api.get(`/business/offers/${id}`),
  getOrders: () => api.get('/business/orders'),
  getStaff: () => api.get('/business/staff'),
  addStaff: (data: Record<string, unknown>) =>
    api.post('/business/staff', data),
  updateStaff: (id: string, data: Record<string, unknown>) =>
    api.patch(`/business/staff/${id}`, data),
  deleteStaff: (id: string) => api.delete(`/business/staff/${id}`),
};

export const adminApi = {
  getStats: () => api.get('/admin/stats'),
  getBusinesses: (params?: { q?: string; status?: string }) =>
    api.get('/admin/businesses', { params }),
  updateBusinessStatus: (id: string, status: string) =>
    api.patch(`/admin/businesses/${id}/status`, { status }),
  getCustomers: (params?: { q?: string }) =>
    api.get('/admin/customers', { params }),
  getOrders: (params?: { q?: string; status?: string }) =>
    api.get('/admin/orders', { params }),
  getOffers: (params?: { q?: string; status?: string }) =>
    api.get('/admin/offers', { params }),
  moderateOffer: (id: string, isActive: boolean) =>
    api.patch(`/admin/offers/${id}`, { isActive }),
  getCities: () => api.get('/admin/cities'),
  createCity: (name: string) => api.post('/admin/cities', { name }),
  getFinances: () => api.get('/admin/finances'),
  getReviews: () => api.get('/admin/reviews'),
};
