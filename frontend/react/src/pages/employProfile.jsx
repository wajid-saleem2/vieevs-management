import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../api.config";

import { ArrowLeft, Mail, Phone, MapPin, Building2, Calendar, User, CreditCard, Eye, Download, Briefcase, FileText, GraduationCap } from "lucide-react";

const ViewProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState("personal");

  useEffect(() => {
    const userData = API.getCurrentUser();
    setCurrentUser(userData);
    fetchProfile();
  }, [id]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      
      // If id is provided, fetch specific employee, otherwise fetch current user's profile
      if (id) {
        const employeeData = await API.getEmployee(id);
        setEmployee(employeeData);
      } else {
        const user = API.getCurrentUser();
        if (!user || !user.id) throw new Error("User not found. Please login again.");

        const employeesData = await API.getEmployees({ page_size: 1000 });
        const employees = employeesData.results || employeesData;
        const currentEmployee = employees.find((emp) => emp.user === user.id);

        if (!currentEmployee) throw new Error("Employee profile not found.");

        setEmployee(currentEmployee);
      }
    } catch (err) {
      setError(err.message || "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  };



  // Always render; show an overlay on the profile card while loading

  if (error) {
    const isHROrAdmin = currentUser?.role === 'HR' || currentUser?.is_superuser;
    
    return (

          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <p className="text-red-600 text-lg mb-4">{error}</p>
              {isHROrAdmin ? (
                <button
                  onClick={() => navigate('/employDetails')}
                  className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all tranquat"
                >
                  Back to Employees
                </button>
              ) : (
                <button
                  onClick={() => navigate('/dashboard')}
                  className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  Back to Dashboard
                </button>
              )}
            </div>

      </div>
    );
  }

  if (!employee) return null;

  // Check if user is HR or Admin (to show back button)
  const isHROrAdmin = currentUser?.role === 'HR' || currentUser?.is_superuser;
  const isViewingOwnProfile = !id; // If no ID in URL, viewing own profile

  return (
    <div className="min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4">
          {/* Header */}
          <div className="mb-6">
            {/* Show back button only for HR/Admin viewing employee profiles */}
            {isHROrAdmin && !isViewingOwnProfile && (
              <button
                onClick={() => navigate('/employDetails')}
                className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Employees
              </button>
            )}
            <h1 className="text-3xl font-bold text-gray-800">
              {isViewingOwnProfile ? 'My Profile' : 'Employee Profile'}
            </h1>
          </div>

          <div className="bg-white rounded-2xl shadow overflow-hidden relative">
            {loading && (
              <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-10 flex items-center justify-center">
                <div className="flex items-center gap-3 bg-white px-6 py-3 rounded-lg shadow">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                  <span className="text-gray-700 text-sm">Loading profile...</span>
                </div>
              </div>
            )}
            {/* Profile Header */}
            <div className="p-8 border-b">
              <div className="flex items-start gap-6">
                {employee.passport_photo ? (
                  <img 
                    src={employee.passport_photo} 
                    alt={employee.full_name}
                    className="w-24 h-24 rounded-lg object-cover"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-lg bg-gray-200 flex items-center justify-center">
                    <User className="w-12 h-12 text-gray-400" />
                  </div>
                )}
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-gray-900">{employee.full_name || 'Not Provided'}</h2>
                  <div className="flex items-center gap-2 text-gray-600 mt-2">
                    <Briefcase className="w-4 h-4" />
                    <p className="text-sm">{employee.designation || 'Not Assigned'}</p>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600 mt-1">
                    <Mail className="w-4 h-4" />
                    <p className="text-sm">{employee.personal_email || 'No email provided'}</p>
                  </div>
                  <div className="mt-2">
                  <span className="text-sm text-gray-500">Employee ID: </span>
                    <span className="text-sm font-semibold text-gray-900">{employee.employee_code || 'N/A'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabs Navigation */}
            <div className="border-b border-gray-200">
            <div className="flex overflow-auto text-sm">
                <TabButton 
                  icon={<User className="w-4 h-4" />}
                  label="Personal Information" 
                  active={activeTab === "personal"} 
                  onClick={() => setActiveTab("personal")} 
                />
                <TabButton 
                  icon={<Phone className="w-4 h-4" />}
                  label="Contact Information" 
                  active={activeTab === "contact"} 
                  onClick={() => setActiveTab("contact")} 
                />
                <TabButton 
                  icon={<Building2 className="w-4 h-4" />}
                  label="Banking Details" 
                  active={activeTab === "banking"} 
                  onClick={() => setActiveTab("banking")} 
                />
                <TabButton 
                  icon={<Briefcase className="w-4 h-4" />}
                  label="Employment Details" 
                  active={activeTab === "employment"} 
                  onClick={() => setActiveTab("employment")} 
                />
                <TabButton 
                icon={<GraduationCap className="w-4 h-4" />}
                label="Education Documents"
                active={activeTab === "education"}
                onClick={() => setActiveTab("education")}
              />
              <TabButton 
                  icon={<FileText className="w-4 h-4" />}
                  label="Documents Upload" 
                  active={activeTab === "documents"} 
                  onClick={() => setActiveTab("documents")} 
                />
              </div>
            </div>

            {/* Tab Content */}
            <div className="p-6">
              {activeTab === "personal" && (
              <div className="max-w-5xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                    <input
                      type="text"
                      value={employee.full_name || ''}
                      readOnly
                      disabled
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Father's Name</label>
                    <input
                      type="text"
                      value={employee.father_name || ''}
                      readOnly
                      disabled
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Mother's Name</label>
                    <input
                      type="text"
                      value={employee.mother_name || ''}
                      readOnly
                      disabled
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">CNIC Number</label>
                    <input
                      type="text"
                      value={employee.cnic_number || ''}
                      readOnly
                      disabled
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth</label>
                    <input
                      type="date"
                      value={employee.date_of_birth || ''}
                      readOnly
                      disabled
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Gender</label>
                    <select
                      value={employee.gender || ''}
                      disabled
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      onChange={() => { }}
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

              {activeTab === "contact" && (
              <div className="max-w-5xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                    <input
                      type="tel"
                      value={employee.phone_number || ''}
                      readOnly
                      disabled
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Emergency Contact</label>
                    <input
                      type="tel"
                      value={employee.emergency_contact || ''}
                      readOnly
                      disabled
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                    <input
                      type="email"
                      value={employee.personal_email || ''}
                      readOnly
                      disabled
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Permanent Address</label>
                    <textarea
                      value={employee.address || ''}
                      readOnly
                      disabled
                      rows={2}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Present Address</label>
                    <textarea
                      value={employee.present_address || ''}
                      readOnly
                      disabled
                      rows={2}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  </div>
                </div>
              )}

              {activeTab === "banking" && (
              <div className="max-w-5xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Bank Name</label>
                    <input type="text" value={employee.bank_name || ''} readOnly disabled className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Branch Name</label>
                    <input type="text" value={employee.branch_name || ''} readOnly disabled className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Branch Code</label>
                    <input type="text" value={employee.branch_code || ''} readOnly disabled className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Account Number</label>
                    <input type="text" value={employee.account_number || ''} readOnly disabled className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">IBAN</label>
                    <input type="text" value={employee.iban || ''} readOnly disabled className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  </div>
                </div>
              )}

              {activeTab === "employment" && (
              <div className="max-w-5xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Department</label>
                    <input type="text" value={employee.department || ''} readOnly disabled className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Designation</label>
                    <input type="text" value={employee.designation || ''} readOnly disabled className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Joining Date</label>
                    <input type="date" value={employee.joining_date || ''} readOnly disabled className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Employee ID</label>
                    <input type="text" value={employee.employee_code || ''} readOnly disabled className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div className="md:col-span-2">
                      <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
                        employee.is_profile_completed 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {employee.is_profile_completed ? '✓ Profile Complete' : '⚠ Profile Incomplete'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

            {activeTab === "education" && (
              <div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-5xl">
                  {employee.education_certificate && (
                    <DocumentRow
                      title="Education Certificate.pdf"
                      url={employee.education_certificate}
                    />
                  )}
                </div>
                {!employee.education_certificate && (
                  <p className="text-gray-500 text-center py-8">No educational documents uploaded yet</p>
                )}
              </div>
            )}

              {activeTab === "documents" && (
                <div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-5xl">
                    {employee.resume && (
                      <DocumentRow 
                        title="Resume.pdf" 
                        url={employee.resume}
                      />
                    )}
                    {employee.contract_paper && (
                      <DocumentRow 
                        title="Appointment Letter.pdf" 
                        url={employee.contract_paper}
                      />
                  )}
                    {employee.cnic_front && (
                      <DocumentRow 
                        title="CNIC Front.pdf" 
                        url={employee.cnic_front}
                      />
                    )}
                    {employee.cnic_back && (
                      <DocumentRow 
                        title="CNIC Back.pdf" 
                        url={employee.cnic_back}
                      />
                    )}
                  </div>
                {!employee.resume && !employee.contract_paper &&
                   !employee.cnic_front && !employee.cnic_back && (
                    <p className="text-gray-500 text-center py-8">No documents uploaded yet</p>
                  )}
                </div>
              )}
            </div>
          </div>

      </div>
    </div>
  );
};

// Helper Components
function TabButton({ icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`relative inline-flex items-center gap-2 px-5 py-4 text-sm whitespace-nowrap transition-colors ${
        active ? 'text-black font-semibold' : 'text-black'
      }`}
    >
      {icon}
      <span>{label}</span>
      {active && (
        <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-blue-500 rounded"></span>
      )}
    </button>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="py-3">
      <span className="text-sm font-medium text-gray-700 block mb-1">
        {label}
      </span>
      <span className="text-sm text-gray-900">
        {value || 'Not Provided'}
      </span>
    </div>
  );
}

function DocumentRow({ title, url }) {
  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = url;
    link.download = title;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
      <span className="text-sm text-gray-900">{title}</span>
      <div className="flex items-center gap-3">
        <button 
          onClick={() => window.open(url, '_blank')}
          className="text-gray-600 hover:text-blue-600 transition-colors"
          title="View"
        >
          <Eye className="w-5 h-5" />
        </button>
        <button 
          onClick={handleDownload}
          className="text-gray-600 hover:text-blue-600 transition-colors"
          title="Download"
        >
          <Download className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

export default ViewProfile;
