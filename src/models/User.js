const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, "Please provide your full name"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Please provide an email address"],
      unique: true,
      lowercase: true,
      trim: true,
      // Standard regex to catch formatting errors before hitting the database
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        "Please provide a valid email address",
      ],
    },
    password: {
      type: String,
      required: [true, "Please provide a password"],
      minlength: [6, "Password must be at least 6 characters long"],
    },
    role: {
      type: String,
      enum: {
        values: ["user", "moderator", "admin"],
        message: "Role must be either user, moderator, or admin",
      },
      default: "user",
    },
    // We track login failures to secure accounts from brute-force password guessing attempts
    loginAttempts: {
      type: Number,
      required: true,
      default: 0,
    },
    lockUntil: {
      type: Date,
      default: null,
    },
    lastFailedAttempt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// We need to automatically encrypt passwords before we write the user record to the database
userSchema.pre("save", async function hashPasswordBeforeSavingUserRecord() {
  const user = this;

  // Only encrypt the password if it's new or the user explicitly changed it
  if (!user.isModified("password")) {
    return;
  }

  try {
    // 12 rounds is currently a sweet spot that deters hardware-accelerated attacks without slowing down our servers too much
    const saltRounds = 12;
    const secureSalt = await bcrypt.genSalt(saltRounds);
    user.password = await bcrypt.hash(user.password, secureSalt);
  } catch (encryptionError) {
    throw encryptionError;
  }
});

// A helper function to verify if an incoming password matches what we have on file
userSchema.methods.checkIfPasswordMatchesHashedPassword = async function (
  enteredPassword,
) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// A helper to find out if the account is currently undergoing a lockout penalty
userSchema.methods.checkIfAccountIsCurrentlyLocked = function () {
  return !!(this.lockUntil && this.lockUntil > Date.now());
};

const User = mongoose.model("User", userSchema);

module.exports = User;
