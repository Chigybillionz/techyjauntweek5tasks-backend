# VaultPass Secure Backend Redesign

VaultPass is a highly secure, professional API backend redesign built using Node.js, Express.js, MongoDB, and Mongoose. It addresses critical security vulnerabilities commonly found in early-stage startups, such as lack of Role-Based Access Control (RBAC), unrestricted admin capabilities, perpetual token validity, account security locking (mitigating brute force), and secure audit logging.

---

## 🚀 Quick Start Guide

### 1. Prerequisites

- **Node.js** (v16.x or higher recommended)
- **MongoDB** (Local server running at `mongodb://127.0.0.1:27017` or a MongoDB Atlas URI)

### 2. Installation

Clone the repository and install all dependencies:

```bash
# Install core and development dependencies
npm install
```

### 3. Environment Configuration

Create a `.env` file in the root directory (you can copy `.env.example` as a template):

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/vaultpass
JWT_SECRET=vaultpass_secure_jwt_token_secret_key_2026!
```

### 4. Running the Server

Choose between standard production execution or development hot-reloading:

```bash
# Start in local development mode (automatic reloads via nodemon)
npm run dev

# Start in production mode
npm start
```

---

## 📁 Folder Structure

We use a clean, layered architectural pattern that separates routing layers, controllers (business logic), data schemas, and security middlewares.

```text
vaultpass-backend/
├── src/
│   ├── config/
│   │   └── db.js            # MongoDB secure database link
│   ├── controllers/
│   │   ├── adminController.js # Admin accounts management & user promotions
│   │   ├── authController.js  # Registration, secure rate-limited logins & JWT issuing
│   │   ├── moderatorController.js # Security report generation for mods/admins
│   │   └── userController.js  # User profile retrievals
│   ├── middleware/
│   │   ├── authMiddleware.js  # JWT validation & Role-Based Access Control (RBAC)
│   │   ├── errorMiddleware.js # Centralized operational error parsing
│   │   └── logMiddleware.js   # Audit log writer helper
│   ├── models/
│   │   ├── ActivityLog.js    # Security incident log schema
│   │   └── User.js           # User account & locking parameters schema
│   ├── routes/
│   │   ├── adminRoutes.js     # Admin routes (restricted to admins)
│   │   ├── authRoutes.js      # Onboarding & authentication routes (public)
│   │   ├── moderatorRoutes.js # Moderator reports routes (mods & admins)
│   │   ├── publicRoutes.js    # Unrestricted public route
│   │   └── userRoutes.js      # Base user authenticated routes
│   └── app.js                # Core Express setup, middlewares pipeline & port bindings
├── .env                      # Application configurations (ignored by git)
├── .env.example              # Template configuration file
├── .gitignore                # System and secret files to ignore
├── package.json              # System configuration & dependencies
├── README.md                 # Complete documentation & answers to theoretical challenge
└── VaultPass.postman_collection.json # Ready-to-import Postman Collection
```

---

## 🔒 API Endpoints Routing Table

All endpoints expect JSON request payloads and return unified JSON responses.

| Method     | Endpoint                 | Authorization                                  | Description                                                       |
| :--------- | :----------------------- | :--------------------------------------------- | :---------------------------------------------------------------- |
| **GET**    | `/api/public/message`    | Unrestricted (Public)                          | Welcome message confirming backend availability.                  |
| **POST**   | `/api/auth/register`     | Unrestricted (Public)                          | Registers a new account. Hashes password, returns JWT.            |
| **POST**   | `/api/auth/login`        | Unrestricted (Public)                          | Authenticates credentials. Enforces 5-failure lock limit.         |
| **GET**    | `/api/user/profile`      | Logged-in Users (`user`, `moderator`, `admin`) | Returns the active profile information (excluding password).      |
| **GET**    | `/api/moderator/reports` | `moderator` and `admin` only                   | Pulls the 50 most recent security logs from MongoDB.              |
| **POST**   | `/api/admin/promote/:id` | `admin` only                                   | Promotes a user. **Admins cannot promote another admin.**         |
| **DELETE** | `/api/admin/user/:id`    | `admin` only                                   | Deletes a user from MongoDB. **Admins cannot delete themselves.** |

---

## 💾 Database Design

We utilize **Mongoose** to implement two highly auditable collections designed to support strict privilege verification and brute force mitigation.

### 1. `users` Collection

Stores credential footprints, role tiers, and temporary rate-limiting parameters.

- **`fullName`** (`String`, Required, Trimmed): The user's name.
- **`email`** (`String`, Required, Unique, Lowercase, Indexed): Standard user identifier. Lowercased to prevent duplicate registration tricks (e.g. `User@Site.com` vs `user@site.com`).
- **`password`** (`String`, Required): Highly encrypted password footprint, hashed via `bcryptjs` with 12 calculation rounds during document pre-save hook.
- **`role`** (`String`, Enum, Default: `'user'`): Sets access levels. Restrained strictly to: `['user', 'moderator', 'admin']`.
- **`loginAttempts`** (`Number`, Required, Default: `0`): Tracks consecutive password entry failures. Resets to `0` on successful authentication.
- **`lockUntil`** (`Date`, Default: `null`): Holds the timestamp when an account security lock expires. Account rejects all logins if this date is in the future.
- **`lastFailedAttempt`** (`Date`, Default: `null`): Holds the exact timestamp of the last login failure. Used to verify if failures occur within the critical 10-minute rate-limiting window.

### 2. `activitylogs` Collection

Serves as an audit ledger tracking sensitive operations and potential intrusion vectors.

- **`action`** (`String`, Required, Enum): Identifies the action type. Restrained strictly to:
  - `FAILED_LOGIN`: Triggered when an incorrect password is used or non-existent email attempts authenticate.
  - `FORBIDDEN_ACCESS`: Triggered when a user attempts to call a route exceeding their role's clearance tier.
  - `DELETED_ACCOUNT`: Triggered when an administrator successfully removes a user from the system.
  - `USER_PROMOTED`: Triggered when an admin updates a user's role to moderator or admin.
- **`user`** (`String`, Default: `'anonymous'`): Captures the email or user ID of the initiator.
- **`ipAddress`** (`String`, Default: `'unknown'`): Captures client's network IP (reads `x-forwarded-for` to trace proxy connections) to help flag distributed attacks.
- **`timestamp`** (`Date`, Required, Default: `Date.now`): Exact point in time the security event transpired.

---

## 🧠 Extra Challenge Answers (Theoretical Review)

### Question 1: Why is storing plain passwords dangerous even in small applications?

Storing passwords in plaintext leaves an application extremely vulnerable, regardless of its user base size:

1. **Total Exposure on Breach**: If hackers exploit an application exploit (like database injection or backup leaks), they instantly read every user's password.
2. **Credential Stuffing Damage**: Humans heavily reuse passwords. A leak in a small "hobby" application allows attackers to take those leaked email-password pairs and successfully log into high-value sites (banking, email, personal clouds).
3. **Insider Threats**: Internal staff, developers, or anyone with access to database backups can read, abuse, or steal client accounts.
4. **Compliance & Legal Liability**: Storing plain credentials directly violates privacy laws (GDPR, PCI-DSS, CCPA) resulting in heavy legal penalties and reputational collapse.

### Question 2: What is the difference between authentication and authorization? Give real-world examples.

- **Authentication** is the process of **verifying who you are**. It answers the question, _"Are you truly who you claim to be?"_
  - _Real-World Analogy_: Showing your driver's license or passport to an airport security officer to prove your identity.
  - _API Analogy_: Sending your email and password to `/api/auth/login` to get a signed JWT.
- **Authorization** is the process of **verifying what you are allowed to do**. It answers the question, _"Do you possess permission to execute this specific action?"_
  - _Real-World Analogy_: Holding a passenger boarding pass. It authorizes you to enter a specific gate and plane, but does not authorize you to open the cockpit door or access the luggage control room (only pilots and technicians are authorized).
  - _API Analogy_: Having a valid JWT showing you are logged in, but getting blocked with a `403 Forbidden` error when trying to delete users because your role is `user` instead of `admin`.

### Question 3: Why is JWT expiration important? What could happen if tokens never expire?

- **Restricting Stolen Session Lifespans**: Because JWT is stateless, the server cannot easily cancel a token once it's signed. If a token is stolen (via packet-sniffing, XSS, or shared computer logs), the attacker's window of opportunity is limited to the remaining lifespan (e.g. 1 hour).
- **Enforcing Up-to-Date Permissions**: If a user is deleted, suspended, or demoted, they would maintain active access forever using a non-expiring token because the cryptographic signature is still valid. Forcing expiration forces clients to refresh, pulling updated roles from the database.
- **What could happen if tokens never expire**: Stolen tokens become permanent keys. An attacker could access sensitive user vaults indefinitely. The only way to stop them would be changing the server's private `JWT_SECRET` key, which instantly logs out every single user on the platform.

### Question 4: A hacker gets access to a valid JWT token. What are 3 things you can implement to reduce damage?

1. **Pair Short-Lived Access Tokens with HttpOnly Refresh Tokens**: Issue highly brief access tokens (e.g. 10 minutes) and keep a rotating refresh token stored in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie. Hackers cannot read HttpOnly cookies via scripts, meaning they can only use the stolen access token for a brief few minutes before it becomes useless.
2. **Implement Token Blacklisting (via Redis)**: Store revoked tokens (`jti` claim) in a high-speed memory cache like Redis when users log out or change passwords, rejecting any requests using blacklisted tokens even if the signatures are still valid.
3. **Bind Sessions to Client Fingerprints (IP & User-Agent checks)**: Embed the client's hashed IP address and User-Agent inside the encrypted JWT claims. The authentication middleware compares the incoming request's current network IP and agent header with the claims inside the token; if they differ, reject the request immediately and flag a suspicious lockout.

### Question 5: Why should logging systems be treated as sensitive infrastructure?

1. **Target for Audit Trail Erasure**: Advanced attackers immediately target logging files to delete their footprints, ensuring developers remain unaware of active intrusions. Logs must be heavily protected and forwarded to read-only systems.
2. **Data Leakage Vector**: Logging processes often accidentally log highly sensitive parameters (like authentication body inputs, access tokens, query params containing emails, or stack traces). If logging databases are compromised, hackers acquire these variables.
3. **System Reconnaissance**: Logs disclose sensitive technical insights, such as database query structures, internal network IP maps, application versions, and user traffic frequencies, allowing hackers to plan target exploits.
4. **Forensic Integrity**: During a post-breach investigation, logging data is treated as legal evidence. If the logging system is compromised or untrustworthy, a company cannot prove how the breach happened, leading to massive compliance fines and audit failures.

---

## 📋 Extra Challenge Questions

For the complete list of extra challenge questions and additional challenges, please refer to [Extra Challenge Questions.md](Extra%20Challenge%20Questions.md).
