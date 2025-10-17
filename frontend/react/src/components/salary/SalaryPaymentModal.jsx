import React, { useState, useEffect } from 'react';
import { 
  X, 
  DollarSign, 
  Calendar, 
  CreditCard, 
  Building2, 
  Hash, 
  FileText, 
  Upload,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import API from '../../api.config';
import Swal from 'sweetalert2';

const SalaryPaymentModal = ({ isOpen, onClose, salaryCalculation, onPaymentSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    salary_calculation: '',
    amount_paid: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'Bank Transfer',
    transaction_reference: '',
    bank_name: '',
    account_number: '',
    notes: ''
  });
  const [paymentProof, setPaymentProof] = useState(null);

  // Initialize form data when modal opens or salaryCalculation changes
  useEffect(() => {
    if (isOpen && salaryCalculation) {
      setFormData({
        salary_calculation: salaryCalculation.id || '',
        amount_paid: salaryCalculation.final_salary || '',
        payment_date: new Date().toISOString().split('T')[0],
        payment_method: 'Bank Transfer',
        transaction_reference: '',
        bank_name: salaryCalculation.employee_bank_name || '',
        account_number: salaryCalculation.employee_account_number || '',
        notes: ''
      });
      setPaymentProof(null);
    }
  }, [isOpen, salaryCalculation]);

  if (!isOpen || !salaryCalculation) return null;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        Swal.fire({
          icon: 'error',
          title: 'File Too Large',
          text: 'Please select a file smaller than 5MB'
        });
        return;
      }
      setPaymentProof(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate amount
      if (parseFloat(formData.amount_paid) <= 0) {
        throw new Error('Payment amount must be greater than zero');
      }

      // Warn if bank details are missing for Bank Transfer
      if (formData.payment_method === 'Bank Transfer' && (!formData.bank_name || !formData.account_number)) {
        const result = await Swal.fire({
          icon: 'warning',
          title: 'Bank Details Missing',
          text: 'Bank name or account number not found in employee profile. Do you want to continue anyway?',
          showCancelButton: true,
          confirmButtonText: 'Yes, continue',
          cancelButtonText: 'Cancel'
        });
        
        if (!result.isConfirmed) {
          setLoading(false);
          return;
        }
      }

      // Create FormData for file upload
      const formDataToSend = new FormData();
      formDataToSend.append('salary_calculation', salaryCalculation.id);
      formDataToSend.append('amount_paid', formData.amount_paid);
      formDataToSend.append('payment_date', formData.payment_date);
      formDataToSend.append('payment_method', formData.payment_method);
      
      if (formData.transaction_reference) {
        formDataToSend.append('transaction_reference', formData.transaction_reference);
      }
      if (formData.bank_name) {
        formDataToSend.append('bank_name', formData.bank_name);
      }
      if (formData.account_number) {
        formDataToSend.append('account_number', formData.account_number);
      }
      if (formData.notes) {
        formDataToSend.append('notes', formData.notes);
      }
      if (paymentProof) {
        formDataToSend.append('payment_proof', paymentProof);
      }

      // Make API call
      const response = await API.createSalaryPayment(formDataToSend);

      // Success
      await Swal.fire({
        icon: 'success',
        title: 'Payment Recorded!',
        html: `
          <div class="text-left">
            <p><strong>Employee:</strong> ${salaryCalculation.employee_name}</p>
            <p><strong>Amount Paid:</strong> PKR ${parseFloat(formData.amount_paid).toLocaleString()}</p>
            <p><strong>Payment Date:</strong> ${new Date(formData.payment_date).toLocaleDateString()}</p>
            <p><strong>Method:</strong> ${formData.payment_method}</p>
          </div>
        `,
        confirmButtonText: 'Great!'
      });

      // Callback to refresh data
      if (onPaymentSuccess) {
        onPaymentSuccess(response);
      }

      onClose();
    } catch (error) {
      console.error('Payment error:', error);
      Swal.fire({
        icon: 'error',
        title: 'Payment Failed',
        text: error.message || 'Failed to record payment. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-blue-500/50 to-purple-600/50  bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-green-500 to-emerald-600 text-white p-6 rounded-t-lg">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <DollarSign className="w-7 h-7" />
                Record Salary Payment
              </h2>
              <p className="text-green-100 mt-2">
                {salaryCalculation.employee_name} • {salaryCalculation.month_display}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:bg-white/20 rounded-full p-2 transition-colors"
              disabled={loading}
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Salary Summary */}
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 border-b">
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-gray-600 text-sm">Base Salary</p>
              <p className="text-xl font-bold text-gray-900">
                PKR {parseFloat(salaryCalculation.base_salary).toLocaleString()}
              </p>
            </div>
            <div className="text-center">
              <p className="text-gray-600 text-sm">Deductions</p>
              <p className="text-xl font-bold text-red-600">
                - PKR {parseFloat(salaryCalculation.deduction_amount).toLocaleString()}
              </p>
            </div>
            <div className="text-center bg-white rounded-lg p-3 shadow-sm">
              <p className="text-gray-600 text-sm">Final Salary</p>
              <p className="text-2xl font-bold text-green-600">
                PKR {parseFloat(salaryCalculation.final_salary).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Amount Paid */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <DollarSign className="w-4 h-4 inline mr-1" />
              Amount Paid <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="number"
                name="amount_paid"
                value={formData.amount_paid}
                readOnly
                required
                min="0.01"
                step="0.01"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 cursor-not-allowed text-gray-700 font-semibold"
                placeholder="Enter amount"
              />
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
              </div>
            </div>
            <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              Amount locked at final salary: PKR {parseFloat(salaryCalculation.final_salary).toLocaleString()}
            </p>
          </div>

          {/* Payment Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="w-4 h-4 inline mr-1" />
              Payment Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              name="payment_date"
              value={formData.payment_date}
              onChange={handleInputChange}
              required
              max={new Date().toISOString().split('T')[0]}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>

          {/* Payment Method */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <CreditCard className="w-4 h-4 inline mr-1" />
              Payment Method <span className="text-red-500">*</span>
            </label>
            <select
              name="payment_method"
              value={formData.payment_method}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
              <option value="Cheque">Cheque</option>
            </select>
          </div>

          {/* Transaction Reference */}
          {formData.payment_method !== 'Cash' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Hash className="w-4 h-4 inline mr-1" />
                Transaction Reference / Cheque Number
              </label>
              <input
                type="text"
                name="transaction_reference"
                value={formData.transaction_reference}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                placeholder="Enter transaction ID or cheque number"
              />
            </div>
          )}

          {/* Bank Details */}
          {formData.payment_method === 'Bank Transfer' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Building2 className="w-4 h-4 inline mr-1" />
                  Bank Name
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="bank_name"
                    value={formData.bank_name || 'Not provided in employee profile'}
                    readOnly
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 cursor-not-allowed text-gray-700"
                    placeholder="Bank name from employee profile"
                  />
                  {formData.bank_name && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                    </div>
                  )}
                </div>
                <p className="text-xs text-blue-600 mt-1">
                  Auto-filled from employee profile
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Hash className="w-4 h-4 inline mr-1" />
                  Account Number
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="account_number"
                    value={formData.account_number || 'Not provided in employee profile'}
                    readOnly
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 cursor-not-allowed text-gray-700"
                    placeholder="Account number from employee profile"
                  />
                  {formData.account_number && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                    </div>
                  )}
                </div>
                <p className="text-xs text-blue-600 mt-1">
                  Auto-filled from employee profile
                </p>
              </div>
            </>
          )}

          {/* Payment Proof */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Upload className="w-4 h-4 inline mr-1" />
              Payment Proof / Receipt
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 hover:border-green-500 transition-colors">
              <input
                type="file"
                onChange={handleFileChange}
                accept="image/*,application/pdf"
                className="w-full"
                id="payment-proof"
              />
              {paymentProof && (
                <p className="text-sm text-green-600 mt-2 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  {paymentProof.name}
                </p>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Upload payment receipt, screenshot, or proof (Max 5MB)
            </p>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <FileText className="w-4 h-4 inline mr-1" />
              Notes
            </label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              rows="3"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
              placeholder="Add any additional notes about this payment..."
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin" />
                  Recording...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  Record Payment
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SalaryPaymentModal;
