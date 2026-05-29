const mongoose = require('mongoose');

/**
 * Connects to MongoDB securely, ensuring the application fails fast if it cannot link to the database.
 * We want to make sure we're fully connected before the server accepts any incoming client requests.
 */
async function establishSecureMongoDBConnection() {
  try {
    // Let's connect using the URI specified in our environment configuration
    const databaseConnection = await mongoose.connect(process.env.MONGO_URI);
    
    console.log(`[Success] VaultPass is securely connected to MongoDB at host: ${databaseConnection.connection.host}`);
  } catch (connectionError) {
    console.error(`[Fatal Database Error] Could not establish link to MongoDB: ${connectionError.message}`);
    // If the database is down, the authentication and logging features won't work.
    // It's safer to exit the application immediately rather than run in an unstable state.
    process.exit(1);
  }
}

module.exports = establishSecureMongoDBConnection;
