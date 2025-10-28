import { useState, useEffect, useRef } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import API from '../../api.config';

const BankSearchDropdown = ({ value, onChange, required = false, disabled = false }) => {
  const [banks, setBanks] = useState([]);
  const [filteredBanks, setFilteredBanks] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedBank, setSelectedBank] = useState(null);
  const dropdownRef = useRef(null);

  // Fetch banks on mount
  useEffect(() => {
    fetchBanks();
  }, []);

  // Set selected bank when value changes
  useEffect(() => {
    if (value && banks.length > 0) {
      const bank = banks.find(b => b.id === value || b.name === value);
      setSelectedBank(bank);
      if (bank) {
        setSearchTerm(bank.name);
      }
    } else if (!value) {
      setSelectedBank(null);
      setSearchTerm('');
    }
  }, [value, banks]);

  // Filter banks based on search term
  useEffect(() => {
    if (searchTerm.trim()) {
      const filtered = banks.filter(bank =>
        bank.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        bank.bank_code.includes(searchTerm)
      );
      setFilteredBanks(filtered);
    } else {
      setFilteredBanks(banks);
    }
  }, [searchTerm, banks]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchBanks = async () => {
    setLoading(true);
    try {
      const data = await API.getBanks();
      setBanks(data);
      setFilteredBanks(data);
    } catch (error) {
      console.error('Failed to fetch banks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (bank) => {
    setSelectedBank(bank);
    setSearchTerm(bank.name);
    setIsOpen(false);
    // Pass bank object with id, name, and bank_code
    onChange(bank);
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    setIsOpen(true);
    
    // If user clears the input, clear selection
    if (!value) {
      setSelectedBank(null);
      onChange(null);
    }
  };

  const handleInputFocus = () => {
    setIsOpen(true);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="relative">
        <input
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          placeholder="Search bank by name or code..."
          disabled={disabled}
          required={required}
          className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 pointer-events-none">
          <Search className="w-4 h-4 text-gray-400" />
          <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </div>

      {/* Selected bank info */}
      {selectedBank && !isOpen && (
        <div className="mt-1 text-xs text-gray-600">
          Bank Code: <span className="font-semibold">{selectedBank.bank_code}</span>
        </div>
      )}

      {/* Dropdown list */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {loading ? (
            <div className="px-4 py-3 text-center text-gray-500">Loading banks...</div>
          ) : filteredBanks.length === 0 ? (
            <div className="px-4 py-3 text-center text-gray-500">
              No banks found
            </div>
          ) : (
            filteredBanks.map((bank) => (
              <button
                key={bank.id}
                type="button"
                onClick={() => handleSelect(bank)}
                className={`w-full px-4 py-2 text-left hover:bg-blue-50 transition-colors ${
                  selectedBank?.id === bank.id ? 'bg-blue-100' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900">{bank.name}</div>
                    <div className="text-xs text-gray-500">Code: {bank.bank_code}</div>
                  </div>
                  {selectedBank?.id === bank.id && (
                    <div className="w-2 h-2 rounded-full bg-blue-600"></div>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default BankSearchDropdown;
