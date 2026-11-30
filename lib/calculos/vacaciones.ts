import { REGIMENES, type Regimen } from "../parametros";
import { describirRemuneracion, redondear, soles, totalRemuneracion, type Norma, type Paso, type Remuneracion } from "./dinero";
import {
  aDias30,
  deDias30,
  describirTiempo,
  formatearFecha,
  sumarAnios,
  sumarDias,
  tiempoEntre,
  type Fecha,
} from "./fechas";
import { NORMAS } from "./normas";

export interface EntradaVacaciones {
  ingreso: Fecha;
  /** Fecha de corte: último día trabajado si hubo cese; si no, la fecha de hoy. */
  fechaCorte: Fecha;
  /** true si la relación laboral terminó en `fechaCorte`. */
  cesa: boolean;
  remuneracion: Remuneracion;
  regimen: Regimen;
  /** Total de días de vacaciones que ya gozaste desde que ingresaste. */
  diasGozados: number;
  /** Faltas injustificadas en el récord trunco (último año incompleto). */
  faltas?: number;
}

export interface PeriodoVacacional {
  numero: number;
  /** Fecha en que se completó el año de servicios (se gana el derecho). */
  adquirido: Fecha;
  /** Último día para gozarlas sin pagar indemnización (dentro del año siguiente). */
  limiteGoce: Fecha;
  dias: number;
  gozados: number;
  pendientes: number;
  vencido: boolean;
}

export interface ResultadoVacaciones {
  titulo: string;
  diasPorAnio: number;
  remuneracionVacacional: number;
  aniosCompletos: number;
  periodos: PeriodoVacacional[];
  diasGanados: number;
  diasGozados: number;
  /** Días ganados no gozados cuyo plazo aún no vence. */
  diasPendientes: number;
  /** Días ganados no gozados cuyo plazo ya venció (generan indemnización). */
  diasVencidos: number;
  /** Días gozados por adelantado (más de los ganados). */
  diasAdelantados: number;
  truncas: {
    aplica: boolean;
    tiempo: { meses: number; dias: number };
    dias: number;
    monto: number;
  };
  /** Pago por días ganados y no gozados (solo al cese). */
  montoNoGozadas: number;
  /** Indemnización vacacional por días vencidos (no paga aportes ni impuestos). */
  indemnizacionVacacional: number;
  /** Parte remunerativa (afecta a AFP/ONP y renta de 5ta). */
  montoAfecto: number;
  total: number;
  pasos: Paso[];
  notas: string[];
  normas: Norma[];
}

/**
 * Vacaciones: récord de 30 días por año (15 en MYPE).
 * - Truncas (al cese): dozavos y treintavos de la remuneración vacacional por el año incompleto.
 * - No gozadas: se pagan al cese.
 * - Vencidas (no gozadas dentro del año siguiente): además, una indemnización equivalente (art. 23 D. Leg. 713).
 * La remuneración vacacional es la computable para CTS SIN el sexto de gratificación (art. 16 D.S. 012-92-TR).
 */
export function calcularVacaciones(e: EntradaVacaciones): ResultadoVacaciones {
  const regimen = REGIMENES[e.regimen];
  const diasPorAnio = regimen.diasVacacionesPorAnio;
  const rv = totalRemuneracion(e.remuneracion);
  const valorDia = rv / 30;
  const normas: Norma[] = [NORMAS.vacaciones];
  if (e.regimen !== "general") normas.push(NORMAS.mype);
  const pasos: Paso[] = [];
  const notas: string[] = [];

  const servicio = tiempoEntre(e.ingreso, e.fechaCorte);
  const aniosCompletos = servicio.anios;

  pasos.push(
    `Tiempo de servicios al ${formatearFecha(e.fechaCorte)}: ${describirTiempo(servicio)}. ` +
      `Te corresponden ${diasPorAnio} días por cada año completo${e.regimen === "general" ? "" : " (régimen MYPE)"}.`,
  );
  pasos.push(`Remuneración vacacional: ${describirRemuneracion(e.remuneracion)}. Valor de un día: ${soles(rv)} ÷ 30 = ${soles(valorDia)}.`);

  // Periodos ganados y reparto de los días gozados (los más antiguos primero).
  let gozadosPorRepartir = Math.max(0, Math.floor(e.diasGozados));
  const periodos: PeriodoVacacional[] = [];
  for (let i = 1; i <= aniosCompletos; i++) {
    const adquirido = sumarAnios(e.ingreso, i);
    const finSiguienteAnio = sumarAnios(e.ingreso, i + 1);
    const gozados = Math.min(diasPorAnio, gozadosPorRepartir);
    gozadosPorRepartir -= gozados;
    const pendientes = diasPorAnio - gozados;
    periodos.push({
      numero: i,
      adquirido,
      limiteGoce: sumarDias(finSiguienteAnio, -1),
      dias: diasPorAnio,
      gozados,
      pendientes,
      vencido: pendientes > 0 && e.fechaCorte >= finSiguienteAnio,
    });
  }
  const diasAdelantados = gozadosPorRepartir;
  const diasGanados = aniosCompletos * diasPorAnio;
  const diasVencidos = periodos.filter((p) => p.vencido).reduce((s, p) => s + p.pendientes, 0);
  const diasPendientes = periodos.filter((p) => !p.vencido).reduce((s, p) => s + p.pendientes, 0);

  if (aniosCompletos > 0) {
    pasos.push(
      `Días ganados por ${aniosCompletos} ${aniosCompletos === 1 ? "año completo" : "años completos"}: ${diasGanados}. ` +
        `Días gozados: ${Math.floor(e.diasGozados)}. ` +
        `Pendientes: ${diasPendientes + diasVencidos}` +
        (diasVencidos > 0 ? ` (de ellos, ${diasVencidos} ya vencieron)` : "") +
        ".",
    );
  } else {
    pasos.push("Aún no cumples un año completo, así que todavía no tienes días de vacaciones ganados.");
  }

  // Vacaciones truncas: solo al cese, por el año incompleto.
  const faltas = Math.max(0, Math.floor(e.faltas ?? 0));
  const truncas = { aplica: false, tiempo: { meses: 0, dias: 0 }, dias: 0, monto: 0 };
  if (e.cesa) {
    if (aDias30(servicio) < 30) {
      pasos.push("Vacaciones truncas: se necesita al menos un mes de servicios, y no se cumple.");
    } else {
      const tiempoTrunco = { anios: 0, meses: servicio.meses, dias: servicio.dias };
      const computable = deDias30(Math.max(0, aDias30(tiempoTrunco) - faltas));
      truncas.aplica = true;
      truncas.tiempo = { meses: computable.meses, dias: computable.dias };
      const diasTruncos = diasPorAnio * (computable.meses / 12 + computable.dias / 360);
      let diasAPagar = diasTruncos;
      const porMeses = (rv / 12) * computable.meses * (diasPorAnio / 30);
      const porDias = (rv / 360) * computable.dias * (diasPorAnio / 30);
      pasos.push(
        `Vacaciones truncas (récord desde el ${formatearFecha(sumarAnios(e.ingreso, aniosCompletos))}): ` +
          `${describirTiempo(tiempoTrunco)}` +
          (faltas > 0 ? `, menos ${faltas} ${faltas === 1 ? "falta" : "faltas"} = ${describirTiempo(computable)}` : "") +
          ".",
      );
      if (diasPorAnio === 30) {
        pasos.push(
          `${soles(rv)} ÷ 12 × ${computable.meses} = ${soles(porMeses)}` +
            (computable.dias > 0 ? `; ${soles(rv)} ÷ 360 × ${computable.dias} = ${soles(porDias)}` : "") +
            `. Total: ${soles(porMeses + porDias)}.`,
        );
      } else {
        pasos.push(
          `Equivale a ${redondear(diasTruncos)} días de vacaciones (15 por año): ${redondear(diasTruncos)} × ${soles(valorDia)} = ${soles(diasTruncos * valorDia)}.`,
        );
      }
      if (diasAdelantados > 0) {
        diasAPagar = Math.max(0, diasTruncos - diasAdelantados);
        pasos.push(
          `Gozaste ${diasAdelantados} ${diasAdelantados === 1 ? "día" : "días"} por adelantado; se descuentan de las truncas: quedan ${redondear(diasAPagar)} días.`,
        );
      }
      truncas.dias = redondear(diasAPagar);
      truncas.monto = redondear(diasAPagar * valorDia);
    }
  }

  const montoNoGozadas = e.cesa ? redondear((diasPendientes + diasVencidos) * valorDia) : 0;
  const indemnizacionVacacional = redondear(diasVencidos * valorDia);

  if (e.cesa && diasPendientes + diasVencidos > 0) {
    pasos.push(
      `Vacaciones ganadas y no gozadas: ${diasPendientes + diasVencidos} días × ${soles(valorDia)} = ${soles(montoNoGozadas)}.`,
    );
  }
  if (diasVencidos > 0) {
    pasos.push(
      `Indemnización vacacional por ${diasVencidos} días que no gozaste dentro del año siguiente: ` +
        `${diasVencidos} × ${soles(valorDia)} = ${soles(indemnizacionVacacional)}.`,
    );
    notas.push("La indemnización vacacional no tiene descuentos de AFP, ONP ni impuestos (art. 23 del D. Leg. 713).");
  }

  const montoAfecto = redondear(truncas.monto + montoNoGozadas);
  const total = redondear(montoAfecto + indemnizacionVacacional);
  if (total > 0) pasos.push(`Total por vacaciones: ${soles(total)}.`);

  if (!e.cesa && diasPendientes > 0) {
    notas.push(
      `Tienes ${diasPendientes} días por gozar. Si no los tomas dentro del año siguiente a cuando los ganaste, el empleador te debe una indemnización.`,
    );
  }
  notas.push(
    "Se asume que cumpliste el récord vacacional (por ejemplo, 260 días trabajados al año si trabajas 6 días por semana).",
  );

  return {
    titulo: e.cesa ? "Vacaciones (al cese)" : "Vacaciones",
    diasPorAnio,
    remuneracionVacacional: rv,
    aniosCompletos,
    periodos,
    diasGanados,
    diasGozados: Math.floor(e.diasGozados),
    diasPendientes,
    diasVencidos,
    diasAdelantados,
    truncas,
    montoNoGozadas,
    indemnizacionVacacional,
    montoAfecto,
    total,
    pasos,
    notas,
    normas,
  };
}
