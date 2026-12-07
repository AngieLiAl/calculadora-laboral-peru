import { INDEMNIZACION_MYPE, PERIODO_PRUEBA_MESES, type Regimen } from "../parametros";
import { describirRemuneracion, redondear, soles, totalRemuneracion, type Norma, type Paso, type Remuneracion } from "./dinero";
import { describirTiempo, formatearFecha, sumarDias, tiempoEntre, type Fecha } from "./fechas";
import { NORMAS } from "./normas";

export type TipoContrato = "indeterminado" | "plazo_fijo";

export interface EntradaIndemnizacion {
  ingreso: Fecha;
  /** Último día trabajado (fecha del despido). */
  cese: Fecha;
  remuneracion: Remuneracion;
  regimen: Regimen;
  tipoContrato: TipoContrato;
  /** Fecha en que vencía el contrato (solo plazo fijo). */
  finContrato?: Fecha | null;
}

export interface ResultadoIndemnizacion {
  titulo: string;
  aplica: boolean;
  remuneracionOrdinaria: number;
  monto: number;
  topeAplicado: boolean;
  pasos: Paso[];
  notas: string[];
  normas: Norma[];
}

/**
 * Indemnización por despido arbitrario.
 * - Régimen general, plazo indeterminado: 1.5 remuneraciones por año (fracciones en dozavos y treintavos), tope 12.
 * - Régimen general, plazo fijo: 1.5 remuneraciones por cada mes que faltaba del contrato, tope 12 (art. 76).
 * - Microempresa: 10 remuneraciones diarias por año, tope 90. Pequeña empresa: 20 por año, tope 120 (fracciones en dozavos).
 * - No corresponde si el despido ocurre dentro del período de prueba (3 meses).
 */
export function calcularIndemnizacion(e: EntradaIndemnizacion): ResultadoIndemnizacion {
  const ro = totalRemuneracion(e.remuneracion);
  const normas: Norma[] = [NORMAS.indemnizacion];
  const pasos: Paso[] = [];
  const notas: string[] = [
    "La indemnización por despido arbitrario no tiene descuentos de AFP, ONP ni impuesto a la renta.",
  ];
  const servicio = tiempoEntre(e.ingreso, e.cese);
  const titulo = "Indemnización por despido arbitrario";

  pasos.push(`Tiempo de servicios: ${describirTiempo(servicio)} (del ${formatearFecha(e.ingreso)} al ${formatearFecha(e.cese)}).`);

  const mesesServicio = servicio.anios * 12 + servicio.meses;
  if (mesesServicio < PERIODO_PRUEBA_MESES) {
    pasos.push(
      `El despido ocurrió dentro del período de prueba (${PERIODO_PRUEBA_MESES} meses), por eso no corresponde indemnización.`,
    );
    return { titulo, aplica: false, remuneracionOrdinaria: ro, monto: 0, topeAplicado: false, pasos, notas, normas };
  }

  pasos.push(`Remuneración mensual ordinaria: ${describirRemuneracion(e.remuneracion)}.`);

  let monto = 0;
  let topeAplicado = false;

  if (e.regimen === "general") {
    const tope = ro * 12;
    if (e.tipoContrato === "plazo_fijo") {
      if (!e.finContrato || e.finContrato <= e.cese) {
        pasos.push("Para un contrato a plazo fijo se necesita la fecha de fin del contrato (posterior al despido).");
        return { titulo, aplica: false, remuneracionOrdinaria: ro, monto: 0, topeAplicado: false, pasos, notas, normas };
      }
      const faltante = tiempoEntre(sumarDias(e.cese, 1), e.finContrato);
      const mesesFaltantes = faltante.anios * 12 + faltante.meses + faltante.dias / 30;
      monto = ro * 1.5 * mesesFaltantes;
      pasos.push(
        `Contrato a plazo fijo: faltaban ${describirTiempo(faltante)} para que venciera (hasta el ${formatearFecha(e.finContrato)}).`,
      );
      pasos.push(
        `1.5 remuneraciones por cada mes que faltaba: ${soles(ro)} × 1.5 × ${redondear(mesesFaltantes)} meses = ${soles(monto)}.`,
      );
    } else {
      const porAnios = ro * 1.5 * servicio.anios;
      const porMeses = ((ro * 1.5) / 12) * servicio.meses;
      const porDias = ((ro * 1.5) / 360) * servicio.dias;
      monto = porAnios + porMeses + porDias;
      pasos.push(`Una remuneración y media por año: ${soles(ro)} × 1.5 = ${soles(ro * 1.5)}.`);
      const trozos: string[] = [];
      if (servicio.anios > 0) trozos.push(`Años: ${soles(ro * 1.5)} × ${servicio.anios} = ${soles(porAnios)}.`);
      if (servicio.meses > 0) trozos.push(`Meses: ${soles(ro * 1.5)} ÷ 12 × ${servicio.meses} = ${soles(porMeses)}.`);
      if (servicio.dias > 0) trozos.push(`Días: ${soles(ro * 1.5)} ÷ 360 × ${servicio.dias} = ${soles(porDias)}.`);
      pasos.push(`${trozos.join(" ")} Suma: ${soles(monto)}.`);
    }
    if (monto > tope) {
      monto = tope;
      topeAplicado = true;
      pasos.push(`Se aplica el tope de 12 remuneraciones: ${soles(tope)}.`);
    }
  } else {
    normas.push(NORMAS.mype);
    const reglas = INDEMNIZACION_MYPE[e.regimen];
    const diaria = ro / 30;
    const anios = servicio.anios + servicio.meses / 12;
    const tope = diaria * reglas.topeDiarias;
    monto = diaria * reglas.diariasPorAnio * anios;
    pasos.push(
      `${e.regimen === "micro" ? "Microempresa" : "Pequeña empresa"}: ${reglas.diariasPorAnio} remuneraciones diarias por año ` +
        `(fracciones solo por meses completos). Remuneración diaria: ${soles(ro)} ÷ 30 = ${soles(diaria)}.`,
    );
    pasos.push(
      `${soles(diaria)} × ${reglas.diariasPorAnio} × (${servicio.anios} + ${servicio.meses}/12 años) = ${soles(monto)}.`,
    );
    if (monto > tope) {
      monto = tope;
      topeAplicado = true;
      pasos.push(`Se aplica el tope de ${reglas.topeDiarias} remuneraciones diarias: ${soles(tope)}.`);
    }
    if (e.tipoContrato === "plazo_fijo") {
      notas.push(
        "La ley de la MYPE (art. 50 de la Ley 32353) no tiene una regla especial para contratos a plazo fijo: se usa la fórmula por años de servicio. Si tu caso es así, consulta con un abogado o con el Ministerio de Trabajo.",
      );
    }
  }

  monto = redondear(monto);
  pasos.push(`Indemnización: ${soles(monto)}.`);
  notas.push(
    "Solo corresponde si el despido fue sin causa o sin poder probarla. El plazo para reclamar judicialmente es corto " +
      "(30 días desde el despido, art. 36 del D.S. 003-97-TR): busca asesoría pronto.",
  );

  return { titulo, aplica: true, remuneracionOrdinaria: ro, monto, topeAplicado, pasos, notas, normas };
}
