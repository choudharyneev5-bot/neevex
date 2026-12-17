import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { SeoHead } from '../../components/SeoHead';

export function AdminLoginPage() {
  const { firebaseUser, dbUser, loading, authError, signInWithGoogle, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && dbUser?.role === 'admin') {
      navigate('/admin', { replace: true });
    }
  }, [loading, dbUser, navigate]);

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex flex-col justify-center items-center px-4 py-12">
      <SeoHead
        title="Admin Sign In | NEEVEX"
        description="Secure administrator portal login for NEEVEX."
      />

      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8">
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#10172A]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to NEEVEX Website
          </Link>
        </div>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-[#10172A] text-white flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#10172A]">
              NEEVEX Admin
            </h1>
            <p className="text-xs text-slate-500">
              Authorized agency management workspace
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed mb-6">
          Sign in with your verified Google administrator account to manage leads, services, portfolio projects, blog content, and site settings.
        </p>

        {authError && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
          >
            {authError}
          </div>
        )}

        {firebaseUser && dbUser && dbUser.role !== 'admin' ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
              Signed in as <strong>{dbUser.email}</strong> ({dbUser.role}), which does not have administrator privileges.
            </div>
            <button
              type="button"
              onClick={signOut}
              className="w-full px-4 py-2.5 text-sm font-semibold text-[#10172A] bg-[#F5F7FB] hover:bg-slate-200 rounded-lg transition-colors"
            >
              Sign out and switch account
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={loading}
            onClick={signInWithGoogle}
            className="w-full inline-flex items-center justify-center gap-3 px-5 py-3 text-sm font-semibold text-white bg-[#10172A] hover:bg-[#1E293B] disabled:opacity-60 rounded-lg transition-colors"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
            )}
            <span>{loading ? 'Verifying Session...' : 'Sign in with Google'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
