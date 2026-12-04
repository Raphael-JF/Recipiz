import { reactive } from 'vue'
import api from '@/services/api'

export const auth = reactive({
  user_data: null,
  loaded: false
})

export const authEndpoints = {
  login: import.meta.env.VITE_AUTH_LOGIN_URL,
  logout: import.meta.env.VITE_AUTH_LOGOUT_URL,
  me: import.meta.env.VITE_AUTH_ME_URL
}

export function login() {
  window.location.assign(authEndpoints.login)
}

export function logout() {
  window.location.assign(authEndpoints.logout)
}

export async function fetchUser() {
  try {
    const response = await api.get('/auth/me')
    auth.user_data = response.data
  } catch (err) {
    auth.user_data = null

    if (err.response?.status !== 401) {
      console.error('Unable to retrieve user', err)
    }
  } finally {
    auth.loaded = true
  }
}
