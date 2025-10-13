# Authentication System Documentation

## User Roles

The system supports four types of users:

1. **Admin (Superuser)** - Full system access
2. **HR Manager** - Can manage users (except admins)
3. **Project Manager** - Can manage employees and projects
4. **Employee** - Basic access, can view their own profile

## API Endpoints

### Authentication Endpoints

#### Register User
```
POST /api/auth/register/
```
**Body:**
```json
{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "securepassword123",
  "password_confirm": "securepassword123",
  "first_name": "John",
  "last_name": "Doe",
  "role": "EMPLOYEE",
  "phone_number": "+1234567890",
  "department": "IT",
  "employee_id": "EMP001"
}
```

#### Login
```
POST /api/auth/login/
```
**Body:**
```json
{
  "username": "john_doe",
  "password": "securepassword123"
}
```

#### Logout
```
POST /api/auth/logout/
```
**Requires:** Authentication

#### Get Current User
```
GET /api/auth/me/
```
**Requires:** Authentication

### User Management Endpoints

#### List Users
```
GET /api/auth/users/
```
**Requires:** Authentication
**Access:** Role-based filtering applies

#### Get User Detail
```
GET /api/auth/users/{id}/
```
**Requires:** Authentication

#### Update User
```
PUT/PATCH /api/auth/users/{id}/
```
**Requires:** Authentication & appropriate permissions

#### Delete User
```
DELETE /api/auth/users/{id}/
```
**Requires:** Admin permissions

#### Change Password
```
POST /api/auth/users/change_password/
```
**Body:**
```json
{
  "old_password": "oldpassword123",
  "new_password": "newpassword123",
  "new_password_confirm": "newpassword123"
}
```

## User Model Fields

- `username` - Unique username
- `email` - Email address
- `first_name` - First name
- `last_name` - Last name
- `role` - User role (ADMIN, HR, PROJECT_MANAGER, EMPLOYEE)
- `phone_number` - Contact number
- `profile_picture` - Profile image
- `date_of_birth` - Date of birth
- `address` - Address
- `department` - Department name
- `employee_id` - Unique employee identifier
- `is_active` - Account status
- `date_joined` - Registration date
- `updated_at` - Last update timestamp

## Permissions

### Custom Permission Classes

- `IsAdmin` - Only admin users
- `IsHR` - HR managers and admins
- `IsProjectManager` - Project managers and admins
- `IsEmployee` - Employee users
- `IsOwnerOrReadOnly` - Owner can edit, others can only read

### Role-Based Access

- **Admin**: Can access all users
- **HR**: Can access all users except admins
- **Project Manager**: Can access employees only
- **Employee**: Can only access their own profile

## Setup Instructions

1. **Install Dependencies**
```bash
pip install -r requirements.txt
```

2. **Configure Python Environment**
Ensure you're using the virtual environment in the backend folder.

3. **Run Migrations**
```bash
python manage.py makemigrations
python manage.py migrate
```

4. **Create Superuser**
```bash
python manage.py createsuperuser
```

5. **Run Development Server**
```bash
python manage.py runserver
```

## Usage Examples

### Creating an Admin User (via Django Admin)
1. Access: http://localhost:8000/admin/
2. Login with superuser credentials
3. Go to Users → Add User
4. Set role to "Admin"

### Creating Users via API
Use the registration endpoint with appropriate role values:
- `ADMIN`
- `HR`
- `PROJECT_MANAGER`
- `EMPLOYEE`

## Security Features

- Password validation (minimum 8 characters)
- Session-based authentication
- CORS protection
- Role-based access control
- Active/inactive account status
- Password change functionality

## Next Steps

1. Run migrations to create database tables
2. Create a superuser for admin access
3. Test API endpoints using Postman or similar tool
4. Integrate with frontend React application
