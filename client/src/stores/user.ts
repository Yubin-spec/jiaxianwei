import { create } from 'zustand';
import type { UserInfo } from '../types';

interface UserState {
  user: UserInfo | null;
  isLogin: boolean;
  setUser: (user: UserInfo) => void;
  logout: () => void;
}

export const useUserStore = create<UserState>((set) => ({
  user: null,
  isLogin: false,
  setUser: (user) => set({ user, isLogin: true }),
  logout: () => set({ user: null, isLogin: false }),
}));
