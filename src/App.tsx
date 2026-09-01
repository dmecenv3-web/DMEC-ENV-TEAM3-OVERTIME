import { useState, useEffect } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth, testConnection } from "./lib/firebase";
import { createOrUpdateUser } from "./lib/db";
import { UserProfile } from "./types";
import Header from "./components/Header";
import Login from "./components/Login";
import EmployeeDashboard from "./components/EmployeeDashboard";
import AdminDashboard from "./components/AdminDashboard";
import { ShieldCheck, Loader2, AlertTriangle, RefreshCw, ExternalLink, Database, Key } from "lucide-react";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [connectionError, setConnectionError] = useState<{ errorType: "offline" | "other"; message?: string } | null>(null);
  const [checkingConnection, setCheckingConnection] = useState(true);

  // Function to verify connection to Firestore
  const checkFirebaseConnection = async () => {
    setCheckingConnection(true);
    try {
      const result = await testConnection();
      if (!result.success) {
        setConnectionError({
          errorType: result.errorType || "other",
          message: result.message
        });
      } else {
        setConnectionError(null);
      }
    } catch (err) {
      setConnectionError({
        errorType: "other",
        message: err instanceof Error ? err.message : String(err)
      });
    } finally {
      setCheckingConnection(false);
    }
  };

  // Run on mount
  useEffect(() => {
    checkFirebaseConnection();
  }, []);

  // Listen for Authentication state updates
  useEffect(() => {
    // If we have a connection error, don't attempt auth listener tasks that fetch from db
    if (connectionError) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setDbError(null);
      try {
        if (currentUser && currentUser.email) {
          setUser(currentUser);
          
          // Get/create active profile details in Firestore
          const resolvedProfile = await createOrUpdateUser(
            currentUser.email,
            currentUser.displayName || currentUser.email.split("@")[0]
          );
          setProfile(resolvedProfile);
        } else {
          setUser(null);
          setProfile(null);
        }
      } catch (err: any) {
        console.error("Failed to parse user profile on auth change:", err);
        const errMsg = err?.message || String(err);
        if (errMsg.includes("permission-denied") || errMsg.includes("Missing or insufficient permissions")) {
          setDbError("Firebase Firestore 보안 규칙(Rules) 권한이 만료되었거나 차단되었습니다. Firebase 콘솔의 Firestore 규칙 설정을 확인해 주세요.");
        } else {
          setDbError("사용자 정보를 불러오는 중 데이터베이스 오류가 발생했습니다: " + errMsg);
        }
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [connectionError]);

  // Callback to sync modified role (e.g., from the testing toggle)
  const handleProfileUpdate = (updatedProfile: UserProfile) => {
    setProfile(updatedProfile);
  };

  // 1. Firebase Firestore Setup Required / Offline Guidance Screen
  if (connectionError) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 md:p-8" id="connection_error_view">
        <div className="max-w-2xl w-full bg-white rounded-2xl border border-amber-200 shadow-xl overflow-hidden">
          {/* Header Banner */}
          <div className="bg-amber-50 border-b border-amber-100 p-6 flex items-start space-x-4">
            <div className="h-12 w-12 bg-amber-100 text-amber-700 rounded-xl flex items-center justify-center shrink-0">
              <Database className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Firestore 데이터베이스 활성화 필요</h2>
              <p className="text-sm text-slate-600 mt-1">
                새로 연결하신 Firebase 프로젝트에 아직 Cloud Firestore 데이터베이스가 개설되지 않았거나 연결할 수 없는 상태입니다.
              </p>
            </div>
          </div>

          {/* Steps */}
          <div className="p-6 md:p-8 space-y-6">
            <p className="text-sm text-slate-700 leading-relaxed font-semibold">
              Firebase Spark 요금제(무료)에서 정상 동작하기 위해서는 구글 클라우드 콘솔에서 데이터베이스를 1회 개설해 주셔야 합니다. 아래 순서대로 1분 만에 개설을 완료해 주세요:
            </p>

            <div className="space-y-4">
              {/* Step 1 */}
              <div className="flex space-x-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 shrink-0 mt-0.5">1</span>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    Firebase 콘솔 접속 및 프로젝트 선택
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    <a 
                      href="https://console.firebase.google.com/" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-blue-600 hover:text-blue-800 font-bold underline gap-0.5"
                    >
                      Firebase 콘솔 바로가기 <ExternalLink className="h-3 w-3" />
                    </a>
                    으로 이동한 뒤, 생성하신 <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-rose-600 font-bold">dmec-env-team3-overtime-b6183</span> 프로젝트 카드를 클릭하여 들어갑니다.
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex space-x-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 shrink-0 mt-0.5">2</span>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    "데이터베이스 및 스토리지" 또는 "제품 검색" 이용
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    왼쪽 메뉴바에서 <span className="font-bold text-slate-800">"데이터베이스 및 스토리지"</span> 항목을 찾아 클릭(또는 가장 상단의 <span className="font-bold text-slate-800">"제품 검색"</span> 창에 <span className="font-mono bg-slate-100 px-1 py-0.5 rounded text-blue-600">Firestore</span> 검색)하여 <span className="font-bold text-blue-600">Firestore Database</span> 메뉴로 이동합니다.
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex space-x-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 shrink-0 mt-0.5">3</span>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    "데이터베이스 만들기" 버튼 클릭
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    주황색 <span className="font-bold text-amber-600">"데이터베이스 만들기"</span> (또는 Create Database) 버튼을 누르고 단계를 진행합니다. 위치(Location)는 기본값 또는 아시아 지역(asia-east1 등)을 선택하시면 됩니다.
                  </p>
                </div>
              </div>

              {/* Step 4 */}
              <div className="flex space-x-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 shrink-0 mt-0.5">4</span>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    보안 규칙 설정 및 완료
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    규칙 설정 단계에서 <span className="font-bold text-rose-600">"테스트 모드에서 시작"</span>을 선택하고 만들기를 완료해 주세요. (개설 후 앱에서 요구하는 안전한 보안 규칙은 저희 빌더가 자동으로 배포를 완료해 두었습니다).
                  </p>
                </div>
              </div>
            </div>

            {/* Error Detail accordion/expandable */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">상세 에러 내용</span>
              <code className="text-2xs font-mono text-rose-600 break-all leading-normal block">
                {connectionError.message || "Failed to establish a network connection to Firestore. Check if the Firestore Database instance is provisioned on the specified Google Cloud Project."}
              </code>
            </div>

            {/* Action Button */}
            <div className="pt-2">
              <button
                onClick={checkFirebaseConnection}
                disabled={checkingConnection}
                className="w-full flex items-center justify-center space-x-2 py-3 px-4 bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 text-white font-bold rounded-xl transition-all shadow-md hover:shadow-lg text-sm cursor-pointer"
              >
                {checkingConnection ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>연결 확인 중...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4" />
                    <span>[데이터베이스 생성 완료] 다시 시도하기</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Full Screen Loading Mask
  if (loading || checkingConnection) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-3" id="app_loading_screen">
        <Loader2 className="h-10 w-10 text-blue-600 animate-spin" />
        <span className="text-sm font-semibold text-slate-600">시스템 연동 상태를 확인하고 있습니다...</span>
      </div>
    );
  }

  // Not Logged In -> Login Screen
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-between" id="unauthorized_view">
        <Login />
        <footer className="py-4 text-center text-3xs text-slate-400 border-t border-slate-150 bg-white">
          <p>© 2026 팀 연장근로 기록부. All Rights Reserved. (Internal Personnel Systems)</p>
        </footer>
      </div>
    );
  }

  // Database error screen fallback
  if (dbError) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4" id="database_error_view">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-amber-200 text-center space-y-4 shadow-xl">
          <div className="mx-auto h-12 w-12 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">데이터베이스 권한 오류</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {dbError}
          </p>
          <div className="pt-2 space-y-2">
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-all cursor-pointer shadow"
            >
              새로고침하여 다시 시도
            </button>
            <button 
              onClick={() => auth.signOut()}
              className="w-full py-2.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-all cursor-pointer"
            >
              로그아웃
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Deactivated user or missing registered profile lock screen fallback
  if (!profile || !profile.active) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4" id="deactivated_alert_view">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-rose-200 text-center space-y-4 shadow-xl">
          <div className="mx-auto h-12 w-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-extrabold text-rose-600">접근 권한 없음</h2>
          <p className="text-sm text-slate-600 leading-relaxed font-semibold">
            귀하의 계정({user.email})은 시스템에 사전 등록되지 않았거나 일시 비활성화 상태입니다.
            <br />
            <span className="text-rose-600 font-bold block mt-3">접근 권한이 없습니다. 관리자에게 문의하세요.</span>
          </p>
          <button 
            onClick={() => auth.signOut()}
            className="w-full py-2.5 text-xs font-semibold text-slate-705 hover:text-rose-650 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-all cursor-pointer"
          >
            본 계정 로그아웃 / 다른 계정 로그인
          </button>
        </div>
      </div>
    );
  }

  // Authenticated Portal Layout
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col" id="authorized_view">
      {/* Header navbar Navigation */}
      <Header 
        user={user} 
        profile={profile} 
        onProfileUpdate={handleProfileUpdate} 
      />

      {/* Main dashboard view container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {profile.role === "admin" ? (
          <AdminDashboard />
        ) : (
          <EmployeeDashboard profile={profile} />
        )}
      </main>

      {/* Footer system details */}
      <footer className="bg-white border-t border-slate-150 py-5 text-center text-xs text-slate-500 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 text-slate-400 font-semibold font-mono">
          <span>팀 연장근로 기록부 | 내부 자가기록 전용 포털</span>
          <span>© 2026. Security Standard Compliant.</span>
        </div>
      </footer>
    </div>
  );
}
