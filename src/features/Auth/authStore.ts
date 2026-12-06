import { create } from "zustand";

type AuthStore = SessionData & {
  updateAuthStore: (key: keyof SessionData, value: unknown) => void;
};

export const useAuthStore = create<AuthStore>()((set) => ({
  admin: false,
  user: null,
  updateAuthStore: (key, value) => set(() => ({ [key]: value })),
}));

export default useAuthStore;
