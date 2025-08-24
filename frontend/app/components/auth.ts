// Simple client-side auth util
export function setToken(token: string) {
  localStorage.setItem('jwt', token);
}

export function getToken() {
  return localStorage.getItem('jwt');
}

export function clearToken() {
  localStorage.removeItem('jwt');
}

export function isLoggedIn() {
  return !!getToken();
}
