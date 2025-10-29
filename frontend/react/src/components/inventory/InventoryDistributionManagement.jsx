import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  Plus,
  RefreshCw,
  Calendar,
  Trash2,
  Pencil,
  X,
} from 'lucide-react';
import Swal from 'sweetalert2';
import API from '../../api.config';

const CATEGORY_CONFIG = [
  { key: 'cpu', label: 'CPU', inventoryCategory: 'cpu', quantityField: 'cpu_quantity', itemField: 'cpu_item' },
  { key: 'laptop', label: 'Laptop', inventoryCategory: 'laptop', quantityField: 'laptop_quantity', itemField: 'laptop_item' },
  { key: 'lcd', label: 'LCD', inventoryCategory: 'lcd', quantityField: 'lcd_quantity', itemField: 'lcd_item' },
  { key: 'headset', label: 'Headset', inventoryCategory: 'headset', quantityField: 'headset_quantity', itemField: 'headset_item' },
  { key: 'keyboard', label: 'Keyboard', inventoryCategory: 'keyboard', quantityField: 'keyboard_quantity', itemField: 'keyboard_item' },
  { key: 'mouse', label: 'Mouse', inventoryCategory: 'mouse', quantityField: 'mouse_quantity', itemField: 'mouse_item' },
  { key: 'other', label: 'Other', inventoryCategory: 'other', quantityField: 'other_quantity', itemField: 'other_item' },
  { key: 'cable', label: 'Cables', inventoryCategory: 'cable', quantityField: 'cable_quantity', itemField: 'cable_item' },
];

const createInitialAllocations = () => CATEGORY_CONFIG.reduce((acc, { key }) => {
  acc[key] = { itemId: '', quantity: 0 };
  return acc;
}, {});

const createEmptyInventoryOptions = () => CATEGORY_CONFIG.reduce((acc, { key }) => {
  acc[key] = [];
  return acc;
}, {});

export default function InventoryDistributionManagement() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [distributions, setDistributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [filters, setFilters] = useState({ page: 1, page_size: 10, search: '' });
  const [pagination, setPagination] = useState({ count: 0, page: 1, pageSize: 10 });
  const [allocation, setAllocation] = useState(() => createInitialAllocations());
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [inventoryDate, setInventoryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [inventoryOptions, setInventoryOptions] = useState(() => createEmptyInventoryOptions());
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDistribution, setEditingDistribution] = useState(null);
  const isEditing = Boolean(editingDistribution);

  useEffect(() => {
    const currentUser = API.getCurrentUser();
    setUser(currentUser);
    if (!currentUser || (!currentUser.is_superuser && currentUser.role !== 'HR' && currentUser.role !== 'ADMIN' && currentUser.role_display !== 'Administrator')) {
      Swal.fire({
        icon: 'warning',
        title: 'Access Restricted',
        text: 'Inventory allocations are limited to HR/Admin users.',
      }).then(() => navigate('/dashboard'));
    }
  }, [navigate]);

  useEffect(() => {
    fetchEmployees();
  }, [employeeSearch]);

  useEffect(() => {
    if (!user) return;
    fetchDistributions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.page, filters.page_size, filters.search, user]);

  useEffect(() => {
    if (!user) return;
    fetchInventoryOptions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const fetchEmployees = async () => {
    try {
      const params = {
        search: employeeSearch.trim() || undefined,
        page_size: 100,
      };
      const response = await API.getEmployees(params);
      const results = response?.results || response || [];
      setEmployees(results);
    } catch (error) {
      console.error('Failed to load employees', error);
    }
  };

  const fetchDistributions = async () => {
    setLoading(true);
    try {
      const response = await API.getInventoryDistributions(filters);
      const data = response?.results || response || [];
      setDistributions(data);
      setPagination({
        count: typeof response?.count === 'number' ? response.count : data.length,
        page: filters.page,
        pageSize: filters.page_size,
      });
    } catch (error) {
      console.error('Failed to load distributions', error);
      Swal.fire({
        icon: 'error',
        title: 'Failed to load',
        text: error.message || 'Unable to load inventory distributions',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchInventoryOptions = async () => {
    setInventoryLoading(true);
    try {
      const entries = await Promise.all(
        CATEGORY_CONFIG.map(async ({ key, inventoryCategory }) => {
          try {
            const response = await API.getInventoryItems(inventoryCategory, { page_size: 100 });
            const list = response?.results || response || [];
            const formatted = list.map(item => ({
              id: item.id,
              label: item.model || item.name || `#${item.id}`,
              serial_no: item.serial_no,
              quantity: item.quantity ?? 0,
              in_use: item.in_use ?? 0,
              remaining: item.remaining ?? Math.max((item.quantity ?? 0) - (item.in_use ?? 0), 0),
            }));
            return [key, formatted];
          } catch (error) {
            console.error(`Failed to load ${inventoryCategory} inventory`, error);
            return [key, []];
          }
        })
      );
      const next = createEmptyInventoryOptions();
      entries.forEach(([key, items]) => {
        next[key] = items;
      });
      setInventoryOptions(next);
    } finally {
      setInventoryLoading(false);
    }
  };

  const handleAllocationItemChange = (categoryKey, itemId) => {
    setAllocation(prev => {
      const current = prev[categoryKey];
      const selected = inventoryOptions[categoryKey]?.find(item => String(item.id) === String(itemId)) || null;
      const remaining = selected ? selected.remaining : 0;
      const adjustedQuantity = selected ? Math.min(current.quantity, remaining) : 0;
      return {
        ...prev,
        [categoryKey]: {
          itemId: itemId || '',
          quantity: adjustedQuantity,
        },
      };
    });
  };

  const handleAllocationQuantityChange = (categoryKey, value) => {
    let numeric = Math.max(Number(value) || 0, 0);
    setAllocation(prev => {
      const selected = inventoryOptions[categoryKey]?.find(item => String(item.id) === String(prev[categoryKey].itemId)) || null;
      if (selected && numeric > selected.remaining) {
        Swal.fire({
          icon: 'warning',
          title: 'Not enough stock',
          text: `Only ${selected.remaining} unit(s) remaining for ${selected.label}.`,
        });
        numeric = selected.remaining;
      }
      return {
        ...prev,
        [categoryKey]: {
          ...prev[categoryKey],
          quantity: numeric,
        },
      };
    });
  };

  const resetForm = () => {
    setAllocation(createInitialAllocations());
    setSelectedEmployee('');
    setInventoryDate(new Date().toISOString().slice(0, 10));
    setNotes('');
    setEmployeeSearch('');
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingDistribution(null);
    setIsModalOpen(false);
    resetForm();
  };

  const openCreateModal = () => {
    setEditingDistribution(null);
    resetForm();
    setIsModalOpen(true);
  };

  const mapDistributionToAllocation = (distribution) => {
    const next = createInitialAllocations();
    CATEGORY_CONFIG.forEach(({ key, quantityField }) => {
      const quantityValue = Number(distribution[quantityField] ?? 0);
      next[key] = {
        itemId: distribution[key] ? String(distribution[key]) : '',
        quantity: Number.isNaN(quantityValue) ? 0 : quantityValue,
      };
    });
    return next;
  };

  const openEditModal = (distribution) => {
    setEditingDistribution(distribution);
    setSelectedEmployee(distribution.employee ? String(distribution.employee) : '');
    setInventoryDate(distribution.inventory_date || new Date().toISOString().slice(0, 10));
    setNotes(distribution.notes || '');
    setAllocation(mapDistributionToAllocation(distribution));
    setEmployeeSearch('');
    fetchInventoryOptions();
    setIsModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedEmployee) {
      Swal.fire({
        icon: 'warning',
        title: 'Employee required',
        text: 'Please select an employee to allocate inventory.',
      });
      return;
    }

    const payload = {
      employee: selectedEmployee,
      inventory_date: inventoryDate,
      notes,
    };

    const missingSelections = [];

    let totalAllocated = 0;
    CATEGORY_CONFIG.forEach(({ key, quantityField }) => {
      const { itemId, quantity } = allocation[key];
      const normalizedQuantity = Number.isFinite(quantity) ? quantity : 0;
      totalAllocated += normalizedQuantity;
      payload[quantityField] = normalizedQuantity;
      payload[key] = normalizedQuantity > 0 ? (itemId || null) : null;
      if (normalizedQuantity > 0 && !itemId) {
        missingSelections.push(key);
      }
    });

    if (totalAllocated === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'No allocation entered',
        text: 'Please enter at least one allocation quantity.',
      });
      return;
    }

    if (missingSelections.length) {
      const labels = CATEGORY_CONFIG.filter(({ key }) => missingSelections.includes(key)).map(({ label }) => label);
      Swal.fire({
        icon: 'warning',
        title: 'Inventory item required',
        html: `<p>Please select an inventory item for:</p><ul class="text-left mt-2 list-disc list-inside">${labels.map(name => `<li>${name}</li>`).join('')}</ul>`,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      if (isEditing) {
        await API.updateInventoryDistribution(editingDistribution.id, payload);
      } else {
        await API.createInventoryDistribution(payload);
      }
      Swal.fire({
        toast: true,
        icon: 'success',
        position: 'top-end',
        title: isEditing ? 'Allocation updated' : 'Allocation recorded',
        timer: 2000,
        showConfirmButton: false,
      });
      handleCloseModal();
      if (!isEditing) {
        setFilters(prev => ({ ...prev, page: 1 }));
      }
      fetchDistributions();
      fetchInventoryOptions();
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Save failed',
        text: error.message || (isEditing ? 'Unable to update allocation' : 'Unable to create allocation'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (distribution) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Delete allocation?',
      text: `Are you sure you want to delete the distribution for ${distribution.employee_name}?`,
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      confirmButtonText: 'Delete',
    });
    if (!result.isConfirmed) return;

    try {
      await API.deleteInventoryDistribution(distribution.id);
      Swal.fire({
        toast: true,
        icon: 'success',
        position: 'top-end',
        title: 'Allocation removed',
        timer: 2000,
        showConfirmButton: false,
      });
      fetchDistributions();
      fetchInventoryOptions();
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Delete failed',
        text: error.message || 'Unable to delete allocation',
      });
    }
  };

  const filteredEmployees = useMemo(() => {
    if (!employeeSearch) return employees;
    const search = employeeSearch.toLowerCase();
    return employees.filter(emp => {
      const code = emp.employee_code?.toLowerCase() || '';
      const name = emp.full_name?.toLowerCase() || '';
      return code.includes(search) || name.includes(search);
    });
  }, [employees, employeeSearch]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(pagination.count / pagination.pageSize)),
    [pagination]
  );
  const canPrev = pagination.page > 1;
  const canNext = pagination.page < totalPages;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-blue-50 p-6">
      <div className="max-w-7xl mx-auto">
        <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
              <span className="p-3 bg-indigo-600 text-white rounded-lg shadow">
                <ClipboardList className="w-7 h-7" />
              </span>
              Inventory Allocation
            </h1>
            <p className="text-gray-600 mt-1">Assign available inventory items to employees and keep track of allocations.</p>
          </div>
          <button
            onClick={() => fetchDistributions()}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg flex items-center gap-2 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </header>

        <section className="bg-white rounded-xl shadow-lg overflow-hidden mb-8">
          <div className="px-6 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                <ClipboardList className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-800">Record New Allocation</h2>
                <p className="text-sm text-gray-500">Assign inventory items by opening the allocation form.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0077ff] hover:bg-[#0066d6] text-white px-5 py-2 transition"
            >
              <Plus className="w-4 h-4" />
              New Allocation
            </button>
          </div>
        </section>

        <section className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="px-6 py-4 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-gray-800">Allocation History</h2>
              <p className="text-sm text-gray-500">Review and manage recorded distributions.</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="search"
                placeholder="Search by name or EMP ID"
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value, page: 1 }))}
                className="rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">EMP ID</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Designation</th>
                  {CATEGORY_CONFIG.map(({ key, label }) => (
                  <th key={key} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">{label}</th>
                ))}
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Notes</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td colSpan={CATEGORY_CONFIG.length + 6} className="px-6 py-12 text-center text-gray-500">
                      <RefreshCw className="w-6 h-6 animate-spin inline-block mr-2" /> Loading...
                    </td>
                  </tr>
                ) : distributions.length === 0 ? (
                  <tr>
                    <td colSpan={CATEGORY_CONFIG.length + 6} className="px-6 py-12 text-center text-gray-500">
                      No allocations found. Record a new distribution above.
                    </td>
                  </tr>
                ) : (
                  distributions.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-3 text-sm text-gray-700">{item.inventory_date}</td>
                      <td className="px-6 py-3 text-sm text-gray-700 font-semibold">{item.employee_code}</td>
                      <td className="px-6 py-3 text-sm text-gray-700">{item.employee_name}</td>
                      <td className="px-6 py-3 text-sm text-gray-500">{item.employee_designation}</td>
                      {CATEGORY_CONFIG.map(({ key, quantityField, itemField }) => {
                        const quantity = item[quantityField] ?? 0;
                        const itemInfo = item[itemField];
                        return (
                          <td key={key} className="px-6 py-3 text-sm text-left text-gray-700">
                            <div className="font-semibold text-gray-900">Qty: {quantity}</div>
                            {itemInfo ? (
                              <div className="text-xs text-gray-500">
                                {itemInfo.label || 'Item'}{itemInfo.serial_no ? ` • ${itemInfo.serial_no}` : ''}
                              </div>
                            ) : (
                              <div className="text-xs text-gray-400">No item selected</div>
                            )}
                          </td>
                        );
                      })}
                      <td className="px-6 py-3 text-sm text-gray-500 max-w-xs whitespace-pre-wrap">{item.notes || '—'}</td>
                      <td className="px-6 py-3 text-sm text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openEditModal(item)}
                            className="p-2 rounded-full text-blue-600 hover:bg-blue-50"
                            title="Edit allocation"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(item)}
                            className="p-2 rounded-full text-red-600 hover:bg-red-50"
                            title="Delete allocation"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t bg-gray-50">
            <div className="text-sm text-gray-700 space-y-1">
              <p>
                Showing <span className="font-medium">{pagination.count > 0 ? (pagination.page - 1) * pagination.pageSize + 1 : 0}</span> to{' '}
                <span className="font-medium">{Math.min(pagination.page * pagination.pageSize, pagination.count)}</span> of <span className="font-medium">{pagination.count}</span> allocations
              </p>
              <p>
                Page totals — {CATEGORY_CONFIG.map(({ key, label, quantityField }, index) => (
                  <span key={key}>
                    {index > 0 && ' • '}
                    <span className="font-semibold">{label}:</span> {distributions.reduce((sum, item) => sum + (Number(item[quantityField]) || 0), 0)}
                  </span>
                ))}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-700">Rows per page:</label>
              <select
                value={pagination.pageSize}
                onChange={(e) => setFilters(prev => ({ ...prev, page_size: Number(e.target.value), page: 1 }))}
                className="px-2 py-1 border border-gray-300 rounded-md text-sm"
              >
                {[10, 25, 50].map(size => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
              <div className="flex items-center gap-1 ml-2">
                <button
                  onClick={() => canPrev && setFilters(prev => ({ ...prev, page: 1 }))}
                  disabled={!canPrev}
                  className="px-2 py-1 border bg-[#FFB502] text-white rounded disabled:opacity-50"
                  title="First"
                >
                  «
                </button>
                <button
                  onClick={() => canPrev && setFilters(prev => ({ ...prev, page: prev.page - 1 }))}
                  disabled={!canPrev}
                  className="px-2 py-1 border bg-[#0075f9] text-white rounded disabled:opacity-50"
                  title="Previous"
                >
                  ‹
                </button>
                <span className="px-2 text-sm">Page {pagination.page} of {totalPages}</span>
                <button
                  onClick={() => canNext && setFilters(prev => ({ ...prev, page: prev.page + 1 }))}
                  disabled={!canNext}
                  className="px-2 py-1 border bg-[#0075f9] text-white rounded disabled:opacity-50"
                  title="Next"
                >
                  ›
                </button>
                <button
                  onClick={() => canNext && setFilters(prev => ({ ...prev, page: totalPages }))}
                  disabled={!canNext}
                  className="px-2 py-1 border bg-[#FFB502] text-white rounded disabled:opacity-50"
                  title="Last"
                >
                  »
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4 py-6">
          <div className="w-full max-w-5xl bg-white rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
              <div>
                <h2 className="text-2xl font-semibold">{isEditing ? 'Edit Inventory Allocation' : 'New Inventory Allocation'}</h2>
                <p className="text-sm text-blue-100 mt-1">Select the employee and assign available stock items in one go.</p>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                className="p-2 rounded-full hover:bg-white/10 transition"
                aria-label="Close allocation dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="px-6 py-6 space-y-6 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Employee</label>
                  <input
                    type="search"
                    placeholder="Search employee"
                    value={employeeSearch}
                    onChange={(e) => setEmployeeSearch(e.target.value)}
                    className="w-full mb-2 rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <select
                    value={selectedEmployee}
                    onChange={(e) => setSelectedEmployee(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select employee</option>
                    {filteredEmployees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.employee_code ? `${emp.employee_code} — ` : ''}{emp.full_name || emp.user?.email}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Inventory Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="date"
                      value={inventoryDate}
                      onChange={(e) => setInventoryDate(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-10 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-700 mb-3">Allocation Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {CATEGORY_CONFIG.map(({ key, label }) => {
                    const options = inventoryOptions[key] || [];
                    const selectedOption = options.find(item => String(item.id) === String(allocation[key].itemId));
                    const remaining = selectedOption ? selectedOption.remaining : 0;
                    return (
                      <div key={key} className="bg-gray-50 rounded-lg p-4 border border-gray-100 space-y-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-600 mb-1">{label}</label>
                          <select
                            value={allocation[key].itemId}
                            onChange={(e) => handleAllocationItemChange(key, e.target.value)}
                            className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            disabled={inventoryLoading || options.length === 0}
                          >
                            <option value="">Select {label}</option>
                            {options.map(option => (
                              <option key={option.id} value={option.id}>
                                {option.label}{option.serial_no ? ` — ${option.serial_no}` : ''} (Remaining: {option.remaining})
                              </option>
                            ))}
                          </select>
                          {inventoryLoading && (
                            <p className="mt-1 text-xs text-gray-500">Loading available items…</p>
                          )}
                          {!inventoryLoading && options.length === 0 && (
                            <p className="mt-1 text-xs text-amber-600">No inventory items available.</p>
                          )}
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-500 mb-1">Quantity</label>
                          <input
                            type="number"
                            min={0}
                            value={allocation[key].quantity}
                            onChange={(e) => handleAllocationQuantityChange(key, e.target.value)}
                            className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            disabled={!allocation[key].itemId}
                          />
                          {allocation[key].itemId && (
                            <p className="mt-1 text-xs text-gray-500">Remaining stock: {remaining}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Optional notes about this allocation"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end sm:items-center">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100"
                >
                  Clear Fields
                </button>
                <div className="flex gap-3 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="w-full sm:w-auto px-4 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <Plus className="w-4 h-4" />
                    {isSubmitting ? 'Saving...' : isEditing ? 'Update Allocation' : 'Record Allocation'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
