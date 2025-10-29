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
  FileSpreadsheet,
} from 'lucide-react';
import Swal from 'sweetalert2';
import ArrearsModal from './ArrearsModal';
import DeductionModal from './DeductionModal';
import SalaryDetailsModal from './SalaryDetailsModal';
import SearchInput from '../common/SearchInput';
import * as XLSX from 'xlsx';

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
  const [isExporting, setIsExporting] = useState(false);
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

  // Render page always; use overlays/skeletons for dynamic areas

  const handleArrearsSuccess = (created) => {
    // Optimistically update the visible salary row for the arrears month
    if (created && created.employee && created.amount && created.month_start) {
      const d = new Date(created.month_start);
      const monthLabel = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      const amountNum = parseFloat(created.amount) || 0;
      setSalaries(prev => prev.map(s => {
        // Try to match by employee and salary month label
        const matchesEmployee = (s.employee?.id || s.employee || s.employee_id) === created.employee;
        const matchesMonth = String(s.salary_month).toLowerCase() === monthLabel.toLowerCase();
        if (matchesEmployee && matchesMonth) {
          return {
            ...s,
            total_arrears: (parseFloat(s.total_arrears || 0) + amountNum).toFixed(2),
            gross_salary: (parseFloat(s.gross_salary || 0) + amountNum).toFixed(2),
            net_payroll: (parseFloat(s.net_payroll || 0) + amountNum).toFixed(2),
          };
        }
        return s;
      }));
    }
    // Then refetch to ensure server truth
    fetchData(false);
  };

  const handleDownloadExcel = async () => {
    if (!isHROrAdmin) return;
    if (filteredSalaries.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'No salary data',
        text: 'Adjust your filters or search to find records before exporting.',
      });
      return;
    }

    setIsExporting(true);
    try {
      const exportPageSize = 200;
      const baseParams = {
        page_size: exportPageSize,
      };

      if (filterPaid !== 'all') {
        baseParams.is_paid = filterPaid === 'paid';
      }

      const searchValue = debouncedSearch || searchTerm.trim();
      if (searchValue) {
        baseParams.search = searchValue;
      }

      let page = 1;
      let totalRecords = null;
      const allRows = [];
      let guard = 0;

      while (guard < 100) {
        const response = await API.getSalaries({ ...baseParams, page });
        const results = Array.isArray(response?.results) ? response.results : (Array.isArray(response) ? response : []);

        if (!Array.isArray(results) || results.length === 0) {
          break;
        }

        allRows.push(...results);

        if (typeof response?.count === 'number') {
          totalRecords = response.count;
        }

        const fetchedSoFar = allRows.length;
        const expectedTotal = totalRecords ?? Infinity;
        if (fetchedSoFar >= expectedTotal) {
          break;
        }

        if (results.length < exportPageSize) {
          break;
        }

        page += 1;
        guard += 1;
      }

      if (allRows.length === 0) {
        Swal.fire({
          icon: 'warning',
          title: 'No salary data',
          text: 'No salary records matched your filters to export.',
        });
        return;
      }

      const excelData = allRows.map((salary, index) => ({
        '#': index + 1,
        'EMP ID': salary.emp_id || '-',
        'Employee Name': salary.employee_name || '-',
        Branch: salary.branch || '-',
        Department: salary.department || '-',
        Designation: salary.designation || '-',
        'Salary Month': salary.salary_month || '-',
        'Basic Salary': parseFloat(salary.basic_salary || 0).toFixed(2),
        'Working Days': salary.actual_working_days ?? '-',
        'Net Basic': parseFloat(salary.net_basic || 0).toFixed(2),
        Arrears: parseFloat(salary.total_arrears || 0).toFixed(2),
        'Gross Salary': parseFloat(salary.gross_salary || 0).toFixed(2),
        Deductions: parseFloat(salary.total_deductions || 0).toFixed(2),
        'Net Payroll': parseFloat(salary.net_payroll || 0).toFixed(2),
     
      }));

      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.json_to_sheet(excelData);

      worksheet['!cols'] = [
        { wch: 5 },
        { wch: 12 },
        { wch: 24 },
        { wch: 18 },
        { wch: 18 },
        { wch: 18 },
        { wch: 16 },
        { wch: 14 },
        { wch: 14 },
        { wch: 14 },
        { wch: 14 },
        { wch: 14 },
        { wch: 14 },
        { wch: 12 },
      ];

      XLSX.utils.book_append_sheet(workbook, worksheet, 'Salaries');

      const filenameParts = ['Salaries'];
      if (searchValue) {
        filenameParts.push(searchValue.replace(/\s+/g, '_'));
      }
      if (filterPaid !== 'all') {
        filenameParts.push(filterPaid === 'paid' ? 'Paid' : 'Unpaid');
      }
      filenameParts.push(new Date().toISOString().split('T')[0]);
      const filename = `${filenameParts.join('_')}.xlsx`;

      XLSX.writeFile(workbook, filename);

      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Salary data downloaded',
        showConfirmButton: false,
        timer: 2000,
      });
    } catch (error) {
      console.error('Failed to export salaries:', error);
      Swal.fire({
        icon: 'error',
        title: 'Export failed',
        text: error.message || 'Unable to download salary data.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
              <div className="p-3  rounded-lg">
                <DollarSign className="w-8 h-8 text-[#0077ff]" />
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
                className="px-4 py-2  text-white rounded-lg bg-[#FFB502] hover:bg-[#ff9602] transition-all flex items-center gap-2 shadow-lg"
              >
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-transparent">
                <Plus className="w-5 h-5" /></span>
                Add Arrears
              </button>
              <button
                onClick={() => setShowDeductionModal(true)}
                className="px-4 py-2  text-white rounded-lg bg-[#0079f9] hover:bg-[#0044ff] transition-all flex items-center gap-2 shadow-lg"
              >
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full border-2 border-white bg-transparent">
                <Minus className="w-5 h-5" /></span>
                Add Deduction
              </button>
              <button
                onClick={handleCalculateAll}
                className="px-4 py-2  text-white rounded-lg bg-[#FFB502] hover:bg-[#ff9602] transition-all flex items-center gap-2 shadow-lg"
              >
                <Calculator className="w-5 h-5" />
                Calculate Salaries
              </button>
              <button
                onClick={() => navigate('/bank-slips')}
                className="px-4 py-2  text-white rounded-lg bg-[#0077ff] hover:bg-[#0044ff] transition-all flex items-center gap-2 shadow-lg"
              >
                <Download className="w-5 h-5" />
                Bank Slips
              </button>
              <button
                onClick={handleDownloadExcel}
                disabled={isExporting || filteredSalaries.length === 0}
                className="px-4 py-2 text-white rounded-lg bg-[#FFB502] hover:bg-[#ff9602] transition-all flex items-center gap-2 shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isExporting ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    Exporting...
                  </>
                ) : (
                  <>
                    <FileSpreadsheet className="w-5 h-5" />
                    Download Excel
                  </>
                )}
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
      <div className="bg-white rounded-lg shadow-lg overflow-hidden relative">
        {(loading || isFetching) && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-10 flex items-center justify-center">
            <div className="flex items-center gap-3 bg-white px-5 py-3 rounded shadow">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
              <span className="text-gray-700 text-sm">Loading salary data...</span>
            </div>
          </div>
        )}
        <div className="overflow-x-auto max-h-[60vh] overflow-y-auto">
          <table className="w-full">
            <thead className="bg-[#0075f9] text-white sticky top-0 z-10">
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
                  <tr key={salary.id} className={` transition-colors ${index % 2 === 1 ? 'bg-[#e4f1ff]' : 'bg-white'}`}>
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
        onSuccess={handleArrearsSuccess}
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
