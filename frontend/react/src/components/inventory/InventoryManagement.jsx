import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  Plus,
  Pencil,
  Trash2,
  Eye,
  RefreshCw,
  Search,
} from 'lucide-react';
import Swal from 'sweetalert2';
import API from '../../api.config';

const CATEGORY_CONFIG = {
  cpu: {
    label: 'CPU',
    description: 'Manage desktop processors and configurations',
    columns: [
      { key: 'model', label: 'Model' },
      { key: 'ram', label: 'RAM' },
      { key: 'rom', label: 'ROM' },
      { key: 'serial_no', label: 'Serial No.' },
      { key: 'quantity', label: 'Qty', className: 'text-right' },
    ],
    fields: [
      { name: 'model', label: 'Model', type: 'text', required: true },
      { name: 'ram', label: 'RAM', type: 'text', required: true },
      { name: 'rom', label: 'ROM', type: 'text', required: true },
      { name: 'serial_no', label: 'Serial Number', type: 'text', required: true },
      { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 0 },
      { name: 'description', label: 'Description', type: 'textarea' },
    ],
  },
  laptop: {
    label: 'Laptop',
    description: 'Manage laptops issued to employees',
    columns: [
      { key: 'model', label: 'Model' },
      { key: 'ram', label: 'RAM' },
      { key: 'rom', label: 'ROM' },
      { key: 'serial_no', label: 'Serial No.' },
      { key: 'quantity', label: 'Qty', className: 'text-right' },
    ],
    fields: [
      { name: 'model', label: 'Model', type: 'text', required: true },
      { name: 'ram', label: 'RAM', type: 'text', required: true },
      { name: 'rom', label: 'ROM', type: 'text', required: true },
      { name: 'serial_no', label: 'Serial Number', type: 'text', required: true },
      { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 0 },
      { name: 'description', label: 'Description', type: 'textarea' },
    ],
  },
  lcd: {
    label: 'LCD',
    description: 'Monitor inventory and availability',
    columns: [
      { key: 'model', label: 'Model' },
      { key: 'serial_no', label: 'Serial No.' },
      { key: 'quantity', label: 'Qty', className: 'text-right' },
    ],
    fields: [
      { name: 'model', label: 'Model', type: 'text', required: true },
      { name: 'serial_no', label: 'Serial Number', type: 'text', required: true },
      { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 0 },
      { name: 'description', label: 'Description', type: 'textarea' },
    ],
  },
  keyboard: {
    label: 'Keyboard',
    description: 'Track keyboard peripherals',
    columns: [
      { key: 'model', label: 'Model' },
      { key: 'serial_no', label: 'Serial No.' },
      { key: 'quantity', label: 'Qty', className: 'text-right' },
    ],
    fields: [
      { name: 'model', label: 'Model', type: 'text', required: true },
      { name: 'serial_no', label: 'Serial Number', type: 'text', required: true },
      { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 0 },
      { name: 'description', label: 'Description', type: 'textarea' },
    ],
  },
  mouse: {
    label: 'Mouse',
    description: 'Track mouse peripherals',
    columns: [
      { key: 'model', label: 'Model' },
      { key: 'serial_no', label: 'Serial No.' },
      { key: 'quantity', label: 'Qty', className: 'text-right' },
    ],
    fields: [
      { name: 'model', label: 'Model', type: 'text', required: true },
      { name: 'serial_no', label: 'Serial Number', type: 'text', required: true },
      { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 0 },
      { name: 'description', label: 'Description', type: 'textarea' },
    ],
  },
  other: {
    label: 'Other',
    description: 'Track miscellaneous inventory items',
    columns: [
      { key: 'name', label: 'Name' },
      { key: 'serial_no', label: 'Serial No.' },
      { key: 'quantity', label: 'Qty', className: 'text-right' },
    ],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'serial_no', label: 'Serial Number', type: 'text', required: true },
      { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 0 },
      { name: 'description', label: 'Description', type: 'textarea' },
    ],
  },
  cable: {
    label: 'Cable',
    description: 'Track power and data cables',
    columns: [
      { key: 'model', label: 'Model' },
      { key: 'serial_no', label: 'Serial No.' },
      { key: 'quantity', label: 'Qty', className: 'text-right' },
    ],
    fields: [
      { name: 'model', label: 'Model', type: 'text', required: true },
      { name: 'serial_no', label: 'Serial Number', type: 'text', required: true },
      { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 0 },
      { name: 'description', label: 'Description', type: 'textarea' },
    ],
  },
  headset: {
    label: 'Headset',
    description: 'Track headsets and audio equipment',
    columns: [
      { key: 'model', label: 'Model' },
      { key: 'serial_no', label: 'Serial No.' },
      { key: 'quantity', label: 'Qty', className: 'text-right' },
    ],
    fields: [
      { name: 'model', label: 'Model', type: 'text', required: true },
      { name: 'serial_no', label: 'Serial Number', type: 'text', required: true },
      { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 0 },
      { name: 'description', label: 'Description', type: 'textarea' },
    ],
  },
};

const CATEGORY_ORDER = Object.keys(CATEGORY_CONFIG);

function getInitialFormState(category) {
  const fields = CATEGORY_CONFIG[category]?.fields || [];
  return fields.reduce((acc, field) => {
    acc[field.name] = '';
    if (field.type === 'number') acc[field.name] = 0;
    return acc;
  }, {});
}

function InventoryFormModal({
  category,
  isOpen,
  mode = 'create',
  initialData = null,
  onClose,
  onSubmit,
}) {
  const fields = CATEGORY_CONFIG[category]?.fields || [];
  const [formData, setFormData] = useState(() => initialData || getInitialFormState(category));

  useEffect(() => {
    setFormData(initialData || getInitialFormState(category));
  }, [category, initialData]);

  if (!isOpen) return null;

  const handleChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...formData };
    fields.forEach(field => {
      if (field.type === 'number' && payload[field.name] !== undefined) {
        payload[field.name] = Number(payload[field.name]);
      }
    });
    await onSubmit(payload);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-2xl bg-white rounded-xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b">
          <h2 className="text-xl font-semibold text-gray-800 bg-amber-700">
            {mode === 'create' ? `Add ${CATEGORY_CONFIG[category].label}` : `Edit ${CATEGORY_CONFIG[category].label}`}
          </h2>
          <p className="text-sm text-gray-500 mt-1">{CATEGORY_CONFIG[category].description}</p>
        </div>
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
          {fields.map(field => (
            <div key={field.name}>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {field.label}
                {field.required && <span className="text-red-500 ml-1">*</span>}
              </label>
              {field.type === 'textarea' ? (
                <textarea
                  className="w-full rounded-lg border border-gray-300 px-3 py-2  focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  value={formData[field.name] ?? ''}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                />
              ) : (
                <input
                  type={field.type}
                  min={field.min}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={formData[field.name] ?? (field.type === 'number' ? 0 : '')}
                  onChange={(e) => handleChange(field.name, field.type === 'number' ? e.target.valueAsNumber || 0 : e.target.value)}
                  required={field.required}
                />
              )}
            </div>
          ))}
        </form>
        <div className="px-6 py-4 bg-gray-50 border-t flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            onClick={handleSubmit}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 flex items-center gap-2"
          >
            <Package className="w-4 h-4" />
            {mode === 'create' ? 'Create' : 'Update'}
          </button>
        </div>
      </div>
    </div>
  );
}

function InventoryDetailModal({ category, item, onClose }) {
  if (!item) return null;
  const fields = CATEGORY_CONFIG[category]?.fields || [];
  const detailFields = fields.filter(f => f.name !== 'description');

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-xl bg-white rounded-xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b flex justify-between items-center">
          <div>
            <h2 className="text-xl font-semibold text-gray-800">{CATEGORY_CONFIG[category].label} Details</h2>
            <p className="text-sm text-gray-500 mt-1">Serial: {item.serial_no || item.name}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>
        <div className="px-6 py-5 space-y-4 max-h-[60vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {detailFields.map(field => (
              <div key={field.name} className="bg-gray-50 rounded-lg p-4">
                <p className="text-xs uppercase text-gray-500 font-semibold">{field.label}</p>
                <p className="mt-1 text-gray-800 font-medium">{item[field.name] ?? '—'}</p>
              </div>
            ))}
            <div className="bg-gray-50 rounded-lg p-4 sm:col-span-2">
              <p className="text-xs uppercase text-gray-500 font-semibold">Description</p>
              <p className="mt-1 text-gray-700 whitespace-pre-wrap">{item.description || 'No description provided.'}</p>
            </div>
          </div>
        </div>
        <div className="px-6 py-4 bg-gray-50 border-t text-right">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default function InventoryManagement() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('cpu');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isFetching, setIsFetching] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [activeItem, setActiveItem] = useState(null);
  const [detailItem, setDetailItem] = useState(null);

  const config = CATEGORY_CONFIG[selectedCategory];
  const totalPages = useMemo(() => Math.max(1, Math.ceil(totalCount / pageSize)), [totalCount, pageSize]);
  const canPrev = currentPage > 1;
  const canNext = currentPage < totalPages;

  useEffect(() => {
    const currentUser = API.getCurrentUser();
    setUser(currentUser);
    if (!currentUser || (currentUser.role !== 'HR' && currentUser.role !== 'ADMIN' && !currentUser.is_superuser)) {
      Swal.fire({
        icon: 'warning',
        title: 'Access Restricted',
        text: 'Inventory management is limited to HR/Admin users.',
      }).then(() => navigate('/dashboard'));
    }
  }, [navigate]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
    return () => clearTimeout(t);
  }, [searchTerm]);

  useEffect(() => {
    fetchItems(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory]);

  useEffect(() => {
    if (!user) return;
    fetchItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, pageSize, debouncedSearch]);

  const fetchItems = async (categoryChanged = false) => {
    if (categoryChanged) {
      setLoading(true);
      setCurrentPage(1);
    } else {
      setIsFetching(true);
    }
    try {
      const params = {
        page: categoryChanged ? 1 : currentPage,
        page_size: pageSize,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      const response = await API.getInventoryItems(selectedCategory, params);
      const list = response?.results || response || [];
      setItems(list);
      setTotalCount(typeof response?.count === 'number' ? response.count : list.length);
    } catch (error) {
      console.error('Failed to fetch inventory:', error);
      Swal.fire({
        icon: 'error',
        title: 'Failed to load',
        text: error.message || 'Unable to load inventory items',
      });
    } finally {
      setLoading(false);
      setIsFetching(false);
    }
  };

  const handleOpenCreate = () => {
    setModalMode('create');
    setActiveItem(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setModalMode('edit');
    setActiveItem(item);
    setIsModalOpen(true);
  };

  const handleDelete = async (item) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: `Delete ${config.label}?`,
      html: `<p class="text-gray-700">Serial No: <strong>${item.serial_no || item.name}</strong></p><p class="text-sm text-gray-500 mt-2">This action cannot be undone.</p>`,
      showCancelButton: true,
      confirmButtonText: 'Delete',
      confirmButtonColor: '#dc2626',
    });

    if (!result.isConfirmed) return;

    try {
      await API.deleteInventoryItem(selectedCategory, item.id);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: `${config.label} deleted`,
        timer: 2000,
        showConfirmButton: false,
      });
      fetchItems();
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Delete failed',
        text: error.message || 'Unable to delete item',
      });
    }
  };

  const handleSubmit = async (data) => {
    try {
      if (modalMode === 'create') {
        await API.createInventoryItem(selectedCategory, data);
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: `${config.label} added`,
          timer: 2000,
          showConfirmButton: false,
        });
      } else if (activeItem) {
        await API.updateInventoryItem(selectedCategory, activeItem.id, data);
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: `${config.label} updated`,
          timer: 2000,
          showConfirmButton: false,
        });
      }
      setIsModalOpen(false);
      setActiveItem(null);
      fetchItems();
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Save failed',
        text: error.message || 'Unable to save item',
      });
    }
  };

  const handleRefresh = () => {
    setSearchTerm('');
    setCurrentPage(1);
    fetchItems(true);
  };

  const startIndex = totalCount > 0 ? (currentPage - 1) * pageSize + 1 : 0;
  const endIndex = Math.min(currentPage * pageSize, totalCount);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6">
      <div className="max-w-7xl mx-auto">
        <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
              <span className="p-3 bg-blue-600 text-white rounded-lg shadow">
                <Package className="w-7 h-7" />
              </span>
              Inventory Management
            </h1>
            <p className="text-gray-600 mt-1">Manage hardware and accessories for the organization</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                placeholder="Search by model, serial number..."
                className="pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white shadow-sm"
              />
            </div>
            <button
              onClick={handleRefresh}
              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg flex items-center gap-2 transition"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              onClick={handleOpenCreate}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 shadow"
            >
              <Plus className="w-4 h-4" />
              Add {config.label}
            </button>
          </div>
        </header>

        <section className="mb-6">
          <div className="flex flex-wrap gap-3">
            {CATEGORY_ORDER.map(category => (
              <button
                key={category}
                onClick={() => {
                  setSelectedCategory(category);
                  setCurrentPage(1);
                  setSearchTerm('');
                  setDebouncedSearch('');
                }}
                className={`px-4 py-2 rounded-full border transition shadow-sm ${
                  selectedCategory === category
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-blue-50'
                }`}
              >
                {CATEGORY_CONFIG[category].label}
              </button>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="px-6 py-4 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-[#f4c24f] text-white">
            <div>
              <h2 className="text-xl font-semibold text-white">{config.label} Inventory</h2>
              <p className="text-sm text-white">{config.description}</p>
            </div>
            <div className="text-sm text-white">
              Showing <span className="font-semibold text-white">{totalCount > 0 ? startIndex : 0}</span> - <span className="font-semibold text-white">{endIndex}</span> of{' '}
              <span className="font-semibold text-white">{totalCount}</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-[#0077ff] ">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-white">#</th>
                  {config.columns.map(col => (
                    <th
                      key={col.key}
                      className={`px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white ${col.className || 'text-left'}`}
                    >
                      {col.label}
                    </th>
                  ))}
                  <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wider text-white">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td colSpan={config.columns.length + 2} className="px-6 py-12 text-center text-gray-500">
                      <RefreshCw className="w-6 h-6 animate-spin inline-block mr-2" /> Loading...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={config.columns.length + 2} className="px-6 py-12 text-center text-gray-500">
                      No items found. Try adjusting your filters or add new inventory.
                    </td>
                  </tr>
                ) : (
                  items.map((item, index) => (
                    <tr key={item.id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-3 text-sm text-gray-500">{startIndex + index}</td>
                      {config.columns.map(col => (
                        <td key={col.key} className={`px-6 py-3 text-sm text-gray-700 ${col.className || ''}`}>
                          {col.key === 'quantity' ? (
                            <span className="font-semibold text-gray-900">{item[col.key]}</span>
                          ) : (
                            item[col.key] ?? '—'
                          )}
                        </td>
                      ))}
                      <td className="px-6 py-3 text-right text-sm">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => setDetailItem(item)}
                            className="p-2 rounded-full text-blue-600 hover:bg-blue-50"
                            title="View details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-2 rounded-full text-green-600 hover:bg-green-50"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(item)}
                            className="p-2 rounded-full text-red-600 hover:bg-red-50"
                            title="Delete"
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
            <div className="text-sm text-gray-700">
              Showing <span className="font-medium">{totalCount > 0 ? startIndex : 0}</span> to{' '}
              <span className="font-medium">{endIndex}</span> of <span className="font-medium">{totalCount}</span> items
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
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={!canPrev || isFetching}
                  className="px-2 py-1 border bg-[#FFB502] text-white rounded disabled:opacity-50"
                  title="First"
                >
                  «
                </button>
                <button
                  onClick={() => canPrev && !isFetching && setCurrentPage(prev => prev - 1)}
                  disabled={!canPrev || isFetching}
                  className="px-2 py-1 border bg-[#0075f9] text-white rounded disabled:opacity-50"
                  title="Previous"
                >
                  ‹
                </button>
                <span className="px-2 text-sm">Page {currentPage} of {totalPages}</span>
                <button
                  onClick={() => canNext && !isFetching && setCurrentPage(prev => prev + 1)}
                  disabled={!canNext || isFetching}
                  className="px-2 py-1 border bg-[#0075f9] text-white rounded disabled:opacity-50"
                  title="Next"
                >
                  ›
                </button>
                <button
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={!canNext || isFetching}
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

      <InventoryFormModal
        category={selectedCategory}
        isOpen={isModalOpen}
        mode={modalMode}
        initialData={modalMode === 'edit' ? activeItem : null}
        onClose={() => { setIsModalOpen(false); setActiveItem(null); }}
        onSubmit={handleSubmit}
      />

      <InventoryDetailModal
        category={selectedCategory}
        item={detailItem}
        onClose={() => setDetailItem(null)}
      />
    </div>
  );
}
