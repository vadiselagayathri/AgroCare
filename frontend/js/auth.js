document.addEventListener('DOMContentLoaded', () => {
  const isLogin = Boolean(document.getElementById('login-form'));
  window.AgroCareUI.renderNavbar(isLogin ? 'login' : 'register');
  window.AgroCareUI.renderFooter();
  window.AgroCareI18n.applyTranslations();

  if (window.AgroCareAPI.getToken()) {
    window.location.href = 'dashboard.html';
    return;
  }

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    const langSelect = document.getElementById('reg-language');
    if (langSelect) {
      langSelect.value = window.AgroCareI18n.getLang();
    }
    registerForm.addEventListener('submit', handleRegister);
  }
});

function showAuthError(msg) {
  const box = document.getElementById('auth-alert');
  if (!box) return;
  box.textContent = msg;
  box.classList.remove('hidden');
}

async function handleLogin(e) {
  e.preventDefault();
  const btn = document.getElementById('login-submit-btn');
  const identifier = document.getElementById('login-identifier').value.trim();
  const password = document.getElementById('login-password').value;

  document.getElementById('auth-alert')?.classList.add('hidden');
  btn.disabled = true;

  try {
    const res = await window.AgroCareAPI.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    window.AgroCareAPI.saveSession(res.token, res.user);
    window.AgroCareUI.showToast('Login successful!', 'success');
    window.location.href = res.user.role === 'admin' ? 'admin.html' : 'dashboard.html';
  } catch (err) {
    showAuthError(err.message);
  } finally {
    btn.disabled = false;
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const btn = document.getElementById('register-submit-btn');
  const full_name = document.getElementById('reg-fullname').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const mobile = document.getElementById('reg-mobile').value.trim();
  const preferred_language = document.getElementById('reg-language').value;
  const password = document.getElementById('reg-password').value;
  const confirm_password = document.getElementById('reg-confirm').value;

  document.getElementById('auth-alert')?.classList.add('hidden');

  if (password !== confirm_password) {
    showAuthError('Passwords do not match.');
    return;
  }

  btn.disabled = true;
  try {
    const res = await window.AgroCareAPI.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        full_name,
        email,
        mobile,
        preferred_language,
        password,
        confirm_password,
      }),
    });
    window.AgroCareAPI.saveSession(res.token, res.user);
    window.AgroCareUI.showToast('Account created successfully!', 'success');
    window.location.href = 'dashboard.html';
  } catch (err) {
    showAuthError(err.message);
  } finally {
    btn.disabled = false;
  }
}
