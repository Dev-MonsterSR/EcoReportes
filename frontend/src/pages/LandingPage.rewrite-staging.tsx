import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCheck,
  FileText,
  Globe2,
  Layers,
  Lock,
  MapPin,
  Radio,
  Scale,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { BACKEND_URL } from '../api/client';
import { useEntranceMotion } from '../hooks/useEntranceMotion';

interface LandingPageProps {
  onGoToLogin: () => void;
}

const legalSources = [
  ['MINAM', 'D. L. N° 1278', 'Gestión integral de residuos sólidos.', 'https://www.gob.pe/minam', Scale],
  ['OEFA', 'Supervisión y PLANEFA', 'Evidencia para fiscalización ambiental.', 'https://www.gob.pe/oefa', FileText],
  ['SEGAT', 'Gestión operativa', 'Despacho y recuperación de espacios públicos.', 'https://www.gob.pe/institucion/segat', CheckCircle2],
  ['PCM', 'Gobierno digital', 'Interoperabilidad y resguardo de datos.', 'https://www.gob.pe/pcm', Globe2],
] as const;

export const LandingPage: React.FC<LandingPageProps> = ({ onGoToLogin }) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);
  const [activeTab, setActiveTab] = useState<'ciudadano' | 'municipalidad'>('ciudadano');
  const scope = useEntranceMotion<HTMLDivElement>('[data-ui-reveal]');

  const apkDownloadUrl = `${BACKEND_URL}/download/app`;
  const sha256Checksum = '8f3b20c915e47a9df2801468164b85771f8324e94b5952f41cb83de7098e91a2';

  useEffect(() => {
    const scrollToAnchor = () => {
      const id = window.location.hash.slice(1);
      if (!id || id === 'login') return;
      const target = document.getElementById(id);
      if (!target) return;
      target.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    };

    const timer = window.setTimeout(scrollToAnchor, 0);
    window.addEventListener('hashchange', scrollToAnchor);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('hashchange', scrollToAnchor);
    };
  }, []);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(apkDownloadUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyHash = () => {
    navigator.clipboard.writeText(sha256Checksum);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2500);
  };

  const process = activeTab === 'ciudadano'
    ? [
        ['01', 'Captura la evidencia', 'Registra la fotografía y la categoría del punto crítico.'],
        ['02', 'Ubica el reporte', 'El GPS aporta la ubicación sin pasos innecesarios.'],
        ['03', 'Sigue la atención', 'Consulta el cierre y la evidencia de la intervención.'],
      ]
    : [
        ['GIS', 'Recibe en tu territorio', 'PostGIS determina la jurisdicción y la ruta operativa.'],
        ['50m', 'Valida la intervención', 'El cierre exige proximidad física al incidente.'],
        ['SLA', 'Sustenta la respuesta', 'La evidencia queda lista para seguimiento e informes.'],
      ];

  return (
    <div ref={scope} className="landing-page min-h-screen bg-[#f7f8f4] text-[#17261f]">
      <header className="relative z-20 border-b border-black/5 bg-[#f7f8f4]">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <a href="#inicio" className="flex items-center gap-3" aria-label="EcoReportes inicio">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#104b3d] text-emerald-100"><ShieldCheck className="h-5 w-5" /></span>
            <span><span className="block font-[Manrope] text-lg font-extrabold tracking-[-.05em]">EcoReportes</span><span className="block text-[9px] font-bold uppercase tracking-[.18em] text-emerald-800">Perú · Gestión territorial</span></span>
          </a>
          <nav className="hidden items-center gap-6 text-xs font-bold text-slate-600 md:flex"><a href="#solucion" className="hover:text-emerald-800">Solución</a><a href="#descarga-apk" className="hover:text-emerald-800">App ciudadana</a><a href="#marco-legal" className="hover:text-emerald-800">Institucional</a></nav>
          <button onClick={onGoToLogin} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#17261f] px-4 text-xs font-bold text-white transition hover:bg-[#104b3d]"><Building2 className="h-4 w-4 text-emerald-200" /> Portal municipal</button>
        </div>
      </header>

      <main id="inicio">
        <section className="relative overflow-hidden bg-[#e5efe8]">
          <div className="absolute inset-y-0 right-0 hidden w-[48%] bg-[#104b3d] lg:block" />
          <div className="relative mx-auto grid max-w-7xl lg:grid-cols-[.92fr_1.08fr] lg:px-8">
            <div className="px-4 py-14 sm:px-6 sm:py-20 lg:py-28">
              <div data-ui-reveal className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.18em] text-emerald-800"><Radio className="h-3.5 w-3.5" /> Gestión ambiental en una sola cadena</div>
              <h1 data-ui-reveal className="mt-5 max-w-xl font-[Manrope] text-4xl font-extrabold leading-[1.01] tracking-[-.07em] sm:text-5xl xl:text-6xl">Del reporte vecinal a la cuadrilla. Sin perder el lugar ni la evidencia.</h1>
              <p data-ui-reveal className="mt-6 max-w-lg text-base leading-7 text-slate-600">EcoReportes organiza el ciclo completo de limpieza pública: reporte, ubicación, asignación territorial y cierre verificable.</p>
              <div data-ui-reveal className="mt-8 flex flex-col gap-3 sm:flex-row"><a href="#descarga-apk" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#104b3d] px-5 text-sm font-extrabold text-white shadow-lg shadow-emerald-950/15 transition hover:bg-[#0a372d]"><Download className="h-4 w-4 text-emerald-200" /> Descargar aplicación</a><button onClick={onGoToLogin} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-emerald-950/15 bg-white/50 px-5 text-sm font-bold text-[#104b3d] transition hover:bg-white"><Lock className="h-4 w-4" /> Acceso institucional</button></div>
              <div data-ui-reveal className="mt-12 grid max-w-md grid-cols-3 gap-4 border-t border-emerald-950/10 pt-5"><div><strong className="font-[Manrope] text-xl">GPS</strong><span className="mt-1 block text-[11px] leading-4 text-slate-500">Punto georreferenciado</span></div><div><strong className="font-[Manrope] text-xl">&lt;50m</strong><span className="mt-1 block text-[11px] leading-4 text-slate-500">Cierre en campo</span></div><div><strong className="font-[Manrope] text-xl">EXIF</strong><span className="mt-1 block text-[11px] leading-4 text-slate-500">Privacidad preservada</span></div></div>
            </div>

            <div data-ui-reveal className="relative min-h-[400px] overflow-hidden bg-[#104b3d] px-4 pb-10 pt-4 sm:px-6 lg:min-h-0 lg:py-12">
              <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#d1fae5 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
              <div className="relative mx-auto max-w-lg">
                <div className="overflow-hidden rounded-[1.75rem] border border-white/20 bg-[#0d382f] p-3 shadow-[0_30px_80px_-30px_rgba(0,0,0,.65)]">
                  <div className="overflow-hidden rounded-[1.25rem] bg-[#f8fbf9]">
                    <div className="flex items-center justify-between bg-[#17261f] px-5 py-4 text-white"><div><span className="text-[9px] font-bold uppercase tracking-[.18em] text-emerald-300">Incidencia asignada</span><strong className="mt-1 block text-sm">TRX-2026-0842</strong></div><span className="rounded-full bg-[#e3f5b5] px-2.5 py-1 text-[10px] font-extrabold text-[#36510d]">EN ATENCIÓN</span></div>
                    <div className="relative h-56"><img src="/images/clean_city_peru.jpg" alt="Intervención operativa en Trujillo" className="h-full w-full object-cover" /><div className="absolute bottom-3 left-3 right-3 rounded-xl bg-slate-950/80 px-3 py-2.5 text-xs text-white backdrop-blur"><span className="flex items-center gap-1.5 font-bold"><MapPin className="h-3.5 w-3.5 text-emerald-300" /> Av. Larco cdra. 8 · Víctor Larco Herrera</span><span className="mt-1 block font-mono text-[10px] text-slate-300">-8.13845, -79.04123 · Desmonte y maleza</span></div></div>
                    <div className="grid grid-cols-2 gap-px bg-emerald-950/10"><div className="bg-white p-4"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Cuadrilla</span><strong className="mt-1 block text-sm">SEGAT 04</strong></div><div className="bg-[#e8f4ec] p-4"><span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Trazabilidad</span><strong className="mt-1 block text-sm text-emerald-950">Validación activa</strong></div></div>
                  </div>
                </div>
                <div className="absolute -bottom-6 -left-3 hidden rounded-xl border border-emerald-100/20 bg-[#e3f5b5] p-4 text-[#25410d] shadow-xl lg:block"><span className="block text-[9px] font-extrabold uppercase tracking-[.16em]">Asignación territorial</span><strong className="mt-1 block text-sm">PostGIS · municipio correcto</strong></div>
              </div>
            </div>
          </div>
        </section>

        <section id="solucion" className="py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-8 border-b border-emerald-950/10 pb-10 lg:grid-cols-[.8fr_1.2fr] lg:items-end"><div><span className="text-xs font-extrabold uppercase tracking-[.16em] text-emerald-700">El flujo, según quién lo usa</span><h2 className="mt-3 max-w-md font-[Manrope] text-3xl font-extrabold tracking-[-.055em] sm:text-4xl">Una experiencia simple afuera. Una operación precisa adentro.</h2></div><p className="max-w-xl text-sm leading-6 text-slate-600 sm:text-base">La aplicación y la consola municipal no compiten: cada una elimina fricción en el momento que le corresponde.</p></div>
            <div className="mt-8 grid gap-8 lg:grid-cols-[.38fr_.62fr]">
              <div role="tablist" aria-label="Tipo de usuario" className="flex gap-2 lg:flex-col">
                <button role="tab" aria-selected={activeTab === 'ciudadano'} onClick={() => setActiveTab('ciudadano')} className={`flex flex-1 items-center gap-3 rounded-xl p-4 text-left transition lg:flex-none ${activeTab === 'ciudadano' ? 'bg-[#104b3d] text-white' : 'bg-white text-slate-600 shadow-sm ring-1 ring-emerald-950/10 hover:bg-emerald-50'}`}><Smartphone className="h-5 w-5" /><span><strong className="block text-sm">Ciudadanía</strong><span className={`mt-1 block text-[11px] ${activeTab === 'ciudadano' ? 'text-emerald-100/75' : 'text-slate-500'}`}>Reportar y consultar</span></span></button>
                <button role="tab" aria-selected={activeTab === 'municipalidad'} onClick={() => setActiveTab('municipalidad')} className={`flex flex-1 items-center gap-3 rounded-xl p-4 text-left transition lg:flex-none ${activeTab === 'municipalidad' ? 'bg-[#104b3d] text-white' : 'bg-white text-slate-600 shadow-sm ring-1 ring-emerald-950/10 hover:bg-emerald-50'}`}><Building2 className="h-5 w-5" /><span><strong className="block text-sm">Municipalidad y SEGAT</strong><span className={`mt-1 block text-[11px] ${activeTab === 'municipalidad' ? 'text-emerald-100/75' : 'text-slate-500'}`}>Despachar y auditar</span></span></button>
              </div>
              <div className="grid gap-3 md:grid-cols-3">{process.map(([code, title, description], index) => <article key={code} className={`rounded-2xl p-6 ${index === 1 ? 'bg-[#dff0e3]' : 'bg-white ring-1 ring-emerald-950/10'}`}><span className="font-mono text-xs font-bold text-emerald-700">{code}</span><h3 className="mt-10 font-[Manrope] text-xl font-extrabold tracking-[-.04em]">{title}</h3><p className="mt-3 text-sm leading-6 text-slate-600">{description}</p></article>)}</div>
            </div>
          </div>
        </section>

        <section id="descarga-apk" className="bg-[#17261f] py-16 text-white sm:py-24">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[.82fr_1.18fr] lg:px-8">
            <div><span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.16em] text-emerald-300"><Download className="h-4 w-4" /> Aplicación ciudadana</span><h2 className="mt-4 font-[Manrope] text-3xl font-extrabold tracking-[-.055em] sm:text-4xl">Todo empieza con una descarga, no con una cola.</h2><p className="mt-4 text-sm leading-6 text-emerald-50/70 sm:text-base">Instala la aplicación Android y registra incidencias desde el punto donde ocurren.</p><div className="mt-8 space-y-4 text-sm text-emerald-50/80"><span className="flex gap-3"><span className="font-mono text-emerald-300">01</span> Descarga el archivo oficial.</span><span className="flex gap-3"><span className="font-mono text-emerald-300">02</span> Permite la instalación en Android.</span><span className="flex gap-3"><span className="font-mono text-emerald-300">03</span> Abre, registra y sigue tu reporte.</span></div></div>
            <div data-ui-reveal className="rounded-[1.75rem] bg-[#f5f8f6] p-6 text-[#17261f] sm:p-8"><div className="flex items-start justify-between gap-4"><div><span className="text-[10px] font-extrabold uppercase tracking-[.16em] text-emerald-700">EcoReportes.apk</span><h3 className="mt-2 font-[Manrope] text-2xl font-extrabold tracking-[-.04em]">Aplicación oficial para Android</h3></div><span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-100 text-emerald-800"><Smartphone className="h-5 w-5" /></span></div><div className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-xl bg-emerald-950/10 text-xs"><div className="bg-white p-3"><span className="block text-slate-400">Versión</span><strong className="mt-1 block">v1.0.0</strong></div><div className="bg-white p-3"><span className="block text-slate-400">Sistema</span><strong className="mt-1 block">Android 8+</strong></div><div className="bg-white p-3"><span className="block text-slate-400">Distribución</span><strong className="mt-1 block">Directa</strong></div></div><div className="mt-6 flex flex-col gap-3 sm:flex-row"><a href={apkDownloadUrl} download="EcoReportes.apk" className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#104b3d] px-4 text-sm font-extrabold text-white transition hover:bg-[#0a372d]"><Download className="h-4 w-4" /> Descargar APK</a><button onClick={handleCopyLink} aria-live="polite" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-emerald-950/15 px-4 text-sm font-bold text-[#104b3d] transition hover:bg-emerald-50">{copiedLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copiedLink ? 'Enlace copiado' : 'Copiar enlace'}</button></div><div className="mt-6 border-t border-emerald-950/10 pt-4"><div className="flex gap-2 text-xs text-slate-600"><FileCheck className="h-4 w-4 shrink-0 text-emerald-700" /><div><strong className="block text-[#17261f]">SHA-256</strong><code className="mt-1 block break-all text-[10px] leading-5">{sha256Checksum}</code><button onClick={handleCopyHash} className="mt-2 font-bold text-emerald-800 underline underline-offset-4">{copiedHash ? 'Hash copiado' : 'Copiar suma de verificación'}</button></div></div></div></div>
          </div>
        </section>

        <section id="marco-legal" className="py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"><div><span className="text-xs font-extrabold uppercase tracking-[.16em] text-emerald-700">Base institucional</span><h2 className="mt-3 font-[Manrope] text-3xl font-extrabold tracking-[-.055em] sm:text-4xl">Tecnología útil para la gestión pública.</h2></div><p className="max-w-lg text-sm leading-6 text-slate-600">Diseñada para dar continuidad entre la participación vecinal, la operación y la fiscalización territorial.</p></div><div className="mt-10 grid gap-3 md:grid-cols-2 lg:grid-cols-4">{legalSources.map(([acronym, title, description, href, Icon]) => <a key={acronym} href={href} target="_blank" rel="noreferrer" className="group rounded-xl border border-emerald-950/10 bg-white p-5 transition hover:-translate-y-1 hover:border-emerald-400/50 hover:shadow-lg hover:shadow-emerald-950/5"><div className="flex items-start justify-between"><span className="font-mono text-xs font-bold text-emerald-700">{acronym}</span><Icon className="h-4 w-4 text-emerald-700" /></div><h3 className="mt-7 text-sm font-extrabold">{title}</h3><p className="mt-2 text-xs leading-5 text-slate-600">{description}</p><span className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-emerald-800">Consultar <ExternalLink className="h-3.5 w-3.5" /></span></a>)}</div></div>
        </section>

        <section className="border-y border-emerald-950/10 bg-[#e5efe8] py-14 sm:py-20">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_auto] lg:items-center lg:px-8"><div><span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.16em] text-emerald-800"><Layers className="h-4 w-4" /> Consola municipal</span><h2 className="mt-4 max-w-2xl font-[Manrope] text-3xl font-extrabold tracking-[-.055em] sm:text-4xl">Para responder con territorio, equipo y evidencia.</h2><p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600">La municipalidad administra despacho, cuadrillas, mapas e indicadores sin desconectarse del caso original.</p></div><button onClick={onGoToLogin} className="inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-[#17261f] px-6 text-sm font-extrabold text-white transition hover:bg-[#104b3d]"><Building2 className="h-5 w-5 text-emerald-200" /> Ingresar al portal <ArrowRight className="h-4 w-4 text-emerald-200" /></button></div>
        </section>
      </main>

      <footer className="bg-[#104b3d] py-9 text-emerald-50/70"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-5 px-4 sm:px-6 md:flex-row lg:px-8"><div><strong className="font-[Manrope] text-base text-white">EcoReportes Perú</strong><p className="mt-1 text-xs">Participación vecinal y gestión operativa territorial.</p></div><div className="flex flex-wrap gap-4 text-xs font-bold"><a href="#descarga-apk" className="hover:text-white">Aplicación Android</a><button onClick={onGoToLogin} className="hover:text-white">Ingreso municipal</button><a href="#marco-legal" className="hover:text-white">Marco institucional</a></div></div></footer>
    </div>
  );
};
