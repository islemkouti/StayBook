import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../services/api';

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      hasHydrated: false,
      authChecked: false,

      setHasHydrated: (value) => set({ hasHydrated: value }),

      setUser: (user) =>
        set({
          user,
          isAuthenticated: !!user,
        }),

      login: async (email, password) => {
        set({ isLoading: true, error: null });

        try {
          const response = await api.post('/auth/login', { email, password });
          const { user, token } = response.data.data;

          api.defaults.headers.common.Authorization = `Bearer ${token}`;

          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
            error: null,
            authChecked: true,
          });

          return { success: true, user };
        } catch (error) {
          const message = error.response?.data?.message || 'Login failed';

          delete api.defaults.headers.common.Authorization;

          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            error: message,
            authChecked: true,
          });

          return { success: false, message };
        }
      },

      register: async (name, email, password) => {
        set({ isLoading: true, error: null });

        try {
          const response = await api.post('/auth/register', { name, email, password });
          const { user, token } = response.data.data;

          api.defaults.headers.common.Authorization = `Bearer ${token}`;

          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
            error: null,
            authChecked: true,
          });

          return { success: true, user };
        } catch (error) {
          const message = error.response?.data?.message || 'Registration failed';

          delete api.defaults.headers.common.Authorization;

          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            error: message,
            authChecked: true,
          });

          return { success: false, message };
        }
      },

      logout: () => {
        delete api.defaults.headers.common.Authorization;

        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
          error: null,
          authChecked: true,
        });
      },

      checkAuth: async () => {
        const { token } = get();

        if (!token) {
          delete api.defaults.headers.common.Authorization;

          set({
            user: null,
            token: null,
            isAuthenticated: false,
            authChecked: true,
          });
          return;
        }

        try {
          api.defaults.headers.common.Authorization = `Bearer ${token}`;
          const response = await api.get('/auth/me');

          set({
            user: response.data.data.user,
            isAuthenticated: true,
            authChecked: true,
          });
        } catch (error) {
          delete api.defaults.headers.common.Authorization;

          set({
            user: null,
            token: null,
            isAuthenticated: false,
            authChecked: true,
          });
        }
      },

       updateProfile: async (data) => {
  set({ isLoading: true, error: null });

  try {
    const isFormData = data instanceof FormData;

    const response = await api.put('/auth/profile', data, {
      headers: isFormData
        ? { 'Content-Type': 'multipart/form-data' }
        : { 'Content-Type': 'application/json' },
    });

    set({
      user: response.data.data.user,
      isLoading: false,
      error: null,
    });

    return { success: true, user: response.data.data.user };
  } catch (error) {
    const message = error.response?.data?.message || 'Update failed';

    set({
      error: message,
      isLoading: false,
    });

    return { success: false, message };
  }
},

      clearError: () => set({ error: null }),

      isAdmin: () => get().user?.role === 'admin',
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

export default useAuthStore;