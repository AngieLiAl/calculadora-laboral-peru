/**
 * PARÁMETROS LEGALES — el único archivo que hay que actualizar cada año.
 *
 * Revisado por última vez: 30 de noviembre de 2026.
 *
 * Cómo actualizar:
 *  - RMV: cuando salga un nuevo decreto supremo, AGREGA una fila a `RMV_HISTORIAL`
 *    (no borres las anteriores: sirven para ceses de meses pasados).
 *  - UIT: agrega el valor del nuevo año a `UIT_POR_ANIO` (el MEF lo publica en diciembre).
 *  - AFP: copia las tasas de la tabla de la SBS (cambian cada cierto tiempo).
 *  - Cambia `ACTUALIZADO_AL` y vuelve a correr `npm test`.
 */

export const ACTUALIZADO_AL = "2026-11-30";

/* ------------------------------------------------------------------ */
/* Remuneración Mínima Vital (RMV)                                     */
/* ------------------------------------------------------------------ */

export interface ValorRmv {
  /** Fecha desde la que rige (AAAA-MM-DD). */
  desde: string;
  monto: number;
  norma: string;
  fuente: string;
}

/** Ordenado de la más antigua a la más reciente. */
export const RMV_HISTORIAL: ValorRmv[] = [
  {
    desde: "2025-01-01",
    monto: 1130,
    norma: "D.S. 006-2024-TR",
    fuente: "https://www.gob.pe/institucion/mtpe/normas-legales/6335262-006-2024-tr",
  },
  {
    desde: "2026-10-01",
    monto: 1230,
    norma: "D.S. 015-2026-TR (primer tramo; el segundo tramo a S/ 1,300 requiere otro decreto en 2027)",
    fuente: "https://www.gob.pe/institucion/mtpe/normas-legales/8691054-015-2026-tr",
  },
];

/** Asignación familiar: 10 % de la RMV vigente (Ley 25129). */
export const ASIGNACION_FAMILIAR_TASA = 0.1;

/* ------------------------------------------------------------------ */
/* Unidad Impositiva Tributaria (UIT)                                  */
/* ------------------------------------------------------------------ */

export const UIT_POR_ANIO: Record<number, { monto: number; norma: string; fuente: string }> = {
  2026: {
    monto: 5500,
    norma: "D.S. 301-2025-EF",
    fuente:
      "https://www.gob.pe/institucion/mef/noticias/1314665-mef-establece-en-s-5500-el-valor-de-la-uit-para-el-ano-2026",
  },
};

/* ------------------------------------------------------------------ */
/* Pensiones                                                           */
/* ------------------------------------------------------------------ */

/** ONP (Sistema Nacional de Pensiones): 13 % de la remuneración. */
export const ONP_TASA = 0.13;
export const ONP_FUENTE = "https://orientacion.sunat.gob.pe/08-tasa-y-calculo-del-aporte-al-snp-onp";

export type NombreAfp = "habitat" | "integra" | "prima" | "profuturo";

/**
 * Sistema Privado de Pensiones (AFP). Tabla de la SBS, mes de devengue noviembre 2026.
 * Fuente: https://www.sbs.gob.pe/app/spp/empleadores/comisiones_spp/paginas/comision_prima.aspx
 * Verificado a mano en la página de la SBS el 30/11/2026 (devengue 2026-11). La página bloquea
 * lecturas automáticas: al actualizar, revisa la tabla en el navegador.
 * Nota de la SBS: desde febrero de 2023 el componente de flujo de la comisión mixta es 0 %.
 */
export const AFP = {
  devengue: "2026-11",
  /** Aporte obligatorio al fondo. */
  aporteObligatorio: 0.1,
  /** Prima de seguro (invalidez, sobrevivencia y sepelio). Se cobra hasta la remuneración máxima asegurable. */
  primaSeguro: 0.0137,
  remuneracionMaximaAsegurable: 12732.7,
  /** Comisión sobre la remuneración (solo para quienes eligieron "comisión por flujo"). */
  comisionFlujo: {
    habitat: 0.0147,
    integra: 0.0155,
    prima: 0.016,
    profuturo: 0.0169,
  } satisfies Record<NombreAfp, number>,
  /** Comisión anual sobre el saldo del fondo: NO se descuenta del sueldo (se cobra del fondo). */
  comisionSaldoAnual: {
    habitat: 0.0125,
    integra: 0.0078,
    prima: 0.0125,
    profuturo: 0.0068,
  } satisfies Record<NombreAfp, number>,
  nombres: {
    habitat: "AFP Habitat",
    integra: "AFP Integra",
    prima: "Prima AFP",
    profuturo: "Profuturo AFP",
  } satisfies Record<NombreAfp, string>,
  fuente: "https://www.sbs.gob.pe/app/spp/empleadores/comisiones_spp/paginas/comision_prima.aspx",
};

/* ------------------------------------------------------------------ */
/* Gratificaciones                                                     */
/* ------------------------------------------------------------------ */

/** Bonificación extraordinaria (Ley 30334): lo que el empleador aportaría a EsSalud o a la EPS. */
export const BONIFICACION_EXTRAORDINARIA = {
  essalud: 0.09,
  eps: 0.0675,
};

/** Día del mes hasta el que se pagan la gratificación (julio y diciembre) y la CTS (mayo y noviembre). */
export const DIA_LIMITE_PAGO = 15;

/* ------------------------------------------------------------------ */
/* Renta de quinta categoría                                           */
/* ------------------------------------------------------------------ */

/** Deducción fija anual: 7 UIT (art. 46 de la Ley del Impuesto a la Renta). */
export const RENTA_DEDUCCION_UIT = 7;

/** Escala progresiva acumulativa (art. 53 de la Ley del Impuesto a la Renta). */
export const RENTA_TRAMOS: { hastaUit: number; tasa: number }[] = [
  { hastaUit: 5, tasa: 0.08 },
  { hastaUit: 20, tasa: 0.14 },
  { hastaUit: 35, tasa: 0.17 },
  { hastaUit: 45, tasa: 0.2 },
  { hastaUit: Infinity, tasa: 0.3 },
];

/* ------------------------------------------------------------------ */
/* Jornada y horas extras                                              */
/* ------------------------------------------------------------------ */

/** Sobretasas mínimas (art. 10 del TUO D.S. 007-2002-TR). */
export const HORAS_EXTRAS = {
  sobretasaPrimerasDos: 0.25,
  sobretasaSiguientes: 0.35,
  jornadaOrdinariaHoras: 8,
};

/* ------------------------------------------------------------------ */
/* Régimen laboral                                                     */
/* ------------------------------------------------------------------ */

/** Período de prueba general (art. 10 TUO D.Leg. 728): sin él superado no hay indemnización. */
export const PERIODO_PRUEBA_MESES = 3;

export type Regimen = "general" | "pequena" | "micro";

/** Lo que cambia según el régimen (TUO D.S. 013-2013-PRODUCE y Ley 32353, iguales en estos puntos). */
export const REGIMENES: Record<
  Regimen,
  {
    nombre: string;
    /** Fracción de una remuneración que se paga como gratificación (0 = no tiene). */
    factorGratificacion: number;
    /** Fracción de la CTS del régimen general (0 = no tiene; 0.5 = 15 remuneraciones diarias por año). */
    factorCts: number;
    /** Tope de CTS en remuneraciones diarias (null = sin tope). */
    topeCtsDiarias: number | null;
    diasVacacionesPorAnio: number;
  }
> = {
  general: {
    nombre: "Régimen general",
    factorGratificacion: 1,
    factorCts: 1,
    topeCtsDiarias: null,
    diasVacacionesPorAnio: 30,
  },
  pequena: {
    nombre: "Pequeña empresa (REMYPE)",
    factorGratificacion: 0.5,
    factorCts: 0.5,
    topeCtsDiarias: 90,
    diasVacacionesPorAnio: 15,
  },
  micro: {
    nombre: "Microempresa (REMYPE)",
    factorGratificacion: 0,
    factorCts: 0,
    topeCtsDiarias: null,
    diasVacacionesPorAnio: 15,
  },
};

/** Indemnización por despido arbitrario en MYPE: remuneraciones diarias por año y tope. */
export const INDEMNIZACION_MYPE: Record<"micro" | "pequena", { diariasPorAnio: number; topeDiarias: number }> = {
  micro: { diariasPorAnio: 10, topeDiarias: 90 },
  pequena: { diariasPorAnio: 20, topeDiarias: 120 },
};

/* ------------------------------------------------------------------ */
/* Funciones de consulta                                               */
/* ------------------------------------------------------------------ */

/** RMV vigente en una fecha (AAAA-MM-DD). */
export function rmvVigente(fecha: string): ValorRmv {
  let vigente = RMV_HISTORIAL[0];
  for (const valor of RMV_HISTORIAL) {
    if (valor.desde <= fecha) vigente = valor;
  }
  return vigente;
}

/** Asignación familiar vigente en una fecha. */
export function asignacionFamiliarVigente(fecha: string): number {
  return Math.round(rmvVigente(fecha).monto * ASIGNACION_FAMILIAR_TASA * 100) / 100;
}

/** UIT del año. Si el año aún no está cargado, usa la última conocida (y lo indica). */
export function uitDelAnio(anio: number): { monto: number; anio: number; norma: string; exacta: boolean } {
  const exacta = UIT_POR_ANIO[anio];
  if (exacta) return { monto: exacta.monto, anio, norma: exacta.norma, exacta: true };
  const anios = Object.keys(UIT_POR_ANIO)
    .map(Number)
    .sort((a, b) => a - b);
  const ultimo = anios[anios.length - 1];
  return { monto: UIT_POR_ANIO[ultimo].monto, anio: ultimo, norma: UIT_POR_ANIO[ultimo].norma, exacta: false };
}
