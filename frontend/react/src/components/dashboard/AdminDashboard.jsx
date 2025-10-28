import { useNavigate } from 'react-router-dom';
import { useState, useEffect, useMemo } from 'react';
import { Users, UsersRound, FolderKanban, Calendar, Banknote, Receipt, Settings, ListTodo, CheckCircle2, Clock, Circle, ChevronLeft, ChevronRight, UserCheck, UserX, AlertCircle, Plane, RefreshCw } from 'lucide-react';
import API from '../../api.config';

/**
 * Admin/HR Dashboard - Quick access to main components
 */
export default function AdminDashboard() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [attendances, setAttendances] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hoveredSegment, setHoveredSegment] = useState(null);
  const [hoveredAttendanceSegment, setHoveredAttendanceSegment] = useState(null);
  const [attendanceMonthOffset, setAttendanceMonthOffset] = useState(0); // 0 = current, -1 = previous, +1 = next
  const [customDateRange, setCustomDateRange] = useState({ start: '', end: '' });
  const [useCustomRange, setUseCustomRange] = useState(false);
  const [taskCalendarMonthOffset, setTaskCalendarMonthOffset] = useState(0); // 0 = current company month
  const [taskDateRange, setTaskDateRange] = useState({ start: '', end: '' });
  const [attendanceSampleSeed, setAttendanceSampleSeed] = useState(0);
  const [attendanceSampleDate, setAttendanceSampleDate] = useState(() => new Date().toISOString().slice(0,10));
  const [attEmpSearch, setAttEmpSearch] = useState('');
  const [attSelectedEmpId, setAttSelectedEmpId] = useState('');

  // Whether there are any attendance records for the selected date
  const hasAttendanceForDate = useMemo(() => {
    if (!Array.isArray(attendances) || attendances.length === 0) return false;
    const getYMD = (att) => {
      const raw = att?.date || att?.attendance_date || att?.created_at || att?.timestamp || '';
      const s = String(raw);
      return s.length >= 10 ? s.slice(0,10) : '';
    };
    return attendances.some(att => getYMD(att) === attendanceSampleDate);
  }, [attendances, attendanceSampleDate]);

  useEffect(() => {
    let isMounted = true;
    
    const fetchAllData = async () => {
      setLoading(true);
      try {
        const [tasksData, attendanceData, employeeData, usersData] = await Promise.all([
          API.getTasks(),
          API.getAttendances().catch(() => []),
          API.getEmployees({ page_size: 1000 }).catch(() => ({ results: [] })),
          API.getUsers().catch(() => [])
        ]);
        
        // Handle paginated response
        const employees = employeeData.results || employeeData;
        
        if (isMounted) {
          setTasks(tasksData || []);
          setAttendances(attendanceData || []);
          setEmployees(employees || []);
          setUsers(usersData || []);
          setLoading(false);
        }
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    
    fetchAllData();
    
    return () => {
      isMounted = false;
    };
  }, []);

  const refreshData = async () => {
    setLoading(true);
    try {
      const [tasksData, attendanceData, employeeData, usersData] = await Promise.all([
        API.getTasks(),
        API.getAttendances().catch(() => []),
        API.getEmployees({ page_size: 1000 }).catch(() => ({ results: [] })),
        API.getUsers().catch(() => [])
      ]);
      
      // Handle paginated response
      const employees = employeeData.results || employeeData;
      
      setTasks(tasksData || []);
      setAttendances(attendanceData || []);
      setEmployees(employees || []);
      setUsers(usersData || []);
    } catch (error) {
      console.error('Failed to refresh dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Helper function to get current company month range (21st to 20th)
  const getCompanyMonthRange = () => {
    const today = new Date();
    const currentDay = today.getDate();
    
    let startDate, endDate;
    
    if (currentDay >= 21) {
      // Current month 21st to next month 20th
      startDate = new Date(today.getFullYear(), today.getMonth(), 21);
      endDate = new Date(today.getFullYear(), today.getMonth() + 1, 20, 23, 59, 59);
    } else {
      // Previous month 21st to current month 20th
      startDate = new Date(today.getFullYear(), today.getMonth() - 1, 21);
      endDate = new Date(today.getFullYear(), today.getMonth(), 20, 23, 59, 59);
    }
    
    return { startDate, endDate };
  };

  const { startDate, endDate } = getCompanyMonthRange();

  // Task Calendar Month Range Helper (21st to 20th cycle)
  const getTaskCalendarMonthRange = (offset = 0) => {
    const today = new Date();
    const currentDay = today.getDate();
    
    let baseMonth = today.getMonth();
    let baseYear = today.getFullYear();
    
    // Adjust for current position in company month
    if (currentDay < 21) {
      baseMonth -= 1;
    }
    
    // Apply offset
    baseMonth += offset;
    
    // Handle year boundaries
    while (baseMonth < 0) {
      baseMonth += 12;
      baseYear -= 1;
    }
    while (baseMonth >= 12) {
      baseMonth -= 12;
      baseYear += 1;
    }
    
    const startDate = new Date(baseYear, baseMonth, 21);
    const endDate = new Date(baseYear, baseMonth + 1, 20, 23, 59, 59);
    
    return { startDate, endDate };
  };

  const { startDate: taskStartDate, endDate: taskEndDate } = getTaskCalendarMonthRange(taskCalendarMonthOffset);

  // Auto-select latest date with attendance if the chosen date has none
  useEffect(() => {
    if (!Array.isArray(attendances) || attendances.length === 0) return;
    // If current selection yields no rows, pick the most recent date with records
    const getYMD = (att) => {
      const raw = att?.date || att?.attendance_date || att?.created_at || att?.timestamp || '';
      const s = String(raw);
      return s.length >= 10 ? s.slice(0,10) : '';
    };
    const hasAny = attendances.some(a => getYMD(a) === attendanceSampleDate);
    if (hasAny) return;
    // Find latest YMD in data
    const ymds = attendances.map(getYMD).filter(Boolean);
    if (ymds.length === 0) return;
    const latest = ymds.sort().pop();
    if (latest && latest !== attendanceSampleDate) {
      setAttendanceSampleDate(latest);
    }
  }, [attendances, attendanceSampleDate]);

  // Calculate task statistics based on the viewed month (taskStartDate/taskEndDate)
  // Completed: Show in completion month AND the next month only
  const completedTasks = tasks.filter(t => {
    if (t.status !== 'Completed') return false;
    
    // Check if task has a completion date
    const taskDate = t.completed_at || t.updated_at;
    if (!taskDate) return false;
    
    const completionDate = new Date(taskDate);
    
    // Calculate the completion month range (21st-20th)
    let completionMonthStart, completionMonthEnd;
    if (completionDate.getDate() >= 21) {
      completionMonthStart = new Date(completionDate.getFullYear(), completionDate.getMonth(), 21);
      completionMonthEnd = new Date(completionDate.getFullYear(), completionDate.getMonth() + 1, 20, 23, 59, 59);
    } else {
      completionMonthStart = new Date(completionDate.getFullYear(), completionDate.getMonth() - 1, 21);
      completionMonthEnd = new Date(completionDate.getFullYear(), completionDate.getMonth(), 20, 23, 59, 59);
    }
    
    // Calculate the next month range
    const nextMonthStart = new Date(completionMonthEnd);
    nextMonthStart.setDate(nextMonthStart.getDate() + 1); // Day after completion month ends
    const nextMonthEnd = new Date(nextMonthStart.getFullYear(), nextMonthStart.getMonth() + 1, 20, 23, 59, 59);
    
    // Show if viewed month is the completion month OR the next month
    const isCompletionMonth = taskStartDate >= completionMonthStart && taskStartDate <= completionMonthEnd;
    const isNextMonth = taskStartDate >= nextMonthStart && taskStartDate <= nextMonthEnd;
    
    return isCompletionMonth || isNextMonth;
  }).length;

  // In Progress: All time (real-time data - show until completed)
  const inProgressTasks = tasks.filter(t => t.status === 'In Progress').length;
  
  // Pending: All time (real-time data - show until completed)
  const pendingTasks = tasks.filter(t => t.status === 'Pending').length;
  
  // Total: Sum of filtered tasks
  const totalTasks = completedTasks + inProgressTasks + pendingTasks;

  // Calculate employee statistics (including Admin users in overview)
  // Identify Admins from users list via role_display === 'Administrator'
  const adminUsers = Array.isArray(users) ? users.filter(u => (u?.role_display === 'Administrator')) : [];
  const adminActiveCount = adminUsers.filter(u => u?.is_active === true || u?.is_active === 1).length;
  const adminInactiveCount = adminUsers.length - adminActiveCount;

  // Base employee counts from employee profiles
  const employeeActiveCount = employees.filter(emp => emp.is_active === true || emp.is_active === 1).length;
  const employeeInactiveCount = employees.length - employeeActiveCount;

  // Totals including Admins
  const totalEmployees = employees.length + adminUsers.length;
  const activeEmployees = employeeActiveCount + adminActiveCount;
  const inactiveEmployees = employeeInactiveCount + adminInactiveCount;
  
  // Profile completed: use is_profile_completed flag or check required fields (excludes inactive)
  const profileCompletedEmployees = employees.filter(emp => {
    const isActive = emp.is_active === true || emp.is_active === 1;
    if (!isActive) return false;
    
    // Use is_profile_completed if available, otherwise check key fields
    if (emp.is_profile_completed !== undefined) {
      return emp.is_profile_completed === true || emp.is_profile_completed === 1;
    }
    
    // Fallback: check if key fields are filled
    const hasFullName = emp.full_name && emp.full_name.trim() !== '';
    const hasPhone = emp.phone_number && emp.phone_number.trim() !== '';
    const hasAddress = emp.address && emp.address.trim() !== '';
    return hasFullName && hasPhone && hasAddress;
  }).length;
  
  // Profile incomplete: active employees without complete profile (excludes inactive)
  const profileIncompleteEmployees = activeEmployees - profileCompletedEmployees;

  // Candle height percentages based on total employees
  const activePercent = totalEmployees > 0 ? (activeEmployees / totalEmployees) * 100 : 0;
  const inactivePercent = totalEmployees > 0 ? (inactiveEmployees / totalEmployees) * 100 : 0;
  const profileCompletedPercent = totalEmployees > 0 ? (profileCompletedEmployees / totalEmployees) * 100 : 0;
  const profileIncompletePercent = totalEmployees > 0 ? (profileIncompleteEmployees / totalEmployees) * 100 : 0;

  // Average of non-zero candle heights; used as minimum height floor
  const nonZeroPercents = [activePercent, inactivePercent, profileCompletedPercent, profileIncompletePercent].filter((p) => p > 0);
  const avgPercent = nonZeroPercents.length > 0 ? nonZeroPercents.reduce((a, b) => a + b, 0) / nonZeroPercents.length : 0;

  // Apply minimum height floor based on average
  const adjustedActivePercent = Math.max(activePercent, avgPercent);
  const adjustedInactivePercent = Math.max(inactivePercent, avgPercent);
  const adjustedProfileCompletedPercent = Math.max(profileCompletedPercent, avgPercent);
  const adjustedProfileIncompletePercent = Math.max(profileIncompletePercent, avgPercent);

  // For stacked Active candle, distribute the adjusted active height proportionally
  const activePartsTotal = profileCompletedEmployees + profileIncompleteEmployees;
  const completedRatio = activePartsTotal > 0 ? profileCompletedEmployees / activePartsTotal : 1;
  const incompleteRatio = activePartsTotal > 0 ? profileIncompleteEmployees / activePartsTotal : 0;
  const adjustedActiveCompletedPercent = adjustedActivePercent * completedRatio;
  const adjustedActiveIncompletePercent = adjustedActivePercent * incompleteRatio;

  // Random Attendance Sample (5–7 employees) for table preview
  const attendanceSample = useMemo(() => {
    if (!Array.isArray(attendances) || attendances.length === 0) return [];

    const isSameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    const selectedDate = new Date(attendanceSampleDate);

    // Filter attendance records for the selected date using the record's date field
    const todays = attendances.filter(att => {
      const raw = att?.date || att?.attendance_date || att?.created_at || att?.timestamp || '';
      const s = String(raw);
      return s.slice(0,10) === attendanceSampleDate;
    });
    if (todays.length === 0) return [];

    // Employee lookup by multiple IDs and by normalized name
    const empIndexByAnyId = new Map();
    const empIndexByName = new Map();
    const norm = (s) => (s || '').toString().trim().toLowerCase();
    for (const emp of employees || []) {
      const ids = [emp.id, emp.employee_id, emp.user_id, emp.emp_id].filter(Boolean);
      for (const id of ids) empIndexByAnyId.set(id, emp);
      const n = emp.full_name || emp.name;
      if (n) empIndexByName.set(norm(n), emp);
    }

    const pad2 = (n) => String(n).padStart(2, '0');
    const formatTime = (date) => {
      const d = new Date(date);
      if (isNaN(d.getTime())) return '';
      let h = d.getHours();
      const m = d.getMinutes();
      const ampm = h >= 12 ? 'PM' : 'AM';
      h = h % 12; if (h === 0) h = 12;
      return `${pad2(h)}:${pad2(m)} ${ampm}`;
    };

    // Robust parser for backend time/date formats
    const parseDateTime = (val) => {
      if (!val && val !== 0) return null;
      // Numeric epoch (seconds or ms)
      if (typeof val === 'number') {
        const ms = val > 1e12 ? val : val * 1000;
        const d = new Date(ms);
        return isNaN(d.getTime()) ? null : d;
      }
      if (typeof val !== 'string') {
        const d = new Date(val);
        return isNaN(d.getTime()) ? null : d;
      }
      const s = val.trim();
      // Time-only 12h: 09:27 AM
      const time12 = /^(0?[1-9]|1[0-2]):([0-5][0-9])\s?(AM|PM)$/i.exec(s);
      if (time12) {
        const hh = parseInt(time12[1], 10);
        const mm = parseInt(time12[2], 10);
        const ampm = time12[3].toUpperCase();
        const base = new Date(attendanceSampleDate);
        let hour = hh % 12;
        if (ampm === 'PM') hour += 12;
        const d = new Date(base.getFullYear(), base.getMonth(), base.getDate(), hour, mm, 0, 0);
        return d;
      }
      // Time-only 24h: 14:05
      const time24 = /^([01]?[0-9]|2[0-3]):([0-5][0-9])$/.exec(s);
      if (time24) {
        const hh = parseInt(time24[1], 10);
        const mm = parseInt(time24[2], 10);
        const base = new Date(attendanceSampleDate);
        return new Date(base.getFullYear(), base.getMonth(), base.getDate(), hh, mm, 0, 0);
      }
      // Date-time like YYYY-MM-DD HH:mm:ss (treat as local)
      const ymdHms = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(s);
      if (ymdHms) {
        const [_, Y, M, D, h, m, sec] = ymdHms;
        return new Date(parseInt(Y,10), parseInt(M,10)-1, parseInt(D,10), parseInt(h,10), parseInt(m,10), sec?parseInt(sec,10):0, 0);
      }
      // ISO or other date parseable by Date
      const d = new Date(s);
      return isNaN(d.getTime()) ? null : d;
    };

    // Parse HH:MM[:SS] (24h or 12h with AM/PM) by combining with selected date
    const parseHHMMSS = (s) => {
      const str = String(s || '').trim();
      // 12h
      const m12 = /^(0?[1-9]|1[0-2]):([0-5][0-9])\s?(AM|PM)$/i.exec(str);
      if (m12) {
        let h = parseInt(m12[1], 10) % 12;
        if (m12[3].toUpperCase() === 'PM') h += 12;
        const mm = parseInt(m12[2], 10);
        const base = new Date(attendanceSampleDate);
        return new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, mm, 0, 0);
      }
      // 24h with optional seconds
      const m24 = /^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(str);
      if (m24) {
        const h = parseInt(m24[1], 10);
        const mm = parseInt(m24[2], 10);
        const ss = m24[3] ? parseInt(m24[3], 10) : 0;
        const base = new Date(attendanceSampleDate);
        return new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, mm, ss, 0);
      }
      return null;
    };

    // Extract check-in time: prefer check_in_time, then created_at, else synthesize
    const getCheckInDisplay = (att) => {
      const raw = att?.check_in_time;
      if (typeof raw === 'string' && raw.trim() !== '') {
        const parsed = parseHHMMSS(raw) || parseDateTime(raw);
        return { text: parsed ? formatTime(parsed) : raw, date: parsed };
      }
      // Fallback to created_at timestamp if present
      if (att?.created_at) {
        const parsed = parseDateTime(att.created_at);
        if (parsed) return { text: formatTime(parsed), date: parsed };
      }
      // Final fallback: synthesize a reasonable morning time for the selected date
      const synth = syntheticCheckInForDate();
      return { text: formatTime(synth), date: synth };
    };

    const syntheticCheckInForDate = () => {
      const base = new Date(attendanceSampleDate);
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
      const hour = 9 + Math.floor(Math.random() * 3);
      const minute = Math.floor(Math.random() * 60);
      d.setHours(hour, minute, 0, 0);
      return d;
    };

    // Compute On Time/Late using backend semantics
    const computeStatus = (att, checkInDate) => {
      if (!(checkInDate instanceof Date) || isNaN(checkInDate.getTime())) return 'On Time';
      // 1) Trust backend flag if provided
      if (typeof att?.is_late === 'boolean') return att.is_late ? 'Late' : 'On Time';
      // 2) If working hours template exists, use start_time and late_threshold
      const wh = att?.working_hours_info;
      if (wh?.start_time) {
        const start = parseHHMMSS(wh.start_time) || parseDateTime(wh.start_time);
        const threshold = Number(wh.late_threshold ?? 0);
        if (start instanceof Date && !isNaN(start.getTime())) {
          const diffMin = Math.round((checkInDate.getTime() - start.getTime()) / 60000);
          return diffMin > threshold ? 'Late' : 'On Time';
        }
      }
      // 3) Fallback: 9:30 AM local threshold
      const onTime = checkInDate.getHours() < 9 || (checkInDate.getHours() === 9 && checkInDate.getMinutes() <= 30);
      return onTime ? 'On Time' : 'Late';
    };

    const normalizeMethod = (rec) => {
      const src = (rec?.source || rec?.method || rec?.attendance_source || rec?.type || '').toString().toLowerCase();
      const isBio = src.includes('biometric') || rec?.biometric_data || rec?.is_biometric === true;
      const isMan = src.includes('manual') || rec?.is_manual === true;
      if (isBio) {
        // Show verify mode text directly if present
        const vm = (rec?.verify_mode || rec?.verification_mode || rec?.verify_type || '').toString();
        return vm || 'Biometric';
      }
      if (isMan) return 'Manual';
      return src ? src.charAt(0).toUpperCase() + src.slice(1) : 'Manual';
    };

    const pickDesignation = (emp, att) => {
      // Prefer employee's designation/role if available
      const empDesignation = emp?.designation || emp?.role_display || emp?.role || emp?.job_title || emp?.position;
      if (empDesignation) return empDesignation;
      // Fallback to attendance record fields
      const attDesignation = att?.designation || att?.job_title || att?.position || att?.title || att?.role || att?.role_display || att?.department_title;
      return attDesignation || '—';
    };

    // Build rows from today's attendance (include even when check_in_time is null)
    const rows = todays.map((att) => {
      const attEmpId = att.employee || att.employee_id || att.user_id || att.emp_id || att.id;
      let emp = empIndexByAnyId.get(attEmpId);
      // If ID lookup fails, try name-based match from attendance
      if (!emp && att.employee_name) emp = empIndexByName.get(norm(att.employee_name));
      emp = emp || {};
      const name = emp.full_name || emp.name || att.employee_name || `Emp ${attEmpId ?? ''}`.trim();
      const designation = pickDesignation(emp, att);
      const method = normalizeMethod(att);
      const ci = getCheckInDisplay(att);
      const checkIn = ci.text;
      const d = ci.date || parseHHMMSS(att?.check_in_time) || parseDateTime(att?.created_at) || syntheticCheckInForDate();
      const status = computeStatus(att, d);
      const initials = (name || 'E').split(' ').map(s => s[0]).slice(0,2).join('').toUpperCase();
      return { id: `${attEmpId}-${checkIn}`, name, designation, method, checkIn, status, initials };
    });

    // Shuffle and slice 5–7
    const shuffled = [...rows].sort(() => Math.random() - 0.5);
    const count = Math.min(Math.max(Math.floor(Math.random() * 3) + 5, 5), shuffled.length);
    return shuffled.slice(0, count);
  }, [employees, attendances, attendanceSampleSeed, attendanceSampleDate]);

  // Helper function to get attendance month range with offset
  const getAttendanceMonthRange = (offset = 0) => {
    const today = new Date();
    const currentDay = today.getDate();
    
    let baseMonth = today.getMonth();
    let baseYear = today.getFullYear();
    
    // Adjust for current position in company month
    if (currentDay < 21) {
      baseMonth -= 1;
    }
    
    // Apply offset
    baseMonth += offset;
    
    // Handle year boundaries
    while (baseMonth < 0) {
      baseMonth += 12;
      baseYear -= 1;
    }
    while (baseMonth >= 12) {
      baseMonth -= 12;
      baseYear += 1;
    }
    
    const startDate = new Date(baseYear, baseMonth, 21);
    const endDate = new Date(baseYear, baseMonth + 1, 20, 23, 59, 59);
    
    return { startDate, endDate };
  };

  // Get attendance date range - use custom if set, otherwise use month offset
  const getAttendanceDateRange = () => {
    if (useCustomRange && customDateRange.start && customDateRange.end) {
      return {
        startDate: new Date(customDateRange.start),
        endDate: new Date(new Date(customDateRange.end).setHours(23, 59, 59))
      };
    }
    return getAttendanceMonthRange(attendanceMonthOffset);
  };

  const { startDate: attStartDate, endDate: attEndDate } = getAttendanceDateRange();

  // Reset to current month function
  const resetToCurrentMonth = () => {
    setAttendanceMonthOffset(0);
    setUseCustomRange(false);
    setCustomDateRange({ start: '', end: '' });
  };

  // Handle custom date change
  const handleCustomDateChange = (field, value) => {
    setCustomDateRange(prev => ({ ...prev, [field]: value }));
    if (field === 'end' && customDateRange.start && value) {
      setUseCustomRange(true);
    }
  };

  // Calculate attendance statistics for selected month
  const presentCount = attendances.filter(a => {
    if (!a.date) return false;
    const date = new Date(a.date);
    return date >= attStartDate && date <= attEndDate && (a.status === 'Present' || a.attendance_type === 'Present');
  }).length;

  const absentCount = attendances.filter(a => {
    if (!a.date) return false;
    const date = new Date(a.date);
    return date >= attStartDate && date <= attEndDate && (a.status === 'Absent' || a.attendance_type === 'Absent');
  }).length;

  const lateCount = attendances.filter(a => {
    if (!a.date) return false;
    const date = new Date(a.date);
    return date >= attStartDate && date <= attEndDate && (a.status === 'Late' || a.attendance_type === 'Late' || a.is_late);
  }).length;

  const leaveCount = attendances.filter(a => {
    if (!a.date) return false;
    const date = new Date(a.date);
    return date >= attStartDate && date <= attEndDate && (a.status === 'Leave' || a.attendance_type === 'Leave' || a.status === 'Sick' || a.status === 'Vacation');
  }).length;

  const totalAttendance = presentCount + absentCount + lateCount + leaveCount;

  // Calculate percentages for attendance
  const presentPercentage = totalAttendance > 0 ? (presentCount / totalAttendance) * 100 : 0;
  const absentPercentage = totalAttendance > 0 ? (absentCount / totalAttendance) * 100 : 0;
  const latePercentage = totalAttendance > 0 ? (lateCount / totalAttendance) * 100 : 0;
  const leavePercentage = totalAttendance > 0 ? (leaveCount / totalAttendance) * 100 : 0;

  // Format month display
  const formatMonthDisplay = () => {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const start = attStartDate;
    const end = attEndDate;
    return `${monthNames[start.getMonth()]} ${start.getDate()} - ${monthNames[end.getMonth()]} ${end.getDate()}, ${end.getFullYear()}`;
  };

  const quickAccessItems = [
    {
      title: 'Employees',
      description: 'Manage employee profiles',
      icon: Users,
      path: '/employDetails',
      color: 'blue',
    },
    {
      title: 'Teams',
      description: 'Create and manage teams',
      icon: UsersRound,
      path: '/teams',
      color: 'purple',
    },
    {
      title: 'Projects',
      description: 'Manage projects',
      icon: FolderKanban,
      path: '/projects',
      color: 'green',
    },
    {
      title: 'Tasks',
      description: 'View and manage tasks',
      icon: ListTodo,
      path: '/tasks',
      color: 'pink',
    },
    {
      title: 'Attendance',
      description: 'View attendance records',
      icon: Calendar,
      path: '/attendance/manage',
      color: 'orange',
    },
    {
      title: 'Salary',
      description: 'Manage salaries',
      icon: Banknote,
      path: '/salary',
      color: 'emerald',
    },
    {
      title: 'Payments',
      description: 'Payment history',
      icon: Receipt,
      path: '/payment-history',
      color: 'indigo',
    },
    // {
    //   title: 'Settings',
    //   description: 'System settings',
    //   icon: Settings,
    //   path: '/settings',
    //   color: 'gray',
    // },
  ];

  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600 hover:bg-blue-100',
    purple: 'bg-purple-50 text-purple-600 hover:bg-purple-100',
    green: 'bg-green-50 text-green-600 hover:bg-green-100',
    pink: 'bg-pink-50 text-pink-600 hover:bg-pink-100',
    orange: 'bg-orange-50 text-orange-600 hover:bg-orange-100',
    emerald: 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100',
    indigo: 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100',
    gray: 'bg-gray-50 text-gray-600 hover:bg-gray-100',
  };

  // Calculate percentages for the circular chart
  const completedPercentage = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
  const inProgressPercentage = totalTasks > 0 ? (inProgressTasks / totalTasks) * 100 : 0;
  const pendingPercentage = totalTasks > 0 ? (pendingTasks / totalTasks) * 100 : 0;

  // Format task calendar month display
  const formatTaskMonthDisplay = () => {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const start = taskStartDate;
    const end = taskEndDate;
    return `${monthNames[start.getMonth()]} ${start.getDate()} - ${monthNames[end.getMonth()]} ${end.getDate()}, ${end.getFullYear()}`;
  };

  // Helper function to get tasks for a specific date
  const getTasksForDate = (date) => {
    const dateStr = date.toDateString();
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset to start of day for comparison
    
    // Check if date is within custom date range filter
    let isInCustomRange = true;
    if (taskDateRange.start || taskDateRange.end) {
      const dateToCheck = new Date(date);
      dateToCheck.setHours(0, 0, 0, 0);
      
      if (taskDateRange.start) {
        const startFilter = new Date(taskDateRange.start);
        startFilter.setHours(0, 0, 0, 0);
        if (dateToCheck < startFilter) isInCustomRange = false;
      }
      
      if (taskDateRange.end) {
        const endFilter = new Date(taskDateRange.end);
        endFilter.setHours(23, 59, 59, 999);
        if (dateToCheck > endFilter) isInCustomRange = false;
      }
    }
    
    // If date is not in custom range, return empty
    if (!isInCustomRange) return [];
    
    return tasks.filter(task => {
      // Pending: Show in all months until completed, but only up to today
      if (task.status === 'Pending') {
        const createdDate = task.created_at ? new Date(task.created_at) : null;
        if (!createdDate) return false;
        
        // Only show if date is between creation and today (not future)
        return createdDate <= date && date <= today;
      }
      
      // In Progress: Show when in progress, but only up to today
      if (task.status === 'In Progress') {
        const startDate = task.updated_at ? new Date(task.updated_at) : task.created_at ? new Date(task.created_at) : null;
        if (!startDate) return false;
        
        // Only show if date is between start and today (not future)
        return startDate <= date && date <= today;
      }
      
      // Completed: Show only on the date they were completed
      if (task.status === 'Completed') {
        const completedDate = task.completed_at || task.updated_at;
        if (!completedDate) return false;
        
        const compDate = new Date(completedDate);
        return compDate.toDateString() === dateStr;
      }
      
      return false;
    });
  };

  return (
    <div className="px-4 md:px-8 lg:px-12 py-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
          <p className="text-gray-600">Quick access to all management sections</p>
        </div>

        {/* Quick Access Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {quickAccessItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`card-hover ${colorClasses[item.color]} rounded-xl p-6 text-left transition-all duration-200 border border-gray-200 shadow-sm`}
              >
                <div className="flex flex-col items-start gap-3">
                  <div className="p-3 rounded-lg bg-white/50">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold mb-1">{item.title}</h3>
                    <p className="text-sm opacity-80">{item.description}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Overview Charts Row - Three Boxes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Employee Overview - Candlestick Chart */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Employee Overview</h2>
            
            <div className="space-y-16 sm:space-y-12">
              {/* Helper row renderer for consistency */}
              {/* Total (100%) */}
              <div className="flex items-center">
                <div className="w-32 sm:w-40 text-xs sm:text-sm font-medium text-gray-700">Total Employee:</div>
                <div className="flex-1">
                  <div className="h-5 sm:h-6 bg-gray-100 rounded overflow-hidden">
                    <div className="h-full bg-blue-500" style={{ width: '100%' }} title={`Total: ${totalEmployees}`}></div>
                  </div>
                </div>
                <div className="w-28 sm:w-32 text-right text-xs sm:text-sm text-gray-700">
                  <span className="font-semibold">{totalEmployees}</span>
                  <span className="ml-1 text-gray-500">(100%)</span>
                </div>
              </div>

              {/* Active (stacked: complete + incomplete) */}
              <div className="flex items-center">
                <div className="w-32 sm:w-40 text-xs sm:text-sm font-medium text-gray-700">Active Employee:</div>
                <div className="flex-1">
                  <div className="h-6 sm:h-6 bg-gray-100 rounded overflow-hidden flex">
                    <div className="h-full bg-orange-400" style={{ width: `${profileIncompletePercent}%` }} title={`Incomplete: ${profileIncompleteEmployees}`}></div>
                    <div className="h-full bg-green-500" style={{ width: `${profileCompletedPercent}%` }} title={`Complete: ${profileCompletedEmployees}`}></div>
                  </div>
                </div>
                <div className="w-28 sm:w-32 text-right text-xs sm:text-sm text-gray-700">
                  <span className="font-semibold">{activeEmployees}</span>
                  <span className="ml-1 text-gray-500">({activePercent.toFixed(1)}%)</span>
                </div>
              </div>

              {/* Inactive */}
              <div className="flex items-center">
                <div className="w-32 sm:w-40 text-xs sm:text-sm font-medium text-gray-700">Inactive Employee:</div>
                <div className="flex-1">
                  <div className="h-6 sm:h-6 bg-gray-300 rounded overflow-hidden">
                    <div className="h-full bg-red-500" style={{ width: `${inactivePercent}%` }} title={`Inactive: ${inactiveEmployees}`}></div>
                  </div>
                </div>
                <div className="w-28 sm:w-32 text-right text-xs sm:text-sm text-gray-700">
                  <span className="font-semibold">{inactiveEmployees}</span>
                  <span className="ml-1 text-gray-700">({inactivePercent.toFixed(1)}%)</span>
                </div>
              </div>

              {/* Profile Complete */}
              <div className="flex items-center ">
                <div className="w-32 sm:w-40 text-xs sm:text-sm font-medium text-gray-700">Profile Complete:</div>
                <div className="flex-1">
                  <div className="h-6 sm:h-6 bg-gray-100 rounded overflow-hidden">
                    <div className="h-full bg-purple-500" style={{ width: `${profileCompletedPercent}%` }} title={`Profile Complete: ${profileCompletedEmployees}`}></div>
                  </div>
                </div>
                <div className="w-28 sm:w-32 text-right text-xs sm:text-sm text-gray-700">
                  <span className="font-semibold">{profileCompletedEmployees}</span>
                  <span className="ml-1 text-gray-700">({profileCompletedPercent.toFixed(1)}%)</span>
                </div>
              </div>

              {/* Profile Incomplete */}
              <div className="flex items-center">
                <div className="w-32 sm:w-40 text-xs sm:text-sm font-medium text-gray-700">Profile Incomplete:</div>
                <div className="flex-1">
                  <div className="h-6 sm:h-6 bg-gray-100 rounded overflow-hidden">
                    <div className="h-full bg-orange-500" style={{ width: `${profileIncompletePercent}%` }} title={`Profile Incomplete: ${profileIncompleteEmployees}`}></div>
                  </div>
                </div>
                <div className="w-28 sm:w-32 text-right text-xs sm:text-sm text-gray-700">
                  <span className="font-semibold">{profileIncompleteEmployees}</span>
                  <span className="ml-1 text-gray-500">({profileIncompletePercent.toFixed(1)}%)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tasks Overview */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Tasks Overview</h2>
                
                {/* Month Navigation */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setTaskCalendarMonthOffset(prev => prev - 1)}
                    className="p-1.5 rounded-lg bg-yellow-50 border border-yellow-200 text-yellow-700 hover:bg-yellow-100 transition-colors"
                    title="Previous Month"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-medium text-gray-600 min-w-[180px] text-center">
                    {formatTaskMonthDisplay()}
                  </span>
                  <button
                    onClick={() => setTaskCalendarMonthOffset(prev => prev + 1)}
                    className="p-1.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 transition-colors"
                    title="Next Month"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Date Range Selector */}
              <div className="flex items-center gap-3 flex-wrap">
                <label className="text-xs font-medium text-gray-600">From:</label>
                <input
                  type="date"
                  value={taskDateRange.start}
                  onChange={(e) => setTaskDateRange(prev => ({ ...prev, start: e.target.value }))}
                  className="px-2 py-1 text-xs bg-blue-50 border border-blue-200   text-[#FFB502] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-blue-400"
                />
                <label className="text-xs font-medium text-gray-600">To:</label>
                <input
                  type="date"
                  value={taskDateRange.end}
                  onChange={(e) => setTaskDateRange(prev => ({ ...prev, end: e.target.value }))}
                  className="px-2 py-1 text-xs bg-blue-50 border border-blue-200  text-[#FFB502] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-blue-400"
                />
                {(taskCalendarMonthOffset !== 0 || taskDateRange.start || taskDateRange.end) && (
                  <button
                    onClick={() => {
                      setTaskCalendarMonthOffset(0);
                      setTaskDateRange({ start: '', end: '' });
                    }}
                    className="px-3 py-1 text-xs font-medium text-white bg-blue-500 hover:bg-blue-600 rounded-lg transition-colors flex items-center gap-1"
                    title="Clear All Filters & Go to Today"
                  >
                    <Calendar className="w-3 h-3 " />
                    Clear Filter & Today
                  </button>
                )}
              </div>
            </div>
          
          <div className="flex items-center gap-6">
            {/* Circular Chart - Left Side */}
            <div className="flex-shrink-0">
              <div className="relative w-64 h-64">
                {/* SVG Donut Chart */}
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  {/* Background circle */}
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#f3f4f6"
                    strokeWidth="12"
                  />
                  
                  {/* Completed (Green) */}
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="12"
                    strokeDasharray={`${completedPercentage * 2.513} ${251.3 - completedPercentage * 2.513}`}
                    strokeDashoffset="0"
                    className="transition-all duration-300 cursor-pointer hover:opacity-80"
                    onMouseEnter={() => setHoveredSegment('completed')}
                    onMouseLeave={() => setHoveredSegment(null)}
                    style={{ filter: hoveredSegment === 'completed' ? 'brightness(1.1)' : 'none' }}
                  />
                  
                  {/* In Progress (Yellow) - starts after completed */}
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="12"
                    strokeDasharray={`${inProgressPercentage * 2.513} ${251.3 - inProgressPercentage * 2.513}`}
                    strokeDashoffset={`-${completedPercentage * 2.513}`}
                    className="transition-all duration-300 cursor-pointer hover:opacity-80"
                    onMouseEnter={() => setHoveredSegment('inProgress')}
                    onMouseLeave={() => setHoveredSegment(null)}
                    style={{ filter: hoveredSegment === 'inProgress' ? 'brightness(1.1)' : 'none' }}
                  />
                  
                  {/* Pending (Gray) - starts after in progress */}
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#6b7280"
                    strokeWidth="12"
                    strokeDasharray={`${pendingPercentage * 2.513} ${251.3 - pendingPercentage * 2.513}`}
                    strokeDashoffset={`-${(completedPercentage + inProgressPercentage) * 2.513}`}
                    className="transition-all duration-300 cursor-pointer hover:opacity-80"
                    onMouseEnter={() => setHoveredSegment('pending')}
                    onMouseLeave={() => setHoveredSegment(null)}
                    style={{ filter: hoveredSegment === 'pending' ? 'brightness(1.1)' : 'none' }}
                  />
                </svg>
                
                {/* Center text - shows hovered segment info or total */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  {hoveredSegment === 'completed' ? (
                    <>
                      <div className="text-4xl font-bold text-green-600">{completedPercentage.toFixed(1)}%</div>
                      <div className="text-sm text-gray-600">Completed</div>
                      <div className="text-xs text-gray-500 mt-1">{completedTasks} tasks</div>
                    </>
                  ) : hoveredSegment === 'inProgress' ? (
                    <>
                      <div className="text-4xl font-bold text-yellow-600">{inProgressPercentage.toFixed(1)}%</div>
                      <div className="text-sm text-gray-600">In Progress</div>
                      <div className="text-xs text-gray-500 mt-1">{inProgressTasks} tasks</div>
                    </>
                  ) : hoveredSegment === 'pending' ? (
                    <>
                      <div className="text-4xl font-bold text-gray-600">{pendingPercentage.toFixed(1)}%</div>
                      <div className="text-sm text-gray-600">Pending</div>
                      <div className="text-xs text-gray-500 mt-1">{pendingTasks} tasks</div>
                    </>
                  ) : (
                    <>
                      <div className="text-4xl font-bold text-gray-900">{totalTasks}</div>
                      <div className="text-sm text-gray-600">Total Tasks</div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Compact Stats Bars - Right Side (Hidden on small screens) */}
            <div className="flex-1 space-y-2 hidden sm:block">
              {/* Completed - Viewed Month Only */}
              <div className="flex items-center justify-between p-2 bg-green-50 rounded-lg border border-green-100">
                <div className="flex items-center gap-2">
                  <div className="p-1 bg-green-500 rounded">
                    <CheckCircle2 className="w-3 h-3 text-white" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-gray-700">Completed</div>
                    <div className="text-[10px] text-gray-600">Viewed Month ({completedPercentage.toFixed(1)}%)</div>
                  </div>
                </div>
                <div className="text-base font-bold text-green-600">{completedTasks}</div>
              </div>

              {/* In Progress - All Time */}
              <div className="flex items-center justify-between p-2 bg-yellow-50 rounded-lg border border-yellow-100">
                <div className="flex items-center gap-2">
                  <div className="p-1 bg-yellow-500 rounded">
                    <Clock className="w-3 h-3 text-white" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-gray-700">In Progress</div>
                    <div className="text-[10px] text-gray-600">All Time ({inProgressPercentage.toFixed(1)}%)</div>
                  </div>
                </div>
                <div className="text-base font-bold text-yellow-600">{inProgressTasks}</div>
              </div>

              {/* Pending - All Time */}
              <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg border border-gray-200">
                <div className="flex items-center gap-2">
                  <div className="p-1 bg-gray-500 rounded">
                    <Circle className="w-3 h-3 text-white" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-gray-700">Pending</div>
                    <div className="text-[10px] text-gray-600">All Time ({pendingPercentage.toFixed(1)}%)</div>
                  </div>
                </div>
                <div className="text-base font-bold text-gray-600">{pendingTasks}</div>
              </div>
            </div>
          </div>
          </div>

          {/* Attendance Overview Chart */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">Attendance Overview</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setAttendanceMonthOffset(prev => prev - 1);
                    setUseCustomRange(false);
                  }}
                  className={`p-1.5 rounded-lg border transition-colors ${useCustomRange ? 'bg-gray-50 border-gray-200 text-gray-300 cursor-not-allowed' : 'bg-yellow-50 border-yellow-200 text-yellow-700 hover:bg-yellow-100'}`}
                  title="Previous Month"
                  disabled={useCustomRange}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-medium text-gray-600 min-w-[180px] text-center">
                  {formatMonthDisplay()}
                </span>
                <button
                  onClick={() => {
                    setAttendanceMonthOffset(prev => prev + 1);
                    setUseCustomRange(false);
                  }}
                  className={`p-1.5 rounded-lg border transition-colors ${useCustomRange ? 'bg-gray-50 border-gray-200 text-gray-300 cursor-not-allowed' : 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'}`}
                  title="Next Month"
                  disabled={useCustomRange}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Custom Date Range Picker and Clear Filter */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-gray-600">From:</label>
                <input
                  type="date"
                  value={customDateRange.start}
                  onChange={(e) => handleCustomDateChange('start', e.target.value)}
                  className="px-2 py-1 text-xs bg-blue-50 border border-blue-200 text-[#FFB502] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-blue-400"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-gray-600">To:</label>
                <input
                  type="date"
                  value={customDateRange.end}
                  onChange={(e) => handleCustomDateChange('end', e.target.value)}
                  className="px-2 py-1 text-xs bg-blue-50 border border-blue-200 text-[#FFB502] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-blue-400"
                />
              </div>
              {(useCustomRange || customDateRange.start || customDateRange.end || attendanceMonthOffset !== 0) && (
                <button
                  onClick={resetToCurrentMonth}
                  className="px-3 py-1 text-xs font-medium text-white bg-blue-500 hover:bg-blue-600 rounded-lg transition-colors flex items-center gap-1"
                  title="Clear Filter & Go to Today"
                >
                  <Calendar className="w-3 h-3" />
                  Clear Filter & Today
                </button>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            {/* Circular Chart - Left Side */}
            <div className="flex-shrink-0">
              <div className="relative w-64 h-64">
                {/* SVG Donut Chart */}
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  {/* Background circle */}
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#f3f4f6"
                    strokeWidth="12"
                  />
                  
                  {/* Present (Green - matching attendance management totals) */}
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#15803d"
                    strokeWidth="12"
                    strokeDasharray={`${presentPercentage * 2.513} ${251.3 - presentPercentage * 2.513}`}
                    strokeDashoffset="0"
                    className="transition-all duration-300 cursor-pointer hover:opacity-80"
                    onMouseEnter={() => setHoveredAttendanceSegment('present')}
                    onMouseLeave={() => setHoveredAttendanceSegment(null)}
                    style={{ filter: hoveredAttendanceSegment === 'present' ? 'brightness(1.1)' : 'none' }}
                  />
                  
                  {/* Absent (Red - matching attendance management totals) */}
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#b91c1c"
                    strokeWidth="12"
                    strokeDasharray={`${absentPercentage * 2.513} ${251.3 - absentPercentage * 2.513}`}
                    strokeDashoffset={`-${presentPercentage * 2.513}`}
                    className="transition-all duration-300 cursor-pointer hover:opacity-80"
                    onMouseEnter={() => setHoveredAttendanceSegment('absent')}
                    onMouseLeave={() => setHoveredAttendanceSegment(null)}
                    style={{ filter: hoveredAttendanceSegment === 'absent' ? 'brightness(1.1)' : 'none' }}
                  />
                  
                  {/* Late (Purple - matching attendance management totals) */}
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#7e22ce"
                    strokeWidth="12"
                    strokeDasharray={`${latePercentage * 2.513} ${251.3 - latePercentage * 2.513}`}
                    strokeDashoffset={`-${(presentPercentage + absentPercentage) * 2.513}`}
                    className="transition-all duration-300 cursor-pointer hover:opacity-80"
                    onMouseEnter={() => setHoveredAttendanceSegment('late')}
                    onMouseLeave={() => setHoveredAttendanceSegment(null)}
                    style={{ filter: hoveredAttendanceSegment === 'late' ? 'brightness(1.1)' : 'none' }}
                  />
                  
                  {/* Leave (Blue - matching attendance management average) */}
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#1e40af"
                    strokeWidth="12"
                    strokeDasharray={`${leavePercentage * 2.513} ${251.3 - leavePercentage * 2.513}`}
                    strokeDashoffset={`-${(presentPercentage + absentPercentage + latePercentage) * 2.513}`}
                    className="transition-all duration-300 cursor-pointer hover:opacity-80"
                    onMouseEnter={() => setHoveredAttendanceSegment('leave')}
                    onMouseLeave={() => setHoveredAttendanceSegment(null)}
                    style={{ filter: hoveredAttendanceSegment === 'leave' ? 'brightness(1.1)' : 'none' }}
                  />
                </svg>
                
                {/* Center text - shows hovered segment info or total */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  {hoveredAttendanceSegment === 'present' ? (
                    <>
                      <div className="text-4xl font-bold text-green-600">{presentPercentage.toFixed(1)}%</div>
                      <div className="text-sm text-gray-600">Present</div>
                      <div className="text-xs text-gray-500 mt-1">{presentCount}</div>
                    </>
                  ) : hoveredAttendanceSegment === 'absent' ? (
                    <>
                      <div className="text-4xl font-bold text-red-600">{absentPercentage.toFixed(1)}%</div>
                      <div className="text-sm text-gray-600">Absent</div>
                      <div className="text-xs text-gray-500 mt-1">{absentCount}</div>
                    </>
                  ) : hoveredAttendanceSegment === 'late' ? (
                    <>
                      <div className="text-4xl font-bold text-orange-600">{latePercentage.toFixed(1)}%</div>
                      <div className="text-sm text-gray-600">Late</div>
                      <div className="text-xs text-gray-500 mt-1">{lateCount}</div>
                    </>
                  ) : hoveredAttendanceSegment === 'leave' ? (
                    <>
                      <div className="text-4xl font-bold text-blue-600">{leavePercentage.toFixed(1)}%</div>
                      <div className="text-sm text-gray-600">Leave</div>
                      <div className="text-xs text-gray-500 mt-1">{leaveCount} </div>
                    </>
                  ) : (
                    <>
                      <div className="text-4xl font-bold text-gray-900">{totalAttendance}</div>
                      <div className="text-sm text-gray-600">Total attendance</div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Compact Stats Bars - Right Side (Hidden on small screens) */}
            <div className="flex-1 space-y-2 hidden sm:block">
              {/* Present - Green (matching attendance management totals bg-green-50 text-green-800) */}
              <div className="flex items-center justify-between p-2 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center gap-2">
                  <div className="p-1 bg-green-700 rounded">
                    <UserCheck className="w-3 h-3 text-white" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-green-800">Present</div>
                    <div className="text-[10px] text-green-700">{presentPercentage.toFixed(1)}%</div>
                  </div>
                </div>
                <div className="text-base font-bold text-green-700">{presentCount}</div>
              </div>

              {/* Absent - Red (matching attendance management totals bg-red-50 text-red-800) */}
              <div className="flex items-center justify-between p-2 bg-red-50 rounded-lg border border-red-200">
                <div className="flex items-center gap-2">
                  <div className="p-1 bg-red-700 rounded">
                    <UserX className="w-3 h-3 text-white" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-red-800">Absent</div>
                    <div className="text-[10px] text-red-700">{absentPercentage.toFixed(1)}%</div>
                  </div>
                </div>
                <div className="text-base font-bold text-red-700">{absentCount}</div>
              </div>

              {/* Late - Purple (matching attendance management totals bg-purple-50 text-purple-800) */}
              <div className="flex items-center justify-between p-2 bg-purple-50 rounded-lg border border-purple-200">
                <div className="flex items-center gap-2">
                  <div className="p-1 bg-purple-700 rounded">
                    <AlertCircle className="w-3 h-3 text-white" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-purple-800">Late</div>
                    <div className="text-[10px] text-purple-700">{latePercentage.toFixed(1)}%</div>
                  </div>
                </div>
                <div className="text-base font-bold text-purple-700">{lateCount}</div>
              </div>

              {/* Leave - Blue (matching attendance management average bg-blue-50 text-blue-800) */}
              <div className="flex items-center justify-between p-2 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center gap-2">
                  <div className="p-1 bg-blue-700 rounded">
                    <Plane className="w-3 h-3 text-white" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-blue-800">Leave</div>
                    <div className="text-[10px] text-blue-700">{leavePercentage.toFixed(1)}%</div>
                  </div>
                </div>
                <div className="text-base font-bold text-blue-700">{leaveCount}</div>
              </div>
            </div>
          </div>
          </div>

          {/* Attendance Overview Table */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 pt-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Attendance Overview</h2>
                <div className="flex items-center gap-2 mt-1">
                  <label className="text-xs font-medium text-gray-600">Date:</label>
                  <input
                    type="date"
                    value={attendanceSampleDate}
                    onChange={(e) => setAttendanceSampleDate(e.target.value)}
                    className="px-2 py-1 text-xs bg-blue-50 border border-blue-200 text-[#FFB502] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setAttendanceSampleSeed(s => s + 1)}
                  className="px-2 py-1.5 text-sm font-medium rounded-lg border bg-yellow-50 border-yellow-200 text-yellow-700 hover:bg-yellow-100 transition-colors flex items-center gap-1"
                  title="Refresh"
                >
                  <RefreshCw className="w-4 h-4" />
                  Refresh
                </button>
                <button
                  onClick={() => navigate('/attendance/manage')}
                  className="px-3 py-1.5 text-sm font-medium rounded-lg border bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100 transition-colors"
                >
                  View All
                </button>
              </div>
            </div>
            <div className="overflow-x-auto max-h-[360px] overflow-y-auto">
              <table className="w-full text-left text-[11px] sm:text-xs lg:text-[11px] xl:text-sm">
                <thead className="sticky top-0 z-10">
                  <tr className="text-[11px] sm:text-xs lg:text-[11px] xl:text-xs text-white bg-blue-500">
                    <th className="py-2 lg:py-1.5 px-2">Employee</th>
                    <th className="py-2 lg:py-1.5 hidden lg:table-cell">Designation</th>
                    <th className="py-2 lg:py-1.5 hidden lg:table-cell">Method</th>
                    <th className="py-2 lg:py-1.5">Check In</th>
                    <th className="py-2 lg:py-1.5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {!hasAttendanceForDate ? (
                    <tr className="border-t border-gray-200">
                      <td className="py-6 text-center text-sm text-gray-600" colSpan={5}>
                        No attendance recorded for this date.
                      </td>
                    </tr>
                  ) : (
                  attendanceSample.map((row, idx) => (
                    <tr key={row.id} className={`border-t border-gray-200 ${idx % 2 === 1 ? 'bg-[#e4f1ff]' : 'bg-white'}`}>
                      <td className="py-2 sm:py-3 lg:py-2">
                        <div className="flex items-center gap-3">
                          {/* <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-[10px] font-semibold text-gray-700">
                            {row.initials}
                          </div> */}
                          <span className="text-gray-900 font-medium truncate max-w-[140px] sm:max-w-[220px] lg:max-w-none px-4">{row.name}</span>
                        </div>
                      </td>
                      <td className="py-2 sm:py-3 lg:py-2 text-gray-600 hidden lg:table-cell">{row.designation}</td>
                      <td className="py-2 sm:py-3 lg:py-2 hidden lg:table-cell">
                        {(() => {
                          const m = (row.method || '').toString();
                          const key = m.toLowerCase();
                          let cls = 'bg-gray-50 text-gray-700 border-gray-200';
                          if (key === 'fp' || key === 'biometric') cls = 'bg-blue-50 text-blue-700 border-blue-200';
                          if (key === 'face') cls = 'bg-indigo-50 text-indigo-700 border-indigo-200';
                          if (key === 'card') cls = 'bg-amber-50 text-amber-700 border-amber-200';
                          if (key === 'pin') cls = 'bg-violet-50 text-violet-700 border-violet-200';
                          if (key === 'manual') cls = 'bg-purple-50 text-purple-700 border-purple-200';
                          return (
                            <span className={`px-2 py-0.5 rounded-full text-[10px] sm:text-xs border ${cls}`}>{m || '—'}</span>
                          );
                        })()}
                      </td>
                      <td className="py-2 sm:py-3 lg:py-2 text-gray-700">{row.checkIn}</td>
                      <td className="py-2 sm:py-3 lg:py-2">
                        {row.status === 'On Time' ? (
                          <span className="px-2 py-0.5 rounded-md text-[10px] sm:text-xs bg-green-50 text-green-700 border border-green-200">On Time</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md text-[10px] sm:text-xs bg-red-50 text-red-700 border border-red-200">Late</span>
                        )}
                      </td>
                    </tr>
                  ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
