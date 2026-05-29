/**
 * Retrieves and returns the profile details of the currently authenticated user.
 * Because verifyUserAuthenticationToken runs first and populates req.user from the database, 
 * we can instantly serve this user profile securely, knowing the session is active and valid.
 */
function retrieveAuthenticatedUserProfile(req, res) {
  res.status(200).json({
    status: 'success',
    data: {
      user: {
        id: req.user._id,
        fullName: req.user.fullName,
        email: req.user.email,
        role: req.user.role,
        createdAt: req.user.createdAt,
        updatedAt: req.user.updatedAt
      }
    }
  });
}

module.exports = {
  retrieveAuthenticatedUserProfile
};
