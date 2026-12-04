export interface StoredUser {
  id: string;
  email: string;
  role: 'ADMIN' | 'BUSINESS' | 'CUSTOMER';
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  customerId?: string | null;
  businessId?: string | null;
  staffId?: string | null;
  staff?: { id: string; businessId: string } | null;
  business?: {
    id: string;
    name: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    isApproved: boolean;
  } | null;
}

export const TOKEN_KEY = 'baraka.token';
export const USER_KEY = 'baraka.user';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): StoredUser | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as StoredUser;
  } catch {
    return null;
  }
}

export const AUTH_EVENT = 'baraka:auth';

export function saveSession(token: string, user: StoredUser) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function clearSession() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function isAuthenticated(): boolean {
  return Boolean(getToken());
}

export function hasRole(...roles: StoredUser['role'][]): boolean {
  const user = getStoredUser();
  return Boolean(user && roles.includes(user.role));
}

export function homePathForRole(role: StoredUser['role']): string {
  if (role === 'ADMIN') return '/';
  if (role === 'BUSINESS') return '/';
  return '/';
}
