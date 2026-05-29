# VaultPass API - Complete Thunder Client Testing Guide

**Server Status: ✅ RUNNING on http://localhost:7000**
**Database: ✅ CONNECTED (MongoDB 127.0.0.1:27017/vaultpass)**
**Node Environment: development**

---

## Step-by-Step Thunder Client Setup

### Step 1: Install Thunder Client Extension

1. Open VS Code → Extensions (Ctrl+Shift+X)
2. Search for **"Thunder Client"**
3. Install the extension by **Rangav**
4. Click the **Thunder icon** (lightning bolt) in the left sidebar

### Step 2: Create Collections & Environment Variables

**In Thunder Client:**

1. Click **Collections** tab
2. Click **Create New Collection** → name it **"VaultPass API"**
3. Click **Env** tab
4. Click **Create New Env** → name it **"Local Development"**
5. Add these variables:
   ```
   baseUrl: http://localhost:7000
   userToken: (leave empty - will fill after login)
   adminToken: (leave empty - will fill after login)
   userId: (leave empty - will get from register/login response)
   ```

---

## All Endpoints - Complete Reference

### GROUP 1: PUBLIC ENDPOINTS ✅ (No Auth Required)

#### 1.1 - Root API Status Check

```
METHOD: GET
URL: http://localhost:7000/
```

**In Thunder Client:**

- Method: GET
- URL: {{baseUrl}}/
- No headers needed
- No body

**Expected Response (200 OK):**

```json
{
  "status": "success",
  "message": "Welcome to the VaultPass Secure API Portal.",
  "documentation": "Refer to VaultPass.postman_collection.json for instructions.",
  "version": "1.0.0"
}
```

---

#### 1.2 - Public Message Endpoint

```
METHOD: GET
URL: http://localhost:7000/api/public/message
```

**In Thunder Client:**

- Method: GET
- URL: {{baseUrl}}/api/public/message
- No headers needed
- No body

**Expected Response (200 OK):**

```json
{
  "message": "This route is public"
}
```

---

### GROUP 2: AUTHENTICATION ENDPOINTS ✅ (No Auth Required)

#### 2.1 - Register New User Account

```
METHOD: POST
URL: http://localhost:7000/api/auth/register
Content-Type: application/json
```

**In Thunder Client:**

- Method: POST
- URL: {{baseUrl}}/api/auth/register
- Headers:
  ```
  Content-Type: application/json
  ```
- Body (Raw JSON):
  ```json
  {
    "fullName": "okorie chigozie",
    "email": "okoriechigozie@gmail.com",
    "password": "password123",
    "role": "user"
  }
  ```

**Field Validation Rules:**

- `fullName`: Required, string, min 1 char
- `email`: Required, must be valid email format, MUST BE UNIQUE (duplicate email = 400 error)
- `password`: Required, minimum 6 characters
- `role`: Optional (defaults to "user")
  - Valid values: "user", "moderator", "admin"

**Expected Response (201 Created):**

```json
{
  "status": "success",
  "message": "Account successfully registered.",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2NzkyYTFiMjM0NTY3ODkwYWJjZGVmMDEiLCJpYXQiOjE3MTYzNDU2MzEsImV4cCI6MTcxNjM0OTIzMX0.X1a2B3c4D5e6F7g8H9i0J1k2L3m4N5o6P7q8R9s0T1u2",
  "data": {
    "user": {
      "id": "6792a1b234567890abcdef01",
      "fullName": "okorie chigozie",
      "email": "okoriechigozie@gmail.com",
      "role": "user"
    }
  }
}
```

**⚠️ IMPORTANT NOTES:**

- Response includes JWT token - copy it immediately!
- Use this token for all protected routes
- Token expires in 1 hour
- In Thunder Client, copy the `token` value and paste it into the `userToken` environment variable

**Error Response Examples:**

Missing field:

```json
{
  "status": "fail",
  "message": "Please provide fullName, email, and password fields."
}
```

Duplicate email:

```json
{
  "status": "fail",
  "message": "This email address is already registered. Please log in or use another email."
}
```

Invalid role:

```json
{
  "status": "fail",
  "message": "Invalid role specified. Role must be user, moderator, or admin."
}
```

---

#### 2.2 - Login User Account

```
METHOD: POST
URL: http://localhost:7000/api/auth/login
Content-Type: application/json
```

**In Thunder Client:**

- Method: POST
- URL: {{baseUrl}}/api/auth/login
- Headers:
  ```
  Content-Type: application/json
  ```
- Body (Raw JSON):
  ```json
  {
    "email": "okoriechigozie@gmail.com",
    "password": "password123"
  }
  ```

**Expected Response (200 OK):**

```json
{
  "status": "success",
  "message": "Login successful.",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2NzkyYTFiMjM0NTY3ODkwYWJjZGVmMDEiLCJpYXQiOjE3MTYzNDU2MzEsImV4cCI6MTcxNjM0OTIzMX0.X1a2B3c4D5e6F7g8H9i0J1k2L3m4N5o6P7q8R9s0T1u2",
  "data": {
    "user": {
      "id": "6792a1b234567890abcdef01",
      "fullName": "okorie chigozie",
      "email": "okoriechigozie@gmail.com",
      "role": "user"
    }
  }
}
```

**Brute Force Protection - IMPORTANT:**

- After 5 failed login attempts within 10 minutes → Account locks for 15 minutes
- Attempting to login with locked account returns HTTP 423:

```json
{
  "status": "fail",
  "message": "This account has been locked due to excessive failed attempts. Please try again in 15 minutes."
}
```

**Error Response Examples:**

Wrong credentials:

```json
{
  "status": "fail",
  "message": "Invalid email or password. Access denied."
}
```

User not found:

```json
{
  "status": "fail",
  "message": "Invalid email or password. Access denied."
}
```

---

### GROUP 3: USER PROTECTED ENDPOINTS ✅ (JWT Token Required)

#### 3.1 - Get Authenticated User Profile

```
METHOD: GET
URL: http://localhost:7000/api/user/profile
Authorization: Bearer YOUR_JWT_TOKEN
```

**In Thunder Client:**

- Method: GET
- URL: {{baseUrl}}/api/user/profile
- Headers:
  ```
  Authorization: Bearer {{userToken}}
  ```
- No body needed

**Expected Response (200 OK):**

```json
{
  "status": "success",
  "data": {
    "user": {
      "id": "6792a1b234567890abcdef01",
      "fullName": "John Doe",
      "email": "john@example.com",
      "role": "user",
      "createdAt": "2026-05-28T10:30:45.123Z",
      "updatedAt": "2026-05-28T10:30:45.123Z"
    }
  }
}
```

**Error Response Examples:**

No token provided:

```json
{
  "status": "fail",
  "message": "Access denied. No authentication token provided in request."
}
```

Token expired:

```json
{
  "status": "fail",
  "message": "Your access token has expired. Please log in again to renew your session."
}
```

Invalid token signature:

```json
{
  "status": "fail",
  "message": "Access token signature verification failed. Please authenticate with a valid token."
}
```

User was deleted:

```json
{
  "status": "fail",
  "message": "The user account linked to this session token no longer exists."
}
```

---

### GROUP 4: MODERATOR ENDPOINTS ✅ (JWT Token + Moderator/Admin Role Required)

#### 4.1 - Get Security Incident Reports

```
METHOD: GET
URL: http://localhost:7000/api/moderator/reports
Authorization: Bearer MODERATOR_OR_ADMIN_TOKEN
```

**In Thunder Client:**

- Method: GET
- URL: {{baseUrl}}/api/moderator/reports
- Headers:
  ```
  Authorization: Bearer {{adminToken}}
  ```
  (Use admin or moderator token)
- No body needed

**Expected Response (200 OK):**

```json
{
  "status": "success",
  "message": "Moderator security incident reports retrieved successfully.",
  "results": 3,
  "data": {
    "reports": [
      {
        "_id": "6792a1b234567890abcdef02",
        "action": "FAILED_LOGIN",
        "user": "john@example.com",
        "ipAddress": "::1",
        "timestamp": "2026-05-28T10:45:00.000Z"
      },
      {
        "_id": "6792a1b234567890abcdef03",
        "action": "USER_PROMOTED",
        "user": "Promoted jane@example.com to moderator by admin admin@example.com",
        "ipAddress": "::1",
        "timestamp": "2026-05-28T10:40:00.000Z"
      },
      {
        "_id": "6792a1b234567890abcdef04",
        "action": "DELETED_ACCOUNT",
        "user": "olduser@example.com",
        "ipAddress": "::1",
        "timestamp": "2026-05-28T10:35:00.000Z"
      }
    ]
  }
}
```

**Audit Log Actions That Get Tracked:**

- `FAILED_LOGIN` - Someone attempted login with wrong password
- `FORBIDDEN_ACCESS` - User tried accessing route they don't have permission for
- `DELETED_ACCOUNT` - Admin deleted a user account
- `USER_PROMOTED` - Admin promoted a user to higher role

**Error Response Examples:**

Regular user trying to access:

```json
{
  "status": "fail",
  "message": "Forbidden. You do not possess the required privileges to view this resource."
}
```

---

### GROUP 5: ADMIN ENDPOINTS ✅ (JWT Token + Admin Role Required)

#### 5.1 - Delete User Account

```
METHOD: DELETE
URL: http://localhost:7000/api/admin/user/:id
Authorization: Bearer ADMIN_TOKEN
```

**In Thunder Client:**

- Method: DELETE
- URL: {{baseUrl}}/api/admin/user/{{userId}}
  (Or paste actual user ID: http://localhost:7000/api/admin/user/6792a1b234567890abcdef01)
- Headers:
  ```
  Authorization: Bearer {{adminToken}}
  ```
- No body needed

**Important Rules:**

- ❌ ADMINS CANNOT DELETE THEMSELVES (self-deletion prevented)
- ✅ Admins can delete regular users
- ✅ Admins can delete moderators
- ❌ Cannot delete other admins
- Every deletion is logged in ActivityLog

**Expected Response (200 OK):**

```json
{
  "status": "success",
  "message": "User account (john@example.com) was successfully removed from the system."
}
```

**Error Response Examples:**

Trying to delete yourself:

```json
{
  "status": "fail",
  "message": "Self-deletion forbidden. You cannot delete your own administrative account."
}
```

User ID not found:

```json
{
  "status": "fail",
  "message": "User not found. Could not execute deletion."
}
```

Invalid user ID format:

```json
{
  "status": "fail",
  "message": "Resource not found with specified ID shape: \"invalid_id_123\""
}
```

Not an admin:

```json
{
  "status": "fail",
  "message": "Forbidden. You do not possess the required privileges to view this resource."
}
```

---

#### 5.2 - Promote User to Higher Role

```
METHOD: POST
URL: http://localhost:7000/api/admin/promote/:id
Authorization: Bearer ADMIN_TOKEN
Content-Type: application/json
```

**In Thunder Client:**

- Method: POST
- URL: {{baseUrl}}/api/admin/promote/{{userId}}
  (Or paste actual user ID: http://localhost:7000/api/admin/promote/6792a1b234567890abcdef01)
- Headers:
  ```
  Content-Type: application/json
  Authorization: Bearer {{adminToken}}
  ```
- Body (Raw JSON) - OPTIONAL:
  ```json
  {
    "role": "moderator"
  }
  ```

**Auto-Promotion (if no role specified):**

- user → moderator
- moderator → admin
- admin → stays admin

**Manual Promotion (if role specified):**

- Valid target roles: "moderator" or "admin"

**Important Rules:**

- ❌ CANNOT modify another admin's role
- ✅ Can promote users to moderator
- ✅ Can promote moderators to admin
- ❌ Cannot promote someone who is already admin
- Every promotion is logged in ActivityLog

**Expected Response (200 OK):**

```json
{
  "status": "success",
  "message": "User role updated successfully to moderator."
}
```

**Error Response Examples:**

Target user not found:

```json
{
  "status": "fail",
  "message": "User not found. Could not execute promotion."
}
```

Trying to promote an existing admin:

```json
{
  "status": "fail",
  "message": "Access denied. Admins cannot promote or alter the status of another administrator."
}
```

Invalid target role:

```json
{
  "status": "fail",
  "message": "Invalid target role. Promotion can only lead to moderator or admin status."
}
```

---

## Complete Testing Workflow

### Phase 1: Test Public Routes (No Auth)

```
1. GET http://localhost:7000/
   Expected: 200, welcome message

2. GET http://localhost:7000/api/public/message
   Expected: 200, public message
```

---

### Phase 2: Register Test Users

You need at least 3 test users:

**User 1 - Regular User:**

```
POST /api/auth/register
Body:
{
  "fullName": "Regular User",
  "email": "user@example.com",
  "password": "password123"
}
Expected: 201, token received
ACTION: Save token as {{userToken}}
```

**User 2 - Moderator:**

```
POST /api/auth/register
Body:
{
  "fullName": "Moderator User",
  "email": "moderator@example.com",
  "password": "password123",
  "role": "moderator"
}
Expected: 201, token received
ACTION: Save token as {{modToken}} (create new variable)
```

**User 3 - Admin:**

```
POST /api/auth/register
Body:
{
  "fullName": "Admin User",
  "email": "admin@example.com",
  "password": "password123",
  "role": "admin"
}
Expected: 201, token received
ACTION: Save token as {{adminToken}}
```

---

### Phase 3: Test Authentication

```
POST /api/auth/login
Body:
{
  "email": "user@example.com",
  "password": "password123"
}
Expected: 200, new token received (different from register)
ACTION: Verify token works for profile endpoint
```

---

### Phase 4: Test User Protected Route

```
GET /api/user/profile
Headers: Authorization: Bearer {{userToken}}
Expected: 200, returns authenticated user data

GET /api/user/profile (with expired/fake token)
Expected: 401, token error message
```

---

### Phase 5: Test Moderator Restricted Route

```
GET /api/moderator/reports
Headers: Authorization: Bearer {{adminToken}}
Expected: 200, security reports (may be empty initially)

GET /api/moderator/reports
Headers: Authorization: Bearer {{userToken}} (regular user token)
Expected: 403, Forbidden error
```

---

### Phase 6: Test Admin Routes

```
POST /api/admin/promote/:id
Headers: Authorization: Bearer {{adminToken}}
Body:
{
  "role": "moderator"
}
Expected: 200, user promoted successfully

DELETE /api/admin/user/:id
Headers: Authorization: Bearer {{adminToken}}
Expected: 200, user deleted successfully

DELETE /api/admin/user/:id (your own admin ID)
Expected: 400, self-deletion prevented
```

---

### Phase 7: Test Error Scenarios

1. **Brute Force:** Try logging in 5 times with wrong password

   - 6th attempt should return 423 Locked

2. **Token Expiration:** Wait 1 hour (or modify JWT_SECRET to invalidate)

   - Any protected route should return 401

3. **Authorization:** Try accessing admin routes with user token

   - Should return 403 Forbidden

4. **Duplicate Email:** Register twice with same email
   - Should return 400 error

---

## Quick Reference - How to Set Authorization Header

**In Thunder Client:**

1. Click **Auth** tab in request
2. Select type: **Bearer Token**
3. Enter token value: `{{userToken}}`
4. Click **Save**

OR manually add header:

1. Click **Headers** tab
2. Add header:
   ```
   Name: Authorization
   Value: Bearer {{userToken}}
   ```

---

## Environment Variables to Set

In Thunder Client → Env → "Local Development":

```
baseUrl: http://localhost:7000
userToken: (paste token from register/login response)
adminToken: (paste token from admin register)
modToken: (paste token from moderator register)
userId: (paste user _id from register response)
```

---

## Database & Server Info

**Server Port:** 7000
**Database:** MongoDB at 127.0.0.1:27017
**Database Name:** vaultpass
**Collections:**

- users (User accounts with hashed passwords)
- activitylogs (Security audit trail)

**JWT Settings:**

- Expiration: 1 hour
- Secret: vaultpass_secure_jwt_token_secret_key_2026!

---

## Troubleshooting

**Issue: Token not working**

- ❌ Make sure you include "Bearer " before the token
- ❌ Make sure token isn't expired (max 1 hour from login/register)
- ✅ Copy fresh token from login response

**Issue: 403 Forbidden on moderator/admin routes**

- ❌ You're using a regular user token
- ✅ Use admin or moderator token from registration

**Issue: 404 on endpoint**

- ❌ Wrong URL or typo
- ❌ Server not running (check terminal)
- ✅ Use {{baseUrl}}/api/auth/register

**Issue: Cannot register - email already exists**

- ✅ Use a different email (e.g., user2@example.com)
- ✅ Or check what users exist by trying login

---

## Summary

Your VaultPass API is **fully functional** with:

- ✅ 7 total endpoints
- ✅ JWT authentication
- ✅ Role-based access control
- ✅ Brute force protection
- ✅ Security audit logging
- ✅ Error handling

Start testing with the workflow above!
