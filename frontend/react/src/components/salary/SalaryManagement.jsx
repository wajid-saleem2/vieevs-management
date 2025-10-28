import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../api.config';
import { 
  DollarSign, 
  Calculator, 
  Calendar,
  Users,
  TrendingUp,
  Eye,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Plus,
  Minus,
  Filter,
  Download,
  
} from 'lucide-react';
import Swal from 'sweetalert2';
import ArrearsModal from './ArrearsModal';
import DeductionModal from './DeductionModal';
import SalaryDetailsModal from './SalaryDetailsModal';
import SearchInput from '../common/SearchInput';

export default function SalaryManagement() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [salaries, setSalaries] = useState([]);
  const [breakdown, setBreakdown] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterPaid, setFilterPaid] = useState('all');
  const [showArrearsModal, setShowArrearsModal] = useState(false);
  const [showDeductionModal, setShowDeductionModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedSalary, setSelectedSalary] = useState(null);
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  // Search state
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isFetching, setIsFetching] = useState(false);
  const initializedRef = useRef(false);
  const requestIdRef = useRef(0);

  const isHROrAdmin = user?.role === 'HR' || user?.role === 'ADMIN' || user?.is_superuser;

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);
    fetchData(true);
  }, []);
  
  // Debounce search term to avoid rapid API calls
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
    return () => clearTimeout(t);
  }, [searchTerm]);

  useEffect(() => {
    if (user) {
      fetchData(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, pageSize, filterPaid, debouncedSearch]);

  const fetchData = async (initial = false) => {
    if (!initializedRef.current || initial) {
      setLoading(true);
    } else {
      setIsFetching(true);
    }
    const reqId = ++requestIdRef.current;
    try {
      const params = { page: currentPage, page_size: pageSize };
      if (filterPaid !== 'all') params.is_paid = (filterPaid === 'paid');
      if (debouncedSearch) params.search = debouncedSearch;

      const [salariesData, breakdownData] = await Promise.all([
        API.getSalaries(params),
        isHROrAdmin ? API.getSalaryBreakdownNew() : Promise.resolve(null)
      ]);
      
      // Ignore out-of-order responses
      if (reqId === requestIdRef.current) {
        const list = salariesData?.results || salariesData || [];
        setSalaries(list);
        const count = typeof salariesData?.count === 'number' ? salariesData.count : list.length;
        setTotalCount(count);
        if (breakdownData) {
          setBreakdown(breakdownData);
        }
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: 'Failed to load salary data',
        showConfirmButton: false,
        timer: 2000,
      });
    } finally {
      if (!initializedRef.current) initializedRef.current = true;
      if (!initializedRef.current || initial) {
        setLoading(false);
      } else {
        setIsFetching(false);
      }
    }
  };

  const handleCalculateAll = async () => {
    const result = await Swal.fire({
      title: 'Calculate Salaries',
      html: `
        <div class="text-left space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Pay Period Start (21st)</label>
            <input type="date" id="period-start" class="w-full px-3 py-2 border border-gray-300 rounded-md">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Pay Period End (20th)</label>
            <input type="date" id="period-end" class="w-full px-3 py-2 border border-gray-300 rounded-md">
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Calculate',
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      preConfirm: () => {
        const start = document.getElementById('period-start').value;
        const end = document.getElementById('period-end').value;
        
        if (!start || !end) {
          Swal.showValidationMessage('Please select both dates');
          return false;
        }
        
        return { pay_period_start: start, pay_period_end: end };
      }
    });

    if (result.isConfirmed) {
      try {
        const response = await API.calculateAllSalariesNew(result.value);
        await fetchData();
        
        Swal.fire({
          icon: 'success',
          title: 'Success!',
          html: `
            <div class="text-left space-y-2">
              <p><strong>✅ Created:</strong> ${response.created} new records</p>
              <p><strong>🔄 Updated:</strong> ${response.updated} existing records</p>
              <p><strong>📊 Total:</strong> ${response.total}</p>
            </div>
          `,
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
      text: 'This will recalculate based on current attendance and arrears/deductions',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, recalculate',
    });

    if (result.isConfirmed) {
      try {
        await API.recalculateSalaryNew(id);
        await fetchData();
        
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Salary recalculated!',
          showConfirmButton: false,
          timer: 2000,
        });
      } catch (error) {
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: error.message || 'Failed to recalculate',
        });
      }
    }
  };

  const handleMarkPaid = async (salary) => {
    const result = await Swal.fire({
      title: 'Mark as Paid',
      html: `
        <div class="text-left space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Payment Date</label>
            <input type="date" id="payment-date" value="${new Date().toISOString().split('T')[0]}" class="w-full px-3 py-2 border border-gray-300 rounded-md">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
            <select id="payment-method" class="w-full px-3 py-2 border border-gray-300 rounded-md">
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
              <option value="Cheque">Cheque</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Reference Number</label>
            <input type="text" id="payment-ref" class="w-full px-3 py-2 border border-gray-300 rounded-md" placeholder="Transaction ID or reference">
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Mark as Paid',
      confirmButtonColor: '#10b981',
      preConfirm: () => {
        return {
          payment_date: document.getElementById('payment-date').value,
          payment_method: document.getElementById('payment-method').value,
          payment_reference: document.getElementById('payment-ref').value,
        };
      }
    });

    if (result.isConfirmed) {
      try {
        await API.markSalaryPaid(salary.id, result.value);
        await fetchData();
        
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Marked as paid!',
          showConfirmButton: false,
          timer: 2000,
        });
      } catch (error) {
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: error.message || 'Failed to mark as paid',
        });
      }
    }
  };

  const filteredSalaries = salaries.filter(salary => {
    if (filterPaid !== 'all') {
      const isPaid = filterPaid === 'paid';
      if (salary.is_paid !== isPaid) return false;
    }
    return true;
  });

  // Derived pagination values
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const canPrev = currentPage > 1;
  const canNext = currentPage < totalPages;
  const startItem = (currentPage - 1) * pageSize + (totalCount > 0 ? 1 : 0);
  const endItem = Math.min(currentPage * pageSize, totalCount);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading salary data...</p>
        </div>
        {/* Pagination controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t bg-white">
          {/* <div className="text-sm text-gray-700">
            Showing <span className="font-medium">{startItem}</span> to <span className="font-medium">{endItem}</span> of <span className="font-medium">{totalCount}</span> results
          </div> */}
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-700">Rows per page:</label>
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
              className="px-2 py-1 border border-gray-300 rounded-md text-sm"
            >
              {[10, 25, 50, 100].map(size => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
            <div className="flex items-center gap-1 ml-2">
              <button
                onClick={() => setCurrentPage(1)}
                disabled={!canPrev}
                className="px-2 py-1 border rounded disabled:opacity-50"
                title="First"
              >
                «
              </button>
              <button
                onClick={() => canPrev && setCurrentPage(currentPage - 1)}
                disabled={!canPrev}
                className="px-2 py-1 border rounded disabled:opacity-50"
                title="Previous"
              >
                ‹
              </button>
              <span className="px-2 text-sm">Page {currentPage} of {totalPages}</span>
              <button
                onClick={() => canNext && setCurrentPage(currentPage + 1)}
                disabled={!canNext}
                className="px-2 py-1 border rounded disabled:opacity-50"
                title="Next"
              >
                ›
              </button>
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={!canNext}
                className="px-2 py-1 border rounded disabled:opacity-50"
                title="Last"
              >
                »
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
              <div className="p-3 bg-[#FFB502] rounded-lg">
                <DollarSign className="w-8 h-8 text-white" />
              </div>
              Salary Management
            </h1>
            <p className="text-gray-600 mt-2">
              {isHROrAdmin ? 'Manage employee salaries and payroll' : 'View your salary information'}
            </p>
          </div>
          
          {isHROrAdmin && (
            <div className="flex gap-3">
              <button
                onClick={() => setShowArrearsModal(true)}
                className="px-4 py-2  text-white rounded-lg bg-[#FFB502] transition-all flex items-center gap-2 shadow-lg"
              >
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-transparent">
                <Plus className="w-5 h-5" /></span>
                Add Arrears
              </button>
              <button
                onClick={() => setShowDeductionModal(true)}
                className="px-4 py-2  text-white rounded-lg bg-[#0079f9] transition-all flex items-center gap-2 shadow-lg"
              >
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-transparent">
                <Minus className="w-5 h-5" /></span>
                Add Deduction
              </button>
              <button
                onClick={handleCalculateAll}
                className="px-4 py-2  text-white rounded-lg bg-[#FFB502] transition-all flex items-center gap-2 shadow-lg"
              >
                <Calculator className="w-5 h-5" />
                Calculate Salaries
              </button>
              <button
                onClick={() => navigate('/bank-slips')}
                className="px-4 py-2  text-white rounded-lg bg-green-600 hover:bg-green-700 transition-all flex items-center gap-2 shadow-lg"
              >
                <Download className="w-5 h-5" />
                Bank Slips
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Statistics Cards */}
      {isHROrAdmin && breakdown && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Employees</p>
                <p className="text-2xl font-bold text-gray-800">{breakdown.total_employees}</p>
              </div>
              <Users className="w-12 h-12 text-blue-500 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Gross Salary</p>
                <p className="text-2xl font-bold text-green-600">PKR {parseFloat(breakdown.total_gross_salary || 0).toLocaleString()}</p>
              </div>
              <TrendingUp className="w-12 h-12 text-green-500 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-purple-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Net Payroll</p>
                <p className="text-2xl font-bold text-purple-600">PKR {parseFloat(breakdown.total_net_payroll || 0).toLocaleString()}</p>
              </div>
              <DollarSign className="w-12 h-12 text-purple-500 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-orange-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pending Amount</p>
                <p className="text-2xl font-bold text-orange-600">PKR {parseFloat(breakdown.total_pending_amount || 0).toLocaleString()}</p>
              </div>
              <AlertCircle className="w-12 h-12 text-orange-500 opacity-20" />
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-lg p-4 mb-6">
        <div className="flex flex-wrap items-center gap-4">
          <Filter className="w-5 h-5 text-[#0075f9]" />
          {/* Search */}
          <SearchInput
            className="flex-1 min-w-[220px] max-w-md"
            placeholder="Search by name, code, month..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
          />
          <select
            value={filterPaid}
            onChange={(e) => { setFilterPaid(e.target.value); setCurrentPage(1); }}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Status</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
          </select>
          {/* <span className="text-sm text-gray-600 ml-auto">
            Showing <span className="font-semibold">{filteredSalaries.length}</span> of <span className="font-semibold">{salaries.length}</span> records
          </span> */}
        </div>
      </div>

      {/* Salary Table */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#0075f9] text-white">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold">EMP ID</th>
                <th className="px-4 py-3 text-left text-sm font-semibold">Employee Name</th>
                <th className="px-4 py-3 text-left text-sm font-semibold">Branch</th>
                <th className="px-4 py-3 text-left text-sm font-semibold">Department</th>
                <th className="px-4 py-3 text-left text-sm font-semibold">Designation</th>
                <th className="px-4 py-3 text-left text-sm font-semibold">Salary Month</th>
                <th className="px-4 py-3 text-right text-sm font-semibold">Basic Salary</th>
                <th className="px-4 py-3 text-right text-sm font-semibold">Working Days</th>
                <th className="px-4 py-3 text-right text-sm font-semibold">Net Basic</th>
                <th className="px-4 py-3 text-right text-sm font-semibold">Arrears</th>
                <th className="px-4 py-3 text-right text-sm font-semibold">Gross Salary</th>
                <th className="px-4 py-3 text-right text-sm font-semibold">Deductions</th>
                <th className="px-4 py-3 text-right text-sm font-semibold">Net Payroll</th>
                <th className="px-4 py-3 text-center text-sm font-semibold">Status</th>
                <th className="px-4 py-3 text-center text-sm font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredSalaries.length === 0 ? (
                <tr>
                  <td colSpan="15" className="px-6 py-12 text-center">
                    <DollarSign className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-500">No salary records found</p>
                  </td>
                </tr>
              ) : (
                filteredSalaries.map((salary, index) => (
                  <tr key={salary.id} className={`hover:bg-gray-50 transition-colors ${index % 2 === 1 ? 'bg-[#e4f1ff]' : 'bg-white'}`}>
                    <td className="px-4 py-3 text-sm font-medium text-gray-800">{salary.emp_id || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-800">{salary.employee_name || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{salary.branch || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{salary.department || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{salary.designation || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{salary.salary_month}</td>
                    <td className="px-4 py-3 text-right text-sm font-medium text-gray-800">
                      {parseFloat(salary.basic_salary || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-sm text-gray-600">{salary.actual_working_days}</td>
                    <td className="px-4 py-3 text-right text-sm font-medium text-blue-600">
                      {parseFloat(salary.net_basic || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-medium text-green-600">
                      {parseFloat(salary.total_arrears || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-bold text-purple-600">
                      {parseFloat(salary.gross_salary || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-medium text-red-600">
                      {parseFloat(salary.total_deductions || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-bold text-green-700">
                      {parseFloat(salary.net_payroll || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {salary.is_paid ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                          <CheckCircle2 className="w-3 h-3" />
                          Paid
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-full bg-orange-100 text-orange-800">
                          <XCircle className="w-3 h-3" />
                          Unpaid
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => {
                            setSelectedSalary(salary);
                            setShowDetailsModal(true);
                          }}
                          className="p-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {isHROrAdmin && !salary.is_paid && (
                          <>
                            <button
                              onClick={() => handleRecalculate(salary.id)}
                              className="p-2 bg-[#FFB502] text-white rounded transition-colors"
                              title="Recalculate"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleMarkPaid(salary)}
                              className="p-2 bg-green-500 text-white rounded hover:bg-green-600 transition-colors"
                              title="Mark as Paid"
                            >
                              <CheckCircle2 className="w-4 h-4" />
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
        {/* Pagination controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t bg-white ">
          <div className="text-sm text-gray-700">
            Showing <span className="font-medium">{startItem}</span> to <span className="font-medium">{endItem}</span> of <span className="font-medium">{totalCount}</span> results
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-700">Rows per page:</label>
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
              className="px-2 py-1 border border-gray-300 rounded-md text-sm text-white bg-[#0075f9]"
            >
              {[10, 25, 50, 100].map(size => (
                <option className="text-gray-700 bg-white" key={size} value={size}>{size}</option>
              ))}
            </select>
            <div className="flex items-center gap-1 ml-2">
              <button onClick={() => setCurrentPage(1)} disabled={!canPrev} className="px-2 py-1 border bg-[#FFB502] text-white rounded disabled:opacity-50" title="First">«</button>
              <button onClick={() => canPrev && setCurrentPage(currentPage - 1)} disabled={!canPrev} className="px-2 py-1 border bg-[#0075f9] text-white rounded disabled:opacity-50" title="Previous">‹</button>
              <span className="px-2 text-sm">Page {currentPage} of {totalPages}</span>
              <button onClick={() => canNext && setCurrentPage(currentPage + 1)} disabled={!canNext} className="px-2 py-1 border bg-[#0075f9] text-white rounded disabled:opacity-50" title="Next">›</button>
              <button onClick={() => setCurrentPage(totalPages)} disabled={!canNext} className="px-2 py-1 border bg-[#FFB502] text-white rounded disabled:opacity-50" title="Last">»</button>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <ArrearsModal
        isOpen={showArrearsModal}
        onClose={() => setShowArrearsModal(false)}
        onSuccess={fetchData}
      />
      
      <DeductionModal
        isOpen={showDeductionModal}
        onClose={() => setShowDeductionModal(false)}
        onSuccess={fetchData}
      />
      
      <SalaryDetailsModal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        salary={selectedSalary}
      />
    </div>
  );
}
