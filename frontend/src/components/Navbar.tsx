import React from 'react';
import { LogOut, ExternalLink, ShieldCheck, Building2, Activity } from 'lucide-react';
import { BACKEND_URL } from '../api/client';

interface NavbarProps {
  user: any;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ user, onLogout }) => {
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-emerald-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between w-full">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-900 to-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-900/20">
            <ShieldCheck className="w-5 h-5 text-emerald-100" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xl font-extrabold text-emerald-950 tracking-tight flex items-center gap-1.5">
              Eco<span className="text-emerald-600">Reportes</span>
              <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                SaaS B2G
              </span>
            </div>
            <p className="text-xs text-gray-500 font-medium hidden sm:block">
              {isSuperAdmin
                ? 'Consola Nacional del Propietario SaaS (SUPER_ADMIN)'
                : `Portal Institucional: ${user?.municipality?.name || 'Municipalidad'}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Enlace a Swagger */}
          <a
            href={`${BACKEND_URL}/docs`}
            target="_blank"
            rel="noreferrer"
            className="hidden md:flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 text-gray-700 hover:text-emerald-800 bg-gray-100 hover:bg-emerald-50 rounded-lg transition border border-gray-200 hover:border-emerald-200"
          >
            <Activity className="w-3.5 h-3.5 text-emerald-600" />
            Swagger OpenAPI
            <ExternalLink className="w-3 h-3 text-gray-400" />
          </a>

          {/* Rol Badge */}
          <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-800">
            {isSuperAdmin ? (
              <>
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                <span>SUPER ADMIN</span>
              </>
            ) : (
              <>
                <Building2 className="w-4 h-4 text-emerald-700" />
                <span className="truncate max-w-[140px] sm:max-w-none">
                  {user?.municipality?.code || 'MUNICIPALIDAD'}
                </span>
              </>
            )}
          </div>

          {/* Usuario y Logout */}
          <div className="flex items-center gap-2 pl-2 border-l border-gray-200">
            <span className="text-xs text-gray-700 font-medium hidden lg:inline">
              {user?.name}
            </span>
            <button
              onClick={onLogout}
              title="Cerrar Sesión"
              className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
