// src/store/auth.store.ts
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

interface User { id: string; name: string; email: string; role: string }

interface AuthState {
  user:        User | null
  accessToken: string | null
  isAuth:      boolean
  setAuth:     (user: User, accessToken: string) => void
  logout:      () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null, accessToken: null, isAuth: false,

      setAuth: (user, accessToken) => {
        localStorage.setItem('admin_token', accessToken)
        set({ user, accessToken, isAuth: true })
      },

      logout: () => {
        localStorage.removeItem('admin_token')
        set({ user: null, accessToken: null, isAuth: false })
      },
    }),
    {
      name:    'afia-admin-auth',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state?.accessToken) state.isAuth = true
      },
    }
  )
)
