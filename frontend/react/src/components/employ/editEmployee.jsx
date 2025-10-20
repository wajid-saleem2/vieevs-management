import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import API from '../../api.config';
import { ArrowLeft, Save, X, User2Icon, Contact, Banknote, ClipboardCheck, FileUp, CheckCircle } from 'lucide-react';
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
    { id: 'personal', label: 'Personal Information', Icon: User2Icon },
    { id: 'contact', label: 'Contact Information', Icon: Contact },
    { id: 'bank', label: 'Banking Details', Icon: Banknote },
    { id: 'professional', label: 'Employment Details', Icon: ClipboardCheck },
    { id: 'documents', label: 'Documents Upload', Icon: FileUp },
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
            <div className="bg-white rounded-2xl shadow overflow-hidden">
              {/* Tabs */}
              <div className="border-b border-gray-200">
                <div className="flex overflow-x-auto px-4">
                  {tabs.map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setCurrentTab(id)}
                      className={`relative inline-flex items-center gap-8 px-5 py-4 text-sm whitespace-nowrap transition-colors
                        ${currentTab === id ? 'text-black font-semibold' : 'text-black'}`}
                    >
                      {Icon ? <Icon className="w-4 h-4" /> : null}
                      <span>{label}</span>
                      {currentTab === id && (
                        <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-blue-500 rounded"></span>
                      )}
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
                    {/* Avatar / Passport Photo */}
                    <div className="flex items-start gap-4 mb-2">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Passport Size Photo</label>
                        <label className="flex items-center justify-center w-24 h-24 rounded-xl border border-dashed border-blue-300 bg-white hover:border-blue-500 cursor-pointer overflow-hidden">
                          {previewUrls.passport_photo || existingFiles.passport_photo ? (
                            <img
                              src={previewUrls.passport_photo || existingFiles.passport_photo}
                              alt="Passport"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <FileUp className="w-6 h-6 text-blue-600" />
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleFileChange('passport_photo', e.target.files[0])}
                            className="hidden"
                          />
                        </label>
                        {(files.passport_photo || existingFiles.passport_photo) && (
                          <p className="mt-2 text-xs text-gray-600">{files.passport_photo ? files.passport_photo.name : 'Existing photo'}</p>
                        )}
                      </div>
                    </div>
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
                  <div className="space-y-6">
                    <h2 className="text-xl font-semibold text-gray-800">Documents Upload</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {[
                        {key:'resume', label:'Upload Resume (CV)', accept:'.pdf,.doc,.docx'},
                        {key:'education_certificate', label:'Upload Education Certificate', accept:'.pdf,.doc,.docx,.jpg,.jpeg,.png'},
                        {key:'cnic_front', label:'Upload CNIC Front', accept:'image/*'},
                        {key:'cnic_back', label:'Upload CNIC Back', accept:'image/*'},
                      ].map((cfg) => {
                        const selected = files[cfg.key];
                        const existing = existingFiles[cfg.key];
                        const statusText = selected ? selected.name : (existing ? 'Existing file' : 'No file selected');
                        const isUploaded = !!selected || !!existing;
                        return (
                          <div key={cfg.key}>
                            <p className="text-sm font-medium text-gray-700 mb-2">{cfg.label}</p>
                            <label className="block w-full rounded-xl border border-dashed border-blue-300 p-6 text-center hover:border-blue-500 transition cursor-pointer">
                              <div className="mx-auto mb-2 w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center">
                                <FileUp className="w-5 h-5" />
                              </div>
                              <p className="text-gray-600 text-sm">
                                Drag & Drop or <span className="text-blue-600 underline">choose file</span> to upload
                              </p>
                              <p className="text-xs text-gray-400 mt-1">Supported formats: {cfg.accept.replaceAll('image/*', 'jpeg, png')}</p>
                              <input
                                type="file"
                                accept={cfg.accept}
                                onChange={(e) => {
                                  const file = e.target.files && e.target.files[0];
                                  if (!file) return;
                                  handleFileChange(cfg.key, file);
                                }}
                                className="hidden"
                              />
                            </label>
                            <div className="mt-2 flex items-center gap-2 text-sm">
                              {isUploaded ? (
                                <>
                                  <CheckCircle className="w-4 h-4 text-green-500" />
                                  <span className="text-gray-700">{statusText}</span>
                                </>
                              ) : (
                                <span className="text-gray-400">{statusText}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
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
                  <X className="w-4 h-4 text-bold" />
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2 bg-[#0077FF] text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all disabled:opacity-50"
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
