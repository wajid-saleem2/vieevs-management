# 🎯 Employee Management System - Complete Setup & Documentation Index

## 📚 Documentation Files

This folder contains comprehensive documentation for your Employee Management System. Start here!

---

## 🚀 Quick Start (First Time Setup)

1. **Install & Setup**
   ```bash
   cd backend
   python -m venv venv
   venv\Scripts\activate
   pip install -r requirements.txt
   ```

2. **Run Migrations**
   ```bash
   python manage.py makemigrations accounts
   python manage.py migrate
   ```

3. **Create Superuser**
   ```bash
   python manage.py createsuperuser
   # Enter email and password
   # Note: Will NOT create employee profile (superusers are admins, not employees)
   ```

4. **Clean Up (if needed)**
   ```bash
   python manage.py cleanup_superuser_profiles
   python manage.py fix_permissions
   ```

5. **Run Server**
   ```bash
   python manage.py runserver
   ```

6. **Test**
   - Django Admin: http://localhost:8000/admin/
   - API: http://localhost:8000/api/auth/

---

## 📖 Documentation Guide

### For Understanding the System

| Document | Purpose | Read When |
|----------|---------|-----------|
| **[AUTHENTICATION_JWT_README.md](./AUTHENTICATION_JWT_README.md)** | Complete JWT authentication system with API examples | Want to understand the full authentication flow |
| **[PERMISSIONS_EXPLAINED.md](./PERMISSIONS_EXPLAINED.md)** | Detailed explanation of Django permissions (is_staff, is_superuser, groups, etc.) | Confused about staff status, superuser, permissions, or groups |
| **[USER_CREATION_GUIDE.md](./USER_CREATION_GUIDE.md)** | How to create users via Django Admin vs Frontend | Need to create users or understand the two creation methods |
| **[QUICK_ANSWER.md](./QUICK_ANSWER.md)** | Quick summary of key concepts | Need a fast reference |
| **[AUTHENTICATION_README.md](./AUTHENTICATION_README.md)** | Old documentation (kept for reference) | - |

---

## 🎓 Learning Path

### 1️⃣ **First, Understand the Basics**
Read: `QUICK_ANSWER.md` (2 minutes)
- What are the user roles?
- Who can create whom?
- Admin vs HR differences

### 2️⃣ **Learn User Creation**
Read: `USER_CREATION_GUIDE.md` (10 minutes)
- How admin creates HR via Django Admin
- How HR creates employees via frontend
- Automatic employee profile creation

### 3️⃣ **Understand Authentication**
Read: `AUTHENTICATION_JWT_README.md` (20 minutes)
- Complete authentication flow
- JWT token system
- Login → Complete Profile → Use System
- All API endpoints with examples

### 4️⃣ **Master Permissions**
Read: `PERMISSIONS_EXPLAINED.md` (15 minutes)
- What is is_staff, is_superuser?
- What are groups and user_permissions?
- Why you don't need Django's permission system
- Your role-based system is better!

### 5️⃣ **Fix Issues (If Any)**
Read: `SUPERUSER_FIX.md` (5 minutes)
- Fix superuser employee profiles
- Fix incorrect permissions
- Run cleanup commands

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    SUPERUSER (Admin)                    │
│  • Created via: createsuperuser command                 │
│  • Has: is_superuser=True, is_staff=True               │
│  • No employee profile (admins aren't employees)       │
│  • Access: Django Admin Panel                          │
└────────────────────────┬────────────────────────────────┘
                         │
                         │ Creates via Django Admin
                         ↓
┌─────────────────────────────────────────────────────────┐
│                    HR MANAGER                           │
│  • Created via: Django Admin by Superuser              │
│  • Has: role='HR', is_staff=False                      │
│  • Has employee profile (HR are employees too!)        │
│  • Access: Frontend Application                        │
└────────────────────────┬────────────────────────────────┘
                         │
                         │ Creates via Frontend/API
                         ↓
┌──────────────────────────────┬──────────────────────────┐
│      PROJECT MANAGER         │       EMPLOYEE           │
│  • role='PROJECT_MANAGER'    │  • role='EMPLOYEE'       │
│  • is_staff=False           │  • is_staff=False        │
│  • Has employee profile     │  • Has employee profile  │
│  • Access: Frontend         │  • Access: Frontend      │
└──────────────────────────────┴──────────────────────────┘
                         │
                         │ First Login
                         ↓
┌─────────────────────────────────────────────────────────┐
│              COMPLETE PROFILE PAGE                      │
│  • Fill all required fields                            │
│  • Upload documents                                    │
│  • Submit → Profile Completed                         │
└────────────────────────┬────────────────────────────────┘
                         │
                         ↓
┌─────────────────────────────────────────────────────────┐
│                    DASHBOARD                            │
│  • Full system access based on role                    │
└─────────────────────────────────────────────────────────┘
```

---

## 🔑 Key Concepts

### User Types
- **Superuser**: System administrator (no employee profile)
- **HR Manager**: Can create users, manage employees (has employee profile)
- **Project Manager**: Limited view access (has employee profile)
- **Employee**: Own profile only (has employee profile)

### Two-Phase Onboarding
1. **Phase 1**: Admin/HR creates account (email + password only)
2. **Phase 2**: User logs in and completes detailed profile

### JWT Authentication
- Access token: 1 hour expiry
- Refresh token: 7 days expiry
- Token rotation on refresh
- Blacklist on logout

### Role-Based Permissions
- Using `role` field (not Django's groups/permissions)
- API-level permission checks
- Custom permission classes

---

## 🛠️ Common Tasks

### Create First HR Manager
```bash
# 1. Login to Django Admin
http://localhost:8000/admin/

# 2. Go to Users → Add User

# 3. Fill in:
Email: hr@company.com
Password: Hr123456
Role: HR Manager

# 4. Save (employee profile created automatically)
```

### HR Creates Employee (Frontend)
```javascript
// Frontend JavaScript
fetch('http://localhost:8000/api/auth/users/', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    email: 'employee@company.com',
    password: 'Emp123456',
    role: 'EMPLOYEE'
  })
});
```

### Employee Completes Profile
```javascript
// After first login
fetch('http://localhost:8000/api/auth/employees/complete_profile/', {
  method: 'PUT',
  headers: {
    'Authorization': `Bearer ${accessToken}`
  },
  body: formData  // multipart/form-data with all fields
});
```

---

## 🔧 Management Commands

### Fix Permissions
```bash
python manage.py fix_permissions
```
Removes `is_staff` and `is_superuser` from non-admin users.

### Clean Superuser Profiles
```bash
python manage.py cleanup_superuser_profiles
```
Removes employee profiles from superusers (superusers shouldn't have them).

### Create Superuser
```bash
python manage.py createsuperuser
```
Creates admin user (will NOT create employee profile).

### Django Shell
```bash
python manage.py shell
```
Access Django's interactive shell for manual operations.

---

## 📊 Database Models

### User Model
```python
- id (Primary Key)
- email (unique) ← Login credential
- password (hashed)
- role (HR/PROJECT_MANAGER/EMPLOYEE)
- is_active (boolean)
- is_staff (boolean) ← Django Admin access
- is_superuser (boolean) ← Full admin powers
```

### Employee Model
```python
- id (Primary Key)
- user_id (Foreign Key → User)
- employee_code (EMP-YYYY-###)
- is_profile_completed (boolean)
- [Personal Info: name, CNIC, DOB, gender]
- [Address: permanent, present]
- [Contact: phone, emergency, email]
- [Bank: name, branch, account, IBAN]
- [Professional: designation, department, joining, salary]
- [Documents: resume, certificate, CNIC, photo]
```

---

## 🎯 API Endpoints

### Authentication
- `POST /api/auth/login/` - Login (get JWT tokens)
- `POST /api/auth/logout/` - Logout (blacklist token)
- `POST /api/auth/token/refresh/` - Refresh access token
- `GET /api/auth/me/` - Get current user
- `POST /api/auth/change-password/` - Change password

### User Management (Admin/HR)
- `POST /api/auth/users/` - Create user
- `GET /api/auth/users/` - List users
- `GET /api/auth/users/{id}/` - Get user detail
- `PATCH /api/auth/users/{id}/` - Update user
- `DELETE /api/auth/users/{id}/` - Delete user

### Employee Profiles
- `GET /api/auth/employees/me/` - Get my profile
- `PUT /api/auth/employees/complete_profile/` - Complete/update my profile
- `GET /api/auth/employees/` - List employees (HR/Admin)
- `GET /api/auth/employees/{id}/` - Get employee detail
- `PATCH /api/auth/employees/{id}/` - Update employee (HR/Admin)
- `GET /api/auth/employees/by_department/?department=IT` - Filter by dept
- `GET /api/auth/employees/by_designation/?designation=Manager` - Filter by designation


GET/POST /api/project/teams/
GET/PUT/PATCH/DELETE /api/project/teams/{id}/
POST /api/project/teams/{id}/add_member/
DELETE /api/project/teams/{id}/remove_member/
Projects:

GET/POST /api/project/projects/
GET/PUT/PATCH/DELETE /api/project/projects/{id}/
GET /api/project/projects/{id}/tasks/ - All tasks
GET /api/project/projects/{id}/my_tasks/ - My tasks
Tasks:

GET/POST /api/project/tasks/
GET/PUT/PATCH/DELETE /api/project/tasks/{id}/
GET /api/project/tasks/my_tasks_today/ - Today's tasks
GET /api/project/tasks/by_project/?project_id=5 - Tasks by project
---

## ⚠️ Common Issues & Solutions

### Issue 1: Superuser has employee profile
**Solution**: Run `python manage.py cleanup_superuser_profiles`

### Issue 2: Employees have is_superuser=True
**Solution**: Run `python manage.py fix_permissions`

### Issue 3: HR cannot create users
**Check**: Is HR user's `is_active=True` and `role='HR'`?

### Issue 4: Token expired
**Solution**: Use refresh token to get new access token

### Issue 5: Employee profile not created
**Check**: Is the signal registered? (Should be automatic after fix)

---

## 🧪 Testing Checklist

- [ ] Create superuser → No employee profile created
- [ ] Admin creates HR → Employee profile created
- [ ] HR logs in → Can access frontend
- [ ] HR creates employee → Employee profile created
- [ ] Employee logs in → Redirected to complete profile
- [ ] Employee completes profile → Can access dashboard
- [ ] HR updates employee salary → Success
- [ ] Employee tries to update salary → Denied
- [ ] Project Manager views employees → Success
- [ ] Employee views other profiles → Denied
- [ ] Token refresh works
- [ ] Logout blacklists token

---

## 📞 Support

### Need Help?
1. Check the relevant documentation file above
2. Run management commands to fix issues
3. Check Django logs for detailed errors
4. Use `python manage.py shell` for manual inspection

### File Structure
```
backend/
├── accounts/                    # Main app
│   ├── models.py               # User & Employee models
│   ├── serializers.py          # API serializers
│   ├── views.py                # API views
│   ├── permissions.py          # Permission classes
│   ├── signals.py              # Auto-create profiles
│   ├── admin.py                # Django Admin config
│   └── management/commands/    # Custom commands
├── core/                        # Django settings
│   └── settings.py             # Configuration
├── db.sqlite3                  # Database
├── manage.py                   # Django management
└── [DOCUMENTATION].md          # This and other docs
```

---

## 🎉 You're All Set!

Your Employee Management System with JWT authentication is fully configured and ready to use. Follow the Quick Start guide above and refer to specific documentation files as needed.

**Happy Coding! 🚀**
