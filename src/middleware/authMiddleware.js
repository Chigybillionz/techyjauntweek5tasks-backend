const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { VaultPassAPIError } = require("./errorMiddleware");
const { recordSecurityAuditLog } = require("./logMiddleware");

/**
 * Protects endpoints by verifying the client's JSON Web Token.
 * I fetch the latest user record from the database to guarantee the user actually exists
 * and has not been deleted or modified since the token was signed.
 */
async function verifyUserAuthenticationToken(req, res, next) {
  let authenticationToken;

  // I look for the standard authorization header format: 'Bearer <token>'
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    authenticationToken = req.headers.authorization.split(" ")[1];
  }

  // If the header is missing or improperly formatted, block access
  if (!authenticationToken) {
    return next(
      new VaultPassAPIError(
        "Access denied. No authentication token provided in request.",
        401,
      ),
    );
  }

  try {
    // Decrypt and verify token signature. If expired or invalid, it throws an error handled by our error middleware
    const decodedTokenData = jwt.verify(
      authenticationToken,
      process.env.JWT_SECRET,
    );

    // Retrieve the user from the database. We explicitly omit the password hash for safety.
    const currentUserRecord = await User.findById(
      decodedTokenData.userId,
    ).select("-password");

    // If the token is valid but the user was deleted from the database in the meantime
    if (!currentUserRecord) {
      return next(
        new VaultPassAPIError(
          "The user account linked to this session token no longer exists.",
          401,
        ),
      );
    }

    // Attach the verified user record to the request context so downstream controllers can access it
    req.user = currentUserRecord;
    next();
  } catch (tokenVerificationError) {
    // Forward any jwt errors (JsonWebTokenError / TokenExpiredError) to the central error middleware
    next(tokenVerificationError);
  }
}

/**
 * Locks down endpoints to specific roles (e.g. ['admin', 'moderator']).
 * If an authenticated user tries to access a route outside their authorization tier,
 * I log it as a FORBIDDEN_ACCESS attempt with their IP address and reject the request.
 */
function restrictAccessToRoles(...permittedRoles) {
  return function (req, res, next) {
    // Defensive check: make sure the token validation ran first and req.user exists
    if (!req.user) {
      return next(
        new VaultPassAPIError(
          "Internal routing configuration error. Authentication check must run first.",
          500,
        ),
      );
    }

    //I check If the user's role is not allowed to access this route
    if (!permittedRoles.includes(req.user.role)) {
      const userIdentifier = req.user.email || req.user._id.toString();

      // Log the trespass attempt to our activity logs in MongoDB asynchronously
      recordSecurityAuditLog("FORBIDDEN_ACCESS", userIdentifier, req);

      return next(
        new VaultPassAPIError(
          "Forbidden. You do not possess the required privileges to view this resource.",
          403,
        ),
      );
    }

    next();
  };
}

module.exports = {
  verifyUserAuthenticationToken,
  restrictAccessToRoles,
};
