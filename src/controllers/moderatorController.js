const ActivityLog = require("../models/ActivityLog");

//  This provides moderators and administrators with actionable reports on failed logins,
//  forbidden entry attempts, or deleted user accounts.

async function retrieveSecurityIncidentReports(req, res, next) {
  try {
    // I Retrieve latest audit logs, ordering by the newest entries first
    const recentSecurityLogs = await ActivityLog.find()
      .sort({ timestamp: -1 })
      .limit(50);

    res.status(200).json({
      status: "success",
      message: "Moderator security incident reports retrieved successfully.",
      results: recentSecurityLogs.length,
      data: {
        reports: recentSecurityLogs,
      },
    });
  } catch (queryError) {
    next(queryError);
  }
}

module.exports = {
  retrieveSecurityIncidentReports,
};
