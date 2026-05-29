# VaultPass API - Thunder Client Testing Guide

## Application Overview

**Server Running On:** `http://localhost:7000`
**Database:** MongoDB (requires MONGO_URI in .env)
**Auth Method:** JWT Bearer Tokens
**Token Expiration:** 1 hour

---

## Application Features

### Security Features Implemented:

- ✅ Password hashing with bcryptjs (12 salt rounds)
- ✅ JWT authentication (1-hour expiration)
- ✅ Brute force protection (5 failed attempts → 15-minute lockout)
- ✅ Role-based access control (user, moderator, admin)
- ✅ Self-deletion prevention (admins can't delete themselves)
- ✅ Admin protection (can't promote/modify other admins)
- ✅ Security audit logging (all actions tracked in MongoDB)
- ✅ Morgan request logging (dev/production modes)

---

## All Endpoints to Test

### 1. **PUBLIC ENDPOINTS** (No Authentication Required)

#### Root API Status

```
GET http://localhost:7000/
```

**Expected Response:**

```json
{
  "status": "success",
  "message": "Welcome to the VaultPass Secure API Portal.",
  "documentation": "Refer to VaultPass.postman_collection.json for instructions.",
  "version": "1.0.0"
}
```

#### Public Message

```
GET http://localhost:7000/api/public/message
```

**Expected Response:**

```json
{
  "message": "This route is public"
}
```

---

### 2. **AUTH ENDPOINTS** (No Authentication Required)

#### Register New User

```
POST http://localhost:7000/api/auth/register
Content-Type: application/json

{
  "fullName": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "user"
}
```

**Notes:**

- `role` is optional (defaults to "user")
- Valid roles: "user", "moderator", "admin"
- Email must be unique
- Password must be at least 6 characters

**Expected Response (201 Created):**

```json
{
  "status": "success",
  "message": "Account successfully registered.",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "data": {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "fullName": "John Doe",
      "email": "john@example.com",
      "role": "user"
    }
  }
}
```

#### Login User

```
POST http://localhost:7000/api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

**Brute Force Protection:**

- After 5 failed login attempts within 10 minutes: Account locks for 15 minutes
- Response on lockout: HTTP 423 "This account has been locked..."

**Expected Response (200 OK):**

```json
{
  "status": "success",
  "message": "Login successful.",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "data": {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "fullName": "John Doe",
      "email": "john@example.com",
      "role": "user"
    }
  }
}
```

**⚠️ IMPORTANT:** Save the `token` from login response to use in Authorization header for protected routes!

---

### 3. **USER ENDPOINTS** (Requires Valid JWT Token)

#### Get User Profile

```
GET http://localhost:7000/api/user/profile
Authorization: Bearer YOUR_JWT_TOKEN_HERE
```

**Expected Response (200 OK):**

```json
{
  "status": "success",
  "data": {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "fullName": "John Doe",
      "email": "john@example.com",
      "role": "user",
      "createdAt": "2026-05-28T10:30:00.000Z",
      "updatedAt": "2026-05-28T10:30:00.000Z"
    }
  }
}
```

**Error Cases:**

- No token → 401 "Access denied. No authentication token provided"
- Expired token → 401 "Your access token has expired. Please log in again"
- Invalid token → 401 "Access token signature verification failed"

---

### 4. **MODERATOR ENDPOINTS** (Requires JWT Token + Moderator or Admin Role)

#### Get Security Reports

```
GET http://localhost:7000/api/moderator/reports
Authorization: Bearer YOUR_ADMIN_OR_MODERATOR_TOKEN
```

**Expected Response (200 OK):**

```json
{
  "status": "success",
  "message": "Moderator security incident reports retrieved successfully.",
  "results": 5,
  "data": {
    "reports": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "action": "FAILED_LOGIN",
        "user": "john@example.com",
        "ipAddress": "192.168.1.1",
        "timestamp": "2026-05-28T10:30:00.000Z"
      }
    ]
  }
}
```

**Audit Log Actions Tracked:**

- `FAILED_LOGIN` - Failed login attempt
- `FORBIDDEN_ACCESS` - User tried accessing unauthorized route
- `DELETED_ACCOUNT` - Admin deleted a user
- `USER_PROMOTED` - Admin promoted a user

---

### 5. **ADMIN ENDPOINTS** (Requires JWT Token + Admin Role)

#### Delete User Account

```
DELETE http://localhost:7000/api/admin/user/:id
Authorization: Bearer YOUR_ADMIN_TOKEN

Example:
DELETE http://localhost:7000/api/admin/user/507f1f77bcf86cd799439011
```

**Protection Rules:**

- ❌ Admins CANNOT delete themselves
- ✅ Admins can delete user or moderator accounts
- Every deletion is logged in ActivityLog

**Expected Response (200 OK):**

```json
{
  "status": "success",
  "message": "User account (john@example.com) was successfully removed from the system."
}
```

**Error Cases:**

- Self-deletion attempt → 400 "Self-deletion forbidden. You cannot delete your own administrative account."
- User not found → 404 "User not found. Could not execute deletion."

---

#### Promote User

```
POST http://localhost:7000/api/admin/promote/:id
Authorization: Bearer YOUR_ADMIN_TOKEN
Content-Type: application/json

{
  "role": "moderator"
}

Example:
POST http://localhost:7000/api/admin/promote/507f1f77bcf86cd799439011
```

**Optional:** If you omit the `role` field, it auto-promotes:

- user → moderator
- moderator → admin

**Protection Rules:**

- ❌ Cannot promote another admin (or alter admin's role)
- ✅ Can promote users and moderators
- Valid target roles: "moderator", "admin"

**Expected Response (200 OK):**

```json
{
  "status": "success",
  "message": "User role updated successfully to moderator."
}
```

---

## Testing Workflow

### Step 1: Test Public Routes

- GET `/` - Verify API is running
- GET `/api/public/message` - Verify public access works

### Step 2: Register Test Users

```
POST /api/auth/register
- Create 1 regular user
- Create 1 moderator
- Create 1 admin (by setting role: "admin")
```

### Step 3: Test Login & Get Tokens

```
POST /api/auth/login
- Login with each user
- Save all 3 JWT tokens
```

### Step 4: Test Protected User Route

```
GET /api/user/profile
- Use each token one at a time
- Verify you get correct user data
```

### Step 5: Test Moderator Route

```
GET /api/moderator/reports
- Use moderator token → Should succeed
- Use admin token → Should succeed
- Use regular user token → Should get 403 Forbidden
```

### Step 6: Test Admin Routes

```
DELETE /api/admin/user/:id
- Try deleting regular user → Should succeed
- Try deleting the admin yourself → Should get 400 error

POST /api/admin/promote/:id
- Try promoting user to moderator → Should succeed
- Try promoting an existing admin → Should get 403 error
```

### Step 7: Test Error Cases

- Test with expired token (wait or use invalid one)
- Test with wrong password (verify brute force after 5 attempts)
- Test accessing admin route with user token
- Test invalid email format on register

---

## Common Thunder Client Setup Tips

1. **Create Variables for Base URL:**

   - Variable name: `baseUrl`
   - Value: `http://localhost:7000`
   - Use: `{{baseUrl}}/api/auth/register`

2. **Create Variables for Tokens:**

   - Variable name: `userToken`
   - Variable name: `adminToken`
   - Paste tokens from login responses
   - Use in Authorization header: `Bearer {{userToken}}`

3. **Organize Collections:**

   - Public Routes (folder)
   - Auth Routes (folder)
   - User Routes (folder - protected)
   - Moderator Routes (folder - protected)
   - Admin Routes (folder - protected)

4. **Use Pre-request Scripts:**
   - Automatically extract tokens from previous responses
   - Set variables dynamically

---

## Environment Requirements (`.env`)

Your application requires these environment variables:

```
PORT=7000
MONGO_URI=mongodb://your_mongodb_connection_string
JWT_SECRET=your_secret_key_here
NODE_ENV=development
```

If `.env` file is missing, create it with the values above!
