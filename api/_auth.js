'use strict';

const crypto = require('node:crypto');

// Files starting with "_" in /api are helpers, not Vercel routes.

function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest();
}

/**
 * Gate for the Kobo proxy endpoints. CORS only restricts browsers; anyone with
 * curl could otherwise read all beneficiary records through the server-side
 * Kobo token. A request must carry the shared access key in `X-Dashboard-Key`.
 *
 * - DASHBOARD_ACCESS_KEY set      -> key required (constant-time comparison)
 * - not set, ALLOW_PUBLIC_ACCESS=true -> open (explicit opt-out, e.g. local dev)
 * - not set otherwise             -> 503, fail closed
 *
 * @returns {{status:number,message:string}|null} null when the request may proceed.
 */
function checkAccess(req) {
  const expected = process.env.DASHBOARD_ACCESS_KEY;
  if (!expected) {
    if (process.env.ALLOW_PUBLIC_ACCESS === 'true') return null;
    return { status: 503, message: 'Dashboard access is not configured (set DASHBOARD_ACCESS_KEY)' };
  }
  const provided = (req.headers && req.headers['x-dashboard-key']) || '';
  if (!crypto.timingSafeEqual(sha256(provided), sha256(expected))) {
    return { status: 401, message: 'Unauthorized: missing or invalid access key' };
  }
  return null;
}

module.exports = { checkAccess };
