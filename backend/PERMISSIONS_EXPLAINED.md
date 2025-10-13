# Django Permissions Explained - Staff, Superuser, Permissions, Groups

## 🎯 Quick Answer

**For your JWT API-based system:**
- ✅ Use the `role` field for permissions (`HR`, `PROJECT_MANAGER`, `EMPLOYEE`)
- ❌ Don't use `is_staff`, `is_superuser`, `groups`, or `user_permissions`

**These Django fields are for Django Admin access, not your API!**

---

## 📚 Detailed Explanation

### 1. **is_active** (Account Status)

**What it is:**
- Simple on/off switch for user accounts
- Most basic permission control

```python
is_active = True   → User can login ✅
is_active = False  → User is disabled ❌
```

**Use cases:**
- Temporarily disable a user
- Suspend account without deleting
- Soft delete functionality

**Your system:**
```
Superuser:     is_active = True ✅
HR:            is_active = True ✅
Project Mgr:   is_active = True ✅
Employee:      is_active = True ✅
```

---

### 2. **is_staff** (Django Admin Access)

**What it is:**
- Controls who can **login to Django Admin Panel** (`/admin/`)
- Does NOT give any actual permissions (unless combined with is_superuser)

```python
is_staff = True   → Can see /admin/ login page ✅
is_staff = False  → Cannot access /admin/ at all ❌
```

**Important:**
- `is_staff = True` alone doesn't give permissions
- User also needs specific permissions OR `is_superuser = True`

**Example:**
```python
# User with is_staff=True but no permissions
user.is_staff = True
user.is_superuser = False
user.user_permissions = []  # No permissions

# This user can login to admin but will see "You don't have permission to view anything"
```

**Your system should be:**
```
Superuser:     is_staff = True  ✅ (needs admin access)
HR:            is_staff = False ❌ (uses frontend only)
Project Mgr:   is_staff = False ❌ (uses frontend only)
Employee:      is_staff = False ❌ (uses frontend only)
```

---

### 3. **is_superuser** (God Mode)

**What it is:**
- Gives **ALL permissions** to everything
- Bypasses ALL permission checks
- Most powerful flag

```python
is_superuser = True  → Can do ANYTHING in admin and system
is_superuser = False → Limited by permissions
```

**Automatically gives:**
- ✅ All model permissions (add, change, delete, view)
- ✅ Access to all admin sections
- ✅ Can manage other users
- ✅ Can change site settings
- ✅ Can run management commands

**Your system should be:**
```
Superuser:     is_superuser = True  ✅ (1-2 people only!)
HR:            is_superuser = False ❌
Project Mgr:   is_superuser = False ❌
Employee:      is_superuser = False ❌
```

**⚠️ WARNING:** Never give `is_superuser = True` to regular users!

---

### 4. **user_permissions** (Granular Permissions)

**What it is:**
- Specific permissions for specific actions
- Django auto-creates 4 permissions per model

**Auto-generated permissions:**
```python
# For User model (django.contrib.auth)
- auth.add_user         # Can create users
- auth.change_user      # Can edit users  
- auth.view_user        # Can view users
- auth.delete_user      # Can delete users

# For Employee model (accounts app)
- accounts.add_employee
- accounts.change_employee
- accounts.view_employee
- accounts.delete_employee
```

**How to assign:**
```python
from django.contrib.auth.models import Permission

# Get permission
perm = Permission.objects.get(codename='add_employee')

# Assign to user
user.user_permissions.add(perm)

# Check permission
if user.has_perm('accounts.add_employee'):
    print("User can add employees")
```

**When to use:**
- Building traditional Django Admin-based apps
- Need fine-grained control over admin access
- Different users need different admin capabilities

**Your system:**
- ❌ **Don't use** - You're using API with custom permissions
- ✅ Use `role` field instead

---

### 5. **groups** (Permission Bundles)

**What it is:**
- Collections of permissions
- Assign multiple permissions to multiple users at once
- Reusable permission sets

**How it works:**
```python
from django.contrib.auth.models import Group, Permission

# Create group
hr_group = Group.objects.create(name='HR Managers')

# Add permissions to group
hr_perms = Permission.objects.filter(
    codename__in=['add_employee', 'change_employee', 'view_employee']
)
hr_group.permissions.set(hr_perms)

# Add users to group
user1.groups.add(hr_group)
user2.groups.add(hr_group)
# Now both users have all HR permissions

# Check if user is in group
if user.groups.filter(name='HR Managers').exists():
    print("User is an HR Manager")
```

**Example groups:**
```python
Group: "HR Managers"
  - add_employee
  - change_employee
  - view_employee
  - view_user

Group: "Project Managers"  
  - view_employee
  
Group: "Accountants"
  - view_employee
  - change_salary
```

**Your system:**
- ❌ **Don't use** - You already have a `role` field
- ✅ Role field is simpler and works with JWT API

---

## 🔍 Comparison: Django Permissions vs Your Role System

### Django's Way (Traditional)
```python
# Multiple fields to manage
user.is_staff = True
user.is_superuser = False
user.groups.add(hr_group)
user.user_permissions.add(perm1, perm2)

# Check permissions
if user.has_perm('accounts.add_employee'):
    # Do something
```

### Your Way (JWT API)
```python
# Single field
user.role = 'HR'

# Check permissions in API
class IsHROrAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_superuser or request.user.is_hr
```

**Your way is:**
- ✅ Simpler
- ✅ Works with JWT tokens
- ✅ API-focused
- ✅ Easier to understand

---

## 📊 Correct Setup for Your System

| Field | Superuser | HR Manager | Project Manager | Employee |
|-------|-----------|------------|-----------------|----------|
| **is_active** | ✅ True | ✅ True | ✅ True | ✅ True |
| **is_staff** | ✅ True | ❌ False | ❌ False | ❌ False |
| **is_superuser** | ✅ True | ❌ False | ❌ False | ❌ False |
| **role** | (any) | HR | PROJECT_MANAGER | EMPLOYEE |
| **groups** | Empty | Empty | Empty | Empty |
| **user_permissions** | Empty | Empty | Empty | Empty |

**Why empty groups/permissions?**
- You're using API permissions based on `role` field
- Django Admin permissions are not needed
- Simpler = Better

---

## 🔧 How to Fix Your Current Users

### Option 1: Management Command (Recommended)
```bash
cd backend
python manage.py fix_permissions
```

This will:
- ✅ Remove `is_staff` from non-superusers
- ✅ Remove `is_superuser` from non-superusers
- ✅ Show summary of changes

### Option 2: Django Admin (Manual)
1. Login to `/admin/`
2. Go to Users
3. For each HR/PM/Employee:
   - Uncheck `is_staff`
   - Uncheck `is_superuser`
   - Save

### Option 3: Django Shell
```bash
python manage.py shell
```

```python
from accounts.models import User

# Fix all non-superusers
User.objects.filter(is_superuser=False).update(is_staff=False)

# Verify
print("Superusers:", User.objects.filter(is_superuser=True).count())
print("Staff:", User.objects.filter(is_staff=True, is_superuser=False).count())
print("Regular:", User.objects.filter(is_staff=False, is_superuser=False).count())
```

---

## ⚠️ Common Mistakes

### ❌ Mistake 1: Giving employees is_superuser
```python
employee.is_superuser = True  # WRONG! They become admins!
```

### ❌ Mistake 2: Giving everyone is_staff
```python
employee.is_staff = True  # WRONG! They can access admin panel!
```

### ❌ Mistake 3: Using groups with API permissions
```python
# This doesn't work with JWT API!
user.groups.add(hr_group)
```

### ✅ Correct: Use role field
```python
user.role = 'HR'  # Correct! Works with API permissions
```

---

## 🎯 Summary

| Feature | What It's For | Do You Need It? |
|---------|--------------|-----------------|
| **is_active** | Enable/disable accounts | ✅ Yes - Basic on/off |
| **is_staff** | Django Admin login | ✅ Only for superuser |
| **is_superuser** | Full admin powers | ✅ Only 1-2 people |
| **role** | API permissions | ✅ Yes - Primary permission system |
| **groups** | Bundle permissions | ❌ No - Use role instead |
| **user_permissions** | Individual permissions | ❌ No - Use role instead |

---

## 🚀 Next Steps

1. **Run the fix command:**
   ```bash
   python manage.py fix_permissions
   ```

2. **Verify in admin:**
   - Check that only superuser has is_staff=True
   - Check that HR/PM/Employee have is_staff=False

3. **Update admin panel:**
   - The admin now shows clear warnings
   - Collapsed sections for advanced fields

4. **Focus on role field:**
   - This is your primary permission system
   - Works perfectly with JWT API
   - Ignore Django's built-in permission system

---

## 📖 When to Use Django Permissions

**Use Django's permission system when:**
- Building traditional Django Admin-based app
- Need fine-grained admin panel control
- Multiple admins with different access levels
- Using Django's built-in views

**Don't use when (like your system):**
- Using JWT token authentication
- API-first architecture
- Already have custom role system
- Frontend handles all user interactions

---

**Your system is correctly designed with the `role` field! Just need to fix the is_staff and is_superuser flags for existing users.** 🎉
