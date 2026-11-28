window.AGROCARE_CONFIG = {
  API_BASE: window.location.origin.startsWith('http')
    ? `${window.location.origin}/api`
    : 'http://localhost:5000/api',
  ASSET_BASE: window.location.origin.startsWith('http')
    ? window.location.origin
    : 'http://localhost:5000',
  MAX_FILE_SIZE_MB: 5,
  ALLOWED_TYPES: ['image/jpeg', 'image/jpg', 'image/png'],
};
