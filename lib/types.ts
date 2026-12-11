export type Presupuesto = "<100k" | "100k-500k" | "500k-2M" | ">2M";
export type CicloCompra = "inmediato" | "3m" | "6m" | "12m";

export type Evento = { id: string; nombre: string; sede: string; ciudad: string; inicia_en: string; activo: boolean; spark_activo?: boolean };

/** Perfil comercial (las 7 preguntas del formulario). Lo comparten asistentes y empresas. */
export type PerfilComercial = {
  industria: string;          // P1
  servicios: string[];        // P2 qué ofreces
  necesidades: string[];      // P3 qué buscas
  presupuesto: Presupuesto;   // P4
  ciclo_compra: CicloCompra;  // P5
  ciudad: string;             // P6
  asociaciones: string[];     // P7
  intereses?: string[];
};

export type Asistente = PerfilComercial & {
  id: string; event_id: string; nombre: string; empresa: string; cargo: string | null; creado_en: string;
};

export type Empresa = PerfilComercial & {
  id: string; nombre: string; tipo: "empresa" | "camara" | "asociacion" | "fundacion";
  lat: number; lng: number; eventos_previos: number;
};

export type Referido = {
  id: string; referidor_id: string | null; empresa_id: string | null; recomendado_nombre: string;
  nota: string | null; comision_pct: number; estado: "enviado" | "contactado" | "cerrado"; creado_en: string;
};

export const EVENTO_DEMO_ID = "00000000-0000-0000-0000-000000000001";

export const OPCIONES = {
  industrias: ["Software", "Inmobiliario", "Manufactura", "Retail", "Fintech", "Logística", "Salud", "Educación", "Marketing", "Energía"],
  servicios: ["desarrollo web", "apps móviles", "datos y analítica", "IA aplicada", "consultoría", "marketing digital", "logística última milla", "financiamiento", "capacitación", "diseño", "ciberseguridad", "nube", "ventas B2B", "reclutamiento"],
  presupuestos: ["<100k", "100k-500k", "500k-2M", ">2M"] as Presupuesto[],
  ciclos: ["inmediato", "3m", "6m", "12m"] as CicloCompra[],
  ciudades: ["Ciudad de México", "Monterrey", "Guadalajara", "Querétaro", "Puebla", "Mérida", "Tijuana", "León"],
  asociaciones: ["CANACINTRA", "COPARMEX", "AMITI", "CANIETI", "AMPI", "Endeavor", "AMEXCAP"],
  intereses: ["IA", "SaaS", "inversión", "exportación", "sostenibilidad", "startups", "transformación digital", "e-commerce"],
};
