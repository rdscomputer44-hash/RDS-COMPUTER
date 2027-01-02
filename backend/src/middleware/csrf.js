export function requireTrustedOrigin(allowedOrigins) {
  const normalizedAllowed = new Set(
    (allowedOrigins || [])
      .map((origin) => (typeof origin === 'string' ? origin.trim().replace(/\/+$/, '') : ''))
      .filter((origin) => origin && origin !== '*')
  );

  return (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

    const rawOrigin = req.get('origin');
    const origin = typeof rawOrigin === 'string' ? rawOrigin.trim().replace(/\/+$/, '') : '';

    // Cross-origin Vercel -> Render requests legitimately send Sec-Fetch-Site: cross-site,
    // so trust is enforced strictly via the explicit origin allowlist (never wildcards).
    if (!origin || !normalizedAllowed.has(origin)) {
      return res.status(403).json({ message: 'Request origin is not allowed.' });
    }
    next();
  };
}
