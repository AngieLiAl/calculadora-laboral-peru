/** Redondea a céntimos (2 decimales) evitando errores típicos como 1.005 → 1.00. */
export function redondear(monto: number): number {
  return Math.round((monto + Math.sign(monto) * Number.EPSILON) * 100) / 100;
}

/** Espacio que no se corta: evita que "S/" quede en una línea y el número en otra. */
const ESPACIO_FIJO = " ";

/** Formato peruano: S/ 1,234.56 */
export function soles(monto: number): string {
  const r = redondear(monto);
  const signo = r < 0 ? "-" : "";
  const [entero, decimales] = Math.abs(r).toFixed(2).split(".");
  const conComas = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${signo}S/${ESPACIO_FIJO}${conComas}.${decimales}`;
}

/** 0.0675 → "6.75 %" */
export function porcentaje(tasa: number): string {
  const valor = Math.round(tasa * 10000) / 100;
  return `${valor}${ESPACIO_FIJO}%`;
}

/** Remuneración mensual que se usa como base de los cálculos. */
export interface Remuneracion {
  sueldo: number;
  asignacionFamiliar: number;
  /** Otros ingresos fijos y regulares (bonos mensuales, comisiones promedio, etc.). */
  otros?: number;
}

export function totalRemuneracion(r: Remuneracion): number {
  return r.sueldo + r.asignacionFamiliar + (r.otros ?? 0);
}

export function describirRemuneracion(r: Remuneracion): string {
  const partes = [`${soles(r.sueldo)} de sueldo`];
  if (r.asignacionFamiliar > 0) partes.push(`${soles(r.asignacionFamiliar)} de asignación familiar`);
  if (r.otros && r.otros > 0) partes.push(`${soles(r.otros)} de otros ingresos fijos`);
  if (partes.length === 1) return soles(r.sueldo);
  return `${partes.join(" + ")} = ${soles(totalRemuneracion(r))}`;
}

/** Un paso de la explicación "así se calculó". */
export type Paso = string;

/** Referencia legal de un resultado. */
export interface Norma {
  nombre: string;
  url?: string;
}
