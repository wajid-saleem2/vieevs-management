import { useEffect, useState } from 'react';
import API from '../../api.config';
import { DollarSign, Calendar, TrendingUp, Briefcase, Eye } from 'lucide-react';
import Swal from 'sweetalert2';
import SalaryDetailsModal from './SalaryDetailsModal';

export default function Salary() {
  const [user, setUser] = useState(null);
  const [salaries, setSalaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedSalary, setSelectedSalary] = useState(null);

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);
    fetchSalaries();
  }, []);

  const fetchSalaries = async () => {
    setLoading(true);
    try {
      const data = await API.getSalaries();
      setSalaries(data);
    } catch (error) {
      console.error('Failed to fetch salaries:', error);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: 'Failed to load salary data',
        showConfirmButton: false,
        timer: 2000,
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your salary information...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
          <div className="p-3 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg">
            <DollarSign className="w-8 h-8 text-white" />
          </div>
          My Salary
        </h1>
        <p className="text-gray-600 mt-2">View your salary history and details</p>
      </div>

      {/* Salary Cards */}
      {salaries.length === 0 ? (
        <div className="bg-white rounded-lg shadow-lg p-12 text-center">
          <DollarSign className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">No salary records found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {salaries.map((salary) => (
            <div key={salary.id} className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
              {/* Card Header */}
              <div className="bg-gradient-to-r from-blue-500 to-purple-600 px-6 py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      <Calendar className="w-5 h-5" />
                      {salary.salary_month}
                    </h2>
                    <p className="text-blue-100 text-sm mt-1">{salary.pay_period_display}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-blue-100 text-sm">Net Payroll</p>
                    <p className="text-3xl font-bold text-white">
                      PKR {parseFloat(salary.net_payroll || 0).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="bg-blue-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Basic Salary</p>
                    <p className="text-lg font-bold text-gray-900">
                      PKR {parseFloat(salary.basic_salary || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Working Days</p>
                    <p className="text-lg font-bold text-green-700">
                      {salary.actual_working_days} / {salary.total_working_days}
                    </p>
                  </div>
                  <div className="bg-purple-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Gross Salary</p>
                    <p className="text-lg font-bold text-purple-700">
                      PKR {parseFloat(salary.gross_salary || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-orange-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Deductions</p>
                    <p className="text-lg font-bold text-red-700">
                      PKR {parseFloat(salary.total_deductions || 0).toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Attendance Summary */}
                <div className="bg-gray-50 rounded-lg p-4 mb-4">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Briefcase className="w-4 h-4" />
                    Attendance Summary
                  </h3>
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-3 text-center">
                    <div>
                      <p className="text-xs text-gray-600">Present</p>
                      <p className="text-lg font-bold text-green-600">{salary.present_days}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Absent</p>
                      <p className="text-lg font-bold text-red-600">{salary.absent_days}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Leaves</p>
                      <p className="text-lg font-bold text-orange-600">{salary.leave_days}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Late</p>
                      <p className="text-lg font-bold text-yellow-600">{salary.late_count}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Arrears</p>
                      <p className="text-lg font-bold text-green-600">
                        {parseFloat(salary.total_arrears || 0).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Status</p>
                      {salary.is_paid ? (
                        <span className="inline-block px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                          Paid
                        </span>
                      ) : (
                        <span className="inline-block px-2 py-1 text-xs font-medium rounded-full bg-orange-100 text-orange-800">
                          Unpaid
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* View Details Button */}
                <button
                  onClick={() => {
                    setSelectedSalary(salary);
                    setShowDetailsModal(true);
                  }}
                  className="w-full px-4 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all flex items-center justify-center gap-2 font-medium"
                >
                  <Eye className="w-5 h-5" />
                  View Detailed Breakdown
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Details Modal */}
      <SalaryDetailsModal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        salary={selectedSalary}
      />
    </div>
  );
}
