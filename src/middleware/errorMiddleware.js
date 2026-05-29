/**
 * Custom operational error class for VaultPass.
 * We use this to distinguish predicted operational failures (like wrong input or auth failures)
 * from unexpected programming bugs (like null pointer exceptions).
 */
class VaultPassAPIError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;

    // Capturing stack trace for development debugging
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Catches all errors occurring anywhere in the Express pipeline,
 * standardizes their shapes, and hides sensitive technical details in production.
 */
function handleGlobalErrorsAndExposeNoDetailsInProduction(err, req, res, next) {
  let errorInstance = { ...err };
  errorInstance.message = err.message;
  errorInstance.statusCode = err.statusCode || 500;
  errorInstance.status = err.status || 'error';

  // Log unexpected internal system crashes to the console so developers notice them
  if (errorInstance.statusCode === 500) {
    console.error('[System Crash Debug Log]:', err);
  }

  // Handle Mongoose duplicate key violations (specifically: registering with an email already taken)
  if (err.code === 11000) {
    const userMessage = 'This email address is already registered. Please log in or use another email.';
    errorInstance = new VaultPassAPIError(userMessage, 400);
  }

  // Handle Mongoose document validation failures (e.g. invalid role choice or missing password)
  if (err.name === 'ValidationError') {
    const errorDetails = Object.values(err.errors).map((e) => e.message).join(', ');
    const userMessage = `Input validation failed: ${errorDetails}`;
    errorInstance = new VaultPassAPIError(userMessage, 400);
  }

  // Handle Mongoose CastError (e.g. user passes an invalid MongoDB ObjectId string in a DELETE route)
  if (err.name === 'CastError') {
    const userMessage = `Resource not found with specified ID shape: "${err.value}"`;
    errorInstance = new VaultPassAPIError(userMessage, 400);
  }

  // Handle Expired JWT Tokens (Required by task: fail properly when expired and explain why)
  if (err.name === 'TokenExpiredError') {
    const userMessage = 'Your access token has expired. Please log in again to renew your session.';
    errorInstance = new VaultPassAPIError(userMessage, 401);
  }

  // Handle Malformed or tampered JWT Tokens
  if (err.name === 'JsonWebTokenError') {
    const userMessage = 'Access token signature verification failed. Please authenticate with a valid token.';
    errorInstance = new VaultPassAPIError(userMessage, 401);
  }

  const isDevelopment = process.env.NODE_ENV === 'development';

  // Send uniform JSON error format to client
  res.status(errorInstance.statusCode).json({
    status: errorInstance.status,
    message: errorInstance.message,
    // Provide diagnostic information only when working in local development
    ...(isDevelopment && { stack: err.stack, originalError: err }),
  });
}

module.exports = {
  VaultPassAPIError,
  handleGlobalErrorsAndExposeNoDetailsInProduction,
};
