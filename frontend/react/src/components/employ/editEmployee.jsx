import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import API from '../../api.config';
import { ArrowLeft, Save, X } from 'lucide-react';
import Swal from 'sweetalert2';

export default function EditEmployee() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [currentTab, setCurrentTab] = useState('personal');
  
  const [formData, setFormData] = useState({
    // Personal Information
    full_name: '',
    father_name: '',
    mother_name: '',
    cnic_number: '',
    date_of_birth: '',
    gender: '',
    
    // Contact Information
    address: '',
    present_address: '',
    phone_number: '',
    emergency_contact: '',
    personal_email: '',
    
    // Bank Information
    bank_name: '',
    branch_name: '',
    branch_code: '',
    account_number: '',
    iban: '',
    
    // Professional Information
    designation: '',
    department: '',
    joining_date: '',
    salary: '',
  });

  const [files, setFiles] = useState({
    cnic_front: null,
    cnic_back: null,
    passport_photo: null,
    resume: null,
    education_certificate: null,
  });

  const [existingFiles, setExistingFiles] = useState({});
  const [previewUrls, setPreviewUrls] = useState({});

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);
    fetchEmployee();
  }, [id]);

  const fetchEmployee = async () => {
    setLoading(true);
    try {
      const employeeData = await API.getEmployee(id);
      
      // Populate form with existing data
      setFormData({
        full_name: employeeData.full_name || '',
        father_name: employeeData.father_name || '',
        mother_name: employeeData.mother_name || '',
        cnic_number: employeeData.cnic_number || '',
        date_of_birth: employeeData.date_of_birth || '',
        gender: employeeData.gender || '',
        address: employeeData.address || '',
        present_address: employeeData.present_address || '',
        phone_number: employeeData.phone_number || '',
        emergency_contact: employeeData.emergency_contact || '',
        personal_email: employeeData.personal_email || '',
        bank_name: employeeData.bank_name || '',
        branch_name: employeeData.branch_name || '',
        branch_code: employeeData.branch_code || '',
        account_number: employeeData.account_number || '',
        iban: employeeData.iban || '',
        designation: employeeData.designation || '',
        department: employeeData.department || '',
        joining_date: employeeData.joining_date || '',
        salary: employeeData.salary || '',
      });

      // Store existing file URLs
      setExistingFiles({
        cnic_front: employeeData.cnic_front,
        cnic_back: employeeData.cnic_back,
        passport_photo: employeeData.passport_photo,
        resume: employeeData.resume,
        education_certificate: employeeData.education_certificate,
      });
    } catch (error) {
      console.error('Failed to fetch employee:', error);
      setError('Failed to load employee data');
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to load employee data',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await API.logout();
      navigate('/');
    } catch (error) {
      API.clearTokens();
      navigate('/');
    }
  };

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
    handleChange('cnic_number', formatted);
  };

  const handlePhoneChange = (field, value) => {
    const formatted = formatPhone(value);
    handleChange(field, formatted);
  };

  const handleFileChange = (field, file) => {
    setFiles(prev => ({ ...prev, [field]: file }));
    if (file && file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setPreviewUrls(prev => ({ ...prev, [field]: url }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      // Create FormData for file upload
      const updateData = new FormData();

      // Add text fields (only non-empty values)
      Object.entries(formData).forEach(([key, value]) => {
        if (value !== null && value !== '') {
          updateData.append(key, value);
        }
      });

      // Add new files
      Object.entries(files).forEach(([key, file]) => {
        if (file) {
          updateData.append(key, file);
        }
      });

      // Update employee
      const res = await API.uploadFile(`/employees/${id}/`, updateData);

      const successMsg = (res && (res.message || res.detail)) || 'Employee updated successfully!';
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: successMsg,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
      navigate('/employDetails');
    } catch (error) {
      console.error('Update error:', error);
      setError(error.message || 'Failed to update employee');
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to update employee',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'personal', label: 'Personal Info' },
    { id: 'contact', label: 'Contact Details' },
    { id: 'bank', label: 'Bank Info' },
    { id: 'professional', label: 'Professional' },
    { id: 'documents', label: 'Documents' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex bg-gray-100">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
        <main className="flex-1 flex flex-col">
          <NavBar
            onMenuToggle={() => setCollapsed((v) => !v)}
            collapsed={collapsed}
            user={user}
            onLogout={handleLogout}
          />
          <div className="flex-1 flex items-center justify-center">
            <p className="text-lg text-gray-600">Loading employee data...</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-gray-100">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <main className="flex-1 flex flex-col">
        <NavBar
          onMenuToggle={() => setCollapsed((v) => !v)}
          collapsed={collapsed}
          user={user}
          onLogout={handleLogout}
        />
        
        <div className="p-8">
          {/* Header */}
          <div className="mb-6">
            <button
              onClick={() => navigate('/employDetails')}
              className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Employees
            </button>
            <h1 className="text-3xl font-bold text-gray-800">Edit Employee</h1>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="bg-white rounded-lg shadow overflow-hidden">
              {/* Tabs */}
              <div className="border-b border-gray-200">
                <div className="flex overflow-x-auto">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCurrentTab(tab.id)}
                      className={`px-6 py-4 text-sm font-medium whitespace-nowrap transition-colors ${
                        currentTab === tab.id
                          ? 'border-b-2 border-blue-500 text-blue-600'
                          : 'text-gray-600 hover:text-gray-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Form Content */}
              <div className="p-6">
                {/* Personal Information */}
                {currentTab === 'personal' && (
                  <div className="space-y-4">
                    <h2 className="text-xl font-semibold text-gray-800 mb-4">Personal Information</h2>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Full Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.full_name}
                          onChange={(e) => handleChange('full_name', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Father's Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.father_name}
                          onChange={(e) => handleChange('father_name', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Mother's Name
                        </label>
                        <input
                          type="text"
                          value={formData.mother_name}
                          onChange={(e) => handleChange('mother_name', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          CNIC Number <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.cnic_number}
                          onChange={(e) => handleCNICChange(e.target.value)}
                          placeholder="12345-1234567-1"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          maxLength={15}
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Date of Birth
                        </label>
                        <input
                          type="date"
                          value={formData.date_of_birth}
                          onChange={(e) => handleChange('date_of_birth', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Gender
                        </label>
                        <select
                          value={formData.gender}
                          onChange={(e) => handleChange('gender', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Select Gender</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Contact Information */}
                {currentTab === 'contact' && (
                  <div className="space-y-4">
                    <h2 className="text-xl font-semibold text-gray-800 mb-4">Contact Details</h2>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Permanent Address <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          value={formData.address}
                          onChange={(e) => handleChange('address', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          rows={2}
                          required
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Present Address <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          value={formData.present_address}
                          onChange={(e) => handleChange('present_address', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          rows={2}
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Phone Number <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="tel"
                          value={formData.phone_number}
                          onChange={(e) => handlePhoneChange('phone_number', e.target.value)}
                          placeholder="0300-1234567"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          maxLength={12}
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Emergency Contact <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="tel"
                          value={formData.emergency_contact}
                          onChange={(e) => handlePhoneChange('emergency_contact', e.target.value)}
                          placeholder="0300-1234567"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          maxLength={12}
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Personal Email <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="email"
                          value={formData.personal_email}
                          onChange={(e) => handleChange('personal_email', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Bank Information */}
                {currentTab === 'bank' && (
                  <div className="space-y-4">
                    <h2 className="text-xl font-semibold text-gray-800 mb-4">Bank Information</h2>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Bank Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.bank_name}
                          onChange={(e) => handleChange('bank_name', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Branch Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.branch_name}
                          onChange={(e) => handleChange('branch_name', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Branch Code <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.branch_code}
                          onChange={(e) => handleChange('branch_code', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Account Number <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.account_number}
                          onChange={(e) => handleChange('account_number', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          IBAN <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.iban}
                          onChange={(e) => handleChange('iban', e.target.value)}
                          placeholder="PK36SCBL0000001123456702"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Professional Information */}
                {currentTab === 'professional' && (
                  <div className="space-y-4">
                    <h2 className="text-xl font-semibold text-gray-800 mb-4">Professional Information</h2>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Designation <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.designation}
                          onChange={(e) => handleChange('designation', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Department <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.department}
                          onChange={(e) => handleChange('department', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Joining Date <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="date"
                          value={formData.joining_date}
                          onChange={(e) => handleChange('joining_date', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Salary
                        </label>
                        <input
                          type="number"
                          value={formData.salary}
                          onChange={(e) => handleChange('salary', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="50000"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Documents */}
                {currentTab === 'documents' && (
                  <div className="space-y-4">
                    <h2 className="text-xl font-semibold text-gray-800 mb-4">Documents</h2>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* CNIC Front */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          CNIC Front
                        </label>
                        {existingFiles.cnic_front && !files.cnic_front && (
                          <div className="mb-2">
                            <img 
                              src={existingFiles.cnic_front} 
                              alt="Current CNIC Front" 
                              className="w-32 h-32 object-cover rounded border"
                            />
                            <p className="text-xs text-gray-500 mt-1">Current file</p>
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFileChange('cnic_front', e.target.files[0])}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        {previewUrls.cnic_front && (
                          <img 
                            src={previewUrls.cnic_front} 
                            alt="Preview" 
                            className="mt-2 w-32 h-32 object-cover rounded border"
                          />
                        )}
                      </div>

                      {/* CNIC Back */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          CNIC Back
                        </label>
                        {existingFiles.cnic_back && !files.cnic_back && (
                          <div className="mb-2">
                            <img 
                              src={existingFiles.cnic_back} 
                              alt="Current CNIC Back" 
                              className="w-32 h-32 object-cover rounded border"
                            />
                            <p className="text-xs text-gray-500 mt-1">Current file</p>
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFileChange('cnic_back', e.target.files[0])}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        {previewUrls.cnic_back && (
                          <img 
                            src={previewUrls.cnic_back} 
                            alt="Preview" 
                            className="mt-2 w-32 h-32 object-cover rounded border"
                          />
                        )}
                      </div>

                      {/* Passport Photo */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Passport Photo
                        </label>
                        {existingFiles.passport_photo && !files.passport_photo && (
                          <div className="mb-2">
                            <img 
                              src={existingFiles.passport_photo} 
                              alt="Current Photo" 
                              className="w-32 h-32 object-cover rounded border"
                            />
                            <p className="text-xs text-gray-500 mt-1">Current file</p>
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFileChange('passport_photo', e.target.files[0])}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        {previewUrls.passport_photo && (
                          <img 
                            src={previewUrls.passport_photo} 
                            alt="Preview" 
                            className="mt-2 w-32 h-32 object-cover rounded border"
                          />
                        )}
                      </div>

                      {/* Resume */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Resume
                        </label>
                        {existingFiles.resume && !files.resume && (
                          <div className="mb-2">
                            <a 
                              href={existingFiles.resume} 
                              target="_blank" 
                              rel="noreferrer"
                              className="text-blue-600 hover:underline text-sm"
                            >
                              View current resume
                            </a>
                          </div>
                        )}
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={(e) => handleFileChange('resume', e.target.files[0])}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      {/* Education Certificate */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Education Certificate
                        </label>
                        {existingFiles.education_certificate && !files.education_certificate && (
                          <div className="mb-2">
                            <a 
                              href={existingFiles.education_certificate} 
                              target="_blank" 
                              rel="noreferrer"
                              className="text-blue-600 hover:underline text-sm"
                            >
                              View current certificate
                            </a>
                          </div>
                        )}
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                          onChange={(e) => handleFileChange('education_certificate', e.target.files[0])}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-between">
                <button
                  type="button"
                  onClick={() => navigate('/employDetails')}
                  className="flex items-center gap-2 px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <X className="w-4 h-4" />
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2 bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
