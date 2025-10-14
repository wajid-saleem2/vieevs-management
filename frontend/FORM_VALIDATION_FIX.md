# Form Validation Fix

## Backend Format Requirements

The Django backend has strict validation rules for certain fields:

### 1. CNIC Number
- **Format**: `#####-#######-#` (15 characters total including dashes)
- **Example**: `12345-1234567-1`
- **Validator**: `/^\d{5}-\d{7}-\d{1}$/`

### 2. Phone Numbers (Phone & Emergency Contact)
- **Format**: `0000-0000000` (12 characters total including dash)
- **Example**: `0300-1234567`
- **Validator**: `/^\d{4}-\d{7}$/`

### 3. Gender
- **Valid Choices**: `Male`, `Female`, `Other`
- **Note**: Must be capitalized (not lowercase)

## Frontend Changes

### Auto-Formatting Functions
Added automatic formatting as user types:

```javascript
// Format CNIC: #####-#######-#
const formatCNIC = (value) => {
  const digits = value.replace(/\D/g, '');
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12, 13)}`;
};

// Format Phone: 0000-0000000
const formatPhone = (value) => {
  const digits = value.replace(/\D/g, '');
  if (digits.length <= 4) return digits;
  return `${digits.slice(0, 4)}-${digits.slice(4, 11)}`;
};
```

### Updated Input Fields

1. **CNIC Input**:
   - Auto-formats to `#####-#######-#` as user types
   - Max length: 15 characters
   - Placeholder: `12345-1234567-1`

2. **Phone Number Inputs**:
   - Auto-format to `0000-0000000` as user types
   - Max length: 12 characters
   - Placeholder: `0300-1234567`

3. **Gender Select**:
   - Options changed from lowercase to capitalized
   - `Male`, `Female`, `Other`

### Enhanced Validation

Updated `validateStep()` function to check formats:

```javascript
// CNIC validation
if (!/^\d{5}-\d{7}-\d{1}$/.test(f.idCardNumber)) 
  return 'CNIC must be in format: #####-#######-#';

// Phone validation
if (!/^\d{4}-\d{7}$/.test(f.phoneNumber)) 
  return 'Phone must be in format: 0000-0000000';
```

## User Experience

- **Before**: User enters raw numbers, backend rejects with format error
- **After**: Form automatically formats input as user types, validation ensures correct format before submission

## Testing

To test the fixes:
1. Login with HR user
2. Fill personal details with CNIC: type `1234512345671` → auto-formats to `12345-1234567-1`
3. Fill contact details with phone: type `03001234567` → auto-formats to `0300-1234567`
4. Select gender from dropdown (capitalized options)
5. Submit form → should pass backend validation

## Error Resolution

Previous errors:
```json
{
  "cnic_number": ["CNIC must be in format: #####-#######-#"],
  "gender": ["\"male\" is not a valid choice."],
  "phone_number": ["Phone number must be in format: 0000-0000000"],
  "emergency_contact": ["Phone number must be in format: 0000-0000000"]
}
```

After fix: All fields automatically formatted correctly before submission.
