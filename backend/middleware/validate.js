const SUPPORTED_LANGUAGES = new Set(['en', 'te', 'hi']);

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function isValidMobile(mobile) {
  if (typeof mobile !== 'string') return false;
  const normalized = mobile.replace(/[\s\-()]/g, '');
  return /^\+?[0-9]{10,15}$/.test(normalized);
}

function normalizeMobile(mobile) {
  return String(mobile || '').replace(/[\s\-()]/g, '');
}

function validateLanguage(lang) {
  if (!lang) return 'en';
  const clean = String(lang).trim().toLowerCase();
  return SUPPORTED_LANGUAGES.has(clean) ? clean : null;
}

function createValidationError(message, details = []) {
  const err = new Error(message);
  err.statusCode = 400;
  err.details = details;
  return err;
}

function validateRegisterPayload(body) {
  const errors = [];
  const fullName = String(body.full_name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const mobile = normalizeMobile(body.mobile);
  const password = String(body.password || '');
  const confirmPassword = String(body.confirm_password || '');
  const preferredLanguage = validateLanguage(body.preferred_language || 'en');

  if (fullName.length < 2 || fullName.length > 120) {
    errors.push('Full name must be between 2 and 120 characters.');
  }
  if (!isValidEmail(email)) {
    errors.push('Please enter a valid email address.');
  }
  if (!isValidMobile(mobile)) {
    errors.push('Please enter a valid 10 to 15 digit mobile number.');
  }
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long.');
  }
  if (confirmPassword && password !== confirmPassword) {
    errors.push('Passwords do not match.');
  }
  if (!preferredLanguage) {
    errors.push('Preferred language must be one of: en, te, hi.');
  }

  if (errors.length > 0) {
    throw createValidationError(errors[0], errors);
  }

  return {
    full_name: fullName,
    email,
    mobile,
    password,
    preferred_language: preferredLanguage,
  };
}

function validateLoginPayload(body) {
  const identifier = String(body.identifier || body.email || body.mobile || '').trim();
  const password = String(body.password || '');

  if (!identifier) {
    throw createValidationError('Email address or mobile number is required.');
  }
  if (!password) {
    throw createValidationError('Password is required.');
  }

  return { identifier, password };
}

module.exports = {
  SUPPORTED_LANGUAGES,
  isValidEmail,
  isValidMobile,
  normalizeMobile,
  validateLanguage,
  createValidationError,
  validateRegisterPayload,
  validateLoginPayload,
};
