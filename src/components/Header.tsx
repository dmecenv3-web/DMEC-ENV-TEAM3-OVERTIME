import { auth } from "../lib/firebase";
import { signOut } from "firebase/auth";
import { Clock, LogOut, Shield, User } from "lucide-react";
import { UserProfile } from "../types";

interface HeaderProps {
  user: any;
  profile: UserProfile | null;
  onProfileUpdate: (updated: UserProfile) => void;
}

export default function Header({ user, profile, onProfileUpdate }: HeaderProps) {
  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Sign out error:", error);
    }
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40" id="app_header">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo & Title */}
          <div className="flex items-center space-x-3">
            <div className="bg-blue-600 text-white p-2 rounded-lg flex items-center justify-center shadow-sm">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-950 tracking-tight">팀 연장근로 기록부</h1>
              <p className="text-xs text-slate-500 hidden sm:block">연장근로 시간 자가기록 및 현황 조회 시스템</p>
            </div>
          </div>

          {/* User Account Controls */}
          {user && profile && (
            <div className="flex items-center space-x-3 sm:space-x-4">
              {/* Role Chip */}
              <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-100 border border-slate-200 text-slate-700">
                {profile.role === "admin" ? (
                  <>
                    <Shield className="h-3.5 w-3.5 text-blue-600" />
                    <span className="text-blue-600 font-bold">관리자 화면</span>
                  </>
                ) : (
                  <>
                    <User className="h-3.5 w-3.5 text-slate-500" />
                    <span>팀원 화면</span>
                  </>
                )}
              </div>

              {/* User Identity Info */}
              <div className="hidden lg:flex flex-col text-right">
                <span className="text-sm font-semibold text-slate-900">{profile.name}</span>
                <span className="text-xs text-slate-500 max-w-[150px] truncate">{profile.email}</span>
              </div>

              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="p-2 text-slate-500 hover:text-red-600 hover:bg-slate-50 rounded-lg border border-slate-200 transition-colors flex items-center justify-center"
                title="로그아웃"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
