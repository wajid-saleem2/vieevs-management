import { useEffect, useState } from "react";
import API from "../../api.config";

const ViewProfile = () => {
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const user = API.getCurrentUser();
        if (!user || !user.id) throw new Error("User not found. Please login again.");

        const employees = await API.getEmployees();
        const currentEmployee = employees.find((emp) => emp.user === user.id);

        if (!currentEmployee) throw new Error("Employee profile not found.");

        setEmployee(currentEmployee);
      } catch (err) {
        setError(err.message || "Failed to load profile.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-lg text-gray-600">
        Loading profile...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-600 text-lg">
        {error}
      </div>
    );
  }

  if (!employee) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 py-10">
      <div className="max-w-4xl mx-auto bg-white shadow-lg rounded-2xl p-8">
        <h1 className="text-3xl font-bold text-center text-gray-800 mb-8">
          Employee Profile
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Personal Info */}
          <div>
            <h2 className="text-lg font-semibold text-blue-600 mb-3">
              Personal Information
            </h2>
            <p><strong>Full Name:</strong> {employee.full_name}</p>
            <p><strong>Father's Name:</strong> {employee.father_name}</p>
            {employee.mother_name && <p><strong>Mother's Name:</strong> {employee.mother_name}</p>}
            <p><strong>CNIC Number:</strong> {employee.cnic_number}</p>
            {employee.date_of_birth && <p><strong>Date of Birth:</strong> {employee.date_of_birth}</p>}
            {employee.gender && <p><strong>Gender:</strong> {employee.gender}</p>}
          </div>

          {/* Contact Info */}
          <div>
            <h2 className="text-lg font-semibold text-blue-600 mb-3">
              Contact Details
            </h2>
            <p><strong>Address (Permanent):</strong> {employee.address}</p>
            <p><strong>Address (Present):</strong> {employee.present_address}</p>
            <p><strong>Phone Number:</strong> {employee.phone_number}</p>
            <p><strong>Emergency Contact:</strong> {employee.emergency_contact}</p>
            <p><strong>Email:</strong> {employee.personal_email}</p>
          </div>

          {/* Bank Info */}
          <div>
            <h2 className="text-lg font-semibold text-blue-600 mb-3">
              Bank Information
            </h2>
            <p><strong>Bank Name:</strong> {employee.bank_name}</p>
            <p><strong>Branch Name:</strong> {employee.branch_name}</p>
            <p><strong>Branch Code:</strong> {employee.branch_code}</p>
            <p><strong>Account Number:</strong> {employee.account_number}</p>
            <p><strong>IBAN:</strong> {employee.iban}</p>
          </div>

          {/* Employment Info */}
          <div>
            <h2 className="text-lg font-semibold text-blue-600 mb-3">
              Employment Details
            </h2>
            <p><strong>Department:</strong> {employee.department}</p>
            <p><strong>Designation:</strong> {employee.designation}</p>
            <p><strong>Joining Date:</strong> {employee.joining_date}</p>
          </div>
        </div>

        {/* Documents */}
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-blue-600 mb-3">Documents</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {employee.cnic_front && (
              <div>
                <p className="font-medium text-sm mb-1">CNIC Front</p>
                <img src={employee.cnic_front} alt="CNIC Front" className="rounded shadow-md" />
              </div>
            )}
            {employee.cnic_back && (
              <div>
                <p className="font-medium text-sm mb-1">CNIC Back</p>
                <img src={employee.cnic_back} alt="CNIC Back" className="rounded shadow-md" />
              </div>
            )}
            {employee.passport_photo && (
              <div>
                <p className="font-medium text-sm mb-1">Passport Photo</p>
                <img src={employee.passport_photo} alt="Passport" className="rounded shadow-md" />
              </div>
            )}
            {employee.resume && (
              <div>
                <p className="font-medium text-sm mb-1">Resume</p>
                <a href={employee.resume} target="_blank" rel="noreferrer" className="text-blue-500 underline">
                  View Resume
                </a>
              </div>
            )}
            {employee.education_certificate && (
              <div>
                <p className="font-medium text-sm mb-1">Education Certificate</p>
                <a href={employee.education_certificate} target="_blank" rel="noreferrer" className="text-blue-500 underline">
                  View Certificate
                </a>
              </div>
            )}
            {employee.contract_paper && (
              <div>
                <p className="font-medium text-sm mb-1">Contract Paper</p>
                <a href={employee.contract_paper} target="_blank" rel="noreferrer" className="text-blue-500 underline">
                  View Contract
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewProfile;
