const mongoose = require("mongoose");
async function establishSecureMongoDBConnection() {
  try {
    // i connect using the URI specified in our environment configuration
    const databaseConnection = await mongoose.connect(process.env.MONGO_URI);

    console.log(
      `[Success] VaultPass is securely connected to MongoDB at host: ${databaseConnection.connection.host}`,
    );
  } catch (connectionError) {
    console.error(
      `[Fatal Database Error] Could not establish link to MongoDB: ${connectionError.message}`,
    );
    // If the database is down, the authentication and logging features won't work.
    process.exit(1);
  }
}

module.exports = establishSecureMongoDBConnection;
