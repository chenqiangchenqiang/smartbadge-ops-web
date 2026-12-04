const TOKEN_KEY = 'sb_ops_token'
const PHONE_KEY = 'sb_ops_phone'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || ''
}

export function setAuth(token, phone) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(PHONE_KEY, phone || '')
}

export function getPhone() {
  return localStorage.getItem(PHONE_KEY) || ''
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(PHONE_KEY)
}

export function isLoggedIn() {
  return !!getToken()
}
