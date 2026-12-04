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
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { BACKEND_URL } from '../api/client';
import './landing.css';

interface LandingPageProps {
  onGoToLogin: () => void;
}

const institutionalLinks = [
  ['MINAM', 'D. L. N° 1278 · Residuos sólidos', 'https://www.gob.pe/minam'],
  ['OEFA', 'Supervisión y PLANEFA', 'https://www.gob.pe/oefa'],
  ['SEGAT', 'Gestión operativa municipal', 'https://www.gob.pe/institucion/segat'],
  ['PCM', 'Gobierno digital e interoperabilidad', 'https://www.gob.pe/pcm'],
] as const;

const citizenBenefits = [
  'Registra fotografía, categoría y ubicación GPS en segundos.',
  'Envía reportes de forma anónima cuando lo necesites.',
  'Consulta el estado y la fotografía de cierre desde la app.',
];

const municipalityBenefits = [
  'Recibe incidencias filtradas dentro de tu jurisdicción.',
  'Asigna cuadrillas y supervisa tiempos de atención.',
  'Conserva evidencia trazable para fiscalización e informes.',
];

export const LandingPage: React.FC<LandingPageProps> = ({ onGoToLogin }) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);
  const [activeAudience, setActiveAudience] = useState<'ciudadano' | 'municipalidad'>('ciudadano');
  const apkDownloadUrl = `${BACKEND_URL}/download/app`;
  const sha256Checksum = '8f3b20c915e47a9df2801468164b85771f8324e94b5952f41cb83de7098e91a2';

  useEffect(() => {
    const scrollToAnchor = () => {
      const id = window.location.hash.slice(1);
      if (!id || id === 'login') return;
      document.getElementById(id)?.scrollIntoView({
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
    window.setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyHash = () => {
    navigator.clipboard.writeText(sha256Checksum);
    setCopiedHash(true);
    window.setTimeout(() => setCopiedHash(false), 2500);
  };

  const isCitizen = activeAudience === 'ciudadano';
  const benefitsList = isCitizen ? citizenBenefits : municipalityBenefits;

  return (
    <div className="eco-landing">
      <a className="eco-skip-link" href="#inicio">
        Saltar al contenido
      </a>

      <header className="eco-nav">
        <div className="eco-container eco-nav__inner">
          <a className="eco-brand" href="#inicio" aria-label="EcoReportes, volver al inicio">
            <span className="eco-brand__icon">
              <ShieldCheck size={17} aria-hidden="true" />
            </span>
            <span>EcoReportes</span>
          </a>

          <nav className="eco-nav__links" aria-label="Navegación principal">
            <a href="#solucion">Cómo funciona</a>
            <a href="#beneficios">Beneficios</a>
            <a href="#descarga-apk">Descargar APK</a>
            <a href="#marco-legal">Respaldo institucional</a>
          </nav>

          <button className="eco-nav__portal" onClick={onGoToLogin}>
            <Building2 size={15} aria-hidden="true" /> Portal municipal
          </button>
        </div>
      </header>

      <main id="inicio">
        <section className="eco-hero">
          <div className="eco-container eco-hero__grid">
            <div className="eco-hero__copy">
              <h1>Reporta incidencias. Transforma tu ciudad.</h1>
              <p className="eco-hero__subtitle">
                EcoReportes conecta a cada ciudadano con su municipalidad y cuadrillas en tiempo real,
                con fotografía georreferenciada y seguimiento verificable.
              </p>
              <div className="eco-hero__actions">
                <a className="eco-btn-primary" href={apkDownloadUrl} download="EcoReportes.apk">
                  <Download size={18} aria-hidden="true" /> Descargar App / Reportar ahora
                </a>
                <button className="eco-hero__link" onClick={onGoToLogin}>
                  Portal municipal <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>

            <figure className="eco-hero__media">
              <img
                src="/images/mobile_app_mockup.jpg"
                alt="Aplicación móvil EcoReportes junto a la consola municipal de gestión"
                width={1200}
                height={896}
              />
            </figure>
          </div>
        </section>

        <section id="solucion" className="eco-section eco-section--subtle">
          <div className="eco-container">
            <header className="eco-section__header">
              <h2>Tres pasos. De la calle a la solución.</h2>
              <p>
                Cada reporte inicia una ruta clara entre quien detecta el problema y quien lo resuelve en campo.
              </p>
            </header>

            <div className="eco-steps">
              <article className="eco-step">
                <span className="eco-step__num">01</span>
                <h3>Captura el punto crítico</h3>
                <p>Toma una fotografía desde la app Android, elige la categoría y confirma tu ubicación exacta por GPS.</p>
              </article>
              <article className="eco-step">
                <span className="eco-step__num">02</span>
                <h3>Despacho municipal</h3>
                <p>La municipalidad o SEGAT recibe el caso dentro de su jurisdicción y asigna a la cuadrilla disponible.</p>
              </article>
              <article className="eco-step">
                <span className="eco-step__num">03</span>
                <h3>Cierre verificable</h3>
                <p>La cuadrilla interviene el espacio y registra la evidencia fotográfica de solución para consulta pública.</p>
              </article>
            </div>
          </div>
        </section>

        <section id="beneficios" className="eco-section">
          <div className="eco-container eco-benefits">
            <div>
              <header className="eco-section__header">
                <h2>Diseñado para el vecino y para el equipo operativo.</h2>
              </header>

              <div className="eco-tabs" role="tablist" aria-label="Beneficios por perfil">
                <button
                  role="tab"
                  aria-selected={isCitizen}
                  onClick={() => setActiveAudience('ciudadano')}
                >
                  Ciudadanía
                </button>
                <button
                  role="tab"
                  aria-selected={!isCitizen}
                  onClick={() => setActiveAudience('municipalidad')}
                >
                  Municipalidad y SEGAT
                </button>
              </div>

              <div className="eco-benefits__panel" role="tabpanel">
                <h3>
                  {isCitizen
                    ? 'Reportar toma segundos, no trámites.'
                    : 'Cada cuadrilla sale con contexto completo.'}
                </h3>
                <p>
                  {isCitizen
                    ? 'Envía evidencia directa desde el lugar de los hechos y acompaña el progreso sin intermediarios.'
                    : 'Centraliza incidencias georreferenciadas, mapas de calor y evidencia de atención en una sola consola.'}
                </p>
                <ul className="eco-benefits__list">
                  {benefitsList.map((item) => (
                    <li key={item}>
                      <CheckCircle2 size={18} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <figure className="eco-benefits__visual">
              <img
                src="/images/clean_city_peru.jpg"
                alt="Operación urbana de limpieza y recuperación de espacios públicos en el Perú"
                width={1376}
                height={768}
              />
            </figure>
          </div>
        </section>

        <section id="descarga-apk" className="eco-download-band">
          <div className="eco-container eco-download__grid">
            <div className="eco-download__copy">
              <h2>Lleva EcoReportes en tu Android.</h2>
              <p>
                Descarga el paquete oficial e instala la aplicación directamente en tu teléfono para comenzar a reportar.
              </p>
              <div className="eco-download__specs">
                <div>
                  <span>Versión</span>
                  <strong>v1.0.0</strong>
                </div>
                <div>
                  <span>Compatibilidad</span>
                  <strong>Android 8.0+</strong>
                </div>
                <div>
                  <span>Distribución</span>
                  <strong>APK oficial directo</strong>
                </div>
              </div>
            </div>

            <div className="eco-apk-box">
              <div className="eco-apk-box__title">
                <h3>Instalación directa</h3>
                <Smartphone size={22} aria-hidden="true" />
              </div>

              <div className="eco-apk-box__actions">
                <a className="eco-btn-primary" href={apkDownloadUrl} download="EcoReportes.apk">
                  <Download size={18} aria-hidden="true" /> Descargar EcoReportes.apk
                </a>
                <button className="eco-btn-dark-secondary" onClick={handleCopyLink} aria-live="polite">
                  {copiedLink ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                  {copiedLink ? 'Enlace copiado' : 'Copiar enlace de descarga'}
                </button>
              </div>

              <div className="eco-checksum">
                <span className="eco-checksum__label">
                  <FileCheck size={15} aria-hidden="true" /> Verificación SHA-256
                </span>
                <code>{sha256Checksum}</code>
                <button onClick={handleCopyHash} aria-live="polite">
                  {copiedHash ? 'Hash SHA-256 copiado' : 'Copiar hash de verificación'}
                </button>
              </div>
            </div>
          </div>
        </section>

        <section id="marco-legal" className="eco-legal">
          <div className="eco-container eco-legal__grid">
            <div className="eco-legal__intro">
              <h2>Respaldo institucional</h2>
              <p>
                Alineado con los marcos nacionales de gestión ambiental, fiscalización y gobierno digital en el Perú.
              </p>
            </div>

            <div className="eco-legal__links">
              {institutionalLinks.map(([acronym, desc, href]) => (
                <a key={acronym} href={href} target="_blank" rel="noreferrer">
                  <span>
                    <strong>{acronym}</strong>
                    <small>{desc}</small>
                  </span>
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="eco-footer">
        <div className="eco-container eco-footer__inner">
          <div className="eco-footer__meta">
            <strong>EcoReportes Perú</strong>
            <p>Participación ciudadana y gestión operativa territorial.</p>
          </div>
          <nav aria-label="Enlaces del pie de página">
            <a href="#solucion">Cómo funciona</a>
            <a href="#descarga-apk">Descargar APK</a>
            <button onClick={onGoToLogin}>Portal municipal</button>
          </nav>
        </div>
      </footer>
    </div>
  );
};
