# User Creation Methods - Admin vs HR

## Overview

There are **TWO ways** to create users in the system:
1. **Django Admin Panel** (Superuser only)
2. **Frontend/API** (HR Manager)

---

## Method 1: Django Admin Panel (Superuser Only)

### Access
```
URL: http://localhost:8000/admin/
Login: Superuser credentials
```

### Steps to Create User

1. **Login to Django Admin**
   - Navigate to `http://localhost:8000/admin/`
   - Enter superuser email and password

2. **Go to Users Section**
   - Click on "Users" under ACCOUNTS

3. **Add New User**
   - Click "ADD USER +" button
   
4. **Fill Required Fields**
   ```
   Email: newuser@company.com
   Password: [Enter secure password]
   Password confirmation: [Re-enter password]
   ```

5. **Set Role**
   - Scroll down to "Role" dropdown
   - Select: HR / PROJECT_MANAGER / EMPLOYEE

6. **Optional Settings**
   - First name (optional)
   - Last name (optional)
   - Is active: ✅ (checked by default)
   - Is staff: ☐ (check if user needs admin access)
   - Is superuser: ☐ (DON'T check unless creating another admin)

7. **Save**
   - Click "SAVE" or "SAVE AND ADD ANOTHER"

### What Happens Automatically
✅ User account created  
✅ Password automatically hashed  
✅ Empty Employee profile created via signal  
✅ User can login immediately  
✅ User redirected to complete profile on first login  

### Permissions
- ✅ Can create: HR, PROJECT_MANAGER, EMPLOYEE
- ✅ Full control over all fields
- ✅ Can set staff/superuser status
- ✅ Can activate/deactivate users

---

## Method 2: Frontend/API (HR Manager)

### Access
```
Frontend: Login as HR → Dashboard → "Create User" button
API: POST /api/auth/users/
```

### Frontend Flow

#### Step 1: HR Logs In
```
Frontend Login Page
↓
Enter: hr@company.com / password
↓
Dashboard
```

#### Step 2: Navigate to Create User
```
Dashboard → "Create New User" button
↓
Create User Form appears
```

#### Step 3: Fill Form
```html
<form>
  <input type="email" name="email" placeholder="user@company.com" required />
  <input type="password" name="password" placeholder="Password" required />
  <select name="role" required>
    <option value="PROJECT_MANAGER">Project Manager</option>
    <option value="EMPLOYEE">Employee</option>
    <!-- Note: HR option NOT shown (HR cannot create other HR) -->
  </select>
  <button type="submit">Create User</button>
</form>
```

#### Step 4: Submit Form
```javascript
// Frontend JavaScript/React Example
const createUser = async (formData) => {
  const response = await fetch('http://localhost:8000/api/auth/users/', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      email: formData.email,
      password: formData.password,
      role: formData.role
    })
  });
  
  if (response.ok) {
    const data = await response.json();
    alert(`User created successfully!\nEmail: ${data.email}\nRole: ${data.role}`);
    // Optionally send email to new user with credentials
  } else {
    const error = await response.json();
    alert(`Error: ${JSON.stringify(error)}`);
  }
};
```

### API Request Example

```http
POST http://localhost:8000/api/auth/users/
Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGc...
Content-Type: application/json

{
  "email": "employee@company.com",
  "password": "Emp123456",
  "role": "EMPLOYEE"
}
```

### API Response

**Success (201 Created)**:
```json
{
  "id": 5,
  "email": "employee@company.com",
  "username": "employee",
  "role": "EMPLOYEE",
  "is_active": true,
  "created_at": "2024-10-13T10:30:00Z",
  "has_employee_profile": true,
  "is_profile_completed": false
}
```

**Error (403 Forbidden)** - HR trying to create HR:
```json
{
  "role": ["Only Admin can create HR users"]
}
```

**Error (400 Bad Request)** - Invalid data:
```json
{
  "email": ["This field is required."],
  "password": ["This field is required."]
}
```

### What Happens Automatically
✅ User account created via API  
✅ Password automatically hashed  
✅ Empty Employee profile created via signal  
✅ `created_by` field set to current HR user  
✅ User can login immediately  
✅ User redirected to complete profile on first login  

### Permissions (HR)
- ✅ Can create: PROJECT_MANAGER, EMPLOYEE
- ❌ **Cannot** create: HR, ADMIN/SUPERUSER
- ✅ Only email, password, and role fields
- ❌ Cannot set staff/superuser status
- ❌ Cannot directly access Django Admin (unless staff permission given)

---

## Comparison Table

| Feature | Django Admin (Superuser) | Frontend/API (HR) |
|---------|-------------------------|-------------------|
| **Access Method** | Django Admin Panel | Frontend Application |
| **Login URL** | `/admin/` | `/login/` (frontend) |
| **Can Create HR** | ✅ Yes | ❌ No |
| **Can Create PM** | ✅ Yes | ✅ Yes |
| **Can Create Employee** | ✅ Yes | ✅ Yes |
| **Can Set Staff Status** | ✅ Yes | ❌ No |
| **Can Set Superuser** | ✅ Yes | ❌ No |
| **Required Fields** | Email, Password | Email, Password, Role |
| **Auto Profile Creation** | ✅ Yes (via signal) | ✅ Yes (via signal) |
| **User-Friendly** | ❌ Technical | ✅ User-friendly |
| **Bulk Creation** | ✅ Can use Django management commands | ✅ Can loop API calls |

---

## Recommended Workflow

### Initial Setup (One-time)
```
Superuser (Django Admin)
  ↓
Create First HR Manager
  ↓
HR Manager logs in (Frontend)
```

### Daily Operations
```
HR Manager (Frontend)
  ↓
Create Project Managers & Employees
  ↓
Users login & complete profiles
  ↓
HR manages all employees
```

### When to Use Django Admin
- ✅ Creating first HR manager
- ✅ Creating additional HR managers (if multiple HRs needed)
- ✅ Troubleshooting user issues
- ✅ Bulk user management via management commands
- ✅ System maintenance

### When to Use Frontend/API
- ✅ Day-to-day user creation
- ✅ Creating employees and project managers
- ✅ Non-technical HR staff
- ✅ Tracked user creation (created_by field)
- ✅ Better user experience

---

## Frontend Component Example (React)

```jsx
// CreateUserForm.jsx
import React, { useState } from 'react';

const CreateUserForm = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: 'EMPLOYEE'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const accessToken = localStorage.getItem('accessToken');
      
      const response = await fetch('http://localhost:8000/api/auth/users/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const data = await response.json();
        setSuccess(true);
        alert(`User created successfully!\n\nEmail: ${data.email}\nRole: ${data.role}\n\nUser can now login and complete their profile.`);
        
        // Reset form
        setFormData({ email: '', password: '', role: 'EMPLOYEE' });
      } else {
        const errorData = await response.json();
        setError(JSON.stringify(errorData));
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-user-form">
      <h2>Create New User</h2>
      
      <form onSubmit={handleSubmit}>
        <div>
          <label>Email Address *</label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({...formData, email: e.target.value})}
            required
            placeholder="user@company.com"
          />
        </div>

        <div>
          <label>Password *</label>
          <input
            type="password"
            value={formData.password}
            onChange={(e) => setFormData({...formData, password: e.target.value})}
            required
            minLength={8}
            placeholder="Minimum 8 characters"
          />
        </div>

        <div>
          <label>Role *</label>
          <select
            value={formData.role}
            onChange={(e) => setFormData({...formData, role: e.target.value})}
            required
          >
            <option value="EMPLOYEE">Employee</option>
            <option value="PROJECT_MANAGER">Project Manager</option>
            {/* HR option not shown - HR cannot create other HR */}
          </select>
        </div>

        {error && <div className="error">{error}</div>}
        {success && <div className="success">User created successfully!</div>}

        <button type="submit" disabled={loading}>
          {loading ? 'Creating...' : 'Create User'}
        </button>
      </form>

      <div className="info-box">
        <strong>Note:</strong> The new user will receive their login credentials 
        and must complete their profile after first login.
      </div>
    </div>
  );
};

export default CreateUserForm;
```

---

## Security Considerations

### Django Admin
- ⚠️ Only accessible to users with `is_staff=True`
- ⚠️ Full system access - use carefully
- ⚠️ No audit trail of who created which user
- ✅ Strong password requirements enforced

### Frontend/API
- ✅ JWT token authentication
- ✅ Role-based permissions enforced
- ✅ Audit trail via `created_by` field
- ✅ HR cannot escalate privileges
- ✅ API rate limiting can be added

---

## Testing

### Test Django Admin User Creation
```bash
# 1. Create superuser
python manage.py createsuperuser

# 2. Login to admin
# Visit: http://localhost:8000/admin/

# 3. Create HR user
# Users → Add → Email: hr@test.com, Password: Hr123456, Role: HR

# 4. Test HR login
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"email":"hr@test.com","password":"Hr123456"}'
```

### Test API User Creation
```bash
# 1. Login as HR
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"email":"hr@test.com","password":"Hr123456"}'
# Save the access token

# 2. Create employee
curl -X POST http://localhost:8000/api/auth/users/ \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{"email":"emp@test.com","password":"Emp123456","role":"EMPLOYEE"}'

# 3. Test employee login
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"email":"emp@test.com","password":"Emp123456"}'
```

---

## Summary

✅ **Admin uses Django Admin** - Full control, create HR managers  
✅ **HR uses Frontend/API** - User-friendly, create employees and PMs  
✅ **Both methods work seamlessly** - Signal ensures profile creation  
✅ **Role-based restrictions enforced** - HR cannot create other HR  
✅ **Audit trail maintained** - `created_by` field tracks creator  

**Recommended**: Admin creates HR → HR creates everyone else via frontend! 🎉
