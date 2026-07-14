import { create } from 'zustand';
import { get, post, patch } from '../lib/api';

export interface Me {
  id: string;
  username: string;
  email: string;
  phone: string;
  bio: string;
  avatar: string;
  points: number;
  coins: number;
  tier: string;
  isPrivate: boolean;
  problemsSolved: number;
  tasksCompleted: number;
  followerCount: number;
  followingCount: number;
  followRequestCount: number;
}

interface AuthState {
  user: Me | null;
  loading: boolean;
  init: () => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string, phone: string) => Promise<void>;
  requestOtp: (email: string) => Promise<void>;
  resetPassword: (email: string, otp: string, newPassword: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
  updateProfile: (patchBody: Partial<Me>) => Promise<void>;
  setBalance: (points: number, coins: number) => void;
}

export const useAuth = create<AuthState>((set, getState) => ({
  user: null,
  loading: true,
  init: async () => {
    const token = localStorage.getItem('grove_token');
    if (!token) return set({ loading: false });
    try {
      const { user } = await get('/auth/me');
      set({ user, loading: false });
    } catch {
      localStorage.removeItem('grove_token');
      set({ user: null, loading: false });
    }
  },
  login: async (username, password) => {
    const { token, user } = await post('/auth/login', { username, password });
    localStorage.setItem('grove_token', token);
    set({ user });
  },
  register: async (username, email, password, phone) => {
    const { token, user } = await post('/auth/register', { username, email, password, phone });
    localStorage.setItem('grove_token', token);
    set({ user });
  },
  requestOtp: async (email) => {
    await post('/auth/forgot-password', { email });
  },
  resetPassword: async (email, otp, newPassword) => {
    const { token, user } = await post('/auth/reset-password', { email, otp, newPassword });
    localStorage.setItem('grove_token', token);
    set({ user });
  },
  logout: () => {
    localStorage.removeItem('grove_token');
    set({ user: null });
  },
  refresh: async () => {
    const { user } = await get('/auth/me');
    set({ user });
  },
  updateProfile: async (patchBody) => {
    const { user } = await patch('/auth/me', patchBody);
    set({ user });
  },
  setBalance: (points, coins) => {
    const u = getState().user;
    if (u) set({ user: { ...u, points, coins } });
  },
}));
