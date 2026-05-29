const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: [true, 'An action type must be specified for security audits'],
      enum: {
        values: ['FAILED_LOGIN', 'FORBIDDEN_ACCESS', 'DELETED_ACCOUNT', 'USER_PROMOTED'],
        message: '{VALUE} is not a recognized security event type',
      },
    },
    user: {
      type: String,
      required: [true, 'A user identifier (email, ID, or anonymous) must be recorded'],
      default: 'anonymous',
    },
    ipAddress: {
      type: String,
      required: [true, 'The client IP address must be recorded for security auditing'],
      default: 'unknown',
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
    },
  }
);

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);

module.exports = ActivityLog;
