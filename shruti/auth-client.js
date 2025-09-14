// Minimal demo client for auth endpoints
// Usage: include this file in a demo HTML page and call Auth.register/login
const Auth = {
  apiBase: '/api/auth',

  async register(email, password) {
    const res = await fetch(`${this.apiBase}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return res.json();
  },

  async login(email, password) {
    const res = await fetch(`${this.apiBase}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (data.accessToken) {
      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);
    }
    return data;
  },

  getAccessToken() { return localStorage.getItem('accessToken'); },
  getRefreshToken() { return localStorage.getItem('refreshToken'); },

  async refresh() {
    const refreshToken = this.getRefreshToken();
    const res = await fetch(`${this.apiBase}/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken })
    });
    const data = await res.json();
    if (data.accessToken) localStorage.setItem('accessToken', data.accessToken);
    return data;
  },

  async logout() {
    const refreshToken = this.getRefreshToken();
    await fetch(`${this.apiBase}/logout`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken }) });
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }
};

export default Auth;
