window.AgroCareAPI = (function () {
  function getToken() {
    return localStorage.getItem('agrocare_token');
  }

  function getUser() {
    try {
      const raw = localStorage.getItem('agrocare_user');
      return raw ? JSON.parse(raw) : null;
    } catch (_e) {
      return null;
    }
  }

  function saveSession(token, user) {
    localStorage.setItem('agrocare_token', token);
    localStorage.setItem('agrocare_user', JSON.stringify(user));
    if (user?.preferred_language) {
      localStorage.setItem('agrocare_lang', user.preferred_language);
    }
  }

  function clearSession() {
    localStorage.removeItem('agrocare_token');
    localStorage.removeItem('agrocare_user');
  }

  async function request(path, options = {}) {
    const token = getToken();
    const lang = window.AgroCareI18n ? window.AgroCareI18n.getLang() : 'en';

    const headers = new Headers(options.headers || {});
    headers.set('X-Language', lang);

    if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const separator = path.includes('?') ? '&' : '?';
    const url = `${window.AGROCARE_CONFIG.API_BASE}${path}${separator}lang=${encodeURIComponent(lang)}`;

    const response = await fetch(url, {
      ...options,
      headers,
    });

    let payload;
    try {
      payload = await response.json();
    } catch (_err) {
      payload = { success: false, error: 'Invalid response from server.' };
    }

    if (!response.ok) {
      const err = new Error(payload.error || payload.message || `Request failed (${response.status})`);
      err.status = response.status;
      err.payload = payload;
      throw err;
    }

    return payload;
  }

  function requireAuth({ adminOnly = false } = {}) {
    const token = getToken();
    const user = getUser();
    if (!token || !user) {
      window.location.href = 'login.html';
      return null;
    }
    if (adminOnly && user.role !== 'admin') {
      window.location.href = 'dashboard.html';
      return null;
    }
    return user;
  }

  function logout() {
    clearSession();
    window.location.href = 'login.html';
  }

  return {
    getToken,
    getUser,
    saveSession,
    clearSession,
    request,
    requireAuth,
    logout,
  };
})();
