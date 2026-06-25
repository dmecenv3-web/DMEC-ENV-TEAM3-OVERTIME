export interface OvertimeRecord {
  id?: string;
  date: string;
  userEmail: string;
  userName: string;
  projectCode: string;
  projectName: string;
  overtimeHours: number; // This will act as 신청시간 (Requested Hours)
  actualOvertimeHours?: number; // This will act as 실제근무시간 (Actual Worked Hours)
  workDescription: string;
  memo?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  email: string;
  name: string;
  role: "employee" | "admin";
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}
