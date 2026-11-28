window.AgroCareUI = (function () {
  function showToast(message, type = 'info') {
    let container = document.getElementById('agrocare-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'agrocare-toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 4200);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatConfidence(score) {
    if (score === null || score === undefined || Number.isNaN(Number(score))) return '—';
    return `${(Number(score) * 100).toFixed(1)}%`;
  }

  function renderNavbar(activePage = '') {
    const header = document.getElementById('site-navbar');
    if (!header) return;

    const user = window.AgroCareAPI.getUser();
    const lang = window.AgroCareI18n.getLang();
    const isLanding = activePage === 'home';

    const guestLinks = `
      <a href="index.html" class="${activePage === 'home' ? 'active' : ''}" data-i18n="nav_home">Home</a>
      <a href="${isLanding ? '#about' : 'index.html#about'}" data-i18n="nav_about">About</a>
      <a href="${isLanding ? '#features' : 'index.html#features'}" data-i18n="nav_features">Features</a>
      <a href="diseases.html" class="${activePage === 'diseases' ? 'active' : ''}" data-i18n="nav_diseases">Disease Library</a>
      <a href="${isLanding ? '#languages' : 'index.html#languages'}" data-i18n="nav_languages">Languages</a>
      <a href="symptom-checker.html" class="${activePage === 'symptoms' ? 'active' : ''}" data-i18n="nav_symptoms">Symptom Checker</a>
      <a href="login.html" class="${activePage === 'login' ? 'active' : ''}" data-i18n="nav_login">Login</a>
      <a href="register.html" class="${activePage === 'register' ? 'active' : ''}" data-i18n="nav_register">Register</a>
    `;

    const authLinks = `
      <a href="index.html" class="${activePage === 'home' ? 'active' : ''}" data-i18n="nav_home">Home</a>
      <a href="dashboard.html" class="${activePage === 'dashboard' ? 'active' : ''}" data-i18n="nav_dashboard">Dashboard</a>
      <a href="detection.html" class="${activePage === 'detection' ? 'active' : ''}" data-i18n="nav_detect">Detect Disease</a>
      <a href="symptom-checker.html" class="${activePage === 'symptoms' ? 'active' : ''}" data-i18n="nav_symptoms">Symptom Checker</a>
      <a href="diseases.html" class="${activePage === 'diseases' ? 'active' : ''}" data-i18n="nav_diseases">Disease Library</a>
      <a href="history.html" class="${activePage === 'history' ? 'active' : ''}" data-i18n="nav_history">History</a>
      ${user?.role === 'admin' ? `<a href="admin.html" class="${activePage === 'admin' ? 'active' : ''}" data-i18n="nav_admin">Admin</a>` : ''}
    `;

    header.innerHTML = `
      <nav class="navbar">
        <div class="container nav-inner">
          <a href="index.html" class="brand">
            <img src="assets/logo.svg" alt="AgroCare Logo" />
            <span data-i18n="brand_name">AgroCare</span>
          </a>

          <button class="nav-toggle" id="nav-toggle-btn" aria-label="Menu">☰</button>

          <div class="nav-links" id="nav-links-menu">
            ${user ? authLinks : guestLinks}
          </div>

          <div class="nav-actions">
            <select id="global-lang-select" class="lang-select" aria-label="Select Language">
              <option value="en" ${lang === 'en' ? 'selected' : ''}>English</option>
              <option value="te" ${lang === 'te' ? 'selected' : ''}>తెలుగు</option>
              <option value="hi" ${lang === 'hi' ? 'selected' : ''}>हिन्दी</option>
            </select>
            ${
              user
                ? `<button id="logout-btn" class="btn btn-outline btn-sm" type="button" data-i18n="nav_logout">Logout</button>`
                : ''
            }
          </div>
        </div>
      </nav>
    `;

    document.getElementById('nav-toggle-btn')?.addEventListener('click', () => {
      document.getElementById('nav-links-menu')?.classList.toggle('open');
    });

    document.getElementById('global-lang-select')?.addEventListener('change', (e) => {
      window.AgroCareI18n.setLang(e.target.value);
    });

    document.getElementById('logout-btn')?.addEventListener('click', () => {
      window.AgroCareAPI.logout();
    });

    window.AgroCareI18n.applyTranslations(header);
  }

  function renderFooter() {
    const footer = document.getElementById('site-footer');
    if (!footer) return;
    footer.innerHTML = `
      <footer class="footer">
        <div class="container footer-grid">
          <div>
            <strong style="font-size:1.1rem;">AgroCare</strong>
            <p style="margin:0.35rem 0 0; font-size:0.9rem; max-width:65ch;" data-i18n="footer_note"></p>
          </div>
          <div style="display:flex; gap:1rem; flex-wrap:wrap; font-size:0.9rem;">
            <a href="diseases.html" data-i18n="nav_diseases">Disease Library</a>
            <a href="symptom-checker.html" data-i18n="nav_symptoms">Symptom Checker</a>
            <a href="detection.html" data-i18n="nav_detect">Detect Disease</a>
          </div>
        </div>
      </footer>
    `;
    window.AgroCareI18n.applyTranslations(footer);
  }

  return {
    showToast,
    escapeHtml,
    formatConfidence,
    renderNavbar,
    renderFooter,
  };
})();
