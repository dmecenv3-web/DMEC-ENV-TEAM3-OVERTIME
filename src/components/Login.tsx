import { useState } from "react";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../lib/firebase";
import { Clock, ShieldCheck, Mail, AlertTriangle } from "lucide-react";

export default function Login() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error("Login popup failed:", err);
      if (err.code === "auth/popup-blocked") {
        setError("팝업이 차단되었습니다. 브라우저 주소창 인근의 팝업 차단 설정을 해제해 주세요.");
      } else {
        setError("구글 로그인에 실패했습니다. 다시 시도해 주세요. (" + (err.message || err.code) + ")");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50" id="login_container">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        {/* Card Header Banner */}
        <div className="bg-gradient-to-r from-blue-700 to-blue-600 px-6 py-8 text-center text-white">
          <div className="mx-auto h-12 w-12 bg-white/15 rounded-xl flex items-center justify-center mb-4">
            <Clock className="h-7 w-7 text-white" />
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">팀 연장근로 기록부</h2>
          <p className="mt-2 text-sm text-blue-100 font-medium">내부 임직원용 시간 측정 및 대시보드</p>
        </div>

        {/* Card Content */}
        <div className="px-8 py-8 space-y-6">
          <div className="text-center space-y-2">
            <p className="text-slate-600 font-medium text-sm leading-relaxed">
              사무 효율성 및 투명하고 적극적인 기여 측정을 위한 연장근로(야근) 자치 기록용 포털입니다. Google 계정으로 로그인해 주십시오.
            </p>
          </div>

          {/* Social Sign In Button */}
          <div>
            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full flex items-center justify-center space-x-3 px-4 py-3 border border-slate-300 rounded-xl shadow-sm text-base font-medium text-slate-700 bg-white hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ minHeight: "44px" }}
              id="google-signin-btn"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" width="24" height="24" xmlns="http://www.w3.org/2000/svg">
                <g transform="matrix(1, 0, 0, 1, 0, 0)">
                  <path d="M21.35,11.1H12v2.7h5.38C16.88,16.5,14.73,18,12,18a6,6,0,1,1,0-12,5.88,5.88,0,0,1,3.88,1.44l2.16-2.13A8.91,8.91,0,0,0,12,3a9,9,0,1,0,9,9A8.93,8.93,0,0,0,21.35,11.1Z" fill="#4285F4" />
                </g>
              </svg>
              <span>{loading ? "로그인 진행 중..." : "Google 계정으로 로그인"}</span>
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start space-x-2.5 text-amber-900 text-sm">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* System Guidelines & Footer */}
          <div className="border-t border-slate-100 pt-6 space-y-3 text-xs text-slate-500">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              <span className="font-semibold text-slate-700">보안 및 권한 규정</span>
            </div>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-500 list-inside">
              <li>등록 인원의 본명과 이메일은 프로필에 자동 저장됩니다.</li>
              <li>일반 사원은 자신의 야근 내역만 작성, 수정 및 파기가 가능합니다.</li>
              <li>중복 기록(일자+사업코드 중복 시) 시 오류와 함께 경고가 발생합니다.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
