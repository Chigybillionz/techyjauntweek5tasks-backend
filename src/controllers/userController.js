// Retrieves and returns the profile details of the currently authenticated user.

function retrieveAuthenticatedUserProfile(req, res) {
  res.status(200).json({
    status: "success",
    data: {
      user: {
        id: req.user._id,
        fullName: req.user.fullName,
        email: req.user.email,
        role: req.user.role,
        createdAt: req.user.createdAt,
        updatedAt: req.user.updatedAt,
      },
    },
  });
}

module.exports = {
  retrieveAuthenticatedUserProfile,
};
