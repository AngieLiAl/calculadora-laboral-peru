/** Datos generales del sitio (nombre, dirección, contacto y páginas). */
export const SITIO = {
  nombre: "Calculadora Laboral Perú",
  url: "https://calculadoras.tikealo.app",
  descripcion:
    "Calcula gratis tu gratificación, CTS, vacaciones, liquidación, indemnización y sueldo neto según las leyes laborales del Perú.",
  responsable: "Equipo de Tikéalo",
  correo: "soporte@tikealo.app",
  ubicacion: "Lima, Perú",
  tikealo: "https://www.tikealo.app",
  /** Fecha de la última revisión de normas y montos (se muestra en las páginas). */
  revisado: "2026-11-30",
} as const;

export interface PaginaSitio {
  ruta: string;
  titulo: string;
  /** Texto corto para menús. */
  menu: string;
  enMenu: boolean;
  prioridad: number;
}

/**
 * Páginas publicadas. El menú, el pie de página y el sitemap salen de esta lista:
 * al crear una página nueva, agrégala aquí.
 */
export const PAGINAS: PaginaSitio[] = [
  { ruta: "/", titulo: "¿Cuánto me corresponde?", menu: "Calculadora completa", enMenu: true, prioridad: 1 },
  { ruta: "/gratificacion", titulo: "Calculadora de gratificación", menu: "Gratificación", enMenu: true, prioridad: 0.9 },
  { ruta: "/privacidad", titulo: "Política de privacidad", menu: "Privacidad", enMenu: false, prioridad: 0.2 },
  { ruta: "/terminos", titulo: "Términos de uso", menu: "Términos", enMenu: false, prioridad: 0.2 },
];

export function urlAbsoluta(ruta: string): string {
  return ruta === "/" ? SITIO.url : `${SITIO.url}${ruta}`;
}
