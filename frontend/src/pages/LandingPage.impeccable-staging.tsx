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
  MapPin,
  Radio,
  Scale,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { BACKEND_URL } from '../api/client';
import './landing.css';

interface LandingPageProps {
  onGoToLogin: () => void;
}

const institutionalLinks = [
  ['MINAM', 'D. L. N° 1278', 'Gestión integral de residuos sólidos.', 'https://www.gob.pe/minam', Scale],
  ['OEFA', 'Supervisión y PLANEFA', 'Evidencia para fiscalización ambiental.', 'https://www.gob.pe/oefa', FileText],
  ['SEGAT', 'Gestión operativa', 'Despacho y recuperación de espacios públicos.', 'https://www.gob.pe/institucion/segat', CheckCircle2],
  ['PCM', 'Gobierno digital', 'Interoperabilidad y resguardo de datos.', 'https://www.gob.pe/pcm', Globe2],
] as const;

const citizenItems = [
  'Registra foto, categoría y ubicación desde Android.',
  'Elige un reporte anónimo cuando lo necesites.',
  'Consulta el avance y la evidencia de cierre.',
];

const municipalityItems = [
  'Recibe casos dentro de tu ámbito territorial.',
  'Asigna cuadrillas y supervisa el despacho.',
  'Conserva evidencia para seguimiento e informes.',
];

export const LandingPage: React.FC<LandingPageProps> = ({ onGoToLogin }) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);
  const [activeTab, setActiveTab] = useState<'ciudadano' | 'municipalidad'>('ciudadano');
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

  const isCitizen = activeTab === 'ciudadano';
  const audienceItems = isCitizen ? citizenItems : municipalityItems;

  return (
    <div className="apple-landing">
      <header className="apple-nav">
        <div className="apple-shell apple-nav__inner">
          <a className="apple-brand" href="#inicio" aria-label="EcoReportes, volver al inicio">
            <span className="apple-brand__mark"><ShieldCheck size={19} aria-hidden="true" /></span>
            <span>
              <span className="apple-brand__name">EcoReportes</span>
              <span className="apple-brand__meta">Perú · Gestión territorial</span>
            </span>
          </a>

          <nav className="apple-nav__links" aria-label="Navegación principal">
            <a href="#solucion">Cómo funciona</a>
            <a href="#descarga-apk">Aplicación ciudadana</a>
            <a href="#marco-legal">Respaldo institucional</a>
          </nav>

          <button className="apple-nav__portal" onClick={onGoToLogin}>
            <Building2 size={16} aria-hidden="true" />
            Portal municipal
          </button>
        </div>
      </header>

      <main id="inicio">
        <section className="apple-hero">
          <div className="apple-shell apple-hero__grid">
            <div>
              <div className="apple-eyebrow"><Radio size={14} aria-hidden="true" /> Plataforma de reporte y respuesta territorial</div>
              <h1>Una ciudad que escucha. Una gestión que responde.</h1>
              <p className="apple-hero__copy">
                EcoReportes conecta los reportes ciudadanos con la operación municipal para registrar,
                asignar y verificar incidencias de limpieza pública.
              </p>

              <div className="apple-actions">
                <a className="apple-primary" href="#descarga-apk">
                  <Download size={17} aria-hidden="true" />
                  Descargar la aplicación
                </a>
                <button className="apple-secondary" onClick={onGoToLogin}>
                  <Building2 size={17} aria-hidden="true" />
                  Acceso institucional
                </button>
              </div>

              <div className="apple-trust" aria-label="Beneficios de EcoReportes">
                <div><strong>Reportes claros</strong><span>Foto, categoría y ubicación en un mismo envío.</span></div>
                <div><strong>Atención trazable</strong><span>Cada caso conserva su recorrido operativo.</span></div>
                <div><strong>Cierre verificable</strong><span>Evidencia para ciudadanía y municipio.</span></div>
              </div>
            </div>

            <div className="apple-product-stage" aria-label="Mockup conceptual del ecosistema EcoReportes">
              <img src="/images/mobile_app_mockup.jpg" alt="Mockup conceptual de la aplicación EcoReportes y su dashboard municipal" />
              <div className="apple-product-note">
                <b>Un solo flujo, dos experiencias</b>
                <span>La ciudadanía reporta desde la app; el municipio gestiona cada caso desde su consola.</span>
              </div>
            </div>
          </div>
        </section>

        <section id="solucion" className="apple-section apple-section--soft">
          <div className="apple-shell">
            <div className="apple-section__head">
              <div>
                <span className="apple-overline">Del reporte a la respuesta</span>
                <h2>El proceso no termina cuando se envía una foto.</h2>
              </div>
              <p>
                El producto organiza la información para que el reporte llegue al lugar correcto,
                se convierta en una tarea operativa y vuelva como una respuesta comprobable.
              </p>
            </div>

            <div className="apple-flow">
              <article>
                <span className="apple-flow__number">01</span>
                <h3>Reporta</h3>
                <p>La ciudadanía registra una incidencia desde su teléfono con la evidencia necesaria.</p>
              </article>
              <article>
                <span className="apple-flow__number">02</span>
                <h3>Asigna</h3>
                <p>La municipalidad identifica el territorio y organiza la atención con su cuadrilla.</p>
              </article>
              <article>
                <span className="apple-flow__number">03</span>
                <h3>Verifica</h3>
                <p>El cierre queda respaldado por ubicación, evidencia y trazabilidad del caso.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="apple-section">
          <div className="apple-shell">
            <div className="apple-section__head">
              <div>
                <span className="apple-overline">Diseñado para cada momento</span>
                <h2>Simple para reportar. Preciso para operar.</h2>
              </div>
              <p>Una sola plataforma, con información y acciones distintas según quién necesita resolver el caso.</p>
            </div>

            <div className="apple-audience">
              <div className="apple-tabs" role="tablist" aria-label="Experiencias de EcoReportes">
                <button className="apple-tab" role="tab" aria-selected={isCitizen} onClick={() => setActiveTab('ciudadano')}>
                  <Smartphone size={20} aria-hidden="true" />
                  <span>Para la ciudadanía<span>Reportar y consultar</span></span>
                </button>
                <button className="apple-tab" role="tab" aria-selected={!isCitizen} onClick={() => setActiveTab('municipalidad')}>
                  <Building2 size={20} aria-hidden="true" />
                  <span>Para municipios y SEGAT<span>Gestionar y verificar</span></span>
                </button>
              </div>

              <article className="apple-audience__story">
                <div className="apple-audience__content">
                  <span className="apple-overline">{isCitizen ? 'Experiencia ciudadana' : 'Operación municipal'}</span>
                  <h3>{isCitizen ? 'Reportar debe tomar segundos, no explicaciones.' : 'Cada cuadrilla debe saber qué atender y por qué.'}</h3>
                  <p>
                    {isCitizen
                      ? 'La aplicación prioriza un flujo directo para registrar lo ocurrido y consultar su atención.'
                      : 'La consola concentra reportes, territorio, cuadrillas y evidencia sin desconectar al equipo del caso original.'}
                  </p>
                  <ul className="apple-audience__list">
                    {audienceItems.map((item) => <li key={item}><CheckCircle2 size={17} aria-hidden="true" />{item}</li>)}
                  </ul>
                </div>
                <div className="apple-audience__visual">
                  <img
                    src={isCitizen ? '/images/mobile_app_mockup.jpg' : '/images/clean_city_peru.jpg'}
                    alt={isCitizen ? 'Mockup conceptual de la aplicación EcoReportes' : 'Escena urbana de una operación de limpieza pública'}
                  />
                  <div className="apple-audience__caption">
                    <strong>{isCitizen ? 'Reporte desde el lugar' : 'Territorio, equipo y evidencia'}</strong>
                    <span>{isCitizen ? 'La app reúne ubicación, evidencia y seguimiento.' : 'La atención se conecta con la operación municipal.'}</span>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section id="descarga-apk" className="apple-section apple-section--ink">
          <div className="apple-shell apple-apk">
            <div className="apple-apk__content">
              <span className="apple-overline"><Download size={15} aria-hidden="true" /> Aplicación ciudadana</span>
              <h2>Empieza con un reporte bien ubicado.</h2>
              <p>Descarga el paquete oficial de Android para registrar incidencias desde el lugar donde ocurren.</p>
              <div className="apple-steps" aria-label="Pasos de instalación">
                <div><b>01</b> Descarga el archivo oficial en tu dispositivo Android.</div>
                <div><b>02</b> Autoriza la instalación desde tu navegador cuando Android lo solicite.</div>
                <div><b>03</b> Abre la app y registra la incidencia con evidencia.</div>
              </div>
            </div>

            <div className="apple-download-card">
              <div className="apple-download-card__top">
                <div>
                  <span className="apple-overline">EcoReportes.apk</span>
                  <h3>Aplicación oficial para Android</h3>
                </div>
                <span className="apple-download-card__icon"><Smartphone size={22} aria-hidden="true" /></span>
              </div>

              <div className="apple-meta">
                <div><span>Versión</span><strong>v1.0.0</strong></div>
                <div><span>Compatible</span><strong>Android 8+</strong></div>
                <div><span>Distribución</span><strong>Directa</strong></div>
              </div>

              <div className="apple-download-actions">
                <a className="apple-primary" href={apkDownloadUrl} download="EcoReportes.apk">
                  <Download size={17} aria-hidden="true" /> Descargar APK
                </a>
                <button onClick={handleCopyLink} aria-live="polite">
                  {copiedLink ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                  {copiedLink ? 'Enlace copiado' : 'Copiar enlace'}
                </button>
              </div>

              <div className="apple-checksum">
                <FileCheck size={17} aria-hidden="true" />
                <div>
                  <strong>Verificación de integridad SHA-256</strong>
                  <code>{sha256Checksum}</code>
                  <button onClick={handleCopyHash}>{copiedHash ? 'Hash copiado' : 'Copiar suma de verificación'}</button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="marco-legal" className="apple-section">
          <div className="apple-shell apple-institutional">
            <div>
              <span className="apple-overline">Respaldo institucional</span>
              <h2 className="apple-section__head">Tecnología que puede convivir con la gestión pública.</h2>
              <p className="apple-hero__copy">El sistema se alinea con marcos ambientales, operativos y de gobierno digital que dan continuidad a cada intervención.</p>
            </div>

            <div className="apple-institutional__links">
              {institutionalLinks.map(([acronym, title, description, href, Icon]) => (
                <a key={acronym} href={href} target="_blank" rel="noreferrer">
                  <span><strong>{acronym}</strong><small>{title} · {description}</small></span>
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="apple-shell">
          <div className="apple-municipal">
            <div className="apple-municipal__copy">
              <span className="apple-overline"><MapPin size={15} aria-hidden="true" /> Consola municipal</span>
              <h2>Responder mejor empieza por ver todo el contexto.</h2>
              <p>Gestiona reportes, cuadrillas, mapas, indicadores y evidencia desde una sola consola territorial.</p>
            </div>
            <button className="apple-primary" onClick={onGoToLogin}>
              <Building2 size={18} aria-hidden="true" />
              Ingresar al portal
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </section>
      </main>

      <footer className="apple-footer">
        <div className="apple-shell apple-footer__inner">
          <div><strong>EcoReportes Perú</strong><p>Participación vecinal y gestión operativa territorial.</p></div>
          <nav aria-label="Enlaces del pie de página">
            <a href="#descarga-apk">Aplicación Android</a>
            <button onClick={onGoToLogin}>Ingreso municipal</button>
            <a href="#marco-legal">Respaldo institucional</a>
          </nav>
        </div>
      </footer>
    </div>
  );
};
