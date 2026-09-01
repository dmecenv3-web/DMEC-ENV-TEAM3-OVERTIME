// Utility functions for Company Payroll Overtime Period (전달 16일 ~ 이번달 15일)

export interface PayrollPeriod {
  yearMonth: string; // e.g. "2026-09"
  year: number;
  month: number;
  startDate: string; // "2026-08-16"
  endDate: string; // "2026-09-15"
  displayTitle: string; // "2026년 9월 급여 반영분"
  periodRangeText: string; // "2026.08.16 ~ 2026.09.15"
  shortRangeText: string; // "08.16 ~ 09.15"
}

/**
 * Returns the current payroll Year-Month (YYYY-MM) according to today's date.
 * If today is 16th or later, it belongs to the next calendar month's payroll.
 * E.g., Aug 16 ~ Sep 15 belongs to 2026-09 (9월 급여분).
 */
export function getCurrentPayrollYearMonth(referenceDate = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth() + 1; // 1-12
  const day = referenceDate.getDate();

  if (day >= 16) {
    // Falls into next month's payroll
    if (month === 12) {
      return `${year + 1}-01`;
    }
    const nextMonth = String(month + 1).padStart(2, "0");
    return `${year}-${nextMonth}`;
  } else {
    // Falls into current month's payroll
    const currentMonth = String(month).padStart(2, "0");
    return `${year}-${currentMonth}`;
  }
}

/**
 * Given a payroll Year-Month (e.g., "2026-09"),
 * calculates the exact start date (previous month 16th) and end date (this month 15th).
 */
export function getPayrollPeriod(yearMonth: string): PayrollPeriod {
  let [yStr, mStr] = yearMonth.split("-");
  let year = parseInt(yStr, 10);
  let month = parseInt(mStr, 10);

  if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
    const currentYM = getCurrentPayrollYearMonth();
    return getPayrollPeriod(currentYM);
  }

  let prevYear = year;
  let prevMonth = month - 1;
  if (prevMonth === 0) {
    prevMonth = 12;
    prevYear = year - 1;
  }

  const prevMonthStr = String(prevMonth).padStart(2, "0");
  const monthStr = String(month).padStart(2, "0");

  const startDate = `${prevYear}-${prevMonthStr}-16`;
  const endDate = `${year}-${monthStr}-15`;

  return {
    yearMonth,
    year,
    month,
    startDate,
    endDate,
    displayTitle: `${year}년 ${month}월 급여 반영분`,
    periodRangeText: `${prevYear}.${prevMonthStr}.16 ~ ${year}.${monthStr}.15`,
    shortRangeText: `${prevMonthStr}.16 ~ ${monthStr}.15`
  };
}

/**
 * Checks if a specific record date (YYYY-MM-DD) falls within the given payroll period.
 */
export function isDateInPayrollPeriod(recordDate: string, payrollYearMonth: string): boolean {
  const period = getPayrollPeriod(payrollYearMonth);
  return recordDate >= period.startDate && recordDate <= period.endDate;
}

/**
 * Gets previous payroll month (YYYY-MM).
 */
export function getPreviousPayrollMonth(yearMonth: string): string {
  const [yStr, mStr] = yearMonth.split("-");
  let year = parseInt(yStr, 10);
  let month = parseInt(mStr, 10);

  if (month === 1) {
    return `${year - 1}-12`;
  }
  return `${year}-${String(month - 1).padStart(2, "0")}`;
}

/**
 * Gets next payroll month (YYYY-MM).
 */
export function getNextPayrollMonth(yearMonth: string): string {
  const [yStr, mStr] = yearMonth.split("-");
  let year = parseInt(yStr, 10);
  let month = parseInt(mStr, 10);

  if (month === 12) {
    return `${year + 1}-01`;
  }
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

/**
 * Generates an array of selectable payroll months centered around current payroll month.
 */
export function getSelectablePayrollMonths(centerYearMonth?: string, pastMonths = 8, futureMonths = 4): PayrollPeriod[] {
  const baseYM = centerYearMonth || getCurrentPayrollYearMonth();
  const periods: PayrollPeriod[] = [];

  let current = baseYM;
  // go back pastMonths
  for (let i = 0; i < pastMonths; i++) {
    current = getPreviousPayrollMonth(current);
  }

  // collect pastMonths + 1 + futureMonths
  const total = pastMonths + 1 + futureMonths;
  for (let i = 0; i < total; i++) {
    periods.push(getPayrollPeriod(current));
    current = getNextPayrollMonth(current);
  }

  return periods;
}
