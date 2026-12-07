import { HORAS_EXTRAS } from "../parametros";
import { describirRemuneracion, porcentaje, redondear, soles, totalRemuneracion, type Norma, type Paso, type Remuneracion } from "./dinero";
import { NORMAS } from "./normas";

export interface EntradaHorasExtras {
  remuneracion: Remuneracion;
  /** Horas de la jornada diaria ordinaria (normalmente 8). */
  horasJornada?: number;
  /** Horas extras trabajadas en un día. */
  horasPorDia: number;
  /** Cantidad de días con esa cantidad de horas extras. */
  dias: number;
}

export interface ResultadoHorasExtras {
  valorHora: number;
  valorHoraExtra25: number;
  valorHoraExtra35: number;
  horasAl25: number;
  horasAl35: number;
  /** Pago de las horas con 25 % y con 35 % (redondeados al céntimo). */
  monto25: number;
  monto35: number;
  monto: number;
  pasos: Paso[];
  notas: string[];
  normas: Norma[];
}

/**
 * Horas extras: valor hora = remuneración mensual ÷ 30 ÷ horas de la jornada.
 * Las 2 primeras horas extras de cada día se pagan con al menos 25 % más; las siguientes con 35 % más.
 * El valor de cada hora extra se redondea al céntimo antes de multiplicar, para que los pasos se puedan
 * comprobar a mano (la guía del MTPE también redondea los valores intermedios).
 */
export function calcularHorasExtras(e: EntradaHorasExtras): ResultadoHorasExtras {
  const jornada = e.horasJornada && e.horasJornada > 0 ? e.horasJornada : HORAS_EXTRAS.jornadaOrdinariaHoras;
  const remuneracion = totalRemuneracion(e.remuneracion);
  const valorHora = remuneracion / 30 / jornada;
  const valorHoraExtra25 = redondear(valorHora * (1 + HORAS_EXTRAS.sobretasaPrimerasDos));
  const valorHoraExtra35 = redondear(valorHora * (1 + HORAS_EXTRAS.sobretasaSiguientes));
  const horasDia = Math.max(0, e.horasPorDia);
  const dias = Math.max(0, Math.floor(e.dias));
  const horasAl25 = Math.min(2, horasDia) * dias;
  const horasAl35 = Math.max(0, horasDia - 2) * dias;
  const monto = horasAl25 * valorHoraExtra25 + horasAl35 * valorHoraExtra35;

  const pasos: Paso[] = [
    `Remuneración mensual: ${describirRemuneracion(e.remuneracion)}.`,
    `Valor hora: ${soles(remuneracion)} ÷ 30 días ÷ ${jornada} horas = ${soles(valorHora)}.`,
    `Hora extra con ${porcentaje(HORAS_EXTRAS.sobretasaPrimerasDos)} (primeras 2 horas del día): ${soles(valorHora)} × 1.25 = ${soles(valorHoraExtra25)}.`,
    `Hora extra con ${porcentaje(HORAS_EXTRAS.sobretasaSiguientes)} (desde la 3.ª hora del día): ${soles(valorHora)} × 1.35 = ${soles(valorHoraExtra35)}.`,
  ];
  if (horasAl25 > 0) {
    pasos.push(`${redondear(horasAl25)} horas × ${soles(valorHoraExtra25)} = ${soles(horasAl25 * valorHoraExtra25)}.`);
  }
  if (horasAl35 > 0) {
    pasos.push(`${redondear(horasAl35)} horas × ${soles(valorHoraExtra35)} = ${soles(horasAl35 * valorHoraExtra35)}.`);
  }
  pasos.push(`Total por horas extras: ${soles(monto)}.`);

  return {
    valorHora: redondear(valorHora),
    valorHoraExtra25: redondear(valorHoraExtra25),
    valorHoraExtra35: redondear(valorHoraExtra35),
    horasAl25,
    horasAl35,
    monto25: redondear(horasAl25 * valorHoraExtra25),
    monto35: redondear(horasAl35 * valorHoraExtra35),
    monto: redondear(monto),
    pasos,
    notas: [
      "Los porcentajes son mínimos: tu empresa puede pagarte más si así lo acordaron (art. 10 del D.S. 007-2002-TR).",
      "Las horas extras son voluntarias y el empleador debe registrarlas (arts. 9 y 10-A). Son parte de tu remuneración: tienen descuento de AFP u ONP y cuentan para la renta de 5ta.",
      "Si las horas extras son antes o después de una jornada nocturna (entre las 10 p. m. y las 6 a. m.), se calculan con la remuneración de la jornada nocturna (arts. 8 y 10).",
    ],
    normas: [NORMAS.horasExtras],
  };
}
