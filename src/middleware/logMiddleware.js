const ActivityLog = require('../models/ActivityLog');

/**
 * Persists a security audit log inside MongoDB.
 * We want a single, robust helper to record events like failed logins, route intrusions, 
 * or deletions so we have an immutable audit trail for security reviews.
 */
async function recordSecurityAuditLog(action, user, req) {
  try {
    // Try to extract the client IP. If behind a reverse proxy (like Nginx), 'x-forwarded-for' is most accurate.
    const ipAddress = req.headers['x-forwarded-for'] 
      || req.socket.remoteAddress 
      || req.ip 
      || 'unknown';

    // Store the audit record
    await ActivityLog.create({
      action,
      user: user || 'anonymous',
      ipAddress,
      timestamp: new Date()
    });
  } catch (logError) {
    // If the audit logging fails, we print to standard error but don't crash the user's active session.
    console.error(`[Critical Logging Failure] Could not write audit log to database: ${logError.message}`);
  }
}

module.exports = {
  recordSecurityAuditLog
};
