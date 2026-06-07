const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { VaultPassAPIError } = require("../middleware/errorMiddleware");
const { recordSecurityAuditLog } = require("../middleware/logMiddleware");

//  I Creates a standard JSON Web Token for an authenticated user.
//  I set the token expiration to exactly 1 hour to enforce high security on the appliaction and also to satisfy that,
//  tokens must expire and fail gracefully when they do.

function signUserSessionToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "1h" });
}

//  Registers a new user account on the VaultPass platform.
//  Validates inputs, checks for uniqueness, and stores user with appropriate hashed passwords.

async function registerNewVaultPassUserAccount(req, res, next) {
  try {
    const { fullName, email, password, role } = req.body || {};

    // Check that we have the bare minimum information needed to proceed
    if (!fullName || !email || !password) {
      return next(
        new VaultPassAPIError(
          "Please provide fullName, email, and password fields.",
          400,
        ),
      );
    }

    // The register route shouldn't accept malicious role inputs (e.g. bypass to get admin privileges) i blocked it!
    if (role && !["user", "moderator", "admin"].includes(role)) {
      return next(
        new VaultPassAPIError(
          "Invalid role specified. Role must be user, moderator, or admin.",
          400,
        ),
      );
    }

    // Create the new user. Duplicated email triggers an error, which is caught and parsed nicely by the error middleware.
    const createdUser = await User.create({
      fullName,
      email,
      password, // Password hashing happens automatically in User model
      role: role || "user",
    });

    // I Generate JWT so that newly registered user doesn't have to immediately fill in the login form
    const sessionToken = signUserSessionToken(createdUser._id);

    res.status(201).json({
      status: "success",
      message: "Account successfully registered.",
      token: sessionToken,
      data: {
        user: {
          id: createdUser._id,
          fullName: createdUser.fullName,
          email: createdUser.email,
          role: createdUser.role,
        },
      },
    });
  } catch (registrationError) {
    next(registrationError);
  }
}

//  I make sure to Authenticates a user session, enforcing brute force prevention policies.
//  If 5 failed attempts happen within a 10-minute window, the account locks for 15 minutes.

async function authenticateVaultPassUserSession(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return next(
        new VaultPassAPIError("Please provide both email and password.", 400),
      );
    }

    // I Try to find the user in our database
    const existingUser = await User.findOne({ email });

    // 1. If user doesn't exist, we log a failed login for the attempted email
    if (!existingUser) {
      await recordSecurityAuditLog("FAILED_LOGIN", email, req);
      return next(
        new VaultPassAPIError("Invalid email or password. Access denied.", 401),
      );
    }

    const currentTime = new Date();

    // 2. Check if the user's account is currently under active lockout penalty
    if (existingUser.checkIfAccountIsCurrentlyLocked()) {
      const minutesRemaining = Math.ceil(
        (existingUser.lockUntil - currentTime) / 60000,
      );
      return next(
        new VaultPassAPIError(
          `This account has been locked due to excessive failed attempts. Please try again in ${minutesRemaining} minutes.`,
          423,
        ),
      );
    }

    // 3. Verify password
    const isPasswordCorrect =
      await existingUser.checkIfPasswordMatchesHashedPassword(password);

    if (isPasswordCorrect) {
      // Reset failed attempts upon successful login to start fresh
      if (existingUser.loginAttempts > 0 || existingUser.lockUntil !== null) {
        existingUser.loginAttempts = 0;
        existingUser.lockUntil = null;
        existingUser.lastFailedAttempt = null;
        await existingUser.save();
      }

      // Sign session JWT
      const sessionToken = signUserSessionToken(existingUser._id);

      res.status(200).json({
        status: "success",
        token: sessionToken,
        data: {
          user: {
            id: existingUser._id,
            fullName: existingUser.fullName,
            email: existingUser.email,
            role: existingUser.role,
          },
        },
      });
    } else {
      // 4. Password incorrect: Handle account locking checks

      // I check if the current failure is within 10 minutes of the last one
      const isWithinTenMinutes =
        existingUser.lastFailedAttempt &&
        currentTime - existingUser.lastFailedAttempt < 10 * 60 * 1000;

      if (isWithinTenMinutes) {
        existingUser.loginAttempts += 1;
      } else {
        // If it is the first attempt or outside 10 mins window, reset consecutive count to 1
        existingUser.loginAttempts = 1;
      }

      existingUser.lastFailedAttempt = currentTime;

      let accountJustLocked = false;

      // Lock account if consecutive failures reach the threshold of 5
      if (existingUser.loginAttempts >= 5) {
        existingUser.lockUntil = new Date(
          currentTime.getTime() + 15 * 60 * 1000,
        );
        accountJustLocked = true;
      }

      await existingUser.save();

      // Log this failed authentication attempt
      await recordSecurityAuditLog("FAILED_LOGIN", existingUser.email, req);

      if (accountJustLocked) {
        return next(
          new VaultPassAPIError(
            "Security lock activated. Too many incorrect password attempts. This account is locked for 15 minutes.",
            423,
          ),
        );
      } else {
        const remainingAttempts = 5 - existingUser.loginAttempts;
        return next(
          new VaultPassAPIError(
            `Invalid email or password. You have ${remainingAttempts} attempts remaining before account lockout.`,
            401,
          ),
        );
      }
    }
  } catch (loginError) {
    next(loginError);
  }
}

module.exports = {
  registerNewVaultPassUserAccount,
  authenticateVaultPassUserSession,
};
