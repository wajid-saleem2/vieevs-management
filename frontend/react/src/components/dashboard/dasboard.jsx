 import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import API from '../../api.config';
import { Users, ArrowUpRight, ArrowDownRight, ChevronLeft, ChevronRight, Calendar, FolderKanban } from 'lucide-react';

/**
 * Employee Dashboard Component
 * This dashboard is designed for regular employees (not HR/Admin/PM)
 * Shows: Total employees, attendance stats, teams, projects, and personal schedule
 * Access: Only visible to users with EMPLOYEE role in sidebar
 */
export default function Dashboard() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [attendances, setAttendances] = useState([]);
  const [teams, setTeams] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  // Attendance aggregation for previous cycle (21 -> 20)
  const cycleBounds = (() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    let end = new Date(currentYear, currentMonth, 20);
    if (now.getDate() <= 20) {
      end = new Date(currentYear, currentMonth - 1, 20);
    }
    const start = new Date(end.getFullYear(), end.getMonth() - 1, 21);
    const prevEnd = new Date(end.getFullYear(), end.getMonth() - 1, 20);
    const prevStart = new Date(prevEnd.getFullYear(), prevEnd.getMonth() - 1, 21);
    const toYMD = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return {
      start,
      end,
      startYMD: toYMD(start),
      endYMD: toYMD(end),
      prevStart,
      prevEnd,
      prevStartYMD: toYMD(prevStart),
      prevEndYMD: toYMD(prevEnd),
    };
  })();

  const inRange = (dateStr, start, end) => {
    if (!dateStr) return false;
    const [yy, mm, dd] = dateStr.split('-').map(Number);
    const d = new Date(yy, mm - 1, dd);
    return d >= start && d <= end;
  };

  const presentsInCycle = (attendances || []).filter(a => inRange(a?.date, cycleBounds.start, cycleBounds.end) && (a?.attendance_type ? a.attendance_type === 'Present' : false)).length;
  const absentsInCycle = (attendances || []).filter(a => inRange(a?.date, cycleBounds.start, cycleBounds.end) && a?.attendance_type === 'Absent').length;

  const presentsInPrevCycle = (attendances || []).filter(a => inRange(a?.date, cycleBounds.prevStart, cycleBounds.prevEnd) && (a?.attendance_type ? a.attendance_type === 'Present' : false)).length;
  const absentsInPrevCycle = (attendances || []).filter(a => inRange(a?.date, cycleBounds.prevStart, cycleBounds.prevEnd) && a?.attendance_type === 'Absent').length;

  const presentsDelta = presentsInCycle - presentsInPrevCycle;
  const presentsPct = presentsInPrevCycle === 0 ? (presentsInCycle > 0 ? 100 : 0) : Math.round((presentsDelta / presentsInPrevCycle) * 100);
  const isUpPresents = presentsDelta >= 0;

  const absentsDelta = absentsInCycle - absentsInPrevCycle;
  const absentsPct = absentsInPrevCycle === 0 ? (absentsInCycle > 0 ? 100 : 0) : Math.round((absentsDelta / absentsInPrevCycle) * 100);
  const isUpAbsents = absentsDelta >= 0;
  const [rangeStart, setRangeStart] = useState(null);
  const [rangeEnd, setRangeEnd] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragAnchor, setDragAnchor] = useState(null);
  const clearRange = () => {
    setRangeStart(null);
    setRangeEnd(null);
  };

  useEffect(() => {
    let isMounted = true;
    
    const load = async () => {
      try {
        setLoading(true);
        const [empList, attList, teamList, projectList, taskList] = await Promise.all([
          API.getEmployees(),
          API.getAttendances().catch(() => []),
          API.getTeams().catch(() => []),
          API.getProjects().catch(() => []),
          API.getTasks().catch(() => []),
        ]);
        
        if (isMounted) {
          setEmployees(Array.isArray(empList) ? empList : []);
          setAttendances(Array.isArray(attList) ? attList : []);
          setTeams(Array.isArray(teamList) ? teamList : []);
          setProjects(Array.isArray(projectList) ? projectList : []);
          setTasks(Array.isArray(taskList) ? taskList : []);
          setLoading(false);
        }
      } catch (e) {
        setError(e?.message || 'Failed to load employees');
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    load();
    
    return () => {
      isMounted = false;
    };
  }, []);

  const today = new Date();
  const yday = new Date();
  yday.setDate(today.getDate() - 1);

  // Employee counts: compare today's total vs yesterday using joining_date
  const endOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
  const totalUntil = (target) => employees.filter(e => e.joining_date && new Date(e.joining_date) <= target).length;
  const totalYesterday = totalUntil(endOfDay(yday));
  const totalToday = totalUntil(endOfDay(today));
  const delta = totalToday - totalYesterday;
  const percentChange = totalYesterday === 0 ? (totalToday > 0 ? 100 : 0) : Math.round((delta / totalYesterday) * 100);
  const isUp = delta >= 0;
  const updatedDate = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  // Attendance today (Present) using Attendance Management data
  const pad = (n) => String(n).padStart(2, '0');
  const fmtYMD = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayYMD = fmtYMD(today);
  const ydayYMD = fmtYMD(yday);
  const attendanceToday = (attendances || []).filter(a => a?.date === todayYMD && (a?.attendance_type ? a.attendance_type === 'Present' : true)).length;
  const attendanceYesterday = (attendances || []).filter(a => a?.date === ydayYMD && (a?.attendance_type ? a.attendance_type === 'Present' : true)).length;
  const attendanceDelta = attendanceToday - attendanceYesterday;
  const attendancePercent = attendanceYesterday === 0 ? (attendanceToday > 0 ? 100 : 0) : Math.round((attendanceDelta / attendanceYesterday) * 100);
  const isUpAttendance = attendanceDelta >= 0;
  const totalTeams = Array.isArray(teams) ? teams.length : 0;
  const totalProjects = Array.isArray(projects) ? projects.length : 0;
  // Helpers to read created date from team/project objects (supports multiple common field names)
  const getCreatedDate = (obj) => {
    const v =
      obj?.created_at ||
      obj?.created ||
      obj?.creation_date ||
      obj?.created_on ||
      obj?.date_created ||
      obj?.createdAt ||
      obj?.createdDate ||
      obj?.start_date ||
      obj?.started_at ||
      obj?.timestamp;
    return v ? new Date(v) : null;
  };
  const countUntil = (items, target) => items.filter(it => {
    const d = getCreatedDate(it);
    return d && d <= target;
  }).length;

  // Teams percent change
  const teamsYesterday = countUntil(teams, endOfDay(yday));
  const teamsToday = countUntil(teams, endOfDay(today));
  const teamsDelta = teamsToday - teamsYesterday;
  const teamsPercent = teamsYesterday === 0 ? (teamsToday > 0 ? 100 : 0) : Math.round((teamsDelta / teamsYesterday) * 100);
  const isUpTeams = teamsDelta >= 0;

  // Projects percent change
  const projectsYesterday = countUntil(projects, endOfDay(yday));
  const projectsToday = countUntil(projects, endOfDay(today));
  const projectsDelta = projectsToday - projectsYesterday;
  const projectsPercent = projectsYesterday === 0 ? (projectsToday > 0 ? 100 : 0) : Math.round((projectsDelta / projectsYesterday) * 100);
  const isUpProjects = projectsDelta >= 0;

  const totalEmp = Array.isArray(employees) ? employees.length : 0;
  const startOfWeek = (d) => {
    const x = new Date(d);
    const day = x.getDay();
    const diff = (day + 6) % 7; // Monday as first
    x.setDate(x.getDate() - diff);
    x.setHours(0, 0, 0, 0);
    return x;
  };
  const sow = startOfWeek(today);
  const days = Array.from({ length: 7 }, (_, i) => new Date(sow.getFullYear(), sow.getMonth(), sow.getDate() + i));
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  // Count records for a given date and type list. If type is Present and attendance_type is missing, treat as Present.
  const byDateType = (dateYMD, types) => (attendances || []).filter(a => {
    if (a?.date !== dateYMD) return false;
    if (a?.attendance_type) return types.includes(a.attendance_type);
    return types.includes('Present');
  }).length;
  const [overviewStart, setOverviewStart] = useState(sow);
  const daysForOverview = Array.from({ length: 7 }, (_, i) => new Date(overviewStart.getFullYear(), overviewStart.getMonth(), overviewStart.getDate() + i));
  const dayData = daysForOverview.map((d) => {
    const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const present = byDateType(ymd, ['Present']);
    const leave = byDateType(ymd, ['Leave', 'Late', 'Half Day', 'Sick', 'Vacation']);
    let absent = Math.max(totalEmp - present - leave, 0);
    const denom = Math.max(totalEmp, present + leave + absent);
    const pPct = denom ? Math.round((present / denom) * 100) : 0;
    const lPct = denom ? Math.round((leave / denom) * 100) : 0;
    let aPct = Math.max(0, 100 - pPct - lPct);
    return { present: pPct, leave: lPct, absent: aPct };
  });

  return (
    <div className="px-4 md:px-8 lg:px-12 xl:px-12 2xl:px-16 py-3">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-6 lg:gap-8 xl:gap-8 2xl:gap-12">
        <div className="">
          {/* KPI Cards 2x2 at lg */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-x-4 lg:gap-x-6 xl:gap-x-6 2xl:gap-x-8 gap-y-4 ">
            {/* Total Employees */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 ">
              <div className="flex items-start justify-between mb-6">
                <div className="flex flex-col">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-blue-50 text-blue-600">
                      <Users className="w-5 h-5" />
                    </span>
                    <span className="text-base font-medium text-gray-700">Total Presents</span>
                  </div>
                  <div className="mt-2 w-10 lg:w-auto flex items-center justify-center gap-2">
                    <span className="text-5xl font-extrabold text-gray-900">{loading ? '--' : presentsInCycle}</span>
                    <span className={`hidden lg:inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${isUpPresents ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                      {isUpPresents ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                      {isNaN(presentsPct) ? '0%' : `${Math.abs(presentsPct)}%`}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 mt-1 text-center lg:text-left">
                    {`${cycleBounds.start.toLocaleDateString(undefined, { day: '2-digit', month: 'short' })} – ${cycleBounds.end.toLocaleDateString(undefined, { day: '2-digit', month: 'short' })}`}
                  </div>
                </div>
                <div className="flex items-center justify-center mt-4 lg:mt-12 xl:mt-16 transform -translate-x-1 lg:-translate-x-3 xl:-translate-x-4 lg:hidden">
                  <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${isUpPresents ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                    {isUpPresents ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                    {isNaN(presentsPct) ? '0%' : `${Math.abs(presentsPct)}%`}
                  </span>
                </div>
              </div>
              <div className="mb-3"></div>
              <div className="mt-6 pt-4 border-t text-xs text-gray-500">
                {loading ? 'Loading...' : error ? error : `Update: ${updatedDate}`}
              </div>
            </div>

            {/* Total Attendance */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 w-full">
              <div className="flex items-start justify-between mb-6">
                <div className="flex flex-col">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-blue-50 text-blue-600">
                      <Calendar className="w-5 h-5" />
                    </span>
                    <span className="text-base font-medium text-gray-700">Total Absent </span>
                  </div>
                  <div className="mt-2 w-10 lg:w-auto flex items-center justify-center gap-2">
                    <span className="text-5xl font-extrabold text-gray-900">{loading ? '--' : absentsInCycle}</span>
                    <span className={`hidden lg:inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${isUpAbsents ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                      {isUpAbsents ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                      {isNaN(absentsPct) ? '0%' : `${Math.abs(absentsPct)}%`}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 mt-1 text-center lg:text-left">
                    {`${cycleBounds.start.toLocaleDateString(undefined, { day: '2-digit', month: 'short' })} – ${cycleBounds.end.toLocaleDateString(undefined, { day: '2-digit', month: 'short' })}`}
                  </div>
                </div>
                <div className="flex items-center justify-center mt-4 lg:mt-12 xl:mt-16 transform -translate-x-1 lg:-translate-x-3 xl:-translate-x-4 lg:hidden">
                  <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${isUpAbsents ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                    {isUpAbsents ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                    {isNaN(absentsPct) ? '0%' : `${Math.abs(absentsPct)}%`}
                  </span>
                </div>
              </div>
              <div className="mb-3"></div>
              <div className="mt-6 pt-4 border-t text-xs text-gray-500">
                {loading ? 'Loading...' : error ? error : `Update: ${updatedDate}`}
              </div>
            </div>

            {/* Total Teams */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 w-full">
              <div className="flex items-start justify-between mb-6">
                <div className="flex flex-col">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-blue-50 text-blue-600">
                      <Users className="w-5 h-5" />
                    </span>
                    <span className="text-base font-medium text-gray-700">Teams</span>
                  </div>
                  <div className="mt-2 w-10 lg:w-auto flex items-center justify-center gap-2">
                    <span className="text-5xl font-extrabold text-gray-900">{loading ? '--' : totalTeams}</span>
                    <span className={`hidden lg:inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${isUpTeams ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                      {isUpTeams ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                      {isNaN(teamsPercent) ? '0%' : `${Math.abs(teamsPercent)}%`}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-center mt-4 lg:mt-12 xl:mt-16 transform -translate-x-1 lg:-translate-x-3 xl:-translate-x-4 lg:hidden">
                  <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${isUpTeams ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                    {isUpTeams ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                    {isNaN(teamsPercent) ? '0%' : `${Math.abs(teamsPercent)}%`}
                  </span>
                </div>
              </div>
              <div className="mb-3"></div>
              <div className="mt-6 pt-4 border-t text-xs text-gray-500">
                {loading ? 'Loading...' : error ? error : `Update: ${updatedDate}`}
              </div>
            </div>

            {/* Total Projects */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 w-full">
              <div className="flex items-start justify-between mb-6">
                <div className="flex flex-col">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-blue-50 text-blue-600">
                      <FolderKanban className="w-5 h-5" />
                    </span>
                    <span className="text-base font-medium text-gray-700">Projects</span>
                  </div>
                  <div className="mt-2 w-10 lg:w-auto flex items-center justify-center gap-2">
                    <span className="text-5xl font-extrabold text-gray-900">{loading ? '--' : totalProjects}</span>
                    <span className={`hidden lg:inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${isUpProjects ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                      {isUpProjects ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                      {isNaN(projectsPercent) ? '0%' : `${Math.abs(projectsPercent)}%`}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-center mt-4 lg:mt-12 xl:mt-16 transform -translate-x-1 lg:-translate-x-3 xl:-translate-x-4 lg:hidden">
                  <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${isUpProjects ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                    {isUpProjects ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                    {isNaN(projectsPercent) ? '0%' : `${Math.abs(projectsPercent)}%`}
                  </span>
                </div>
              </div>
              <div className="mb-3"></div>
              <div className="mt-6 pt-4 border-t text-xs text-gray-500">
                {loading ? 'Loading...' : error ? error : `Update: ${updatedDate}`}
              </div>
            </div>
          </div>

          {/* Attendance Overview (last completed 21→20 cycle) */}
          {/* <div className="mt-6 bg-white rounded-2xl border border-gray-200 shadow-sm p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg sm:text-xl font-extrabold text-gray-800">Attendance Overview</h3>
              <div className="text-xs text-gray-600">
                {cycleBounds.start.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}
                {' – '}
                {cycleBounds.end.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}
              </div>
            </div>

            {(() => {
              const totalEmp = Array.isArray(employees) ? employees.length : 0;
              const days = (() => {
                const arr = [];
                const cur = new Date(cycleBounds.start.getFullYear(), cycleBounds.start.getMonth(), cycleBounds.start.getDate());
                const last = new Date(cycleBounds.end.getFullYear(), cycleBounds.end.getMonth(), cycleBounds.end.getDate());
                let guard = 0;
                while (cur <= last && guard < 40) {
                  arr.push(new Date(cur));
                  cur.setDate(cur.getDate() + 1);
                  guard++;
                }
                return arr;
              })();

              const byDateType = (dateYMD, types) => (attendances || []).filter(a => a?.date === dateYMD && (a?.attendance_type ? types.includes(a.attendance_type) : false)).length;
              let presentTotal = 0;
              let leaveTotal = 0;
              let absentTotal = 0;
              const dayData = days.map((d) => {
                const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                const present = byDateType(ymd, ['Present']);
                const leave = byDateType(ymd, ['Leave', 'Late', 'Half Day', 'Sick', 'Vacation']);
                const absent = Math.max(totalEmp - present - leave, 0);
                presentTotal += present;
                leaveTotal += leave;
                absentTotal += absent;
                const denom = Math.max(totalEmp, present + leave + absent);
                const pPct = denom ? Math.round((present / denom) * 100) : 0;
                const lPct = denom ? Math.round((leave / denom) * 100) : 0;
                const aPct = Math.max(0, 100 - pPct - lPct);
                return { present: pPct, leave: lPct, absent: aPct, date: d };
              });

              return (
                <></>
                // <div className="flex">
                //   <div className="mr-3 flex flex-col justify-between text-[10px] text-gray-400">
                //     <span>100%</span>
                //     <span>80%</span>
                //     <span>60%</span>
                //     <span>40%</span>
                //     <span>20%</span>
                //     <span>0</span>
                //   </div>
                //   <div className="flex-1">
                //     <div className="grid" style={{gridTemplateColumns: `repeat(${dayData.length}, minmax(0, 1fr))`, height: '320px'}}>
                //       {dayData.map((v, i) => (
                //         <div key={i} className="flex flex-col items-center justify-end">
                //           <div className="w-3 h-full flex flex-col justify-end">
                //             <div className="bg-rose-300 rounded-t-full" style={{height: `${v.absent}%`}} title={`Absent ${v.absent}%`}></div>
                //             <div className="bg-amber-400" style={{height: `${v.leave}%`}} title={`Leave ${v.leave}%`}></div>
                //             <div className="bg-blue-500 rounded-b-full" style={{height: `${v.present}%`}} title={`Present ${v.present}%`}></div>
                //           </div>
                //           <div className="mt-1 text-[9px] leading-tight text-center text-gray-600">
                //             <div>{v.date.toLocaleDateString(undefined, { day: '2-digit' })}</div>
                //           </div>
                //         </div>
                //       ))}
                //     </div>
                //     <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
                //       <div className="inline-flex items-center gap-1"><span className="inline-block w-3 h-3 rounded-sm bg-blue-500"></span>Present</div>
                //       <div className="inline-flex items-center gap-1"><span className="inline-block w-3 h-3 rounded-sm bg-amber-400"></span>Leave</div>
                //       <div className="inline-flex items-center gap-1"><span className="inline-block w-3 h-3 rounded-sm bg-rose-300"></span>Absent</div>
                //     </div>
                //     <div className="mt-2 flex flex-wrap items-center gap-2">
                //       <span className="px-2 py-0.5 rounded-md text-[11px] bg-blue-50 text-blue-700 border border-blue-200">Present: {presentTotal}</span>
                //       <span className="px-2 py-0.5 rounded-md text-[11px] bg-amber-50 text-amber-700 border border-amber-200">Leave: {leaveTotal}</span>
                //       <span className="px-2 py-0.5 rounded-md text-[11px] bg-rose-50 text-rose-700 border border-rose-200">Absent: {absentTotal}</span>
                //     </div>
                //   </div>
                // </div>
              );
            })()}
          </div> */}
        </div>
        {/* My Teams & Projects (filtered to current employee) */}
        {/* <div className="space-y-4">
          {(() => {
            const currentUser = API.getCurrentUser();
            const me = employees.find(e => e.user === currentUser?.id);
            const myId = me?.id;
            const isMine = (entity) => {
              if (!entity) return false;
              const fields = [
                entity.members,
                entity.member_ids,
                entity.users,
                entity.employees,
                entity.assignees,
                entity.team_members,
              ];
              const anyArrHas = fields.some(arr => Array.isArray(arr) && arr.map(String).includes(String(myId))); 
              const createdByMe = String(entity.created_by || entity.owner || entity.manager || '') === String(currentUser?.id);
              return anyArrHas || createdByMe;
            };
            const myTeams = (teams || []).filter(isMine);
            const myProjects = (projects || []).filter(isMine);
            return (
              <>
                
              </>
            );
          })()}
        </div> */}
        {/* My Schedule Calendar */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 shrink-0 w-full lg:w-[380px] 2xl:w-[500px]">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-2xl font-extrabold p-2 text-gray-800">My Schedule</h3>
            <button
              type="button"
              onClick={clearRange}
              title="Clear selection"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-100"
            >
              <Calendar className="w-5 h-5" />
            </button>
          </div>
          <div className="flex items-center justify-between mb-3">
            <button onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))} className="inline-flex items-center justify-center w-8 h-8 rounded-full border bg-yellow-50 border-yellow-200 text-yellow-700 hover:bg-yellow-100" aria-label="Previous month">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xl font-semibold text-gray-700 p-3">{calMonth.toLocaleDateString(undefined, { year: 'numeric', month: 'long' })}</span>
            <button onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))} className="inline-flex items-center justify-center w-8 h-8 rounded-full border bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100" aria-label="Next month">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-xs text-gray-500 mr-5 ">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d} className="text-center py-1">{d}</div>
            ))}
          </div>
          {(() => {
            const monthLabel = calMonth.toLocaleDateString(undefined, { year: 'numeric', month: 'long' });
            const startDay = new Date(calMonth.getFullYear(), calMonth.getMonth(), 1).getDay();
            const daysInMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 0).getDate();
            const dayCells = [];
            for (let i = 0; i < startDay; i++) dayCells.push(null);
            for (let d = 1; d <= daysInMonth; d++) dayCells.push(new Date(calMonth.getFullYear(), calMonth.getMonth(), d));

            const todayStr = new Date().toDateString();
            const isSameDay = (a, b) => !!a && !!b && new Date(a).toDateString() === new Date(b).toDateString();
            const handleDayClick = (date) => {
              if (!rangeStart || (rangeStart && rangeEnd)) {
                setRangeStart(date);
                setRangeEnd(null);
                return;
              }
              if (date < rangeStart) {
                setRangeStart(date);
                setRangeEnd(null);
              } else if (isSameDay(date, rangeStart)) {
                setRangeEnd(date);
              } else {
                setRangeEnd(date);
              }
            };
            const handleDayMouseDown = (date) => {
              setDragAnchor(date);
              setIsDragging(true);
            };
            const handleDayMouseEnter = (date) => {
              if (!isDragging || !dragAnchor) return;
              const start = date < dragAnchor ? date : dragAnchor;
              const end = date < dragAnchor ? dragAnchor : date;
              setRangeStart(start);
              setRangeEnd(end);
            };
            // global mouseup to stop drag
            if (typeof window !== 'undefined') {
              window.onmouseup = () => setIsDragging(false);
            }

            return (
              <div className="grid grid-cols-7 gap-1 pl-6 ml-2 mr-2 select-none">
                {dayCells.map((d, i) => {
                  if (!d) return <div key={`e${i}`} className="h-9" />;
                  const isToday = d.toDateString() === todayStr;
                  const isStart = isSameDay(d, rangeStart);
                  const isEnd = isSameDay(d, rangeEnd);
                  const inBetween = rangeStart && rangeEnd && d > rangeStart && d < rangeEnd;

                  let cellClasses = 'h-9 w-9 flex items-center justify-center rounded-md text-sm cursor-pointer ';
                  if (isStart || isEnd) {
                    cellClasses += 'bg-blue-600 text-white font-semibold rounded-l-full rounded-r-full ';
                  } else if (inBetween) {
                    cellClasses += 'bg-blue-100 text-blue-700 rounded-t-full rounded-b-full ';
                  } else if (isToday) {
                    cellClasses += 'ring-2 ring-[#ffb634] text-gray-800 rounded-r-full rounded-l-full ';
                  } else {
                    cellClasses += 'text-gray-700 hover:bg-gray-50 ';
                  }

                  return (
                    <button
                      type="button"
                      key={d.toISOString()}
                      onClick={() => handleDayClick(d)}
                      onMouseDown={() => handleDayMouseDown(d)}
                      onMouseEnter={() => handleDayMouseEnter(d)}
                      className={cellClasses}
                    >
                      {d.getDate()}
                    </button>
                  );
                })}
              </div>
            );
          })()}
          <div className="mt-4">
            {(function getRangeDates() {
              const start = rangeStart || new Date();
              const end = rangeEnd || start;
              const arr = [];
              const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
              const last = new Date(end.getFullYear(), end.getMonth(), end.getDate());
              let guard = 0;
              while (cur <= last && guard < 60) {
                arr.push(new Date(cur));
                cur.setDate(cur.getDate() + 1);
                guard++;
              }
              return arr;
            })().map((d) => (
              <div key={d.toISOString()} className="py-3 border-b last:border-b-0">
                <div className="text-xs font-semibold text-gray-600 mb-1">
                  {d.toLocaleDateString(undefined, { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
                </div>
                {(() => {
                  const currentUser = API.getCurrentUser();
                  const me = employees.find(e => e.user === currentUser?.id);
                  const myId = me?.id;
                  const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                  const items = (tasks || []).filter(t => String(t.employee) === String(myId) && (t.due_date ? t.due_date.substring(0,10) === ymd : false));
                  if (!items.length) return <div className="text-xs text-gray-400">No tasks</div>;
                  return (
                    <>
                      <div className="text-[11px] text-gray-500 mb-1">{items.length} task{items.length>1?'s':''}</div>
                      <ul className="space-y-2">
                      {items.map(t => (
                        <li key={t.id} className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-md px-3 py-2">
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-blue-900 truncate">{t.title || 'Untitled task'}</div>
                            {t.description ? (
                              <div className="text-[11px] text-blue-700 truncate">{t.description}</div>
                            ) : null}
                          </div>
                          <span className={`ml-3 inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${t.status === 'COMPLETED' ? 'bg-green-50 text-green-700 border-green-200' : t.status === 'PENDING' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' : 'bg-gray-50 text-gray-700 border-gray-200'}`}>
                            {t.status || 'UNKNOWN'}
                          </span>
                        </li>
                      ))}
                      </ul>
                    </>
                  );
                })()}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
