import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import SalaryPaymentModal from './SalaryPaymentModal';
import API from '../../api.config';
import { 
  DollarSign, 
  Calculator, 
  Calendar,
  Users,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Eye,
  RefreshCw,
  Download,
  Filter,
  CreditCard
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function SalaryManagement() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const [salaries, setSalaries] = useState([]);
  const [breakdown, setBreakdown] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterMonth, setFilterMonth] = useState('current');
  const [customMonthStart, setCustomMonthStart] = useState('');
  const [customMonthEnd, setCustomMonthEnd] = useState('');
  const [filterPaid, setFilterPaid] = useState('all');
  const [showCalculateModal, setShowCalculateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedSalary, setSelectedSalary] = useState(null);

  const isHROrAdmin = user?.role === 'HR' || user?.role === 'ADMIN' || user?.is_superuser;

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [salariesData, breakdownData] = await Promise.all([
        API.getSalaryCalculations(),
        isHROrAdmin ? API.getSalaryBreakdown() : Promise.resolve(null)
      ]);
      
      setSalaries(salariesData);
      if (breakdownData) {
        setBreakdown(breakdownData);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to load salary data',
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

  const handleCalculateAll = async () => {
    const result = await Swal.fire({
      title: 'Calculate Salaries',
      html: `
        <div class="text-left space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Month Start (21st)</label>
            <input type="date" id="month-start" class="w-full px-3 py-2 border border-gray-300 rounded-md">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Month End (20th)</label>
            <input type="date" id="month-end" class="w-full px-3 py-2 border border-gray-300 rounded-md">
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Calculate',
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      preConfirm: () => {
        const monthStart = document.getElementById('month-start').value;
        const monthEnd = document.getElementById('month-end').value;
        
        if (!monthStart || !monthEnd) {
          Swal.showValidationMessage('Please select both dates');
          return false;
        }
        
        return { month_start: monthStart, month_end: monthEnd };
      }
    });

    if (result.isConfirmed) {
      try {
        const response = await API.calculateAllSalaries(result.value);
        await fetchData();
        
        // Build detailed message
        let messageHtml = `
          <div class="text-left space-y-2">
            <p><strong>✅ Created:</strong> ${response.created} new salary records</p>
            <p><strong>🔄 Updated:</strong> ${response.updated} existing records</p>
            ${response.skipped ? `<p><strong>⏭️ Skipped:</strong> ${response.skipped} (no salary configured)</p>` : ''}
            <p><strong>📊 Total Processed:</strong> ${response.total}</p>
        `;
        
        if (response.errors && response.errors.length > 0) {
          messageHtml += `
            <div class="mt-4 p-3 bg-red-50 border border-red-200 rounded">
              <p class="font-bold text-red-800 mb-2">❌ Errors (${response.errors.length}):</p>
              <ul class="list-disc list-inside text-sm text-red-700 space-y-1">
          `;
          response.errors.forEach(err => {
            messageHtml += `<li><strong>${err.employee}:</strong> ${err.error}</li>`;
          });
          messageHtml += `</ul></div>`;
        }
        
        messageHtml += `</div>`;
        
        Swal.fire({
          icon: response.errors && response.errors.length > 0 ? 'warning' : 'success',
          title: response.errors && response.errors.length > 0 ? 'Completed with Errors' : 'Success!',
          html: messageHtml,
          width: '600px'
        });
      } catch (error) {
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: error.message || 'Failed to calculate salaries',
        });
      }
    }
  };

  const handleRecalculate = async (id) => {
    const result = await Swal.fire({
      title: 'Recalculate Salary?',
      text: 'This will recalculate the salary based on current attendance data',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, recalculate',
    });

    if (result.isConfirmed) {
      try {
        await API.recalculateSalary(id);
        await fetchData();
        
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Salary recalculated successfully!',
          showConfirmButton: false,
          timer: 2000,
          timerProgressBar: true,
        });
      } catch (error) {
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: error.message || 'Failed to recalculate salary',
        });
      }
    }
  };

  const handleViewDetails = async (salary) => {
    setSelectedSalary(salary);
    setShowDetailsModal(true);
  };

  const handleMakePayment = (salary) => {
    setSelectedSalary(salary);
    setShowPaymentModal(true);
  };

  const handlePaymentSuccess = () => {
    fetchData(); // Refresh data after payment
  };

  // Filter salaries
  const filteredSalaries = salaries.filter(salary => {
    if (filterPaid !== 'all') {
      const isPaid = filterPaid === 'paid';
      if (salary.is_paid !== isPaid) return false;
    }
    return true;
  });

  if (loading) {
    return (
      <div className="flex h-screen bg-gray-100">
        <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
        <div className="flex-1 flex flex-col overflow-visible">
          <NavBar 
          onMenuToggle={() => setCollapsed(v => !v)}
          collapsed={collapsed}
          user={user}
          />
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading salary data...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
      
      <div className="flex-1 flex flex-col overflow-visible">
        <NavBar 
                    onMenuToggle={() => setCollapsed(v => !v)}
                    collapsed={collapsed} 
        user={user} handleLogout={handleLogout} />
        
        <main className="flex-1 overflow-y-auto bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
                  <DollarSign className="w-8 h-8 text-green-600" />
                  Salary Management
                </h1>
                <p className="text-gray-600 mt-1">
                  {isHROrAdmin ? 'Manage employee salaries and payments' : 'View your salary information'}
                </p>
              </div>
              
              {isHROrAdmin && (
                <button
                  onClick={handleCalculateAll}
                  className="px-4 py-2 bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all flex items-center gap-2 shadow-lg"
                >
                  <Calculator className="w-5 h-5" />
                  Calculate All Salaries
                </button>
              )}
            </div>
          </div>

          {/* Statistics Cards - HR/Admin Only */}
          {isHROrAdmin && breakdown && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Employees</p>
                    <p className="text-2xl font-bold text-gray-800">{breakdown.total_employees}</p>
                  </div>
                  <Users className="w-12 h-12 text-blue-500 opacity-20" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Base Salary</p>
                    <p className="text-2xl font-bold text-gray-800">PKR {parseFloat(breakdown.total_base_salary).toLocaleString()}</p>
                  </div>
                  <DollarSign className="w-12 h-12 text-green-500 opacity-20" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Deductions</p>
                    <p className="text-2xl font-bold text-red-600">PKR {parseFloat(breakdown.total_deductions).toLocaleString()}</p>
                  </div>
                  <TrendingDown className="w-12 h-12 text-red-500 opacity-20" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Final Payable</p>
                    <p className="text-2xl font-bold text-green-600">PKR {parseFloat(breakdown.total_final_salary).toLocaleString()}</p>
                  </div>
                  <TrendingUp className="w-12 h-12 text-green-500 opacity-20" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Paid</p>
                    <p className="text-2xl font-bold text-green-600">{breakdown.paid_count}</p>
                  </div>
                  <CheckCircle2 className="w-12 h-12 text-green-500 opacity-20" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Unpaid</p>
                    <p className="text-2xl font-bold text-orange-600">{breakdown.unpaid_count}</p>
                  </div>
                  <XCircle className="w-12 h-12 text-orange-500 opacity-20" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Paid Amount</p>
                    <p className="text-2xl font-bold text-green-600">PKR {parseFloat(breakdown.total_paid_amount).toLocaleString()}</p>
                  </div>
                  <CheckCircle2 className="w-12 h-12 text-green-500 opacity-20" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Pending Amount</p>
                    <p className="text-2xl font-bold text-orange-600">PKR {parseFloat(breakdown.total_pending_amount).toLocaleString()}</p>
                  </div>
                  <AlertCircle className="w-12 h-12 text-orange-500 opacity-20" />
                </div>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="bg-white rounded-lg shadow p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Payment Status</label>
                <select
                  value={filterPaid}
                  onChange={(e) => setFilterPaid(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="paid">Paid</option>
                  <option value="unpaid">Unpaid</option>
                </select>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-200">
              <p className="text-sm text-gray-600">
                Showing <span className="font-semibold text-gray-800">{filteredSalaries.length}</span> of <span className="font-semibold text-gray-800">{salaries.length}</span> records
              </p>
            </div>
          </div>

          {/* Salary Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-br from-blue-500 to-purple-600">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Employee</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Month Period</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Working Days</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Present</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Absent</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Base Salary</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Deduction</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Final Salary</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Status</th>
                    <th className="px-6 py-3 text-center text-sm font-semibold text-white">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredSalaries.length === 0 ? (
                    <tr>
                      <td colSpan="10" className="px-6 py-12 text-center">
                        <DollarSign className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-500">No salary records found</p>
                      </td>
                    </tr>
                  ) : (
                    filteredSalaries.map((salary) => (
                      <tr key={salary.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div>
                            <p className="text-sm font-medium text-gray-800">
                              {salary.employee_name || salary.employee?.username}
                            </p>
                            {salary.employee_code && (
                              <p className="text-xs text-gray-500">Code: {salary.employee_code}</p>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-gray-600">{salary.month_display}</p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm font-medium text-gray-800">{salary.total_working_days}</p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-green-600 font-medium">{salary.present_days}</p>
                        </td>
                        <td className="px-6 py-4">
                          <div className="space-y-1">
                            <p className="text-sm text-red-600 font-medium">{salary.absent_days}</p>
                            {salary.late_converted_to_absent > 0 && (
                              <p className="text-xs text-orange-600">
                                +{salary.late_converted_to_absent} from lates
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm font-medium text-gray-800">
                            PKR {parseFloat(salary.base_salary).toLocaleString()}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-red-600 font-medium">
                            PKR {parseFloat(salary.deduction_amount).toLocaleString()}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-green-600 font-bold">
                            PKR {parseFloat(salary.final_salary).toLocaleString()}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          {salary.is_paid ? (
                            <span className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                              <CheckCircle2 className="w-4 h-4" />
                              Paid
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-full bg-orange-100 text-orange-800">
                              <AlertCircle className="w-4 h-4" />
                              Unpaid
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleViewDetails(salary)}
                              className="p-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {isHROrAdmin && !salary.is_paid && (
                              <>
                                <button
                                  onClick={() => handleRecalculate(salary.id)}
                                  className="p-2 bg-purple-500 text-white rounded hover:bg-purple-600 transition-colors"
                                  title="Recalculate"
                                >
                                  <RefreshCw className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleMakePayment(salary)}
                                  className="p-2 bg-green-500 text-white rounded hover:bg-green-600 transition-colors"
                                  title="Make Payment"
                                >
                                  <CreditCard className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      {/* Salary Details Modal */}
      {showDetailsModal && selectedSalary && (
        <div className="fixed inset-0 bg-gradient-to-br from-blue-500/50 to-purple-600/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Salary Details</h2>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              {/* Employee Info */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <h3 className="font-semibold text-blue-900 mb-2">Employee Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Name</p>
                    <p className="font-medium">{selectedSalary.employee_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Employee Code</p>
                    <p className="font-medium">{selectedSalary.employee_code || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Email</p>
                    <p className="font-medium">{selectedSalary.employee?.email}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Month Period</p>
                    <p className="font-medium">{selectedSalary.month_display}</p>
                  </div>
                </div>
              </div>

              {/* Attendance Summary */}
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-6">
                <h3 className="font-semibold text-purple-900 mb-3">Attendance Summary</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Total Working Days</p>
                    <p className="text-2xl font-bold text-gray-800">{selectedSalary.total_working_days}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Present Days</p>
                    <p className="text-2xl font-bold text-green-600">{selectedSalary.present_days}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Absent Days</p>
                    <p className="text-2xl font-bold text-red-600">{selectedSalary.absent_days}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Half Days</p>
                    <p className="text-2xl font-bold text-orange-600">{selectedSalary.half_days}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Leave Days</p>
                    <p className="text-2xl font-bold text-blue-600">{selectedSalary.leave_days}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Late Count</p>
                    <p className="text-2xl font-bold text-yellow-600">{selectedSalary.late_count}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Lates → Absents</p>
                    <p className="text-2xl font-bold text-orange-600">{selectedSalary.late_converted_to_absent}</p>
                    <p className="text-xs text-gray-500">({selectedSalary.late_count} ÷ 4)</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Deductible Absents</p>
                    <p className="text-2xl font-bold text-red-600">{selectedSalary.deductible_absents}</p>
                    <p className="text-xs text-gray-500">(After {selectedSalary.allowed_absents} allowed)</p>
                  </div>
                </div>
              </div>

              {/* Salary Calculation */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                <h3 className="font-semibold text-green-900 mb-3">Salary Calculation</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center pb-2 border-b border-green-200">
                    <span className="text-gray-700">Base Salary</span>
                    <span className="font-bold text-lg">PKR {parseFloat(selectedSalary.base_salary).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Per Day Salary</span>
                    <span className="font-medium">PKR {parseFloat(selectedSalary.per_day_salary).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Earned Salary</span>
                    <span className="font-medium text-green-600">PKR {parseFloat(selectedSalary.earned_salary).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Deduction Amount</span>
                    <span className="font-medium text-red-600">- PKR {parseFloat(selectedSalary.deduction_amount).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center pt-3 border-t-2 border-green-300">
                    <span className="text-lg font-bold text-gray-800">Final Salary</span>
                    <span className="text-2xl font-bold text-green-600">PKR {parseFloat(selectedSalary.final_salary).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Payment Status */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Payment Status</h3>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-700">Status:</span>
                    {selectedSalary.is_paid ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1 text-sm font-medium rounded-full bg-green-100 text-green-800">
                        <CheckCircle2 className="w-4 h-4" />
                        Paid
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-3 py-1 text-sm font-medium rounded-full bg-orange-100 text-orange-800">
                        <AlertCircle className="w-4 h-4" />
                        Unpaid
                      </span>
                    )}
                  </div>
                  {selectedSalary.is_paid && (
                    <>
                      {selectedSalary.payment_date && (
                        <div>
                          <span className="text-gray-700">Payment Date: </span>
                          <span className="font-medium">{new Date(selectedSalary.payment_date).toLocaleDateString()}</span>
                        </div>
                      )}
                      {selectedSalary.payment_method && (
                        <div>
                          <span className="text-gray-700">Payment Method: </span>
                          <span className="font-medium">{selectedSalary.payment_method}</span>
                        </div>
                      )}
                      {selectedSalary.payment_reference && (
                        <div>
                          <span className="text-gray-700">Reference: </span>
                          <span className="font-medium">{selectedSalary.payment_reference}</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              {selectedSalary.notes && (
                <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <h3 className="font-semibold text-yellow-900 mb-2">Notes</h3>
                  <p className="text-sm text-gray-700">{selectedSalary.notes}</p>
                </div>
              )}

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      <SalaryPaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        salaryCalculation={selectedSalary}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </div>
  );
}
