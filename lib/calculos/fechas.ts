/**
 * Utilidades de fechas. Todas las fechas son textos "AAAA-MM-DD" (sin hora ni zona horaria),
 * para que el resultado sea el mismo en cualquier celular o computadora.
 */

export type Fecha = string;

const MS_DIA = 86_400_000;

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "setiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

export function nombreMes(mes: number): string {
  return MESES[mes - 1];
}

export function esFechaValida(f: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) return false;
  const { anio, mes, dia } = partes(f);
  return mes >= 1 && mes <= 12 && dia >= 1 && dia <= diasDelMes(anio, mes);
}

export function partes(f: Fecha): { anio: number; mes: number; dia: number } {
  const [anio, mes, dia] = f.split("-").map(Number);
  return { anio, mes, dia };
}

export function crear(anio: number, mes: number, dia: number): Fecha {
  return `${String(anio).padStart(4, "0")}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

export function diasDelMes(anio: number, mes: number): number {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}

/** Número de día (días desde 1970-01-01), para comparar y sumar. */
function aNumero(f: Fecha): number {
  const { anio, mes, dia } = partes(f);
  return Date.UTC(anio, mes - 1, dia) / MS_DIA;
}

function deNumero(n: number): Fecha {
  const d = new Date(n * MS_DIA);
  return crear(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export function sumarDias(f: Fecha, dias: number): Fecha {
  return deNumero(aNumero(f) + dias);
}

/** Suma años conservando el día; el 29 de febrero pasa al 28 si el año no es bisiesto. */
export function sumarAnios(f: Fecha, anios: number): Fecha {
  const { anio, mes, dia } = partes(f);
  const nuevoAnio = anio + anios;
  return crear(nuevoAnio, mes, Math.min(dia, diasDelMes(nuevoAnio, mes)));
}

/** Días entre dos fechas contando ambas (del 1 al 31 de enero = 31 días). */
export function diasInclusive(desde: Fecha, hasta: Fecha): number {
  return aNumero(hasta) - aNumero(desde) + 1;
}

export function menor(a: Fecha, b: Fecha): Fecha {
  return a <= b ? a : b;
}

export function mayor(a: Fecha, b: Fecha): Fecha {
  return a >= b ? a : b;
}

export interface Tiempo {
  anios: number;
  meses: number;
  dias: number;
}

/**
 * Tiempo de servicios entre `desde` (primer día) y `hasta` (último día trabajado), ambos incluidos.
 * Se cuenta como en un calendario: del 1 de mayo al 31 de octubre = 6 meses y 0 días;
 * del 15 de marzo de 2020 al 20 de noviembre de 2026 = 6 años, 8 meses y 6 días.
 */
export function tiempoEntre(desde: Fecha, hasta: Fecha): Tiempo {
  if (hasta < desde) return { anios: 0, meses: 0, dias: 0 };
  const inicio = partes(desde);
  const fin = partes(sumarDias(hasta, 1));
  let anios = fin.anio - inicio.anio;
  let meses = fin.mes - inicio.mes;
  let dias = fin.dia - inicio.dia;
  if (dias < 0) {
    meses -= 1;
    const mesAnterior = fin.mes === 1 ? 12 : fin.mes - 1;
    const anioMesAnterior = fin.mes === 1 ? fin.anio - 1 : fin.anio;
    dias += diasDelMes(anioMesAnterior, mesAnterior);
  }
  if (meses < 0) {
    anios -= 1;
    meses += 12;
  }
  return { anios, meses, dias };
}

/** Convierte años/meses/días a "días de 30" (1 mes = 30 días, 1 año = 360 días). */
export function aDias30(t: Tiempo): number {
  return t.anios * 360 + t.meses * 30 + t.dias;
}

/** Inverso de `aDias30`. */
export function deDias30(total: number): Tiempo {
  const positivo = Math.max(0, total);
  const anios = Math.floor(positivo / 360);
  const meses = Math.floor((positivo - anios * 360) / 30);
  const dias = positivo - anios * 360 - meses * 30;
  return { anios, meses, dias };
}

/**
 * Meses calendario completos dentro de [periodoInicio, periodoFin] en los que hubo vínculo laboral
 * todo el mes (regla de la gratificación: Ley 27735 y D.S. 005-2002-TR).
 */
export function mesesCalendarioCompletos(
  ingreso: Fecha,
  cese: Fecha | null | undefined,
  periodoInicio: Fecha,
  periodoFin: Fecha,
): number {
  let total = 0;
  let { anio, mes } = partes(periodoInicio);
  for (;;) {
    const primerDia = crear(anio, mes, 1);
    const ultimoDia = crear(anio, mes, diasDelMes(anio, mes));
    if (primerDia > periodoFin) break;
    if (ingreso <= primerDia && (!cese || cese >= ultimoDia)) total += 1;
    mes += 1;
    if (mes > 12) {
      mes = 1;
      anio += 1;
    }
  }
  return total;
}

export function formatearFecha(f: Fecha): string {
  const { anio, mes, dia } = partes(f);
  return `${dia} de ${nombreMes(mes)} de ${anio}`;
}

export function describirTiempo(t: Tiempo): string {
  const trozos: string[] = [];
  if (t.anios) trozos.push(`${t.anios} ${t.anios === 1 ? "año" : "años"}`);
  if (t.meses) trozos.push(`${t.meses} ${t.meses === 1 ? "mes" : "meses"}`);
  if (t.dias || trozos.length === 0) trozos.push(`${t.dias} ${t.dias === 1 ? "día" : "días"}`);
  if (trozos.length === 1) return trozos[0];
  return `${trozos.slice(0, -1).join(", ")} y ${trozos[trozos.length - 1]}`;
}
