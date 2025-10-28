import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../api.config';
import { 
  Download, 
  FileText, 
  Calendar,
  Building2,
  CreditCard,
  Search,
  Filter,
  RefreshCw,
  ArrowLeft,
  FileSpreadsheet
} from 'lucide-react';
import Swal from 'sweetalert2';
import * as XLSX from 'xlsx';

export default function BankSlipManagement() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [bankSlips, setBankSlips] = useState([]);
  const [availableMonths, setAvailableMonths] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [generating, setGenerating] = useState(false);
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [isFetching, setIsFetching] = useState(false);

  const isHROrAdmin = user?.role === 'HR' || user?.role === 'ADMIN' || user?.is_superuser;

  useEffect(() => {
    const userData = API.getCurrentUser();
    setUser(userData);
    
    if (userData?.role === 'HR' || userData?.role === 'ADMIN' || userData?.is_superuser) {
      fetchData();
    } else {
      navigate('/salary');
    }
  }, [navigate]);

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
    return () => clearTimeout(t);
  }, [searchTerm]);

  // Auto-refetch on pagination/filter/search changes
  useEffect(() => {
    if (!user) return;
    fetchData(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, pageSize, selectedMonth, debouncedSearch]);

  const fetchData = async (initial = false) => {
    if (initial) setLoading(true); else setIsFetching(true);
    try {
      const params = {
        page: currentPage,
        page_size: pageSize,
        _ts: Date.now(), // cache-buster to ensure fresh data
      };
      if (selectedMonth) params.salary_month = selectedMonth;
      if (debouncedSearch) params.search = debouncedSearch;

      const [slipsData, monthsData] = await Promise.all([
        API.getBankSlips(params),
        API.getAvailableMonths()
      ]);
      
      const list = slipsData?.results || slipsData || [];
      setBankSlips(list);
      const count = typeof slipsData?.count === 'number' ? slipsData.count : list.length;
      setTotalCount(count);
      setAvailableMonths(monthsData.months || []);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: error.message || 'Failed to load data',
        showConfirmButton: false,
        timer: 3000,
      });
    } finally {
      setLoading(false);
      setIsFetching(false);
    }
  };

  const handleGenerateBankSlips = async () => {
    if (!selectedMonth) {
      Swal.fire({
        icon: 'warning',
        title: 'Select Month',
        text: 'Please select a salary month first',
      });
      return;
    }

    const result = await Swal.fire({
      title: 'Generate Bank Slips',
      html: `
        <p class="text-gray-700 mb-4">Generate bank slips for <strong>${selectedMonth}</strong>?</p>
        <p class="text-sm text-gray-500">This will create bank transfer slips for all employees with calculated salaries for this month.</p>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Generate',
      confirmButtonColor: '#10b981',
    });

    if (result.isConfirmed) {
      setGenerating(true);
      try {
        const response = await API.generateBankSlips(selectedMonth);
        
        await Swal.fire({
          icon: 'success',
          title: 'Bank Slips Generated!',
          html: `
            <div class="text-left space-y-2">
              <p><strong>Created:</strong> ${response.created} slips</p>
              <p><strong>Skipped:</strong> ${response.skipped} (already exist)</p>
              ${response.errors.length > 0 ? `
                <div class="mt-3">
                  <p class="text-red-600 font-semibold">Errors:</p>
                  <ul class="text-sm text-red-600 list-disc pl-5">
                    ${response.errors.slice(0, 5).map(err => `<li>${err}</li>`).join('')}
                    ${response.errors.length > 5 ? `<li>...and ${response.errors.length - 5} more</li>` : ''}
                  </ul>
                </div>
              ` : ''}
            </div>
          `,
        });
        
        setCurrentPage(1);
        await fetchData(true);
      } catch (error) {
        Swal.fire({
          icon: 'error',
          title: 'Generation Failed',
          text: error.message || 'Failed to generate bank slips',
        });
      } finally {
        setGenerating(false);
      }
    }
  };

  const handleDownloadExcel = () => {
    if (bankSlips.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'No Data',
        text: 'No bank slips available to download',
      });
      return;
    }

    // Filter slips by selected month if any
    const slipsToExport = selectedMonth 
      ? bankSlips.filter(slip => slip.salary_month === selectedMonth)
      : bankSlips;

    if (slipsToExport.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'No Data',
        text: `No bank slips found for ${selectedMonth}`,
      });
      return;
    }

    // Prepare data for Excel (matching your image format)
    const excelData = slipsToExport.map((slip, index) => ({
      'S.No': index + 1,
      'Employee ID': slip.employee_code,
      'Employee Name': slip.employee_name,
      'CNIC': slip.cnic,
      'Bank Name': slip.bank_name,
      'A/C Title': slip.account_title,
      'UNIVERSAL BRANCH CODES': slip.universal_branch_code,
      'Branch Code': slip.branch_code,
      'Account No.': slip.account_number,
      'IBAN No.': slip.iban,
      'Net Salary': parseFloat(slip.net_salary).toFixed(2)
    }));

    // Create workbook and worksheet
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(excelData);

    // Set column widths
    ws['!cols'] = [
      { wch: 6 },  // S.No
      { wch: 25 }, // Employee Name
      { wch: 18 }, // CNIC
      { wch: 25 }, // Bank Name
      { wch: 25 }, // A/C Title
      { wch: 22 }, // UNIVERSAL BRANCH CODES
      { wch: 15 }, // Branch Code
      { wch: 20 }, // Account No.
      { wch: 28 }, // IBAN No.
      { wch: 15 }, // Net Salary
    ];

    XLSX.utils.book_append_sheet(wb, ws, 'Bank Slips');

    // Generate filename
    const filename = selectedMonth 
      ? `Bank_Slips_${selectedMonth.replace(' ', '_')}.xlsx`
      : `Bank_Slips_All.xlsx`;

    // Download
    XLSX.writeFile(wb, filename);

    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: 'Downloaded successfully!',
      showConfirmButton: false,
      timer: 2000,
    });
  };

  // Server-side results are already filtered; keep alias
  const filteredSlips = bankSlips;

  // Always render; use overlays for dynamic areas

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <button
              onClick={() => navigate('/salary')}
              className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-3 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Salary Management
            </button>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
              <div className="p-3 bg-[#FFB502] rounded-lg">
                <FileText className="w-8 h-8 text-white" />
              </div>
              Bank Slip Management
            </h1>
            <p className="text-gray-600 mt-2">
              Generate and download bank transfer slips for salary payments
            </p>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Month Selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="w-4 h-4 inline mr-1 text-[#FFB502]" />
              Salary Month
            </label>
            <select
              value={selectedMonth}
              onChange={(e) => { setSelectedMonth(e.target.value); setCurrentPage(1); }}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077ff]"
            >
              <option value="">All Months</option>
              {availableMonths.map(month => (
                <option key={month} value={month}>{month}</option>
              ))}
            </select>
          </div>

          {/* Search */}
          <div>
            <label className="block text-sm font-medium text-black mb-2">
              <Search className="w-4 h-4 inline mr-1 text-[#FFB502]" />
              Search
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              placeholder="Name, Code, CNIC, Bank..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none  focus:ring-2 focus:ring-[#0077ff]"
            />
          </div>

          {/* Actions */}
          <div className="md:col-span-2 flex items-end gap-3">
            <button
              onClick={handleGenerateBankSlips}
              disabled={!selectedMonth || generating}
              className="px-4 py-2 bg-[#0077ff] hover:bg-[#0077ff] text-white rounded-lg transition-all flex items-center gap-2 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {generating ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <FileText className="w-5 h-5" />
                  Generate Slips
                </>
              )}
            </button>
            <button
              onClick={handleDownloadExcel}
              disabled={filteredSlips.length === 0}
              className="px-4 py-2 bg-[#FFB502] hover:bg-[#FFB502] text-white rounded-lg transition-all flex items-center gap-2 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FileSpreadsheet className="w-5 h-5" />
              Download Excel
            </button>
            <button
              onClick={fetchData}
              className="px-4 py-2 bg-[#0077ff] hover:bg-[#0077ff] text-white rounded-lg transition-all flex items-center gap-2 shadow-lg"
            >
              <RefreshCw className="w-5 h-5" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Bank Slips Table */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden relative">
        {(loading || isFetching) && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-10 flex items-center justify-center">
            <div className="flex items-center gap-3 bg-white px-5 py-3 rounded shadow">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
              <span className="text-gray-700 text-sm">Loading bank slips...</span>
            </div>
          </div>
        )}
        <div className="overflow-x-auto max-h-[60vh] overflow-y-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-[#0077ff] sticky top-0 z-10">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">S.No</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Employee ID</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Employee Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">CNIC</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Bank Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">A/C Title</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Universal Branch Code</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Branch Code</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Account No.</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">IBAN No.</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Net Salary</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredSlips.length === 0 ? (
                <tr>
                  <td colSpan="10" className="px-4 py-8 text-center text-gray-500">
                    <FileText className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                    <p className="text-lg font-medium">No bank slips found</p>
                    <p className="text-sm mt-1">
                      {selectedMonth 
                        ? `Generate bank slips for ${selectedMonth} to get started`
                        : 'Select a month and generate bank slips to get started'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredSlips.map((slip, index) => (
                  <tr key={slip.id} className={`hover:bg-gray-50 transition-colors ${index % 2 === 1 ? 'bg-[#e4f1ff]' : 'bg-white'}`}>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">{index + 1}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">{slip.employee_code}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">{slip.employee_name}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">{slip.cnic}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">{slip.bank_name}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">{slip.account_title}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">{slip.universal_branch_code}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">{slip.branch_code}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">{slip.account_number}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600 font-mono">{slip.iban}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-[#FFB502]">
                      PKR {parseFloat(slip.net_salary).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {/* Footer with totals and pagination */}
        <div className="bg-gray-50 px-4 py-3 border-t border-gray-200">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-sm text-gray-700">
              Showing <span className="font-medium">{bankSlips.length > 0 ? (currentPage - 1) * pageSize + 1 : 0}</span>
              {' '}to{' '}
              <span className="font-medium">{Math.min(currentPage * pageSize, totalCount)}</span>
              {' '}of{' '}
              <span className="font-medium">{totalCount}</span> bank slips
              {selectedMonth && <span> for <span className="font-medium">{selectedMonth}</span></span>}
            </p>
            <p className="text-sm font-semibold text-gray-900">
              Total Amount (page): PKR {filteredSlips.reduce((sum, slip) => sum + parseFloat(slip.net_salary), 0).toLocaleString()}
            </p>
          </div>
          {/* Pagination controls */}
          <div className="mt-3 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-700">Rows per page:</label>
              <select
                value={pageSize}
                onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); fetchData(true); }}
                className="px-2 py-1 border border-gray-300 rounded-md text-sm"
              >
                {[10, 25, 50, 100].map(size => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1">
              {(() => {
                const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
                const canPrev = currentPage > 1;
                const canNext = currentPage < totalPages;
                return (
                  <>
                    <button onClick={() => { setCurrentPage(1); fetchData(true); }} disabled={!canPrev || isFetching} className="px-2 py-1 border rounded disabled:opacity-50" title="First">«</button>
                    <button onClick={() => { if (canPrev && !isFetching) { setCurrentPage(currentPage - 1); fetchData(true); } }} disabled={!canPrev || isFetching} className="px-2 py-1 border rounded disabled:opacity-50" title="Previous">‹</button>
                    <span className="px-2 text-sm">Page {currentPage} of {totalPages}</span>
                    <button onClick={() => { if (canNext && !isFetching) { setCurrentPage(currentPage + 1); fetchData(true); } }} disabled={!canNext || isFetching} className="px-2 py-1 border rounded disabled:opacity-50" title="Next">›</button>
                    <button onClick={() => { setCurrentPage(totalPages); fetchData(true); }} disabled={!canNext || isFetching} className="px-2 py-1 border rounded disabled:opacity-50" title="Last">»</button>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
