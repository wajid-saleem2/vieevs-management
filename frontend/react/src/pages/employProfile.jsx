import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../api.config";
import Sidebar from "../components/sideBar/sideBar";
import NavBar from "../components/navbar/navBar";
import { ArrowLeft, Mail, Phone, MapPin, Building2, Calendar, User, CreditCard } from "lucide-react";

const ViewProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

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

        const employees = await API.getEmployees();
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

  const handleLogout = async () => {
    try {
      await API.logout();
      navigate('/');
    } catch (error) {
      API.clearTokens();
      navigate('/');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex bg-gray-100">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
        <main className="flex-1 flex flex-col">
          <NavBar
            onMenuToggle={() => setCollapsed((v) => !v)}
            collapsed={collapsed}
            user={currentUser}
            onLogout={handleLogout}
          />
          <div className="flex-1 flex items-center justify-center">
            <p className="text-lg text-gray-600">Loading profile...</p>
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    const isHROrAdmin = currentUser?.role === 'HR' || currentUser?.is_superuser;
    
    return (
      <div className="min-h-screen flex bg-gray-100">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
        <main className="flex-1 flex flex-col">
          <NavBar
            onMenuToggle={() => setCollapsed((v) => !v)}
            collapsed={collapsed}
            user={currentUser}
            onLogout={handleLogout}
          />
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <p className="text-red-600 text-lg mb-4">{error}</p>
              {isHROrAdmin ? (
                <button
                  onClick={() => navigate('/employDetails')}
                  className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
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
        </main>
      </div>
    );
  }

  if (!employee) return null;

  // Check if user is HR or Admin (to show back button)
  const isHROrAdmin = currentUser?.role === 'HR' || currentUser?.is_superuser;
  const isViewingOwnProfile = !id; // If no ID in URL, viewing own profile

  return (
    <div className="min-h-screen flex bg-gray-100">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <main className="flex-1 flex flex-col">
        <NavBar
          onMenuToggle={() => setCollapsed((v) => !v)}
          collapsed={collapsed}
          user={currentUser}
          onLogout={handleLogout}
        />
        
        <div className="p-8">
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

          <div className="bg-white shadow-lg rounded-2xl overflow-hidden">
            {/* Profile Header */}
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-6 text-white">
              <div className="flex items-center gap-6">
                {employee.passport_photo ? (
                  <img 
                    src={employee.passport_photo} 
                    alt={employee.full_name}
                    className="w-24 h-24 rounded-full border-4 border-white object-cover"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full border-4 border-white bg-white/20 flex items-center justify-center">
                    <User className="w-12 h-12" />
                  </div>
                )}
                <div>
                  <h2 className="text-2xl font-bold">{employee.full_name || 'Not Provided'}</h2>
                  <p className="text-blue-100">{employee.designation || 'Not Assigned'}</p>
                  <p className="text-sm text-blue-100 mt-1">Employee Code: {employee.employee_code || 'N/A'}</p>
                </div>
              </div>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Personal Information */}
                <div className="bg-gray-50 p-5 rounded-lg">
                  <h3 className="text-lg font-semibold text-blue-600 mb-4 flex items-center gap-2">
                    <User className="w-5 h-5" />
                    Personal Information
                  </h3>
                  <div className="space-y-3">
                    <InfoRow label="Full Name" value={employee.full_name} />
                    <InfoRow label="Father's Name" value={employee.father_name} />
                    {employee.mother_name && <InfoRow label="Mother's Name" value={employee.mother_name} />}
                    <InfoRow label="CNIC Number" value={employee.cnic_number} icon={<CreditCard className="w-4 h-4" />} />
                    {employee.date_of_birth && (
                      <InfoRow 
                        label="Date of Birth" 
                        value={new Date(employee.date_of_birth).toLocaleDateString()}
                        icon={<Calendar className="w-4 h-4" />}
                      />
                    )}
                    {employee.gender && <InfoRow label="Gender" value={employee.gender} />}
                  </div>
                </div>

                {/* Contact Information */}
                <div className="bg-gray-50 p-5 rounded-lg">
                  <h3 className="text-lg font-semibold text-blue-600 mb-4 flex items-center gap-2">
                    <Phone className="w-5 h-5" />
                    Contact Details
                  </h3>
                  <div className="space-y-3">
                    <InfoRow 
                      label="Phone Number" 
                      value={employee.phone_number} 
                      icon={<Phone className="w-4 h-4" />}
                    />
                    <InfoRow 
                      label="Emergency Contact" 
                      value={employee.emergency_contact} 
                      icon={<Phone className="w-4 h-4" />}
                    />
                    <InfoRow 
                      label="Email" 
                      value={employee.personal_email} 
                      icon={<Mail className="w-4 h-4" />}
                    />
                    <InfoRow 
                      label="Permanent Address" 
                      value={employee.address} 
                      icon={<MapPin className="w-4 h-4" />}
                    />
                    <InfoRow 
                      label="Present Address" 
                      value={employee.present_address} 
                      icon={<MapPin className="w-4 h-4" />}
                    />
                  </div>
                </div>

                {/* Bank Information */}
                <div className="bg-gray-50 p-5 rounded-lg">
                  <h3 className="text-lg font-semibold text-blue-600 mb-4 flex items-center gap-2">
                    <Building2 className="w-5 h-5" />
                    Bank Information
                  </h3>
                  <div className="space-y-3">
                    <InfoRow label="Bank Name" value={employee.bank_name} />
                    <InfoRow label="Branch Name" value={employee.branch_name} />
                    <InfoRow label="Branch Code" value={employee.branch_code} />
                    <InfoRow label="Account Number" value={employee.account_number} />
                    <InfoRow label="IBAN" value={employee.iban} />
                  </div>
                </div>

                {/* Employment Details */}
                <div className="bg-gray-50 p-5 rounded-lg">
                  <h3 className="text-lg font-semibold text-blue-600 mb-4 flex items-center gap-2">
                    <Building2 className="w-5 h-5" />
                    Employment Details
                  </h3>
                  <div className="space-y-3">
                    <InfoRow label="Department" value={employee.department} />
                    <InfoRow label="Designation" value={employee.designation} />
                    <InfoRow 
                      label="Joining Date" 
                      value={employee.joining_date ? new Date(employee.joining_date).toLocaleDateString() : null}
                      icon={<Calendar className="w-4 h-4" />}
                    />
                    <InfoRow label="Employee Code" value={employee.employee_code} />
                    <div className="pt-2">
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
              </div>

              {/* Documents Section */}
              <div className="mt-6">
                <h3 className="text-lg font-semibold text-blue-600 mb-4">Documents</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {employee.cnic_front && (
                    <DocumentCard 
                      title="CNIC Front" 
                      url={employee.cnic_front} 
                      type="image"
                    />
                  )}
                  {employee.cnic_back && (
                    <DocumentCard 
                      title="CNIC Back" 
                      url={employee.cnic_back} 
                      type="image"
                    />
                  )}
                  {employee.passport_photo && (
                    <DocumentCard 
                      title="Passport Photo" 
                      url={employee.passport_photo} 
                      type="image"
                    />
                  )}
                  {employee.resume && (
                    <DocumentCard 
                      title="Resume" 
                      url={employee.resume} 
                      type="document"
                    />
                  )}
                  {employee.education_certificate && (
                    <DocumentCard 
                      title="Education Certificate" 
                      url={employee.education_certificate} 
                      type="document"
                    />
                  )}
                  {employee.contract_paper && (
                    <DocumentCard 
                      title="Contract Paper" 
                      url={employee.contract_paper} 
                      type="document"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

// Helper Components
function InfoRow({ label, value, icon }) {
  return (
    <div className="flex justify-between items-start">
      <span className="text-sm font-medium text-gray-600 flex items-center gap-2">
        {icon}
        {label}:
      </span>
      <span className="text-sm text-gray-900 text-right max-w-xs">
        {value || 'Not Provided'}
      </span>
    </div>
  );
}

function DocumentCard({ title, url, type }) {
  return (
    <div className="border border-gray-200 rounded-lg p-3 hover:shadow-md transition-shadow">
      <p className="font-medium text-sm text-gray-700 mb-2">{title}</p>
      {type === 'image' ? (
        <a href={url} target="_blank" rel="noreferrer">
          <img 
            src={url} 
            alt={title} 
            className="w-full h-32 object-cover rounded cursor-pointer hover:opacity-75"
          />
        </a>
      ) : (
        <a 
          href={url} 
          target="_blank" 
          rel="noreferrer" 
          className="block text-blue-600 hover:text-blue-700 text-sm underline"
        >
          View Document →
        </a>
      )}
    </div>
  );
}

export default ViewProfile;
