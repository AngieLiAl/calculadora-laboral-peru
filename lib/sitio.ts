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
  /** Número de editor de AdSense (cuenta de la usuaria). Es público: también va en ads.txt. */
  adsenseCliente: "ca-pub-6789216149057264",
  /** Fecha de la última revisión de normas y montos (se muestra en las páginas). */
  revisado: "2026-11-30",
} as const;

export interface PaginaSitio {
  ruta: string;
  titulo: string;
  /** Texto corto para menús. */
  menu: string;
  /** Qué calcula, en una línea (menú desplegable y tarjetas del inicio). */
  resumen?: string;
  enMenu: boolean;
  prioridad: number;
}

/**
 * Páginas publicadas. El menú, el pie de página y el sitemap salen de esta lista:
 * al crear una página nueva, agrégala aquí.
 */
export const PAGINAS: PaginaSitio[] = [
  {
    ruta: "/",
    titulo: "Calculadora completa de beneficios",
    menu: "Calculadora completa",
    resumen: "Todos tus beneficios en un solo cálculo",
    enMenu: true,
    prioridad: 1,
  },
  { ruta: "/gratificacion", titulo: "Calculadora de gratificación", menu: "Gratificación", resumen: "Julio y diciembre, con la bonificación", enMenu: true, prioridad: 0.9 },
  { ruta: "/cts", titulo: "Calculadora de CTS", menu: "CTS", resumen: "Depósitos de mayo y noviembre", enMenu: true, prioridad: 0.9 },
  { ruta: "/vacaciones", titulo: "Calculadora de vacaciones", menu: "Vacaciones", resumen: "Días ganados, vencidas y truncas", enMenu: true, prioridad: 0.9 },
  { ruta: "/liquidacion", titulo: "Calculadora de liquidación", menu: "Liquidación", resumen: "Lo que te deben al dejar de trabajar", enMenu: true, prioridad: 0.9 },
  { ruta: "/indemnizacion", titulo: "Calculadora de indemnización por despido", menu: "Indemnización", resumen: "Por despido arbitrario, también en MYPE", enMenu: true, prioridad: 0.9 },
  { ruta: "/renta-quinta", titulo: "Calculadora de renta de quinta categoría", menu: "Renta de 5ta", resumen: "Impuesto del año y retención mensual", enMenu: true, prioridad: 0.8 },
  { ruta: "/sueldo-neto", titulo: "Calculadora de sueldo neto", menu: "Sueldo neto", resumen: "Tu sueldo después de AFP u ONP y renta", enMenu: true, prioridad: 0.8 },
  { ruta: "/horas-extras", titulo: "Calculadora de horas extras", menu: "Horas extras", resumen: "Valor hora con recargos del 25 % y 35 %", enMenu: true, prioridad: 0.8 },
  { ruta: "/quienes-somos", titulo: "Quiénes somos", menu: "Quiénes somos", enMenu: false, prioridad: 0.3 },
  { ruta: "/contacto", titulo: "Contacto", menu: "Contacto", enMenu: false, prioridad: 0.3 },
  { ruta: "/privacidad", titulo: "Política de privacidad", menu: "Privacidad", enMenu: false, prioridad: 0.2 },
  { ruta: "/terminos", titulo: "Términos de uso", menu: "Términos", enMenu: false, prioridad: 0.2 },
];

export function urlAbsoluta(ruta: string): string {
  return ruta === "/" ? SITIO.url : `${SITIO.url}${ruta}`;
}
