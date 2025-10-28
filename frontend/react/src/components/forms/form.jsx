import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../api.config';
import { User2Icon, Contact, Banknote, ClipboardCheck, FileUp, GraduationCap, CheckCircle } from 'lucide-react';
import Swal from 'sweetalert2';
import BankSearchDropdown from '../common/BankSearchDropdown';

const initialFormData = {
  name: '',
  fatherName: '',
  motherName: '',
  idCardNumber: '',
  dateOfBirth: '',
  gender: '',
  addressPresent: '',
  addressPermanent: '',
  phoneNumber: '',
  emergencyPhoneNumber: '',
  email: '',
  accountHolder: '',
  bankName: '',
  branchName: '',
  branchCode: '',
  accountNumber: '',
  ibanNumber: '',
  designation: '',
  department: '',
  joiningDate: '',
  // salary: '',
  // employCode: '',
  idPicFront: null,
  idPicBack: null,
  resume: null,
  lastQualificationDoc: null,
  idCardDoc: null,
  offerLetter: null,
  contractPaper: null,
  passportImage: null,
};

const FormComponent = ({ onSubmit, page = 'profile-complete' }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState(initialFormData);
  const [previewUrls, setPreviewUrls] = useState({}); // For image previews
  const [currentStep, setCurrentStep] = useState(1);
  const [stepError, setStepError] = useState('');
  const [loading, setLoading] = useState(false);
  // Revoke created object URLs to avoid memory leaks
  useEffect(() => {
    const urls = Object.values(previewUrls || {}).filter(Boolean);
    return () => {
      urls.forEach((url) => {
        try { URL.revokeObjectURL(url); } catch { }
      });
    };
  }, [previewUrls]);

  const totalSteps = 6; // One for each section

  const tabs = [
    { id: 1, key: 'personal', label: 'Personal Information', Icon: User2Icon },
    { id: 2, key: 'contact', label: 'Contact Information', Icon: Contact },
    { id: 3, key: 'bank', label: 'Banking Details', Icon: Banknote },
    { id: 4, key: 'education', label: 'Education Details', Icon: GraduationCap },
    { id: 5, key: 'employment', label: 'Employment Details', Icon: ClipboardCheck },
    { id: 6, key: 'documents', label: 'Documents Upload', Icon: FileUp },
  ];

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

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

  const handleCNICChange = (value) => {
    const formatted = formatCNIC(value);
    handleChange('idCardNumber', formatted);
  };

  const handlePhoneChange = (field, value) => {
    const formatted = formatPhone(value);
    handleChange(field, formatted);
  };

  const handleFileChange = (field, file) => {
    setFormData(prev => ({ ...prev, [field]: file }));
    if (file && file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setPreviewUrls(prev => ({ ...prev, [field]: url }));
    } else {
      setPreviewUrls(prev => ({ ...prev, [field]: null }));
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
    }
  };

  const validateStep = (step) => {
    const f = formData;
    switch (step) {
      case 1: {
        if (!f.name) return 'Full Name is required';
        if (!f.fatherName) return "Father's Name is required";
        if (!f.idCardNumber) return 'CNIC is required';
        if (!/^\d{5}-\d{7}-\d{1}$/.test(f.idCardNumber)) return 'CNIC must be in format: #####-#######-#';
        if (!f.idPicFront) return 'ID Pic Front is required';
        if (!f.idPicBack) return 'ID Pic Back is required';
        return null;
      }
      case 2: {
        if (!f.addressPermanent) return 'Address as per CNIC is required';
        if (!f.addressPresent) return 'Present Address is required';
        if (!f.phoneNumber) return 'Phone Number is required';
        if (!/^\d{4}-\d{7}$/.test(f.phoneNumber)) return 'Phone must be in format: 0000-0000000';
        if (!f.emergencyPhoneNumber) return 'Emergency Phone is required';
        if (!/^\d{4}-\d{7}$/.test(f.emergencyPhoneNumber)) return 'Emergency Phone must be in format: 0000-0000000';
        if (!f.email) return 'Email is required';
        return null;
      }
      case 3: {
        if (!f.accountHolder) return 'Account Holder is required';
        if (!f.bankName) return 'Bank Name is required';
        if (!f.branchName) return 'Branch Name is required';
        if (!f.branchCode) return 'Branch Code is required';
        if (!f.accountNumber) return 'Account Number is required';
        if (!f.ibanNumber) return 'IBAN Number is required';
        return null;
      }
      case 4: {
        if (!f.lastQualificationDoc) return 'Education Certificate (Last Degree) is required';
        return null;
      }
      case 5: {
        if (!f.designation) return 'Designation is required';
        if (!f.department) return 'Department is required';
        if (!f.joiningDate) return 'Joining Date is required';
        return null;
      }
      case 6: {
        if (!f.resume) return 'Resume is required';
        if (!f.contractPaper) return 'Contract Paper is required';
        return null;
      }
      default:
        return null;
    }
  };

  const nextStep = () => {
    const err = validateStep(currentStep);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError('');
    if (currentStep < totalSteps) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const error = (idCardNumber) => {
    if (idCardNumber.length !== 13) {
      Swal.fire({
        icon: 'error',
        title: 'Invalid CNIC',
        text: 'CNIC number must be 13 digits long',
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate all steps
    for (let s = 1; s <= totalSteps; s++) {
      const err = validateStep(s);
      if (err) {
        setStepError(err);
        setCurrentStep(s);
        return;
      }
    }
    
    setStepError('');
    setLoading(true);
    
    try {
      // Get current user
      const user = API.getCurrentUser();
      
      if (!user || !user.id) {
        throw new Error('User not found. Please login again.');
      }
      
      // First, get all employees to find current user's employee record
      const employeesData = await API.getEmployees({ page_size: 1000 });
      const employees = employeesData.results || employeesData;
      const currentEmployee = employees.find(emp => emp.user === user.id);
      
      if (!currentEmployee) {
        throw new Error('Employee profile not found. Please contact HR.');
      }
      
      // Create FormData for file upload
      const fileFormData = new FormData();
      
      // Add text fields
      fileFormData.append('full_name', formData.name);
      fileFormData.append('father_name', formData.fatherName);
      if (formData.motherName) fileFormData.append('mother_name', formData.motherName);
      fileFormData.append('cnic_number', formData.idCardNumber);
      if (formData.dateOfBirth) fileFormData.append('date_of_birth', formData.dateOfBirth);
      if (formData.gender) fileFormData.append('gender', formData.gender);
      fileFormData.append('address', formData.addressPermanent);
      fileFormData.append('present_address', formData.addressPresent);
      fileFormData.append('phone_number', formData.phoneNumber);
      fileFormData.append('emergency_contact', formData.emergencyPhoneNumber);
      fileFormData.append('personal_email', formData.email);
      fileFormData.append('bank_name', formData.bankName);
      fileFormData.append('branch_name', formData.branchName);
      fileFormData.append('branch_code', formData.branchCode);
      fileFormData.append('account_number', formData.accountNumber);
      fileFormData.append('iban', formData.ibanNumber);
      fileFormData.append('designation', formData.designation);
      fileFormData.append('department', formData.department);
      fileFormData.append('joining_date', formData.joiningDate);
      
      // Add files
      if (formData.idPicFront) fileFormData.append('cnic_front', formData.idPicFront);
      if (formData.idPicBack) fileFormData.append('cnic_back', formData.idPicBack);
      if (formData.resume) fileFormData.append('resume', formData.resume);
      if (formData.lastQualificationDoc) fileFormData.append('education_certificate', formData.lastQualificationDoc);
      if (formData.passportImage) fileFormData.append('passport_photo', formData.passportImage);
      
      // Upload everything at once
      await API.uploadFile(`/employees/${currentEmployee.id}/`, fileFormData);
      
      // Update user data in localStorage
      const updatedUser = { ...user, is_profile_completed: true };
      API.setUser(updatedUser);
      
      // Show success and redirect
      await Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Profile completed successfully',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
      navigate('/dashboard');
      
    } catch (error) {
      console.error('Profile submission error:', error);
      setStepError(error.message || 'Failed to submit profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderImagePreview = (field) => {
    if (previewUrls[field]) {
      return (
        <div className="mt-2">
          <img 
            src={previewUrls[field]} 
            alt={`${field} preview`} 
            className="w-30 h-30 rounded border"
          />
        </div>
      );
    }
    return null;
  };

  const renderPersonalDetails = () => (
    <div>
      <div className="flex items-start gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Passport Size Photo</label>
          <label className="flex items-center justify-center w-24 h-24 rounded-xl border border-dashed border-blue-300 bg-white hover:border-blue-500 cursor-pointer overflow-hidden">
            {previewUrls.passportImage ? (
              <img src={previewUrls.passportImage} alt="Passport" className="w-full h-full object-cover" />
            ) : (
              <FileUp className="w-6 h-6 text-blue-600" />
            )}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange('passportImage', e.target.files[0])}
              className="hidden"
            />
          </label>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Full Name <span className="text-red-500">*</span></label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Enter Your Name"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 "
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Father's Name <span className="text-red-500">*</span></label>
          <input
            type="text"
            value={formData.fatherName}
            onChange={(e) => handleChange('fatherName', e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Enter Your Father's Name"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 "
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Mother's Name</label>
          <input
            type="text"
            value={formData.motherName}
            onChange={(e) => handleChange('motherName', e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Enter Your Mother's Name"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">CNIC Number <span className="text-red-500">*</span></label>
          <input
            type="text"
            value={formData.idCardNumber}
            onChange={(e) => handleCNICChange(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="12345-1234567-1"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            maxLength={15}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth</label>
          <input
            type="date"
            value={formData.dateOfBirth}
            onChange={(e) => handleChange('dateOfBirth', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 "
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Gender</label>
          <select
            value={formData.gender}
            onChange={(e) => handleChange('gender', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 "
          >
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">ID Pic Front <span className="text-red-500">*</span></p>
          <label className="block w-full rounded-xl border border-dashed border-blue-300 p-4 text-center hover:border-blue-500 transition cursor-pointer">
            <div className="mx-auto mb-2 w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center">
              <FileUp className="w-5 h-5" />
            </div>
            <p className="text-gray-600 text-sm">Drag & Drop or <span className="text-blue-600 underline">choose file</span></p>
            <input
              id="idPicFront"
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange('idPicFront', e.target.files[0])}
              className="hidden"
            />
          </label>
          {renderImagePreview('idPicFront')}
        </div>
        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">ID Pic Back <span className="text-red-500">*</span></p>
          <label className="block w-full rounded-xl border border-dashed border-blue-300 p-4 text-center hover:border-blue-500 transition cursor-pointer">
            <div className="mx-auto mb-2 w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center">
              <FileUp className="w-5 h-5" />
            </div>
            <p className="text-gray-600 text-sm">Drag & Drop or <span className="text-blue-600 underline">choose file</span></p>
            <input
              id="idPicBack"
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange('idPicBack', e.target.files[0])}
              className="hidden"
            />
          </label>
          {renderImagePreview('idPicBack')}
        </div>
      </div>
    </div>
  );

  const renderContactDetails = () => (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">Address as Per CNIC <span className="text-red-500">*</span></label>
          <textarea
            value={formData.addressPermanent}
            onChange={(e) => handleChange('addressPermanent', e.target.value)}
            placeholder="Sector E, House # 83 , DHA Phase 2, Islamabad, Pakistan."
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            rows={2}
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">Present Address <span className="text-red-500">*</span></label>
          <textarea
            value={formData.addressPresent}
            onChange={(e) => handleChange('addressPresent', e.target.value)}
            placeholder="Sector E, House # 52 , DHA Phase 2, Islamabad, Pakistan."
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            rows={2}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number <span className="text-red-500">*</span></label>
          <input
            type="tel"
            value={formData.phoneNumber}
            onChange={(e) => handlePhoneChange('phoneNumber', e.target.value)}
            placeholder="0300-1234567"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 "
            maxLength={12}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Emergency Phone <span className="text-red-500">*</span></label>
          <input
            type="tel"
            value={formData.emergencyPhoneNumber}
            onChange={(e) => handlePhoneChange('emergencyPhoneNumber', e.target.value)}
            placeholder="0300-1234567"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
            maxLength={12}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Email <span className="text-red-500">*</span></label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => handleChange('email', e.target.value)}
            placeholder="example@gmail.com"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>
      </div>
    </div>
  );

  const renderBankDetails = () => (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-1">
          <label className="block text-sm font-medium text-gray-700 mb-2">Account Holder <span className="text-red-500">*</span></label>
          <input
            type="text"
            value={formData.accountHolder}
            onChange={(e) => handleChange('accountHolder', e.target.value)}
            placeholder="Enter name of Account Holder"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 "
          />
        </div>
        <div className="md:col-span-1">
          <label className="block text-sm font-medium text-gray-700 mb-2">Bank Name <span className="text-red-500">*</span></label>
          <BankSearchDropdown
            value={formData.bankName}
            onChange={(bank) => {
              if (bank) {
                handleChange('bankName', bank.name);
                handleChange('bankCode', bank.bank_code);
              } else {
                handleChange('bankName', '');
                handleChange('bankCode', '');
              }
            }}
            required
          />
        </div>
        <div className="md:col-span-1">
          <label className="block text-sm font-medium text-gray-700 mb-2">Branch Name <span className="text-red-500">*</span></label>
          <input
            type="text"
            value={formData.branchName}
            onChange={(e) => handleChange('branchName', e.target.value)}
            placeholder="Enter Branch Name"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 "
            required
          />
        </div>
        <div className="md:col-span-1">
          <label className="block text-sm font-medium text-gray-700 mb-2">Branch Code <span className="text-red-500">*</span></label>
          <input
            type="text"
            value={formData.branchCode}
            onChange={(e) => handleChange('branchCode', e.target.value)}
            placeholder="Enter Branch Code"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 "
            required
          />
        </div>
        <div className="md:col-span-1">
          <label className="block text-sm font-medium text-gray-700 mb-2">Account Number <span className="text-red-500">*</span></label>
          <input
            type="text"
            value={formData.accountNumber}
            onChange={(e) => handleChange('accountNumber', e.target.value)}
            placeholder="0000001123456702"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 "
            required
          />
        </div>
        <div className="md:col-span-1">
          <label className="block text-sm font-medium text-gray-700 mb-2">IBAN Number <span className="text-red-500">*</span></label>
          <input
            type="text"
            value={formData.ibanNumber}
            onChange={(e) => handleChange('ibanNumber', e.target.value)}
            placeholder="PK36SCBL0000001123456789"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 S"
            required
          />
        </div>
      </div>
    </div>
  );

  const renderEducationDetails = () => (
    <div>
      <h2 className="text-xl font-semibold text-gray-800 mb-4">Qualification Document</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">Upload Education Certificate (Last Degree) <span className="text-red-500">*</span></p>
          <label className="block w-full rounded-xl border border-dashed border-blue-300 p-6 text-center hover:border-blue-500 transition cursor-pointer">
            <div className="mx-auto mb-2 w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center">
              <FileUp className="w-5 h-5" />
            </div>
            <p className="text-gray-600 text-sm">
              Drag & Drop or <span className="text-blue-600 underline">choose file</span> to upload
            </p>
            <input
              id="lastQualificationDoc"
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => handleFileChange('lastQualificationDoc', e.target.files && e.target.files[0])}
              className="hidden"
            />
          </label>
          {previewUrls.lastQualificationDoc && (
            <img src={previewUrls.lastQualificationDoc} alt="preview" className="mt-2 w-32 h-32 object-cover rounded border" />
          )}
          <div className="mt-2 flex items-center gap-2 text-sm">
            {formData.lastQualificationDoc ? (
              <>
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="text-gray-700">{formData.lastQualificationDoc.name}</span>
              </>
            ) : (
              <span className="text-gray-400">No file selected</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderEmploymentDetails = () => (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Designation <span className="text-red-500">*</span></label>
          <input
            type="text"
            value={formData.designation}
            onChange={(e) => handleChange('designation', e.target.value)}
            placeholder="Frontend Developer"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 "
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Department <span className="text-red-500">*</span></label>
          <input
            type="text"
            value={formData.department}
            onChange={(e) => handleChange('department', e.target.value)}
            placeholder="Development"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 "
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Joining Date <span className="text-red-500">*</span></label>
          <input
            type="date"
            value={formData.joiningDate}
            onChange={(e) => handleChange('joiningDate', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>
    </div>
  );

  const renderDocumentDetails = () => (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {key:'resume', label:'Upload Resume (CV)', accept:'image/*,.pdf', required:true},
          {key:'offerLetter', label:'Upload Offer Letter', accept:'image/*,.pdf'},
          {key:'contractPaper', label:'Upload Contract Paper', accept:'image/*,.pdf', required:true},
          {key:'idCardDoc', label:'Upload ID Card Document', accept:'image/*,.pdf'},
          // moved lastQualificationDoc to Education step
        ].map((cfg) => (
          <div key={cfg.key}>
            <p className="text-sm font-medium text-gray-700 mb-2">{cfg.label}{cfg.required ? <span className="text-red-500">*</span> : null}</p>
            <label className="block w-full rounded-xl border border-dashed border-blue-300 p-6 text-center hover:border-blue-500 transition cursor-pointer">
              <div className="mx-auto mb-2 w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center">
                <FileUp className="w-5 h-5" />
              </div>
              <p className="text-gray-600 text-sm">
                Drag & Drop or <span className="text-blue-600 underline">choose file</span> to upload
              </p>
              <input
                type="file"
                accept={cfg.accept}
                onChange={(e) => handleFileChange(cfg.key, e.target.files && e.target.files[0])}
                className="hidden"
                required={!!cfg.required}
              />
            </label>
            {previewUrls[cfg.key] && (
              <img src={previewUrls[cfg.key]} alt="preview" className="mt-2 w-32 h-32 object-cover rounded border" />
            )}
            <div className="mt-2 flex items-center gap-2 text-sm">
              {formData[cfg.key] ? (
                <>
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span className="text-gray-700">{formData[cfg.key].name}</span>
                </>
              ) : (
                <span className="text-gray-400">No file selected</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const steps = [
    { id: 1, title: 'Personal Details', content: renderPersonalDetails( ) },
    { id: 2, title: 'Contact Details', content: renderContactDetails() },
    { id: 3, title: 'Bank Details', content: renderBankDetails() },
    { id: 4, title: 'Education Details', content: renderEducationDetails() },
    { id: 5, title: 'Employment Details', content: renderEmploymentDetails() },
    { id: 6, title: 'Documents', content: renderDocumentDetails() },
  ];

  if (page === 'signup') {
   return <div>Signup page - Redirecting to profile completion...</div>;
  }

  return (
    <div className="min-h-screen py-8 bg-gray-200">
      <div className="max-w-5xl mx-auto px-0 border border-gray-200 rounded-lg overflow-hidden ">
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl overflow-hidden">
          <div className="border-b border-gray-200 ">
            <div className="flex overflow-auto text-sm  text-white">
              {tabs.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  // onClick={() => setCurrentStep(id)}
                  className={`relative inline-flex items-center px-2 py-4 text-sm whitespace-nowrap transition-colors ${currentStep === id ? 'text-blue-600 font-semibold' : 'text-black'}`}
                >
                  {Icon ? <Icon className="w-4 h-4" /> : null}
                  <span>{label}</span>
                  {currentStep === id && (
                    <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-blue-500 rounded"></span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6">
            {stepError && (
              <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 rounded-r text-sm text-red-800">{stepError}</div>
            )}
            {steps[currentStep - 1].content}

            <div className="mt-6 flex justify-between">
              {currentStep > 1 && (
                <button
                  type="button"
                  onClick={prevStep}
                  disabled={loading}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  Back
                </button>
              )}
              <div className="flex-1" />
              {currentStep < totalSteps ? (
                <button
                  type="button"
                  onClick={nextStep}
                  disabled={loading}
                  className="px-6 py-2 bg-[#0077FF] text-white rounded-lg transition disabled:opacity-50"
                >
                  Next
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2 bg-[#0077FF] text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Submitting...
                    </>
                  ) : (
                    'Submit Profile'
                  )}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FormComponent;