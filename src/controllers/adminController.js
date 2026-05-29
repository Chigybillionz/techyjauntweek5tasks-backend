const User = require('../models/User');
const { VaultPassAPIError } = require('../middleware/errorMiddleware');
const { recordSecurityAuditLog } = require('../middleware/logMiddleware');

/**
 * Deletes a user account, but blocks admins from deleting their own records.
 * Records a DELETED_ACCOUNT audit log containing the deleted user's details and client IP.
 */
async function deleteUserAccountAndEnforceSelfDeletionProtection(req, res, next) {
  try {
    const targetUserId = req.params.id;
    const currentAdminId = req.user._id.toString();

    // Enforce intentional rule: admins CANNOT delete themselves
    if (targetUserId === currentAdminId) {
      return next(
        new VaultPassAPIError('Self-deletion forbidden. You cannot delete your own administrative account.', 400)
      );
    }

    // Locate the user we intend to remove
    const targetUser = await User.findById(targetUserId);

    if (!targetUser) {
      return next(
        new VaultPassAPIError('User not found. Could not execute deletion.', 404)
      );
    }

    // Capture user details for the audit log before we delete the record
    const targetUserEmail = targetUser.email;

    // Delete the user from MongoDB
    await User.findByIdAndDelete(targetUserId);

    // Save the deletion audit trail
    await recordSecurityAuditLog('DELETED_ACCOUNT', targetUserEmail, req);

    res.status(200).json({
      status: 'success',
      message: `User account (${targetUserEmail}) was successfully removed from the system.`
    });
  } catch (deletionError) {
    next(deletionError);
  }
}

/**
 * Promotes a user's access tier.
 * Only admins can do this. The function blocks admins from altering/promoting another admin.
 */
async function promoteUserAccountAndPreventAdminPromotion(req, res, next) {
  try {
    const targetUserId = req.params.id;
    const { role: desiredRole } = req.body;

    // Fetch the target user to verify their current state
    const targetUser = await User.findById(targetUserId);

    if (!targetUser) {
      return next(
        new VaultPassAPIError('User not found. Could not execute promotion.', 404)
      );
    }

    // Enforce critical rule: admins CANNOT promote another admin (or alter an admin's role)
    if (targetUser.role === 'admin') {
      return next(
        new VaultPassAPIError('Access denied. Admins cannot promote or alter the status of another administrator.', 403)
      );
    }

    // Determine what role to promote to
    let nextRole = desiredRole;
    if (!nextRole) {
      // Default step-up promotion: user -> moderator -> admin
      if (targetUser.role === 'user') {
        nextRole = 'moderator';
      } else if (targetUser.role === 'moderator') {
        nextRole = 'admin';
      }
    }

    // Guard against malicious role injection (e.g. promoting to a non-existent role)
    if (!['moderator', 'admin'].includes(nextRole)) {
      return next(
        new VaultPassAPIError('Invalid target role. Promotion can only lead to moderator or admin status.', 400)
      );
    }

    // Perform promotion and save to MongoDB
    targetUser.role = nextRole;
    await targetUser.save();

    // Log the successful promotion in the security audit database
    await recordSecurityAuditLog(
      'USER_PROMOTED', 
      `Promoted ${targetUser.email} to ${nextRole} by admin ${req.user.email}`, 
      req
    );

    res.status(200).json({
      status: 'success',
      message: `User ${targetUser.email} was successfully promoted to ${nextRole}.`,
      data: {
        user: {
          id: targetUser._id,
          fullName: targetUser.fullName,
          email: targetUser.email,
          role: targetUser.role
        }
      }
    });
  } catch (promotionError) {
    next(promotionError);
  }
}

module.exports = {
  deleteUserAccountAndEnforceSelfDeletionProtection,
  promoteUserAccountAndPreventAdminPromotion
};
