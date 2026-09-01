import React, { useState, useEffect } from "react";
import { UserProfile, OvertimeRecord } from "../types";
import { 
  addOvertimeRecord, 
  getOvertimeRecordsForUser, 
  updateOvertimeRecord, 
  deleteOvertimeRecord 
} from "../lib/db";
import { 
  getPayrollPeriod, 
  getCurrentPayrollYearMonth, 
  getSelectablePayrollMonths, 
  isDateInPayrollPeriod,
  getPreviousPayrollMonth,
  getNextPayrollMonth
} from "../lib/periodUtils";
import { 
  FileText, 
  Clock, 
  TrendingUp, 
  Trash2, 
  Edit3, 
  Plus, 
  X, 
  AlertCircle, 
  CheckCircle2,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Filter
} from "lucide-react";

interface EmployeeDashboardProps {
  profile: UserProfile;
}

export default function EmployeeDashboard({ profile }: EmployeeDashboardProps) {
  // Lists & Loading
  const [records, setRecords] = useState<OvertimeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Payroll Period Selection State (Default: current payroll month, e.g. "2026-09" for 8/16~9/15)
  const currentPayrollYM = getCurrentPayrollYearMonth();
  const [selectedPayrollYM, setSelectedPayrollYM] = useState<string>(currentPayrollYM);
  const [tableFilterMode, setTableFilterMode] = useState<"period" | "all">("period");

  // Notifications
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form Field States
  const [date, setDate] = useState(() => {
    const today = new Date();
    try {
      return today.toISOString().split("T")[0];
    } catch {
      return "2026-08-31";
    }
  });
  const [projectCode, setProjectCode] = useState("");
  const [projectName, setProjectName] = useState("");
  const [overtimeHours, setOvertimeHours] = useState("");
  const [actualOvertimeHours, setActualOvertimeHours] = useState("");
  const [workDescription, setWorkDescription] = useState("");
  const [memo, setMemo] = useState("");

  // Editing State
  const [editingRecord, setEditingRecord] = useState<OvertimeRecord | null>(null);

  // Fresh load of user records
  const loadRecords = async () => {
    setLoading(true);
    try {
      const data = await getOvertimeRecordsForUser(profile.email);
      setRecords(data);
    } catch (err: any) {
      console.error("Failed to load records for user:", err);
      setErrorMsg("연장근로 기록을 불러오던 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, [profile.email]);

  // Handle Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    // Form inputs validation
    if (!date) {
      setErrorMsg("날짜를 선택해 주세요.");
      return;
    }
    if (!projectCode.trim()) {
      setErrorMsg("사업번호를 입력해 주세요.");
      return;
    }
    if (!projectName.trim()) {
      setErrorMsg("사업명을 입력해 주세요.");
      return;
    }
    const hours = Number(overtimeHours);
    if (isNaN(hours) || hours < 1 || !Number.isInteger(hours)) {
      setErrorMsg("연장근로시간은 1시간 단위 정수로 입력해야 합니다.");
      return;
    }

    let actualHours = hours;
    if (editingRecord) {
      const act = Number(actualOvertimeHours);
      if (isNaN(act) || act < 0 || !Number.isInteger(act)) {
        setErrorMsg("연장근로시간은 1시간 단위 정수로 입력해야 합니다.");
        return;
      }
      actualHours = act;
    }

    if (!workDescription.trim()) {
      setErrorMsg("업무내용을 입력해 주세요.");
      return;
    }

    setSubmitting(true);
    try {
      const nowString = new Date().toISOString();
      const recordPayload = {
        date,
        userEmail: profile.email,
        userName: profile.name,
        projectCode: projectCode.trim(),
        projectName: projectName.trim(),
        overtimeHours: hours,
        actualOvertimeHours: actualHours,
        workDescription: workDescription.trim(),
        memo: memo.trim(),
        updatedAt: nowString
      };

      if (editingRecord) {
        // Edit mode
        await updateOvertimeRecord(editingRecord.id!, {
          ...recordPayload,
          createdAt: editingRecord.createdAt, // keep old timestamp
        });
        setSuccessMsg("야근 기록이 정상적으로 수정되었습니다.");
        setEditingRecord(null);
      } else {
        // Create mode
        await addOvertimeRecord({
          ...recordPayload,
          createdAt: nowString
        });
        setSuccessMsg("신규 야근 기록이 등록되었습니다.");
      }

      // Reset specific fields
      setProjectCode("");
      setProjectName("");
      setOvertimeHours("");
      setActualOvertimeHours("");
      setWorkDescription("");
      setMemo("");
      
      // Reload
      await loadRecords();
    } catch (err: any) {
      console.error("Failed to save record:", err);
      if (err.message === "DUPLICATE_RECORD") {
        setErrorMsg("⚠️ 경고: 동일한 일자 및 사업번호의 기록이 존재합니다. 이미 등록된 번호가 아닌지 확인해 주십시오.");
      } else {
        setErrorMsg("기록 저장 중 오류가 발생했습니다. 잠시 후 다시 시도해 주십시오.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Switch to editing mode
  const handleEditClick = (record: OvertimeRecord) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setEditingRecord(record);
    setDate(record.date);
    setProjectCode(record.projectCode);
    setProjectName(record.projectName);
    setOvertimeHours(String(record.overtimeHours));
    setActualOvertimeHours(record.actualOvertimeHours !== undefined ? String(record.actualOvertimeHours) : String(record.overtimeHours));
    setWorkDescription(record.workDescription);
    setMemo(record.memo || "");
    
    if (record.overtimeHours % 1 !== 0 || (record.actualOvertimeHours !== undefined && record.actualOvertimeHours % 1 !== 0)) {
      setErrorMsg("⚠️ 기존 저장된 데이터에 소수점 시간이 포함되어 있습니다. 수정 저장 시 반드시 정수 시간으로 변경해 주십시오.");
    }
    
    // Smooth scroll to form
    const formElement = document.getElementById("record-form-card");
    if (formElement) {
      formElement.scrollIntoView({ behavior: "smooth" });
    }
  };

  // Cancel edit mode
  const handleCancelEdit = () => {
    setEditingRecord(null);
    setDate(new Date().toISOString().split("T")[0]);
    setProjectCode("");
    setProjectName("");
    setOvertimeHours("");
    setActualOvertimeHours("");
    setWorkDescription("");
    setMemo("");
    setErrorMsg(null);
  };

  // Handle explicit delete confirmation UI instead of window.confirm
  const handleDeleteTrigger = (id: string) => {
    setDeletingId(id);
  };

  const handleConfirmDelete = async (id: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await deleteOvertimeRecord(id);
      setSuccessMsg("기록이 성공적으로 삭제되었습니다.");
      await loadRecords();
    } catch (err: any) {
      console.error("Delete failed:", err);
      setErrorMsg("삭제 작업에 실패했습니다. 권한이 없거나 네트워크 통신 오류입니다.");
    } finally {
      setDeletingId(null);
    }
  };

  // Calculate dynamic stats for the SELECTED payroll period (전달 16일 ~ 이번달 15일)
  const currentPeriod = getPayrollPeriod(selectedPayrollYM);
  const selectableMonths = getSelectablePayrollMonths(currentPayrollYM, 6, 3);
  
  // Filter records belonging to the selected payroll period
  const selectedPeriodRecords = records.filter(r => isDateInPayrollPeriod(r.date, selectedPayrollYM));
  
  // Stats for the selected period
  const periodTotalHours = selectedPeriodRecords.reduce((sum, r) => sum + (r.actualOvertimeHours !== undefined ? r.actualOvertimeHours : r.overtimeHours), 0);
  const periodRecordCount = selectedPeriodRecords.length;

  // Project-wise grouping for the selected period
  const projectStatsMap: { [key: string]: { code: string; name: string; hours: number } } = {};
  selectedPeriodRecords.forEach(r => {
    const key = r.projectCode;
    if (!projectStatsMap[key]) {
      projectStatsMap[key] = {
        code: r.projectCode,
        name: r.projectName,
        hours: 0
      };
    }
    projectStatsMap[key].hours += (r.actualOvertimeHours !== undefined ? r.actualOvertimeHours : r.overtimeHours);
  });
  const projectStatsList = Object.values(projectStatsMap).sort((a, b) => b.hours - a.hours);

  // Table records depending on filter mode
  const displayedRecords = tableFilterMode === "period" ? selectedPeriodRecords : records;

  return (
    <div className="space-y-6" id="employee_dashboard">

      {/* Payroll Period Selection Control Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center space-x-3">
          <div className="bg-blue-50 text-blue-600 p-2.5 rounded-lg border border-blue-100 shrink-0">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2 flex-wrap">
              <span className="text-sm font-bold text-slate-900">{currentPeriod.displayTitle}</span>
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
              급여 반영 기준: <strong className="text-slate-700 font-medium">전달 16일 ~ 이번달 15일</strong> 실시간 합산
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
      
      {/* 3-Card Summary Panels Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 shrink-0">
        {/* Total Hours Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            {currentPeriod.month}월 급여분 실제 야근 합계
          </p>
          <div className="flex items-end gap-1.5">
            <span className="text-3xl font-bold text-blue-600">{Math.round(periodTotalHours).toLocaleString()}</span>
            <span className="text-sm font-medium text-slate-500 mb-1">시간</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 font-medium font-mono">
            📅 {currentPeriod.shortRangeText} 집계 ({currentPeriod.month}월 급여 반영)
          </div>
        </div>

        {/* Total Count Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">선택 기간 입력 전표</p>
          <div className="flex items-end gap-1.5">
            <span className="text-3xl font-bold text-slate-900">{periodRecordCount}</span>
            <span className="text-sm font-medium text-slate-500 mb-1">건</span>
          </div>
          <div className="mt-2 text-xs text-slate-400 font-medium">정산 기간 내 유효 등록 건수</div>
        </div>

        {/* Projects Hours Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">참여 프로젝트 수</p>
          <div className="flex items-end gap-1.5">
            <span className="text-3xl font-bold text-slate-900">{projectStatsList.length}</span>
            <span className="text-sm font-medium text-slate-500 mb-1">개</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 truncate">
            {projectStatsList.length > 0 ? `${projectStatsList[0].name} 외` : "활동 중인 사업 없음"}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Left Side: Adding Input Form */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* Form Card */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden" id="record-form-card">
            <div className="bg-slate-50/50 border-b border-slate-150 px-5 py-4 flex justify-between items-center">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2.5">
                <span className="w-1.5 h-4.5 bg-blue-600 rounded-full inline-block"></span>
                <span className="font-semibold tracking-tight">{editingRecord ? "세부 기록 수정" : "실시간 단체 기록 추가"}</span>
              </h3>
              {editingRecord && (
                <button 
                  onClick={handleCancelEdit}
                  className="p-1 hover:bg-slate-250 text-slate-500 hover:text-slate-800 rounded-md transition-colors"
                  title="수정 취소"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {/* Date */}
              <div className="space-y-1">
                <label className="block text-sm font-semibold text-slate-700">날짜 *</label>
                <input 
                  type="date" 
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                  required
                />
              </div>

              {/* Project Code */}
              <div className="space-y-1">
                <label className="block text-sm font-semibold text-slate-700">사업번호 *</label>
                <input 
                  type="text" 
                  placeholder="예: PJ-2026-0041"
                  value={projectCode}
                  onChange={(e) => setProjectCode(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none uppercase font-mono"
                  required
                />
              </div>

              {/* Project Name */}
              <div className="space-y-1">
                <label className="block text-sm font-semibold text-slate-700">사업명 *</label>
                <input 
                  type="text" 
                  placeholder="예: 공공 빅데이터 분석 고도화 구축"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                  required
                />
              </div>

              {/* Overtime Hours */}
              <div className="space-y-1">
                <label className="block text-sm font-semibold text-slate-700">신청 야근시간 *</label>
                <input 
                  type="number" 
                  step="1"
                  min="1"
                  placeholder="예: 1, 2, 3 (1시간 단위)"
                  value={overtimeHours}
                  onChange={(e) => setOvertimeHours(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none font-mono"
                  required
                />
                {editingRecord && editingRecord.overtimeHours % 1 !== 0 && (
                  <p className="text-amber-600 text-3xs font-medium">⚠️ 기존 저장된 소수점 데이터가 있으므로, 정수 시간으로 수정한 뒤 저장해 주십시오.</p>
                )}
              </div>

              {/* Actual Overtime Hours (only visible when editing) */}
              {editingRecord && (
                <div className="space-y-1">
                  <label className="block text-sm font-semibold text-slate-700">실제근무시간 *</label>
                  <input 
                    type="number" 
                    step="1"
                    min="0"
                    placeholder="예: 0, 1, 2, 3 (1시간 단위)"
                    value={actualOvertimeHours}
                    onChange={(e) => setActualOvertimeHours(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none font-mono"
                    required
                  />
                  {((editingRecord.actualOvertimeHours !== undefined ? editingRecord.actualOvertimeHours : editingRecord.overtimeHours) % 1 !== 0) && (
                    <p className="text-amber-600 text-3xs font-medium">⚠️ 기존 저장된 소수점 데이터가 있으므로, 정수 시간으로 수정한 뒤 저장해 주십시오.</p>
                  )}
                </div>
              )}

              {/* Work Description */}
              <div className="space-y-1">
                <label className="block text-sm font-semibold text-slate-700">업무내용 *</label>
                <textarea 
                  rows={3}
                  placeholder="예: 고도화 알고리즘 서버 API 연동 테스트 및 부하 개선 작업"
                  value={workDescription}
                  onChange={(e) => setWorkDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                  required
                ></textarea>
              </div>

              {/* Memo */}
              <div className="space-y-1">
                <label className="block text-sm font-medium text-slate-700">비고 (선택)</label>
                <input 
                  type="text" 
                  placeholder="예: 저녁식사 포함"
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                />
              </div>

              {/* Feedback Notifications */}
              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-900 text-xs flex items-start space-x-1.5 leading-relaxed">
                  <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-950 text-xs flex items-start space-x-1.5 leading-relaxed">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{successMsg}</span>
                </div>
              )}

              {/* Add / Save Buttons */}
              <div className="pt-2 flex space-x-2">
                {editingRecord ? (
                  <>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 py-3 justify-center bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-sm transition-colors cursor-pointer disabled:opacity-50 flex items-center"
                      style={{ minHeight: "44px" }}
                    >
                      {submitting ? "수정 중..." : "수정 반영"}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold border border-slate-200 rounded-lg text-sm transition-colors cursor-pointer"
                      style={{ minHeight: "44px" }}
                    >
                      취소
                    </button>
                  </>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full flex items-center justify-center space-x-1.5 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-sm transition-colors cursor-pointer disabled:opacity-50"
                    style={{ minHeight: "44px" }}
                  >
                    <Plus className="h-4 w-4" />
                    <span>{submitting ? "기록 중..." : "새로운 야근기록 등록"}</span>
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Project-wise Overtime Bar Table Card */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-100 pb-3">
              <Briefcase className="h-4 w-4 text-slate-500" />
              <span>{currentPeriod.month}월 급여분 사업별 점유도 ({currentPeriod.shortRangeText})</span>
            </h3>
            {projectStatsList.length === 0 ? (
              <p className="text-center py-6 text-xs text-slate-400">선택 기간 내 등록된 사업별 야근내역이 없습니다.</p>
            ) : (
              <div className="space-y-3.5 mt-4">
                {projectStatsList.map((p) => {
                  const maxHours = Math.max(...projectStatsList.map(item => item.hours));
                  const percentWidth = maxHours > 0 ? (p.hours / maxHours) * 100 : 0;
                  return (
                    <div className="space-y-1" key={p.code}>
                      <div className="flex justify-between items-start text-xs font-semibold">
                        <div className="truncate text-slate-800" title={`${p.name} (${p.code})`}>
                          <span className="font-mono text-slate-500 mr-1">[{p.code}]</span>
                          {p.name}
                        </div>
                        <span className="text-blue-600 font-mono ml-2 shrink-0">{Math.round(p.hours)} 시간</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-blue-600 rounded-full" 
                          style={{ width: `${percentWidth}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: List of User's Personal Records */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden" id="inner_record_table">
            <div className="bg-slate-50/50 border-b border-slate-150 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-2.5">
                <span className="w-1.5 h-4.5 bg-blue-600 rounded-full inline-block"></span>
                <h3 className="text-base font-bold text-slate-900 tracking-tight">내 연장기록 목록</h3>
                <span className="text-xs bg-slate-100 border border-slate-200 text-slate-600 px-2 py-0.5 rounded-full font-bold">
                  {displayedRecords.length}건
                </span>
              </div>

              {/* Table Filter Tabs */}
              <div className="flex items-center bg-slate-200/70 p-0.5 rounded-lg text-xs font-semibold">
                <button
                  onClick={() => setTableFilterMode("period")}
                  className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                    tableFilterMode === "period"
                      ? "bg-white text-blue-700 shadow-xs font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {currentPeriod.month}월 급여기간만 ({currentPeriod.shortRangeText})
                </button>
                <button
                  onClick={() => setTableFilterMode("all")}
                  className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                    tableFilterMode === "all"
                      ? "bg-white text-blue-700 shadow-xs font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  전체 내역 ({records.length}건)
                </button>
              </div>
            </div>

            {loading ? (
              <div className="py-20 text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-slate-500 mb-3"></div>
                <p className="text-sm text-slate-500">야근 내역 수집 중...</p>
              </div>
            ) : displayedRecords.length === 0 ? (
              <div className="py-20 text-center space-y-2">
                <FileText className="h-10 w-10 text-slate-300 mx-auto" />
                <p className="text-sm text-slate-500 font-medium">
                  {tableFilterMode === "period" 
                    ? `선택한 급여기간(${currentPeriod.periodRangeText})에 등록된 야근 기록이 없습니다.`
                    : "등록된 야근 기록이 없습니다."}
                </p>
                {tableFilterMode === "period" && records.length > 0 && (
                  <button 
                    onClick={() => setTableFilterMode("all")}
                    className="text-xs text-blue-600 hover:underline font-semibold"
                  >
                    전체 내역 보기 ({records.length}건)
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-150 bg-slate-50/70 text-slate-500 text-[10px] font-bold uppercase tracking-widest font-mono">
                      <th className="px-6 py-3.5">근무일</th>
                      <th className="px-4 py-3.5">사업정보</th>
                      <th className="px-4 py-3.5 text-center">신청시간</th>
                      <th className="px-4 py-3.5 text-center">실제근무시간</th>
                      <th className="px-4 py-3.5">업무내용 / 비고</th>
                      <th className="px-6 py-3.5 text-right">작업</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150 text-sm text-slate-700">
                    {displayedRecords.map((r) => {
                      const isDeletingThis = deletingId === r.id;
                      const hasDifferentActual = r.actualOvertimeHours !== undefined && r.actualOvertimeHours !== r.overtimeHours;
                      const inCurrentSelectedPeriod = isDateInPayrollPeriod(r.date, selectedPayrollYM);
                      return (
                        <tr 
                          key={r.id} 
                          className={`hover:bg-slate-50/70 transition-colors ${
                            editingRecord?.id === r.id ? "bg-blue-50/40" : ""
                          }`}
                        >
                          {/* Date */}
                          <td className="px-6 py-4 whitespace-nowrap font-semibold text-slate-900 font-mono">
                            <div className="flex items-center space-x-1.5">
                              <span>{r.date}</span>
                              {tableFilterMode === "all" && inCurrentSelectedPeriod && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-blue-100 text-blue-700 font-sans font-bold">
                                  {currentPeriod.month}월분
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Project Code & Name */}
                          <td className="px-4 py-4 max-w-[180px]">
                            <p className="text-xs font-mono font-bold text-blue-700 tracking-tight uppercase">{r.projectCode}</p>
                            <p className="text-xs text-slate-800 font-semibold truncate" title={r.projectName}>{r.projectName}</p>
                          </td>

                          {/* Overtime Hours (신청시간) */}
                          <td className="px-4 py-4 text-center whitespace-nowrap font-semibold text-slate-900">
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

                          {/* Work description & Memo */}
                          <td className="px-4 py-4 max-w-sm">
                            <p className="text-xs font-medium text-slate-800 leading-relaxed max-h-[44px] overflow-hidden truncate" title={r.workDescription}>
                              {r.workDescription}
                            </p>
                            {r.memo && (
                              <p className="text-3xs text-slate-500 italic mt-0.5 truncate" title={r.memo}>
                                * 비고: {r.memo}
                              </p>
                            )}
                          </td>

                          {/* Action cell */}
                          <td className="px-6 py-4 text-right whitespace-nowrap">
                            {isDeletingThis ? (
                              <div className="flex items-center justify-end space-x-1.5">
                                <span className="text-3xs font-semibold text-red-600">진짜삭제?</span>
                                <button
                                  onClick={() => handleConfirmDelete(r.id!)}
                                  className="px-2 py-1 text-3xs font-bold text-white bg-red-600 hover:bg-red-700 rounded transition-colors"
                                >
                                  확인
                                </button>
                                <button
                                  onClick={() => setDeletingId(null)}
                                  className="px-2 py-1 text-3xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded border border-slate-300 transition-colors"
                                >
                                  취소
                                </button>
                              </div>
                            ) : (
                              <div className="flex justify-end space-x-1">
                                <button
                                  onClick={() => handleEditClick(r)}
                                  className="p-1 px-2.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 border border-slate-200 rounded-md transition-all flex items-center space-x-1 cursor-pointer"
                                  title="현 전표 수정"
                                  style={{ minHeight: "32px" }}
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                  <span className="text-xs hidden sm:inline font-semibold">수정</span>
                                </button>
                                  <button
                                  onClick={() => handleDeleteTrigger(r.id!)}
                                  className="p-1 px-2.5 text-slate-600 hover:text-red-650 hover:bg-red-50 border border-slate-200 rounded-md transition-all flex items-center space-x-1 cursor-pointer"
                                  title="영구 삭제"
                                  style={{ minHeight: "32px" }}
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-red-600" />
                                  <span className="text-xs hidden sm:inline font-semibold">삭제</span>
                                </button>
                              </div>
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
    </div>
  );
}
