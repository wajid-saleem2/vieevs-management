 import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import API from '../../api.config';
import { Users, ArrowUpRight, ArrowDownRight } from 'lucide-react';


export default function Dashboard() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const list = await API.getEmployees();
        setEmployees(Array.isArray(list) ? list : []);
      } catch (e) {
        setError(e?.message || 'Failed to load employees');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const today = new Date();
  const yday = new Date();
  yday.setDate(today.getDate() - 1);

  const endOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
  const totalUntil = (target) => employees.filter(e => e.joining_date && new Date(e.joining_date) <= target).length;

  const totalYesterday = totalUntil(endOfDay(yday));
  const totalToday = totalUntil(endOfDay(today));

  const delta = totalToday - totalYesterday;
  const percentChange = totalYesterday === 0 ? (totalToday > 0 ? 100 : 0) : Math.round((delta / totalYesterday) * 100);
  const isUp = delta >= 0;

  const updatedDate = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });





  return (
    <div className="p-8">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-blue-50 text-blue-600">
                <Users className="w-5 h-5" />
              </span>
              <span className="text-base font-medium text-gray-700">Total Employee</span>
            </div>
            <div className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${isUp ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
              {isUp ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
              <span>{isNaN(percentChange) ? '0' : Math.abs(percentChange)}%</span>
            </div>
          </div>

          <div>
            <span className="text-5xl font-extrabold text-gray-900">{loading ? '--' : totalToday}</span>
          </div>

          <div className="mt-6 pt-4 border-t text-xs text-gray-500">
            {loading ? 'Loading...' : error ? error : `Update: ${updatedDate}`}
          </div>
        </div>
      </div>
    </div>
  );
}
