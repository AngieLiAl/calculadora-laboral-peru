import { BONIFICACION_EXTRAORDINARIA, DIA_LIMITE_PAGO, REGIMENES, type Regimen } from "../parametros";
import {
  describirRemuneracion,
  porcentaje,
  redondear,
  soles,
  totalRemuneracion,
  type Norma,
  type Paso,
  type Remuneracion,
} from "./dinero";
import { crear, formatearFecha, mesesCalendarioCompletos, menor, partes, sumarDias, type Fecha } from "./fechas";
import { NORMAS } from "./normas";

export type TipoGratificacion = "julio" | "diciembre";
export type Seguro = "essalud" | "eps";

export interface EntradaGratificacion {
  tipo: TipoGratificacion;
  anio: number;
  ingreso: Fecha;
  /** Último día trabajado. Vacío si sigue trabajando. */
  cese?: Fecha | null;
  remuneracion: Remuneracion;
  regimen: Regimen;
  seguro: Seguro;
  /** Faltas injustificadas dentro del semestre. */
  faltas?: number;
}

export interface ResultadoGratificacion {
  tipo: TipoGratificacion;
  anio: number;
  titulo: string;
  aplica: boolean;
  trunca: boolean;
  semestreInicio: Fecha;
  semestreFin: Fecha;
  fechaPago: Fecha;
  meses: number;
  faltas: number;
  remuneracionComputable: number;
  gratificacion: number;
  tasaBonificacion: number;
  bonificacion: number;
  total: number;
  pasos: Paso[];
  notas: string[];
  normas: Norma[];
}

export function semestreDeGratificacion(tipo: TipoGratificacion, anio: number) {
  return tipo === "julio"
    ? { inicio: crear(anio, 1, 1), fin: crear(anio, 6, 30), pago: crear(anio, 7, DIA_LIMITE_PAGO) }
    : { inicio: crear(anio, 7, 1), fin: crear(anio, 12, 31), pago: crear(anio, 12, DIA_LIMITE_PAGO) };
}

/**
 * Fecha cuya remuneración (y asignación familiar) se usa para la gratificación:
 * - la vigente al 30 de junio / 30 de noviembre;
 * - si es trunca, la vigente al mes inmediato anterior al cese (guía de gratificaciones del MTPE, punto III).
 */
export function fechaRemuneracionGratificacion(tipo: TipoGratificacion, anio: number, cese?: Fecha | null): Fecha {
  const semestre = semestreDeGratificacion(tipo, anio);
  const normal = tipo === "julio" ? crear(anio, 6, 30) : crear(anio, 11, 30);
  if (!cese || cese >= semestre.fin) return normal;
  const { anio: a, mes } = partes(cese);
  return menor(sumarDias(crear(a, mes, 1), -1), normal);
}

/**
 * Gratificación de julio (Fiestas Patrias) o diciembre (Navidad) + bonificación extraordinaria.
 * - Un sexto de la remuneración computable por cada mes calendario completo del semestre.
 * - Cada falta injustificada resta 1/30 de ese sexto.
 * - Pequeña empresa: media remuneración. Microempresa: no corresponde.
 * - Bonificación: 9 % (EsSalud) o 6.75 % (EPS) de la gratificación.
 */
export function calcularGratificacion(e: EntradaGratificacion): ResultadoGratificacion {
  const semestre = semestreDeGratificacion(e.tipo, e.anio);
  const titulo = `Gratificación de ${e.tipo} ${e.anio}`;
  const regimen = REGIMENES[e.regimen];
  const rc = totalRemuneracion(e.remuneracion);
  const faltas = Math.max(0, Math.floor(e.faltas ?? 0));
  const trunca = Boolean(e.cese && e.cese < semestre.fin);
  const normas: Norma[] = [NORMAS.gratificacion, NORMAS.bonificacion];
  const pasos: Paso[] = [];
  const notas: string[] = [];

  const base = {
    tipo: e.tipo,
    anio: e.anio,
    titulo,
    trunca,
    semestreInicio: semestre.inicio,
    semestreFin: semestre.fin,
    fechaPago: semestre.pago,
    remuneracionComputable: rc,
    faltas,
    normas,
  };

  if (regimen.factorGratificacion === 0) {
    normas.push(NORMAS.mype);
    return {
      ...base,
      aplica: false,
      meses: 0,
      gratificacion: 0,
      tasaBonificacion: 0,
      bonificacion: 0,
      total: 0,
      pasos: ["En la microempresa inscrita en el REMYPE no corresponde gratificación."],
      notas: [
        "Si te contrataron antes de que la empresa se inscribiera en el REMYPE, conservas los beneficios del régimen general.",
      ],
    };
  }

  const meses = mesesCalendarioCompletos(e.ingreso, e.cese, semestre.inicio, semestre.fin);
  pasos.push(
    `Semestre: ${formatearFecha(semestre.inicio)} al ${formatearFecha(semestre.fin)}. ` +
      `Meses calendario completos trabajados: ${meses} de 6.`,
  );

  if (meses === 0) {
    pasos.push("No hay ningún mes calendario completo trabajado en el semestre, por eso no corresponde gratificación.");
    return {
      ...base,
      aplica: true,
      meses,
      gratificacion: 0,
      tasaBonificacion: 0,
      bonificacion: 0,
      total: 0,
      pasos,
      notas: ["Solo cuentan los meses trabajados de principio a fin (por ejemplo, si entraste el 2 de marzo, marzo no cuenta)."],
    };
  }

  pasos.push(`Remuneración computable: ${describirRemuneracion(e.remuneracion)}.`);

  const factor = regimen.factorGratificacion;
  const sexto = (rc * factor) / 6;
  if (factor < 1) {
    normas.push(NORMAS.mype);
    pasos.push(
      `Pequeña empresa: la gratificación es media remuneración, así que la base es ${soles(rc)} × 50 % = ${soles(rc * factor)}.`,
    );
  }
  const bruto = sexto * meses;
  pasos.push(
    meses === 6
      ? `Semestre completo: corresponde ${soles(rc * factor)}.`
      : `Un sexto por cada mes completo: ${soles(rc * factor)} ÷ 6 × ${meses} = ${soles(bruto)}.`,
  );

  let gratificacion = bruto;
  if (faltas > 0) {
    const descuento = Math.min(bruto, (sexto / 30) * faltas);
    gratificacion = bruto - descuento;
    pasos.push(
      `Descuento por ${faltas} ${faltas === 1 ? "falta injustificada" : "faltas injustificadas"}: ` +
        `${soles(sexto)} ÷ 30 × ${faltas} = ${soles(descuento)}. Gratificación: ${soles(gratificacion)}.`,
    );
  }
  gratificacion = redondear(gratificacion);

  const tasaBonificacion = BONIFICACION_EXTRAORDINARIA[e.seguro];
  const bonificacion = redondear(gratificacion * tasaBonificacion);
  pasos.push(
    `Bonificación extraordinaria (${e.seguro === "essalud" ? "EsSalud" : "EPS"}): ` +
      `${soles(gratificacion)} × ${porcentaje(tasaBonificacion)} = ${soles(bonificacion)}.`,
  );
  const total = redondear(gratificacion + bonificacion);
  pasos.push(`Total: ${soles(gratificacion)} + ${soles(bonificacion)} = ${soles(total)}.`);

  if (trunca) {
    notas.push(
      "Es una gratificación trunca (por cese): se calcula con la remuneración del mes anterior al cese y se paga con la liquidación, dentro de las 48 horas del cese.",
    );
  } else {
    notas.push(`Se paga hasta el ${formatearFecha(semestre.pago)}.`);
  }
  notas.push(
    "La gratificación y la bonificación no tienen descuento de AFP ni ONP, pero sí pueden tener retención de renta de 5ta categoría.",
  );

  return {
    ...base,
    aplica: true,
    meses,
    gratificacion,
    tasaBonificacion,
    bonificacion,
    total,
    pasos,
    notas,
  };
}
