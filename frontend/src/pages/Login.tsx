import React, { useState } from 'react';
import { ShieldCheck, Building2, Lock, Mail, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { apiFetch, setAuthToken, setStoredUser } from '../api/client';
import { useEntranceMotion } from '../hooks/useEntranceMotion';

interface LoginProps {
  onLoginSuccess: (user: any) => void;
  onBackToLanding?: () => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess, onBackToLanding }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e?: React.FormEvent, customEmail?: string, customPass?: string) => {
    if (e) e.preventDefault();
    setError(null);
    setLoading(true);

    const targetEmail = customEmail || email;
    const targetPassword = customPass || password;

    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: targetEmail, password: targetPassword }),
    });

    setLoading(false);

    if (res.success && res.data) {
      setAuthToken(res.data.tokens.accessToken);
      setStoredUser(res.data.user);
      onLoginSuccess(res.data.user);
    } else {
      setError(res.error || 'Credenciales inválidas o servidor no disponible');
    }
  };

  const handleQuickLogin = (quickEmail: string, quickPass: string) => {
    setEmail(quickEmail);
    setPassword(quickPass);
    handleSubmit(undefined, quickEmail, quickPass);
  };

  const scope = useEntranceMotion<HTMLDivElement>('[data-ui-reveal]');

  return (
    <div ref={scope} className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.16),_transparent_28rem),linear-gradient(135deg,_#f4f8f5,_#ffffff_55%,_#e6f5ee)] flex items-center justify-center p-4">
      <div data-ui-reveal className="login-panel w-full max-w-md bg-white/95 backdrop-blur border border-eco-200/80 rounded-2xl shadow-xl shadow-eco-600/5 p-8 relative overflow-hidden">
        {/* Botón Volver a Landing Page */}
        {onBackToLanding && (
          <button
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-900 mb-4 transition group"
          >
            <span className="transition-transform group-hover:-translate-x-1">&larr;</span>
            <span>Volver a la página principal</span>
          </button>
        )}

        {/* Decorative corner accent */}
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-eco-100 rounded-full blur-2xl pointer-events-none" />

        {/* Brand header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-tr from-emerald-900 to-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-900/20 mb-4">
            <ShieldCheck className="w-7 h-7 text-emerald-100" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-black text-eco-900 tracking-tight">
            Eco<span className="text-eco-600">Reportes</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Plataforma SaaS B2G de Limpieza Pública y GIS
          </p>
        </div>

        {error && (
          <div className="mb-5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl p-3 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={(e) => handleSubmit(e)} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Correo Electrónico
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@entidad.gob.pe"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500 focus:bg-white transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Contraseña
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500 focus:bg-white transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-eco-600 hover:bg-eco-700 text-white font-bold rounded-xl text-sm shadow-md shadow-eco-600/25 flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                Ingresar a la Plataforma <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* 1-Click Demo Accounts */}
        <div className="mt-8 pt-6 border-t border-slate-100">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider text-center mb-3">
            Acceso Rápido de Prueba (1 Clic)
          </p>
          <div className="space-y-2">
            <button
              onClick={() =>
                handleQuickLogin('superadmin@ecoreportes.pe', 'EcoReportes2026!')
              }
              className="w-full text-left p-2.5 rounded-xl border border-indigo-100 hover:border-indigo-300 bg-indigo-50/50 hover:bg-indigo-50 transition flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                <div>
                  <div className="font-bold text-indigo-900">1. Super Admin Nacional</div>
                  <div className="text-[10px] text-indigo-600">superadmin@ecoreportes.pe</div>
                </div>
              </div>
              <CheckCircle2 className="w-4 h-4 text-indigo-400" />
            </button>

            <button
              onClick={() =>
                handleQuickLogin('medioambiente@munivictorlarco.gob.pe', 'EcoReportes2026!')
              }
              className="w-full text-left p-2.5 rounded-xl border border-eco-200 hover:border-eco-300 bg-eco-50/50 hover:bg-eco-50 transition flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-eco-600" />
                <div>
                  <div className="font-bold text-eco-900">2. Mun. Víctor Larco Herrera</div>
                  <div className="text-[10px] text-eco-600">medioambiente@munivictorlarco.gob.pe</div>
                </div>
              </div>
              <CheckCircle2 className="w-4 h-4 text-eco-400" />
            </button>

            <button
              onClick={() =>
                handleQuickLogin('atencion@munitrujillo.gob.pe', 'EcoReportes2026!')
              }
              className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50 hover:bg-slate-100 transition flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-slate-600" />
                <div>
                  <div className="font-bold text-slate-900">3. Mun. Provincial de Trujillo</div>
                  <div className="text-[10px] text-slate-500">atencion@munitrujillo.gob.pe</div>
                </div>
              </div>
              <CheckCircle2 className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
