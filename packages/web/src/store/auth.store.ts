// src/store/auth.store.ts
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

interface User {
  id:    string
  name:  string
  email: string
  phone?: string
  role:  string
}

interface AuthState {
  user:         User | null
  accessToken:  string | null
  refreshToken: string | null
  isAuth:       boolean
  isAdmin:      boolean
  setAuth:      (user: User, accessToken: string, refreshToken: string) => void
  logout:       () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user:         null,
      accessToken:  null,
      refreshToken: null,
      isAuth:       false,
      isAdmin:      false,

      setAuth: (user, accessToken, refreshToken) => {
        // حفظ في localStorage لاستمرارية الجلسة عند تحديث الصفحة
        localStorage.setItem('accessToken',  accessToken)
        localStorage.setItem('refreshToken', refreshToken)
        set({
          user, accessToken, refreshToken,
          isAuth:  true,
          isAdmin: user.role === 'ADMIN',
        })
      },

      logout: () => {
        localStorage.removeItem('accessToken')
        localStorage.removeItem('refreshToken')
        set({
          user: null, accessToken: null, refreshToken: null,
          isAuth: false, isAdmin: false,
        })
      },
    }),
    {
      name:    'afia-auth',
      storage: createJSONStorage(() => localStorage),
      // عند استعادة الجلسة من localStorage تحديث isAuth
      onRehydrateStorage: () => (state) => {
        if (state?.accessToken) {
          state.isAuth  = true
          state.isAdmin = state.user?.role === 'ADMIN'
        }
      },
    }
  )
)
