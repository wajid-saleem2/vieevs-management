import { X, DollarSign, User, Calendar, Briefcase, CreditCard, TrendingUp, TrendingDown } from 'lucide-react';

export default function SalaryDetailsModal({ isOpen, onClose, salary }) {
  if (!isOpen || !salary) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-blue-500 to-purple-600 text-white p-6 rounded-t-lg">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <DollarSign className="w-7 h-7" />
                Salary Details
              </h2>
              <p className="text-blue-100 mt-1">{salary.employee_name} - {salary.salary_month}</p>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:bg-white/20 rounded-full p-2 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Employee Information */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-6">
            <h3 className="font-semibold text-blue-900 mb-4 flex items-center gap-2">
              <User className="w-5 h-5" />
              Employee Information
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-gray-600">EMP ID</p>
                <p className="font-medium text-gray-900">{salary.emp_id || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Name</p>
                <p className="font-medium text-gray-900">{salary.employee_name || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">CNIC</p>
                <p className="font-medium text-gray-900">{salary.cnic || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Branch</p>
                <p className="font-medium text-gray-900">{salary.branch || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Department</p>
                <p className="font-medium text-gray-900">{salary.department || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Designation</p>
                <p className="font-medium text-gray-900">{salary.designation || '-'}</p>
              </div>
            </div>
          </div>

          {/* Pay Period */}
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-6">
            <h3 className="font-semibold text-purple-900 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Pay Period
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Salary Month</p>
                <p className="font-medium text-gray-900">{salary.salary_month}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Pay Period</p>
                <p className="font-medium text-gray-900">{salary.pay_period_display}</p>
              </div>
            </div>
          </div>

          {/* Attendance Summary */}
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-lg p-6">
            <h3 className="font-semibold text-green-900 mb-4 flex items-center gap-2">
              <Briefcase className="w-5 h-5" />
              Attendance Summary
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-gray-600">Total Working Days</p>
                <p className="text-2xl font-bold text-gray-900">{salary.total_working_days}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Present Days</p>
                <p className="text-2xl font-bold text-green-600">{salary.present_days}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Absent Days</p>
                <p className="text-2xl font-bold text-red-600">{salary.absent_days}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Leave Days</p>
                <p className="text-2xl font-bold text-orange-600">{salary.leave_days}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Late Count</p>
                <p className="text-2xl font-bold text-yellow-600">{salary.late_count}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Late → Absents</p>
                <p className="text-2xl font-bold text-orange-600">{salary.late_converted_absents}</p>
                <p className="text-xs text-gray-500">({salary.late_count} ÷ 4)</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Actual Working Days</p>
                <p className="text-2xl font-bold text-blue-600">{salary.actual_working_days}</p>
              </div>
            </div>
          </div>

          {/* Salary Calculation */}
          <div className="bg-gradient-to-br from-yellow-50 to-amber-50 border border-yellow-200 rounded-lg p-6">
            <h3 className="font-semibold text-yellow-900 mb-4 flex items-center gap-2">
              <DollarSign className="w-5 h-5" />
              Salary Calculation
            </h3>
            <div className="space-y-4">
              {/* Basic Salary */}
              <div className="flex justify-between items-center pb-3 border-b border-yellow-200">
                <span className="text-gray-700 font-medium">Basic Salary</span>
                <span className="text-lg font-bold text-gray-900">PKR {parseFloat(salary.basic_salary || 0).toLocaleString()}</span>
              </div>

              {/* Net Basic */}
              <div className="flex justify-between items-center">
                <div>
                  <span className="text-gray-700 font-medium">Net Basic</span>
                  <p className="text-xs text-gray-500">Prorated based on working days</p>
                </div>
                <span className="text-lg font-bold text-blue-600">PKR {parseFloat(salary.net_basic || 0).toLocaleString()}</span>
              </div>

              {/* Arrears */}
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-green-600" />
                  <span className="text-gray-700 font-medium">Arrears (Additions)</span>
                </div>
                <span className="text-lg font-bold text-green-600">+ PKR {parseFloat(salary.total_arrears || 0).toLocaleString()}</span>
              </div>

              {/* Gross Salary */}
              <div className="flex justify-between items-center py-3 border-y-2 border-yellow-300 bg-yellow-100 -mx-6 px-6">
                <span className="text-lg font-bold text-gray-900">Gross Salary</span>
                <span className="text-2xl font-bold text-purple-600">PKR {parseFloat(salary.gross_salary || 0).toLocaleString()}</span>
              </div>

              {/* Deductions */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <TrendingDown className="w-4 h-4 text-red-600" />
                    <span className="text-gray-700 font-medium">Advance Deduction</span>
                  </div>
                  <span className="text-lg font-bold text-red-600">- PKR {parseFloat(salary.advance_deduction || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <TrendingDown className="w-4 h-4 text-red-600" />
                    <span className="text-gray-700 font-medium">Other Deductions</span>
                  </div>
                  <span className="text-lg font-bold text-red-600">- PKR {parseFloat(salary.other_deductions || 0).toLocaleString()}</span>
                </div>
              </div>

              {/* Net Payroll */}
              <div className="flex justify-between items-center pt-4 border-t-4 border-green-400 bg-green-50 -mx-6 px-6 py-4 rounded-lg">
                <div>
                  <span className="text-xl font-bold text-gray-900">Net Payroll</span>
                  <p className="text-sm text-gray-600">Final amount to be paid</p>
                </div>
                <span className="text-3xl font-bold text-green-700">PKR {parseFloat(salary.net_payroll || 0).toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Payment Status */}
          <div className="bg-gradient-to-br from-gray-50 to-slate-50 border border-gray-200 rounded-lg p-6">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              Payment Status
            </h3>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-gray-700">Status:</span>
                {salary.is_paid ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 text-sm font-medium rounded-full bg-green-100 text-green-800">
                    ✓ Paid
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1 text-sm font-medium rounded-full bg-orange-100 text-orange-800">
                    ⏳ Unpaid
                  </span>
                )}
              </div>
              {salary.is_paid && (
                <>
                  {salary.payment_date && (
                    <div>
                      <span className="text-gray-700">Payment Date: </span>
                      <span className="font-medium">{new Date(salary.payment_date).toLocaleDateString()}</span>
                    </div>
                  )}
                  {salary.payment_method && (
                    <div>
                      <span className="text-gray-700">Payment Method: </span>
                      <span className="font-medium">{salary.payment_method}</span>
                    </div>
                  )}
                  {salary.payment_reference && (
                    <div>
                      <span className="text-gray-700">Reference: </span>
                      <span className="font-medium">{salary.payment_reference}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Notes */}
          {salary.notes && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-semibold text-blue-900 mb-2">Notes</h3>
              <p className="text-sm text-gray-700">{salary.notes}</p>
            </div>
          )}

          {/* Close Button */}
          <div className="flex justify-end pt-4 border-t">
            <button
              onClick={onClose}
              className="px-6 py-3 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors font-medium"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
