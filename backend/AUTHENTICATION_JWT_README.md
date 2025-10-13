# Employee Management System with JWT Authentication

## Overview

A comprehensive employee management system with JWT token-based authentication. Users are created with only email and password, then complete their profiles after first login.

## Key Features

- **JWT Token Authentication** (Access + Refresh tokens)
- **Role-Based Access Control** (Admin, HR, Project Manager, Employee)
- **Two-Step User Creation**:
  1. Admin/HR creates user with email + password only
  2. User completes profile after first login
- **Comprehensive Employee Profiles** with validations
- **Document Management** for employee records

## User Roles & Permissions

### 1. Superuser (Admin)
- **Can create**: HR, Project Manager, Employee
- **Can manage**: All users and employees
- **Special access**: Full system control

### 2. HR Manager
- **Can create**: Project Manager, Employee (NOT HR or Admin)
- **Can manage**: All employees and their profiles
- **Can view**: All users except superusers
- **Can update**: Salaries and professional information

### 3. Project Manager
- **Can create**: Nothing
- **Can view**: Employee information
- **Can manage**: Own profile only

### 4. Employee
- **Can create**: Nothing
- **Can view**: Own profile only
- **Can manage**: Own profile only

## Authentication Flow

### 1. User Creation (Admin/HR Only)

**Endpoint:** `POST /api/auth/users/`

```json
{
  "email": "newuser@company.com",
  "password": "SecurePass123",
  "role": "EMPLOYEE"
}
```

**Response:**
```json
{
  "id": 5,
  "email": "newuser@company.com",
  "role": "EMPLOYEE",
  "is_active": true,
  "has_employee_profile": true,
  "is_profile_completed": false
}
```

**Roles:** `HR`, `PROJECT_MANAGER`, `EMPLOYEE`

**Permission Matrix:**
- **Admin** can create: HR, PROJECT_MANAGER, EMPLOYEE
- **HR** can create: PROJECT_MANAGER, EMPLOYEE

### 2. First Login

**Endpoint:** `POST /api/auth/login/`

```json
{
  "email": "newuser@company.com",
  "password": "SecurePass123"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "access": "eyJ0eXAiOiJKV1QiLC...",
  "refresh": "eyJ0eXAiOiJKV1QiLC...",
  "user": {
    "id": 5,
    "email": "newuser@company.com",
    "role": "EMPLOYEE",
    "is_active": true,
    "has_employee_profile": true,
    "is_profile_completed": false
  }
}
```

**Note:** `is_profile_completed: false` indicates user must complete profile

### 3. Complete Profile (After First Login)

**Endpoint:** `PUT/PATCH /api/auth/employees/complete_profile/`

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Body (multipart/form-data):**
```json
{
  "full_name": "John Doe",
  "father_name": "Richard Doe",
  "mother_name": "Jane Doe",
  "cnic_number": "12345-1234567-1",
  "date_of_birth": "1990-01-15",
  "gender": "Male",
  "address": "123 Main Street, City",
  "present_address": "456 Current Street, City",
  "phone_number": "0300-1234567",
  "emergency_contact": "0321-7654321",
  "personal_email": "john.personal@gmail.com",
  "bank_name": "ABC Bank",
  "branch_name": "Main Branch",
  "branch_code": "001",
  "account_number": "1234567890",
  "iban": "PK36ABCD0123456789012345",
  "designation": "Software Engineer",
  "department": "IT",
  "joining_date": "2024-01-15",
  "resume": <file>,
  "education_certificate": <file>,
  "cnic_front": <file>,
  "cnic_back": <file>,
  "passport_photo": <file>
}
```

**Response:**
```json
{
  "message": "Profile updated successfully",
  "profile": {
    "id": 5,
    "employee_code": "EMP-2024-005",
    "full_name": "John Doe",
    "is_profile_completed": true,
    ...
  }
}
```

## API Endpoints

### Authentication

#### Login
```http
POST /api/auth/login/
Content-Type: application/json

{
  "email": "user@company.com",
  "password": "password123"
}
```

#### Logout (Blacklist Token)
```http
POST /api/auth/logout/
Authorization: Bearer <access_token>

{
  "refresh": "<refresh_token>"
}
```

#### Refresh Access Token
```http
POST /api/auth/token/refresh/
Content-Type: application/json

{
  "refresh": "<refresh_token>"
}
```

#### Get Current User
```http
GET /api/auth/me/
Authorization: Bearer <access_token>
```

#### Change Password
```http
POST /api/auth/change-password/
Authorization: Bearer <access_token>

{
  "old_password": "oldpass123",
  "new_password": "newpass123",
  "new_password_confirm": "newpass123"
}
```

### User Management (Admin/HR Only)

#### Create User
```http
POST /api/auth/users/
Authorization: Bearer <access_token>

{
  "email": "newuser@company.com",
  "password": "SecurePass123",
  "role": "EMPLOYEE"
}
```

#### List Users
```http
GET /api/auth/users/
Authorization: Bearer <access_token>
```

#### Get User Detail
```http
GET /api/auth/users/{id}/
Authorization: Bearer <access_token>
```

#### Update User
```http
PATCH /api/auth/users/{id}/
Authorization: Bearer <access_token>

{
  "is_active": false
}
```

#### Delete User
```http
DELETE /api/auth/users/{id}/
Authorization: Bearer <access_token>
```

### Employee Profile Management

#### Get My Profile
```http
GET /api/auth/employees/me/
Authorization: Bearer <access_token>
```

#### Complete/Update My Profile
```http
PUT /api/auth/employees/complete_profile/
Authorization: Bearer <access_token>
Content-Type: multipart/form-data

{
  "full_name": "John Doe",
  "cnic_number": "12345-1234567-1",
  ...
}
```

#### List All Employees (HR/Admin)
```http
GET /api/auth/employees/
Authorization: Bearer <access_token>
```

#### Get Employee Detail
```http
GET /api/auth/employees/{id}/
Authorization: Bearer <access_token>
```

#### Update Employee (HR/Admin)
```http
PATCH /api/auth/employees/{id}/
Authorization: Bearer <access_token>

{
  "salary": "75000.00",
  "designation": "Senior Software Engineer"
}
```

#### Filter by Department (HR/Admin)
```http
GET /api/auth/employees/by_department/?department=IT
Authorization: Bearer <access_token>
```

#### Filter by Designation (HR/Admin)
```http
GET /api/auth/employees/by_designation/?designation=Manager
Authorization: Bearer <access_token>
```

## Employee Profile Fields

### Required Fields (for profile completion)
- Full Name
- Father's Name
- CNIC Number (Format: `#####-#######-#`)
- Address (Permanent)
- Present Address
- Phone Number (Format: `0000-0000000`)
- Emergency Contact (Format: `0000-0000000`)
- Personal Email
- Bank Name
- Branch Name
- Account Number
- IBAN (Validated format)
- Designation
- Department
- Joining Date

### Optional Fields
- Mother's Name
- Date of Birth
- Gender
- Branch Code
- Salary (HR/Admin only)

### Required Documents
- Resume/CV (PDF/DOCX)
- Education Certificate (PDF/JPG/DOCX)
- CNIC Front (JPG/PDF)
- CNIC Back (JPG/PDF)

### Optional Documents
- Passport Photo (JPG/PNG)

## Field Validations

### CNIC Number
- Format: `#####-#######-#`
- Example: `12345-1234567-1`
- Must be unique

### Phone Number
- Format: `0000-0000000`
- Example: `0300-1234567`

### IBAN
- Format: 2 letters + 2 digits + alphanumeric
- Example: `PK36ABCD0123456789012345`
- Validated format

### Employee Code
- Auto-generated: `EMP-YYYY-###`
- Example: `EMP-2024-001`
- Unique and sequential

### Email
- Valid email format required
- Personal email is for information only
- Login email is the one created by Admin/HR

## JWT Token Details

### Access Token
- **Lifetime**: 1 hour
- **Used for**: API authentication
- **Header**: `Authorization: Bearer <access_token>`

### Refresh Token
- **Lifetime**: 7 days
- **Used for**: Getting new access tokens
- **Rotation**: Enabled (new refresh token on each use)
- **Blacklisting**: Enabled (logout invalidates token)

### Token Usage Example

```javascript
// Login
const login = await fetch('/api/auth/login/', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@company.com',
    password: 'password123'
  })
});

const { access, refresh } = await login.json();

// Use access token for API calls
const profile = await fetch('/api/auth/me/', {
  headers: { 'Authorization': `Bearer ${access}` }
});

// Refresh when access token expires
const newToken = await fetch('/api/auth/token/refresh/', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ refresh })
});
```

## Setup Instructions

### 1. Install Dependencies
```bash
cd backend
pip install djangorestframework-simplejwt Pillow
pip freeze > requirements.txt
```

### 2. Run Migrations
```bash
python manage.py makemigrations accounts
python manage.py migrate
```

### 3. Create Superuser
```bash
python manage.py createsuperuser
```
Enter email and password when prompted.

### 4. Run Server
```bash
python manage.py runserver
```

### 5. Test the Flow

**Step 1: Login as Admin**
```bash
POST /api/auth/login/
{
  "email": "admin@company.com",
  "password": "admin_password"
}
```

**Step 2: Create HR User**
```bash
POST /api/auth/users/
Authorization: Bearer <admin_access_token>
{
  "email": "hr@company.com",
  "password": "Hr123456",
  "role": "HR"
}
```

**Step 3: Login as HR**
```bash
POST /api/auth/login/
{
  "email": "hr@company.com",
  "password": "Hr123456"
}
```

**Step 4: HR Creates Employee**
```bash
POST /api/auth/users/
Authorization: Bearer <hr_access_token>
{
  "email": "employee@company.com",
  "password": "Emp123456",
  "role": "EMPLOYEE"
}
```

**Step 5: Employee Logs In**
```bash
POST /api/auth/login/
{
  "email": "employee@company.com",
  "password": "Emp123456"
}
# Response will show is_profile_completed: false
```

**Step 6: Employee Completes Profile**
```bash
PUT /api/auth/employees/complete_profile/
Authorization: Bearer <employee_access_token>
Content-Type: multipart/form-data

{
  "full_name": "John Employee",
  "father_name": "John's Father",
  ...all required fields...
}
```

## Security Features

- JWT token-based authentication
- Token blacklisting on logout
- Access token auto-expiration (1 hour)
- Refresh token rotation
- Role-based access control
- Password validation (min 8 characters)
- Field-level validations (CNIC, phone, IBAN)
- Document type validation
- Salary field visibility control
- CORS protection

## Common Use Cases

### 1. HR Creates Multiple Employees
```bash
# HR can batch create users
for employee in employees:
    POST /api/auth/users/
    {
      "email": employee.email,
      "password": generated_password,
      "role": "EMPLOYEE"
    }
# Send emails to employees with credentials
```

### 2. Employee First Day
```bash
# 1. Login with provided credentials
POST /api/auth/login/

# 2. Check profile status
GET /api/auth/me/

# 3. Complete profile
PUT /api/auth/employees/complete_profile/
```

### 3. HR Updates Employee Salary
```bash
PATCH /api/auth/employees/{id}/
{
  "salary": "85000.00"
}
```

### 4. Token Refresh Before Expiry
```bash
# Set up auto-refresh before token expires
POST /api/auth/token/refresh/
{
  "refresh": "<refresh_token>"
}
```

## Troubleshooting

### Token Expired Error
```bash
# Solution: Use refresh token to get new access token
POST /api/auth/token/refresh/
{
  "refresh": "<refresh_token>"
}
```

### Profile Incomplete Error
```bash
# Solution: Complete profile
PUT /api/auth/employees/complete_profile/
```

### Permission Denied
- Check user role and permissions
- Verify token is valid and not expired
- Ensure using correct authorization header

### Migration Issues
```bash
# Delete migrations and recreate
rm accounts/migrations/0*.py
python manage.py makemigrations accounts
python manage.py migrate
```

## Testing with Postman

1. **Set Environment Variables**
   - `base_url`: `http://localhost:8000`
   - `access_token`: (set after login)
   - `refresh_token`: (set after login)

2. **Create Collection**
   - Add all endpoints
   - Use `{{base_url}}` and `{{access_token}}` variables

3. **Test Flow**
   - Login → Save tokens
   - Create user → Test permissions
   - Complete profile → Verify validations

## Next Steps

1. ✅ JWT authentication configured
2. ✅ User creation with email+password only
3. ✅ Profile completion flow implemented
4. ✅ Role-based permissions enforced
5. ⏳ Run migrations
6. ⏳ Create superuser
7. ⏳ Test complete flow
8. ⏳ Frontend integration

## Support

For issues or questions:
- Check this documentation
- Review error messages carefully
- Verify token validity and permissions
- Check server logs for detailed errors
