import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../sideBar/sideBar';
import NavBar from '../navbar/navBar';
import API from '../../api.config';
import { 
  DollarSign, 
  Calendar,
  CreditCard,
  Building2,
  Hash,
  FileText,
  Download,
  Eye,
  Search,
  Filter
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function PaymentHistory() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMethod, setFilterMethod] = useState('all');
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  const isHROrAdmin = user?.role === 'HR' || user?.role === 'ADMIN' || user?.is_superuser;

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);

    if (!userData || (!userData.is_superuser && userData.role !== 'HR' && userData.role !== 'ADMIN')) {
      Swal.fire({
        icon: 'error',
        title: 'Access Denied',
        text: 'Only HR and Admin can view payment history',
      }).then(() => {
        navigate('/dashboard');
      });
      return;
    }

    fetchPayments();
  }, [navigate]);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const data = await API.getSalaryPayments();
      setPayments(data);
    } catch (error) {
      console.error('Error fetching payments:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to load payment history',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    API.logout();
    navigate('/login');
  };

  const handleViewDetails = (payment) => {
    setSelectedPayment(payment);
    setShowDetailsModal(true);
  };

  // Filter payments
  const filteredPayments = payments.filter(payment => {
    const matchesSearch = payment.salary_calculation?.employee_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          payment.transaction_reference?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesMethod = filterMethod === 'all' || payment.payment_method === filterMethod;

    return matchesSearch && matchesMethod;
  });

  if (loading) {
    return (
      <div className="flex h-screen bg-gray-100">
        <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
        <div className="flex-1 flex flex-col overflow-visible">
          <NavBar user={user} handleLogout={handleLogout} />
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-green-500 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading payment history...</p>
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
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <div className="p-3 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg">
                <DollarSign className="w-8 h-8 text-white" />
              </div>
              Payment History
            </h1>
            <p className="text-gray-600 mt-2">View all salary payment transactions</p>
          </div>

          {/* Filters */}
          <div className="bg-white rounded-lg shadow p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Search */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Search className="w-4 h-4 inline mr-1" />
                  Search
                </label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by employee name or transaction reference..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              {/* Payment Method Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Filter className="w-4 h-4 inline mr-1" />
                  Payment Method
                </label>
                <select
                  value={filterMethod}
                  onChange={(e) => setFilterMethod(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="all">All Methods</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cash">Cash</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
            </div>
          </div>

          {/* Payments Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gradient-to-br from-blue-500 to-purple-600">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Employee</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Month</th>
                    <th className="px-6 py-3 text-right text-sm font-semibold text-white">Amount</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Payment Date</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Method</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Reference</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-white">Paid By</th>
                    <th className="px-6 py-3 text-center text-sm font-semibold text-white">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredPayments.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="px-6 py-8 text-center text-gray-500">
                        No payment records found
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((payment) => (
                      <tr key={payment.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <div>
                            <div className="font-medium text-gray-900">
                              {payment.salary_calculation?.employee_name || 'N/A'}
                            </div>
                            <div className="text-sm text-gray-500">
                              {payment.salary_calculation?.employee_code || 'N/A'}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {payment.salary_calculation?.month_display || 'N/A'}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className="font-semibold text-green-600">
                            PKR {parseFloat(payment.amount_paid).toLocaleString()}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-gray-400" />
                            {new Date(payment.payment_date).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-full ${
                            payment.payment_method === 'Bank Transfer' 
                              ? 'bg-blue-100 text-blue-800'
                              : payment.payment_method === 'Cash'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-purple-100 text-purple-800'
                          }`}>
                            <CreditCard className="w-3 h-3" />
                            {payment.payment_method}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {payment.transaction_reference || '-'}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {payment.paid_by?.email || 'N/A'}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center">
                            <button
                              onClick={() => handleViewDetails(payment)}
                              className="p-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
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

      {/* Payment Details Modal */}
      {showDetailsModal && selectedPayment && (
        <div className="fixed inset-0 bg-gradient-to-br from-blue-500/50 to-purple-600/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-6 rounded-t-lg">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <DollarSign className="w-7 h-7" />
                Payment Details
              </h2>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Employee Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Employee Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Name</p>
                    <p className="font-medium">{selectedPayment.salary_calculation?.employee_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Employee Code</p>
                    <p className="font-medium">{selectedPayment.salary_calculation?.employee_code}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-gray-600">Salary Period</p>
                    <p className="font-medium">{selectedPayment.salary_calculation?.month_display}</p>
                  </div>
                </div>
              </div>

              {/* Payment Info */}
              <div className="bg-green-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Payment Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Amount Paid</p>
                    <p className="text-xl font-bold text-green-600">
                      PKR {parseFloat(selectedPayment.amount_paid).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Payment Date</p>
                    <p className="font-medium">{new Date(selectedPayment.payment_date).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Payment Method</p>
                    <p className="font-medium">{selectedPayment.payment_method}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Paid By</p>
                    <p className="font-medium">{selectedPayment.paid_by?.email}</p>
                  </div>
                </div>
              </div>

              {/* Transaction Details */}
              {(selectedPayment.transaction_reference || selectedPayment.bank_name || selectedPayment.account_number) && (
                <div className="bg-blue-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">Transaction Details</h3>
                  <div className="space-y-2">
                    {selectedPayment.transaction_reference && (
                      <div>
                        <p className="text-sm text-gray-600">Transaction Reference</p>
                        <p className="font-medium">{selectedPayment.transaction_reference}</p>
                      </div>
                    )}
                    {selectedPayment.bank_name && (
                      <div>
                        <p className="text-sm text-gray-600">Bank Name</p>
                        <p className="font-medium">{selectedPayment.bank_name}</p>
                      </div>
                    )}
                    {selectedPayment.account_number && (
                      <div>
                        <p className="text-sm text-gray-600">Account Number</p>
                        <p className="font-medium">{selectedPayment.account_number}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Payment Proof */}
              {selectedPayment.payment_proof && (
                <div className="bg-yellow-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-2">Payment Proof</h3>
                  <a
                    href={selectedPayment.payment_proof}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium"
                  >
                    <Download className="w-4 h-4" />
                    View/Download Receipt
                  </a>
                </div>
              )}

              {/* Notes */}
              {selectedPayment.notes && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-2">Notes</h3>
                  <p className="text-sm text-gray-700">{selectedPayment.notes}</p>
                </div>
              )}

              {/* Close Button */}
              <div className="flex justify-end pt-4 border-t">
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
    </div>
  );
}
