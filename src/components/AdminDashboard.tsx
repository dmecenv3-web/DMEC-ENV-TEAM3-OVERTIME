import React, { useState, useEffect } from "react";
import { UserProfile, OvertimeRecord } from "../types";
import { getAllOvertimeRecords, getAllUsers, saveUserProfile } from "../lib/db";
import { 
  getPayrollPeriod, 
  getCurrentPayrollYearMonth, 
  getSelectablePayrollMonths, 
  isDateInPayrollPeriod,
  getPreviousPayrollMonth,
  getNextPayrollMonth
} from "../lib/periodUtils";
import { 
  Users, 
  Calendar, 
  Briefcase, 
  Download, 
  Search, 
  Filter, 
  X,
  FileSpreadsheet,
  Clock,
  ArrowRight,
  Plus,
  UserPlus,
  Shield,
  Edit,
  Save,
  CheckCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

export default function AdminDashboard() {
  const [allRecords, setAllRecords] = useState<OvertimeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserProfile[]>([]);

  // Tab State ("records": 연장근로 기록부, "users": 사용자 권한 관리)
  const [activeTab, setActiveTab] = useState<"records" | "users">("records");

  // Payroll Period Selection State (Default: current payroll month, e.g. "2026-09" for 8/16~9/15)
  const currentPayrollYM = getCurrentPayrollYearMonth();
  const [selectedPayrollYM, setSelectedPayrollYM] = useState<string>(currentPayrollYM);

  // User Registration form states
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserName, setNewUserName] = useState("");
  const [newUserRole, setNewUserRole] = useState<"employee" | "admin">("employee");
  const [newUserActive, setNewUserActive] = useState(true);
  const [userError, setUserError] = useState("");
  const [userSuccess, setUserSuccess] = useState("");
  const [userFormSubmitting, setUserFormSubmitting] = useState(false);

  // User editing inline states
  const [editingEmail, setEditingEmail] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingRole, setEditingRole] = useState<"employee" | "admin">("employee");
  const [editingActive, setEditingActive] = useState(true);

  // Search User string query for filter
  const [userSearchQuery, setUserSearchQuery] = useState("");

  // Filtering states for overtime records
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedUserEmail, setSelectedUserEmail] = useState("");
  const [searchProjectCode, setSearchProjectCode] = useState("");
  const [searchProjectName, setSearchProjectName] = useState("");

  // Load everything
  const loadData = async () => {
    setLoading(true);
    try {
      const recordsData = await getAllOvertimeRecords();
      setAllRecords(recordsData);
      
      const usersData = await getAllUsers();
      setUsers(usersData);
    } catch (err) {
      console.error("Failed to load admin dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter users based on query
  const filteredUsers = users.filter(user => {
    const q = userSearchQuery.trim().toLowerCase();
    if (!q) return true;
    return user.name.toLowerCase().includes(q) || user.email.toLowerCase().includes(q);
  });

  // Handle adding a new user via Admin tab
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserError("");
    setUserSuccess("");

    const emailTrimmed = newUserEmail.trim().toLowerCase();
    const nameTrimmed = newUserName.trim();

    if (!emailTrimmed || !nameTrimmed) {
      setUserError("사용자 이메일과 성명을 모두 입력해 주세요.");
      return;
    }

    // Basic email format check
    if (!emailTrimmed.includes("@")) {
      setUserError("올바른 이메일 형식을 코딩하여 입력해 주십시오.");
      return;
    }

    setUserFormSubmitting(true);
    try {
      // Check duplicated user email
      const exists = users.some(u => u.email.toLowerCase() === emailTrimmed);
      if (exists) {
        setUserError("이미 등록되어 있는 이메일 정보입니다.");
        setUserFormSubmitting(false);
        return;
      }

      const nowStr = new Date().toISOString();
      const newProfile: UserProfile = {
        email: emailTrimmed,
        name: nameTrimmed,
        role: newUserRole,
        active: newUserActive,
        createdAt: nowStr,
        updatedAt: nowStr
      };

      await saveUserProfile(newProfile);
      setUserSuccess(`[${nameTrimmed}] 사용자가 성공적으로 신규 등록되었습니다.`);
      
      // Clean inputs
      setNewUserEmail("");
      setNewUserName("");
      setNewUserRole("employee");
      setNewUserActive(true);

      // Refresh list
      const updatedUsers = await getAllUsers();
      setUsers(updatedUsers);
    } catch (err) {
      console.error("Error adding user:", err);
      setUserError("사용자 등록에 실패하였습니다. 데이터베이스 연결을 검토하십시오.");
    } finally {
      setUserFormSubmitting(false);
    }
  };

  // Inline User Update Action Handlers
  const startEditUser = (user: UserProfile) => {
    setEditingEmail(user.email);
    setEditingName(user.name);
    setEditingRole(user.role);
    setEditingActive(user.active);
  };

  const cancelEditUser = () => {
    setEditingEmail(null);
  };

  const handleUpdateUser = async (email: string) => {
    setUserError("");
    setUserSuccess("");
    const nameTrimmed = editingName.trim();
    
    if (!nameTrimmed) {
      setUserError("수정할 성명은 공백일 수 없습니다.");
      return;
    }

    try {
      const original = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      const nowStr = new Date().toISOString();
      const updatedProfile: UserProfile = {
        email: email.toLowerCase(),
        name: nameTrimmed,
        role: editingRole,
        active: editingActive,
        createdAt: original?.createdAt || nowStr,
        updatedAt: nowStr
      };

      await saveUserProfile(updatedProfile);
      setUserSuccess(`[${nameTrimmed}] 사용자 정보가 성실히 업데이트되었습니다.`);
      setEditingEmail(null);
      
      // Refresh list
      const updatedUsers = await getAllUsers();
      setUsers(updatedUsers);
    } catch (err) {
      console.error("Failed to update user:", err);
      setUserError("사용자 정보 수정 과정에서 오류가 발생했습니다.");
    }
  };

  // Switch instant action triggers
  const toggleUserActiveInstant = async (user: UserProfile) => {
    setUserError("");
    setUserSuccess("");
    try {
      const nowStr = new Date().toISOString();
      const updatedProfile: UserProfile = {
        ...user,
        active: !user.active,
        updatedAt: nowStr
      };
      await saveUserProfile(updatedProfile);
      
      // Refresh list
      const updatedUsers = await getAllUsers();
      setUsers(updatedUsers);
      setUserSuccess(`[${user.name}] 사용자의 활성 상태를 변경하였습니다.`);
    } catch (err) {
      console.error("Instant toggle error:", err);
      setUserError("상태 변경 처리에 오류가 발생했습니다.");
    }
  };

  const toggleUserRoleInstant = async (user: UserProfile) => {
    setUserError("");
    setUserSuccess("");
    try {
      const nowStr = new Date().toISOString();
      const updatedProfile: UserProfile = {
        ...user,
        role: user.role === "admin" ? "employee" : "admin",
        updatedAt: nowStr
      };
      await saveUserProfile(updatedProfile);
      
      // Refresh list
      const updatedUsers = await getAllUsers();
      setUsers(updatedUsers);
      setUserSuccess(`[${user.name}] 사용자의 권한을 변경하였습니다.`);
    } catch (err) {
      console.error("Instant toggle error:", err);
      setUserError("권한 변경 처리에 오류가 발생했습니다.");
    }
  };

  // Filter application
  const filteredRecords = allRecords.filter(record => {
    // 1. Date filters
    if (startDate && record.date < startDate) return false;
    if (endDate && record.date > endDate) return false;

    // 2. User email filter
    if (selectedUserEmail && record.userEmail !== selectedUserEmail) return false;

    // 3. Project code (case insensitive partial match)
    if (searchProjectCode.trim() && !record.projectCode.toLowerCase().includes(searchProjectCode.trim().toLowerCase())) return false;

    // 4. Project name (case insensitive partial match)
    if (searchProjectName.trim() && !record.projectName.toLowerCase().includes(searchProjectName.trim().toLowerCase())) return false;

    return true;
  });

  // Calculations for Stats (Based on Selected Payroll Period: 전달 16일 ~ 이번달 15일)
  const currentPeriod = getPayrollPeriod(selectedPayrollYM);
  const selectableMonths = getSelectablePayrollMonths(currentPayrollYM, 6, 3);
  
  // Entire records list for the selected payroll period
  const periodRecords = allRecords.filter(r => isDateInPayrollPeriod(r.date, selectedPayrollYM));
  
  // Total Team Hours
  const totalTeamHoursPeriod = periodRecords.reduce((sum, r) => sum + (r.actualOvertimeHours !== undefined ? r.actualOvertimeHours : r.overtimeHours), 0);

  // Group by Employee (This payroll period)
  const employeeHoursMap: { [email: string]: { name: string; email: string; hours: number } } = {};
  periodRecords.forEach(r => {
    if (!employeeHoursMap[r.userEmail]) {
      employeeHoursMap[r.userEmail] = {
        name: r.userName,
        email: r.userEmail,
        hours: 0
      };
    }
    employeeHoursMap[r.userEmail].hours += (r.actualOvertimeHours !== undefined ? r.actualOvertimeHours : r.overtimeHours);
  });
  const employeeHoursList = Object.values(employeeHoursMap).sort((a, b) => b.hours - a.hours);

  // Group by Project (This payroll period)
  const projectHoursMap: { [code: string]: { code: string; name: string; hours: number } } = {};
  periodRecords.forEach(r => {
    if (!projectHoursMap[r.projectCode]) {
      projectHoursMap[r.projectCode] = {
        code: r.projectCode,
        name: r.projectName,
        hours: 0
      };
    }
    projectHoursMap[r.projectCode].hours += (r.actualOvertimeHours !== undefined ? r.actualOvertimeHours : r.overtimeHours);
  });
  const projectHoursList = Object.values(projectHoursMap).sort((a, b) => b.hours - a.hours);

  // Set filter date range to current selected payroll period
  const applyPayrollPeriodToFilter = () => {
    setStartDate(currentPeriod.startDate);
    setEndDate(currentPeriod.endDate);
  };

  // Reset all filters
  const handleResetFilters = () => {
    setStartDate("");
    setEndDate("");
    setSelectedUserEmail("");
    setSearchProjectCode("");
    setSearchProjectName("");
  };

  // CSV Generation with UTF-8 BOM to prevent broken characters in Excel (Korean windows support!)
  const handleDownloadCSV = () => {
    if (filteredRecords.length === 0) {
      return;
    }

    const headers = [
      "근무일",
      "이름",
      "이메일",
      "사업번호",
      "사업명",
      "신청시간",
      "실제근무시간",
      "업무내용",
      "비고",
      "작성일시",
      "수정일시"
    ];

    const rows = filteredRecords.map(r => [
      r.date,
      r.userName,
      r.userEmail,
      r.projectCode,
      r.projectName,
      String(Math.round(r.overtimeHours)),
      String(Math.round(r.actualOvertimeHours !== undefined ? r.actualOvertimeHours : r.overtimeHours)),
      r.workDescription.replace(/"/g, '""'), // double quotes for csv escaping
      (r.memo || "").replace(/"/g, '""'),
      r.createdAt,
      r.updatedAt
    ]);

    // Build the csv content
    const csvContent = 
      headers.join(",") + "\n" +
      rows.map(line => line.map(cell => `"${cell}"`).join(",")).join("\n");

    // Add Byte Order Mark (BOM) \uFEFF for Excel unicode automatic support!
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    
    // Download link click simulation
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `연장근로_기록부_조회_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6" id="admin_dashboard">
      
      {/* Dynamic Navigation Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => {
            setActiveTab("records");
            setUserError("");
            setUserSuccess("");
          }}
          className={`flex items-center space-x-2 py-3 px-6 border-b-2 font-bold text-sm transition-all cursor-pointer ${
            activeTab === "records"
              ? "border-blue-600 text-blue-600 bg-blue-50/10"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
          style={{ minHeight: "44px" }}
        >
          <Calendar className="h-4.5 w-4.5" />
          <span>연장근로 승인 현황</span>
        </button>
        <button
          onClick={() => {
            setActiveTab("users");
            setUserError("");
            setUserSuccess("");
          }}
          className={`flex items-center space-x-2 py-3 px-6 border-b-2 font-bold text-sm transition-all cursor-pointer ${
            activeTab === "users"
              ? "border-blue-600 text-blue-600 bg-blue-50/10"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
          style={{ minHeight: "44px" }}
        >
          <Users className="h-4.5 w-4.5" />
          <span>사용자 권한 관리</span>
        </button>
      </div>

      {activeTab === "records" ? (
        <>
          {/* Payroll Period Selection Control Bar for Admin */}
          <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-50 text-blue-600 p-2.5 rounded-lg border border-blue-100 shrink-0">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2 flex-wrap">
                  <span className="text-sm font-bold text-slate-900">{currentPeriod.displayTitle} 현황</span>
                  <span className="text-xs px-2 py-0.5 rounded-full font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">
                    {currentPeriod.periodRangeText}
                  </span>
                  {selectedPayrollYM === currentPayrollYM && (
                    <span className="text-3xs px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">
                      현재 정산월
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  회사 급여 정산 기간: <strong className="text-slate-700 font-medium">전달 16일 ~ 이번달 15일</strong> 기준 팀 실시간 집계
                </p>
              </div>
            </div>

            {/* Period Navigation & Selector */}
            <div className="flex items-center space-x-2 w-full md:w-auto justify-between md:justify-end">
              <button
                onClick={() => setSelectedPayrollYM(getPreviousPayrollMonth(selectedPayrollYM))}
                className="p-2 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                title="이전 정산월"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <select
                value={selectedPayrollYM}
                onChange={(e) => setSelectedPayrollYM(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 bg-white hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                style={{ minHeight: "38px" }}
              >
                {selectableMonths.map((p) => (
                  <option key={p.yearMonth} value={p.yearMonth}>
                    {p.yearMonth} ({p.shortRangeText}) - {p.month}월 급여분 {p.yearMonth === currentPayrollYM ? "★현재" : ""}
                  </option>
                ))}
              </select>

              <button
                onClick={() => setSelectedPayrollYM(getNextPayrollMonth(selectedPayrollYM))}
                className="p-2 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                title="다음 정산월"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              {selectedPayrollYM !== currentPayrollYM && (
                <button
                  onClick={() => setSelectedPayrollYM(currentPayrollYM)}
                  className="px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  이번 정산월로
                </button>
              )}
            </div>
          </section>

          {/* 3-Bento Grid Stats for Admin */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Total team sum */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between min-h-[150px]">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                {currentPeriod.month}월 급여분 팀 전체 야근 합계
              </p>
              <div className="flex items-end gap-1.5">
                <span className="text-3xl font-bold text-blue-600">{Math.round(totalTeamHoursPeriod).toLocaleString()}</span>
                <span className="text-sm font-medium text-slate-500 mb-1">시간</span>
              </div>
              <div className="mt-2 text-xs text-slate-500 font-medium font-mono">
                총 {periodRecords.length}개 전표 ({currentPeriod.shortRangeText})
              </div>
            </div>

            {/* Team Overtime Ranking List */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between min-h-[150px] overflow-y-auto">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex justify-between items-center">
                <span>인원별 누적 야근 ({currentPeriod.shortRangeText})</span>
                <span className="text-[10px] text-slate-400 font-normal">누적순</span>
              </p>
              {employeeHoursList.length === 0 ? (
                <p className="text-xs text-slate-400 py-2 text-center my-auto">선택 기간 내 집계된 팀원 야근 기여가 없습니다.</p>
              ) : (
                <div className="space-y-1.5 mt-auto">
                  {employeeHoursList.slice(0, 3).map((e) => (
                    <div key={e.email} className="flex justify-between items-center text-xs font-semibold">
                      <span className="text-slate-800 truncate max-w-[150px]">{e.name} <span className="font-mono text-[9px] font-normal text-slate-400">({e.email})</span></span>
                      <span className="text-blue-650 shrink-0">{Math.round(e.hours)} 시간</span>
                    </div>
                  ))}
                  {employeeHoursList.length > 3 && (
                    <p className="text-[9px] text-right text-slate-400 font-medium">외 {employeeHoursList.length - 3}명 기록 존재</p>
                  )}
                </div>
              )}
            </div>

            {/* Project Overtime Rank */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between min-h-[150px] overflow-y-auto">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex justify-between items-center">
                <span>사업별 누적 야근 ({currentPeriod.shortRangeText})</span>
                <span className="text-[10px] text-slate-400 font-normal">비중순</span>
              </p>
              {projectHoursList.length === 0 ? (
                <p className="text-xs text-slate-400 py-2 text-center my-auto">선택 기간 내 운영된 사업별 야근 기록이 없습니다.</p>
              ) : (
                <div className="space-y-1.5 mt-auto">
                  {projectHoursList.slice(0, 3).map((p) => (
                     <div key={p.code} className="flex justify-between items-center text-xs font-semibold">
                      <span className="text-slate-800 truncate max-w-[170px]" title={p.name}>
                        <span className="font-mono text-[9px] text-slate-400 mr-1">[{p.code}]</span>{p.name}
                      </span>
                      <span className="text-emerald-650 shrink-0">{Math.round(p.hours)} 시간</span>
                    </div>
                  ))}
                  {projectHoursList.length > 3 && (
                    <p className="text-[9px] text-right text-slate-400 font-medium">외 {projectHoursList.length - 3}개 사업 추가 운영 중</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Main Filter Panel & CSV Exports Panel */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
            <div className="border-b border-slate-150 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2.5">
                <span className="w-1.5 h-4.5 bg-blue-600 rounded-full inline-block"></span>
                <span className="font-semibold tracking-tight">상세 조건별 필터링</span>
              </h3>
              <button
                onClick={applyPayrollPeriodToFilter}
                className="px-2.5 py-1 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors cursor-pointer"
              >
                📅 {currentPeriod.month}월 급여기간 ({currentPeriod.shortRangeText}) 필터 자동적용
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              
              {/* Start and End date search */}
              <div className="space-y-1 sm:col-span-1">
                <label className="block text-xs font-bold text-slate-500">조회 기간 (시작 ~ 종료)</label>
                <div className="flex items-center space-x-1.5">
                  <input 
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-mono outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20"
                  />
                  <ArrowRight className="h-4.5 w-4.5 text-slate-400 shrink-0" />
                  <input 
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-mono outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              {/* User selector */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-500">기록 제출자</label>
                <select
                  value={selectedUserEmail}
                  onChange={(e) => setSelectedUserEmail(e.target.value)}
                  className="w-full px-2.5 py-1.8 border border-slate-300 rounded-lg text-xs bg-white outline-none focus:border-blue-500"
                  style={{ minHeight: "33.5px" }}
                >
                  <option value="">전체 팀원</option>
                  {users.map(u => (
                    <option key={u.email} value={u.email}>{u.name} ({u.email})</option>
                  ))}
                </select>
              </div>

              {/* Project Code */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-500">사업번호</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400">
                    <Search className="h-3.5 w-3.5" />
                  </div>
                  <input 
                    type="text"
                    placeholder="코드 검색..."
                    value={searchProjectCode}
                    onChange={(e) => setSearchProjectCode(e.target.value)}
                    className="w-full pl-8 pr-2.5 py-1.5 border border-slate-300 rounded-lg text-xs uppercase font-mono outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Project Name */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-500">사업명</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400">
                    <Search className="h-3.5 w-3.5" />
                  </div>
                  <input 
                    type="text"
                    placeholder="사업명 키워드..."
                    value={searchProjectName}
                    onChange={(e) => setSearchProjectName(e.target.value)}
                    className="w-full pl-8 pr-2.5 py-1.5 border border-slate-300 rounded-lg text-xs outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Export / Reset Actions footer */}
            <div className="flex justify-between items-center pt-3 border-t border-slate-100">
              <div className="text-xs text-slate-500 font-semibold flex items-center">
                <span>필터링된 결과: </span>
                <span className="text-blue-700 font-bold ml-1">{filteredRecords.length}건</span>
                <span className="mx-1 text-slate-350">|</span>
                <span>야근 총합: </span>
                <span className="text-slate-800 font-bold ml-1">
                  {Math.round(filteredRecords.reduce((sum, r) => sum + (r.actualOvertimeHours !== undefined ? r.actualOvertimeHours : r.overtimeHours), 0))} 시간
                </span>
              </div>
              
              <div className="flex space-x-2">
                {(startDate || endDate || selectedUserEmail || searchProjectCode || searchProjectName) && (
                  <button
                    onClick={handleResetFilters}
                    className="flex items-center space-x-1 px-3 py-1.5 text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>필터 초기화</span>
                  </button>
                )}

                <button
                  onClick={handleDownloadCSV}
                  disabled={filteredRecords.length === 0}
                  className="flex items-center space-x-1 px-4 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-all cursor-pointer shadow-sm shadow-blue-500/10"
                  style={{ minHeight: "32px" }}
                  title="검색된 기록들을 Excel 호환 마크업 CSV 파일로 전송 다운로드합니다."
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>CSV 다운로드</span>
                </button>
              </div>
            </div>
          </section>

          {/* Universal Logs Lists Table */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="bg-slate-50/50 border-b border-slate-150 px-6 py-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2.5">
                <span className="w-1.5 h-4.5 bg-blue-600 rounded-full inline-block"></span>
                <span className="font-semibold tracking-tight">팀 연장근로 총람</span>
                <span className="text-xs bg-slate-100 border border-slate-200 text-slate-600 px-2 py-0.5 rounded-full font-bold ml-1.5">
                  {filteredRecords.length} / {allRecords.length}건
                </span>
              </h3>
            </div>

            {loading ? (
              <div className="py-20 text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-slate-500 mb-3"></div>
                <p className="text-sm text-slate-500">통합 전표 집계 중...</p>
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="py-20 text-center">
                <FileSpreadsheet className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500 font-semibold">조건에 맞는 연장근로 기록이 없습니다.</p>
                <p className="text-xs text-slate-400 mt-1">대시보드 검색 필터 조건을 완화해 보십시오.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-150 bg-slate-50/70 text-slate-500 text-[10px] font-bold uppercase tracking-widest font-mono">
                      <th className="px-6 py-3.5">근무일</th>
                      <th className="px-4 py-3.5">성명 / 부서정보</th>
                      <th className="px-4 py-3.5">사업코드 / 사업명</th>
                      <th className="px-4 py-3.5 text-center">신청시간</th>
                      <th className="px-4 py-3.5 text-center">실제근무시간</th>
                      <th className="px-6 py-3.5">연장업무 상세 / 비고</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150 text-slate-700 text-sm">
                    {filteredRecords.map((r) => {
                      const hasDifferentActual = r.actualOvertimeHours !== undefined && r.actualOvertimeHours !== r.overtimeHours;
                      return (
                        <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                          {/* Working date */}
                          <td className="px-6 py-4 whitespace-nowrap font-bold text-slate-900 font-mono">
                            {r.date}
                          </td>

                          {/* Submitter info */}
                          <td className="px-4 py-4 whitespace-nowrap">
                            <p className="font-semibold text-slate-900">{r.userName}</p>
                            <p className="text-3xs text-slate-500 font-mono">{r.userEmail}</p>
                          </td>

                          {/* Project info */}
                          <td className="px-4 py-4 max-w-[200px]">
                            <p className="text-xs font-mono font-bold text-blue-700 uppercase">{r.projectCode}</p>
                            <p className="text-xs text-slate-800 font-semibold truncate" title={r.projectName}>{r.projectName}</p>
                          </td>

                          {/* Overtime Hours (신청시간) */}
                          <td className="px-4 py-4 text-center whitespace-nowrap font-semibold text-slate-800">
                            {Math.round(r.overtimeHours)} 시간
                          </td>

                          {/* Actual Overtime Hours (실제근무시간) */}
                          <td className="px-4 py-4 text-center whitespace-nowrap">
                            <span className="font-semibold text-slate-950 font-mono">
                              {Math.round(r.actualOvertimeHours !== undefined ? r.actualOvertimeHours : r.overtimeHours)} 시간
                            </span>
                            {hasDifferentActual && (
                              <p className="text-[10px] text-amber-600 mt-0.5 leading-tight font-medium max-w-[140px] mx-auto text-center">
                                신청시간과 실제근무시간이 다릅니다
                              </p>
                            )}
                          </td>

                        {/* Description details */}
                        <td className="px-6 py-4 max-w-md">
                          <p className="text-xs leading-relaxed text-slate-800 font-medium" title={r.workDescription}>
                            {r.workDescription}
                          </p>
                          {r.memo && (
                            <p className="text-3xs text-slate-500 mt-0.5 italic">
                              * 비고: {r.memo}
                            </p>
                          )}
                        </td>
                      </tr>
                    );})}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        /* User Access/Permissions Grid Layout Panel */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start" id="user-management-view">
          {/* Left Side: Register User Form */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden" id="user-register-card">
            <div className="bg-slate-50/50 border-b border-slate-150 px-5 py-4 flex justify-between items-center">
              <h3 className="text-base font-bold text-slate-905 flex items-center space-x-2.5">
                <span className="w-1.5 h-4.5 bg-blue-600 rounded-full inline-block"></span>
                <span className="font-semibold tracking-tight">신규 사용자 등록</span>
              </h3>
            </div>

            <form onSubmit={handleAddUser} className="p-6 space-y-4">
              {/* Feedback messages */}
              {userError && (
                <div className="p-3 bg-red-50 text-red-650 border border-red-150 rounded-lg text-xs flex items-start space-x-2 font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{userError}</span>
                </div>
              )}
              {userSuccess && (
                <div className="p-3 bg-emerald-50 text-emerald-650 border border-emerald-150 rounded-lg text-xs flex items-start space-x-2 font-semibold">
                  <CheckCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{userSuccess}</span>
                </div>
              )}

              {/* Email Address */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-500">Google 이메일 주소</label>
                <input
                  type="email"
                  required
                  placeholder="name@gmail.com"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs outline-none focus:border-blue-500 font-mono"
                  style={{ minHeight: "40px" }}
                />
              </div>

              {/* Name */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-500">사용자 이름</label>
                <input
                  type="text"
                  required
                  placeholder="홍길동"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs outline-none focus:border-blue-500 font-sans"
                  style={{ minHeight: "40px" }}
                />
              </div>

              {/* Position/Role Switch */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-500">접근 권한 (Role)</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewUserRole("employee")}
                    className={`py-2 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                      newUserRole === "employee"
                        ? "border-blue-500 text-blue-600 bg-blue-50/50"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                    style={{ minHeight: "38px" }}
                  >
                    일반 직원 (Employee)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewUserRole("admin")}
                    className={`py-2 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                      newUserRole === "admin"
                        ? "border-blue-500 text-blue-600 bg-blue-50/50"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                    style={{ minHeight: "38px" }}
                  >
                    관리자 (Admin)
                  </button>
                </div>
              </div>

              {/* Active/Inactive Switch */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-500">시스템 활성화 상태</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewUserActive(true)}
                    className={`py-2 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                      newUserActive === true
                        ? "border-emerald-500 text-emerald-600 bg-emerald-50/10"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                    style={{ minHeight: "38px" }}
                  >
                    활성 (Active)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewUserActive(false)}
                    className={`py-2 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                      newUserActive === false
                        ? "border-rose-500 text-rose-600 bg-rose-50/10"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                    style={{ minHeight: "38px" }}
                  >
                    비활성 (Blocked)
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={userFormSubmitting}
                className="w-full flex items-center justify-center space-x-1.5 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-sm transition-colors cursor-pointer disabled:opacity-50"
                style={{ minHeight: "44px" }}
              >
                <UserPlus className="h-4 w-4" />
                <span>{userFormSubmitting ? "사용자 추가 중..." : "사용자 일괄 등록"}</span>
              </button>
            </form>
          </div>

          {/* Right Side: Registered Users List Table */}
          <div className="lg:col-span-2 space-y-4">
            {/* Search Box */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between gap-4">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 font-semibold">
                  <Search className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  placeholder="등록자 이름 또는 이메일지정 검색..."
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-xs outline-none focus:border-blue-500 font-sans"
                  style={{ minHeight: "38px" }}
                />
              </div>
              <div className="text-xs text-slate-500 font-semibold shrink-0 font-mono">
                총 <span className="text-blue-600 font-bold">{users.length}</span>명 등록됨
              </div>
            </div>

            {/* List Table Card */}
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden" id="inner-users-table">
              <div className="bg-slate-50/50 border-b border-slate-150 px-6 py-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-990 flex items-center space-x-2.5">
                  <span className="w-1.5 h-4.5 bg-blue-600 rounded-full inline-block"></span>
                  <span className="font-semibold tracking-tight">전체 등록 인력 현황</span>
                  <span className="text-xs bg-slate-100 border border-slate-200 text-slate-600 px-2 py-0.5 rounded-full font-bold ml-2">검색결과: {filteredUsers.length}명</span>
                </h3>
              </div>

              {filteredUsers.length === 0 ? (
                <div className="py-20 text-center">
                  <Users className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-500 font-semibold mb-1 col-span-5">검색결과 또는 등록된 사용자가 없습니다.</p>
                  <p className="text-xs text-slate-400">좌측 신규 사용자 등록 폼을 이용해 보시기 바랍니다.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-150 bg-slate-50/70 text-slate-500 text-[10px] font-bold uppercase tracking-widest font-mono">
                        <th className="px-6 py-3.5">성명</th>
                        <th className="px-4 py-3.5">Google E-Mail</th>
                        <th className="px-4 py-3.5">접근 권한 (Role)</th>
                        <th className="px-4 py-3.5 text-center">상태</th>
                        <th className="px-6 py-3.5 text-right">작업</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150 text-slate-700 text-sm">
                      {filteredUsers.map((u) => {
                        const isEditingThisUser = editingEmail === u.email;
                        return (
                          <tr key={u.email} className="hover:bg-slate-50/50 transition-colors">
                            {/* Name column */}
                            <td className="px-6 py-4 whitespace-nowrap">
                              {isEditingThisUser ? (
                                <input
                                  type="text"
                                  value={editingName}
                                  onChange={(e) => setEditingName(e.target.value)}
                                  className="px-2 py-1 text-xs border border-blue-400 rounded outline-none w-28 font-bold"
                                  style={{ minHeight: "28px" }}
                                />
                              ) : (
                                <div className="font-bold text-slate-900">{u.name}</div>
                              )}
                            </td>

                            {/* Email column */}
                            <td className="px-4 py-4 whitespace-nowrap font-mono text-xs text-slate-500">
                              {u.email}
                            </td>

                            {/* Role column */}
                            <td className="px-4 py-4 whitespace-nowrap">
                              {isEditingThisUser ? (
                                <select
                                  value={editingRole}
                                  onChange={(e) => setEditingRole(e.target.value as any)}
                                  className="px-1.5 py-1 text-xs border border-blue-400 bg-white rounded outline-none font-semibold text-slate-700"
                                  style={{ minHeight: "28px" }}
                                >
                                  <option value="employee">직원 (Employee)</option>
                                  <option value="admin">관리자 (Admin)</option>
                                </select>
                              ) : (
                                <button
                                  onClick={() => toggleUserRoleInstant(u)}
                                  className={`px-3 py-1 rounded-full text-xs font-extrabold flex items-center space-x-1 transition-all ${
                                    u.role === "admin"
                                      ? "bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 cursor-pointer"
                                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200 cursor-pointer"
                                  }`}
                                  title="클릭하여 권한을 즉시 변경할 수 있습니다."
                                >
                                  <Shield className="h-3 w-3 shrink-0" />
                                  <span>{u.role === "admin" ? "관리자" : "일반직원"}</span>
                                </button>
                              )}
                            </td>

                            {/* Active column */}
                            <td className="px-4 py-4 whitespace-nowrap text-center">
                              {isEditingThisUser ? (
                                <select
                                  value={editingActive ? "true" : "false"}
                                  onChange={(e) => setEditingActive(e.target.value === "true")}
                                  className="px-1.5 py-1 text-xs border border-blue-400 bg-white rounded outline-none font-semibold text-slate-700"
                                  style={{ minHeight: "28px" }}
                                >
                                  <option value="true">활성 (Active)</option>
                                  <option value="false">비활성 (Blocked)</option>
                                </select>
                              ) : (
                                <button
                                  onClick={() => toggleUserActiveInstant(u)}
                                  className={`inline-block px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                    u.active
                                      ? "bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100/50"
                                      : "bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100/50"
                                  }`}
                                  title="클릭하여 계정 활성 상태를 즉시 설정합니다."
                                >
                                  {u.active ? "활성" : "비활성"}
                                </button>
                              )}
                            </td>

                            {/* Actions column */}
                            <td className="px-6 py-4 whitespace-nowrap text-right text-xs">
                              {isEditingThisUser ? (
                                <div className="flex justify-end space-x-1.5">
                                  <button
                                    onClick={() => handleUpdateUser(u.email)}
                                    className="p-1 hover:bg-blue-100 text-blue-605 rounded cursor-pointer"
                                    title="저장"
                                  >
                                    <Save className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={cancelEditUser}
                                    className="p-1 hover:bg-slate-200 text-slate-500 rounded cursor-pointer"
                                    title="취소"
                                  >
                                    <X className="h-4 w-4" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => startEditUser(u)}
                                  className="p-1 hover:bg-slate-250 hover:text-blue-650 rounded text-slate-500 transition-colors cursor-pointer"
                                  title="상세 수정"
                                >
                                  <Edit className="h-4 w-4" />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
