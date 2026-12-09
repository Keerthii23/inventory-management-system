function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-XSS-Protection', '0');
  next();
}

function createRateLimiter({
  windowMs = 60 * 1000,
  max = 60,
  maxTrackedIps = 10000,
} = {}) {
  const hits = new Map();

  return (req, res, next) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const record = hits.get(key);

    if (!record || now > record.resetAt) {
      if (!record && hits.size >= maxTrackedIps) {
        for (const [ip, entry] of hits) {
          if (now > entry.resetAt) hits.delete(ip);
        }
        if (hits.size >= maxTrackedIps) {
          if (typeof res.setHeader === 'function') {
            res.setHeader('Retry-After', String(Math.ceil(windowMs / 1000)));
          }
          return res.status(503).json({
            success: false,
            message: 'Rate limiter capacity reached; retry after the current window expires.',
          });
        }
      }

      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= max) {
      return res.status(429).json({
        success: false,
        message: 'Too many requests, please try again later.',
      });
    }

    record.count += 1;
    return next();
  };
}

module.exports = { securityHeaders, createRateLimiter };
