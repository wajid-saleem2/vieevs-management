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
  { key: 'cpu', label: 'CPU', inventoryCategory: 'cpu' },
  { key: 'laptop', label: 'Laptop', inventoryCategory: 'laptop' },
  { key: 'lcd', label: 'LCD', inventoryCategory: 'lcd' },
  { key: 'headset', label: 'Headset', inventoryCategory: 'headset' },
  { key: 'keyboard', label: 'Keyboard', inventoryCategory: 'keyboard' },
  { key: 'mouse', label: 'Mouse', inventoryCategory: 'mouse' },
  { key: 'other', label: 'Other', inventoryCategory: 'other' },
  { key: 'cable', label: 'Cables', inventoryCategory: 'cable' },
];

const CATEGORY_KEYS = CATEGORY_CONFIG.map(({ key }) => key);

const generateTempId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tmp_${Math.random().toString(36).slice(2, 10)}`;
};

const createLineEntry = (overrides = {}) => ({
  id: generateTempId(),
  itemId: '',
  quantity: 0,
  ...overrides,
});

const createInitialAllocations = () => CATEGORY_CONFIG.reduce((acc, { key }) => {
  acc[key] = [];
  return acc;
}, {});

const createBlankAllocations = () => {
  const base = createInitialAllocations();
  CATEGORY_KEYS.forEach(key => {
    base[key] = [createLineEntry()];
  });
  return base;
};

const createEmptyInventoryOptions = () => CATEGORY_CONFIG.reduce((acc, { key }) => {
  acc[key] = [];
  return acc;
}, {});

const normalizeDistribution = (distribution) => {
  const categoryLines = CATEGORY_CONFIG.reduce((acc, { key }) => {
    acc[key] = [];
    return acc;
  }, {});
  const categoryTotals = CATEGORY_CONFIG.reduce((acc, { key }) => {
    acc[key] = 0;
    return acc;
  }, {});

  (distribution.lines || []).forEach(line => {
    if (!categoryLines[line.category]) return;
    const quantity = Number(line.quantity) || 0;
    categoryLines[line.category].push({
      id: line.id,
      inventoryItem: line.inventory_item ?? line.inventory_item_id,
      quantity,
      detail: line.inventory_item_detail || null,
    });
    categoryTotals[line.category] += quantity;
  });

  return {
    ...distribution,
    categoryLines,
    categoryTotals,
  };
};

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
  const [allocation, setAllocation] = useState(() => createBlankAllocations());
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
      const normalized = data.map(normalizeDistribution);
      setDistributions(normalized);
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

  const handleAllocationItemChange = (categoryKey, lineId, itemId) => {
    setAllocation(prev => {
      if (itemId) {
        const duplicate = prev[categoryKey].some(
          line => line.id !== lineId && String(line.itemId) === String(itemId)
        );
        if (duplicate) {
          Swal.fire({
            icon: 'warning',
            title: 'Duplicate selection',
            text: 'This inventory item is already selected for the category.',
          });
          return prev;
        }
      }

      const options = inventoryOptions[categoryKey] || [];
      const selected = options.find(item => String(item.id) === String(itemId)) || null;
      const remaining = selected ? selected.remaining : 0;
      return {
        ...prev,
        [categoryKey]: prev[categoryKey].map(line => {
          if (line.id !== lineId) return line;
          return {
            ...line,
            itemId: itemId || '',
            quantity: itemId ? Math.min(line.quantity, remaining) : 0,
          };
        }),
      };
    });
  };

  const handleAllocationQuantityChange = (categoryKey, lineId, value) => {
    let numeric = Math.max(Number(value) || 0, 0);
    setAllocation(prev => {
      const options = inventoryOptions[categoryKey] || [];
      const selectedLine = prev[categoryKey].find(line => line.id === lineId);
      const selectedItem = selectedLine ? options.find(item => String(item.id) === String(selectedLine.itemId)) : null;
      if (selectedItem && numeric > selectedItem.remaining) {
        Swal.fire({
          icon: 'warning',
          title: 'Not enough stock',
          text: `Only ${selectedItem.remaining} unit(s) remaining for ${selectedItem.label}.`,
        });
        numeric = selectedItem.remaining;
      }
      return {
        ...prev,
        [categoryKey]: prev[categoryKey].map(line => (
          line.id === lineId
            ? { ...line, quantity: numeric }
            : line
        )),
      };
    });
  };

  const addLineEntry = (categoryKey) => {
    setAllocation(prev => ({
      ...prev,
      [categoryKey]: [...prev[categoryKey], createLineEntry()],
    }));
  };

  const removeLineEntry = (categoryKey, lineId) => {
    setAllocation(prev => {
      const nextLines = prev[categoryKey].filter(line => line.id !== lineId);
      return {
        ...prev,
        [categoryKey]: nextLines.length > 0 ? nextLines : [createLineEntry()],
      };
    });
  };

  const resetForm = () => {
    setAllocation(createBlankAllocations());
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
    const linesByCategory = createInitialAllocations();
    CATEGORY_KEYS.forEach(key => {
      linesByCategory[key] = [];
    });
    (distribution.lines || []).forEach(line => {
      const categoryKey = line.category;
      if (!linesByCategory[categoryKey]) return;
      const quantityValue = Number(line.quantity ?? 0);
      linesByCategory[categoryKey].push({
        id: generateTempId(),
        persistedId: line.id,
        itemId: line.inventory_item ? String(line.inventory_item) : String(line.inventory_item_id || ''),
        quantity: Number.isNaN(quantityValue) ? 0 : quantityValue,
      });
    });
    CATEGORY_KEYS.forEach(key => {
      if (linesByCategory[key].length === 0) {
        linesByCategory[key] = [createLineEntry()];
      }
    });
    return linesByCategory;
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
      lines: [],
    };

    const missingSelections = new Set();
    const duplicateSelections = new Set();
    const duplicatePairs = new Set();
    let totalAllocated = 0;

    CATEGORY_KEYS.forEach(categoryKey => {
      allocation[categoryKey].forEach(line => {
        const quantity = Number.isFinite(line.quantity) ? line.quantity : 0;
        if (quantity > 0 && line.itemId) {
          const parsed = Number(line.itemId);
          const inventoryItem = Number.isNaN(parsed) ? line.itemId : parsed;
          const pairKey = `${categoryKey}:${inventoryItem}`;
          if (duplicatePairs.has(pairKey)) {
            duplicateSelections.add(categoryKey);
            return;
          }
          duplicatePairs.add(pairKey);
          payload.lines.push({
            category: categoryKey,
            inventory_item: inventoryItem,
            quantity,
          });
          totalAllocated += quantity;
        } else if (quantity > 0 && !line.itemId) {
          missingSelections.add(categoryKey);
        }
      });
    });

    if (totalAllocated === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'No allocation entered',
        text: 'Please enter at least one allocation quantity.',
      });
      return;
    }

    if (missingSelections.size) {
      const missingLabels = CATEGORY_CONFIG
        .filter(({ key }) => missingSelections.has(key))
        .map(({ label }) => label);
      Swal.fire({
        icon: 'warning',
        title: 'Inventory item required',
        html: `<p>Please select an inventory item for:</p><ul class="text-left mt-2 list-disc list-inside">${missingLabels.map(name => `<li>${name}</li>`).join('')}</ul>`,
      });
      return;
    }

    if (duplicateSelections.size) {
      const duplicateLabels = CATEGORY_CONFIG
        .filter(({ key }) => duplicateSelections.has(key))
        .map(({ label }) => label);
      Swal.fire({
        icon: 'warning',
        title: 'Duplicate item selected',
        html: `<p>Each inventory item can only be allocated once per category.</p><ul class="text-left mt-2 list-disc list-inside">${duplicateLabels.map(name => `<li>${name}</li>`).join('')}</ul>`,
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
            <table className="min-w-full divide-y divide-gray-200 table-fixed">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 w-24">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 w-24">EMP ID</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 w-36">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 w-36">Designation</th>
                  {CATEGORY_CONFIG.map(({ key, label }) => (
                  <th key={key} className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 w-60">{label}</th>
                ))}
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 w-60">Notes</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500 w-32">Actions</th>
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
                      {CATEGORY_CONFIG.map(({ key }) => {
                        const categoryTotal = item.categoryTotals?.[key] || 0;
                        const lines = item.categoryLines?.[key] || [];
                        return (
                          <td key={key} className="px-6 py-3 text-sm text-left text-gray-700 align-top">
                            <div className="font-semibold text-gray-900">Total Qty: {categoryTotal}</div>
                            {lines.length ? (
                              <ul className="mt-1 space-y-2 text-xs text-gray-600">
                                {lines.map(line => {
                                  const detail = line.detail;
                                  const label = detail?.label || `Item #${line.inventoryItem}`;
                                  const serial = detail?.serial_no ? ` • ${detail.serial_no}` : '';
                                  const extra = detail?.spec_text || detail?.name;
                                  return (
                                    <li key={line.id} className="flex flex-col gap-1 border border-gray-200 rounded-md p-2 bg-gray-50">
                                      <div className="flex items-start justify-between gap-2">
                                        <span className="font-medium text-gray-800 break-words">{label}{serial}</span>
                                        <span className="text-gray-700 font-semibold whitespace-nowrap">× {line.quantity}</span>
                                      </div>
                                      {extra && (
                                        <div className="text-[11px] text-gray-500 break-words">{extra}</div>
                                      )}
                                    </li>
                                  );
                                })}
                              </ul>
                            ) : (
                              <div className="mt-1 text-xs text-gray-400">No item selected</div>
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
                Page totals — {CATEGORY_CONFIG.map(({ key, label }, index) => (
                  <span key={key}>
                    {index > 0 && ' • '}
                    <span className="font-semibold">{label}:</span> {distributions.reduce((sum, item) => sum + (Number(item.categoryTotals?.[key]) || 0), 0)}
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
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-semibold text-gray-700">Allocation Details</h3>
                  <p className="text-sm text-gray-500">Add multiple items per category as needed.</p>
                </div>
                <div className="space-y-6">
                  {CATEGORY_CONFIG.map(({ key, label }) => {
                    const options = inventoryOptions[key] || [];
                    const lines = allocation[key] || [];
                    return (
                      <div key={key} className="bg-gray-50 rounded-xl border border-gray-100 p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <h4 className="text-md font-semibold text-gray-700">{label}</h4>
                            <p className="text-xs text-gray-500">Select one or more items to allocate.</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => addLineEntry(key)}
                            className="inline-flex items-center gap-1 text-sm text-[#0077ff] hover:text-[#0066d6]"
                          >
                            <Plus className="w-4 h-4" /> Add {label}
                          </button>
                        </div>

                        {lines.length === 0 && (
                          <div className="rounded-lg border border-dashed border-gray-300 p-4 text-sm text-gray-500">
                            No {label.toLowerCase()} allocated yet.
                          </div>
                        )}

                        <div className="space-y-4">
                          {lines.map(line => {
                            const selectedOption = options.find(item => String(item.id) === String(line.itemId));
                            const remaining = selectedOption ? selectedOption.remaining : 0;
                            return (
                              <div key={line.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                                <div className="grid gap-3 sm:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_auto] sm:items-end">
                                  <div>
                                    <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Inventory Item</label>
                                    <select
                                      value={line.itemId}
                                      onChange={(e) => handleAllocationItemChange(key, line.id, e.target.value)}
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
                                    <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Quantity</label>
                                    <input
                                      type="number"
                                      min={0}
                                      value={line.quantity}
                                      onChange={(e) => handleAllocationQuantityChange(key, line.id, e.target.value)}
                                      className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                      disabled={!line.itemId}
                                    />
                                    {line.itemId && (
                                      <p className="mt-1 text-xs text-gray-500">Remaining stock: {remaining}</p>
                                    )}
                                  </div>

                                  <div className="sm:self-center">
                                    <button
                                      type="button"
                                      onClick={() => removeLineEntry(key, line.id)}
                                      className="inline-flex items-center gap-1 text-sm text-red-600 hover:text-red-700"
                                      disabled={lines.length === 1 && !line.itemId && line.quantity === 0}
                                    >
                                      <Trash2 className="w-4 h-4" /> Remove
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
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
