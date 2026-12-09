function getAllowedOrigins(value = '') {
  return String(value)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function isOriginAllowed(origin, allowedOrigins, nodeEnv) {
  if (!origin) return true;
  if (nodeEnv !== 'production' && allowedOrigins.length === 0) return true;
  return allowedOrigins.includes(origin);
}

function validateRuntimeConfig(env = process.env) {
  if (env.NODE_ENV !== 'production') return true;

  const missing = ['MONGO_URI', 'JWT_SECRET', 'CORS_ORIGIN'].filter(
    (key) => !env[key] || !String(env[key]).trim()
  );
  if (missing.length > 0) {
    throw new Error(`Missing required production configuration: ${missing.join(', ')}`);
  }
  if (String(env.JWT_SECRET).length < 32) {
    throw new Error('JWT_SECRET must contain at least 32 characters in production');
  }
  return true;
}

module.exports = {
  getAllowedOrigins,
  isOriginAllowed,
  validateRuntimeConfig,
};
