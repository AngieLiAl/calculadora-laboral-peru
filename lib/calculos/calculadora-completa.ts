import { asignacionFamiliarVigente, DIA_LIMITE_PAGO, REGIMENES, type Regimen } from "../parametros";
import { redondear, soles, type Remuneracion } from "./dinero";
import { calcularCts, depositoQueContiene, type DepositoCts, type ResultadoCts } from "./cts";
import { calcularPension, type ResultadoPension, type SistemaPension } from "./descuentos";
import {
  aDias30,
  crear,
  esFechaValida,
  formatearFecha,
  mayor,
  partes,
  tiempoEntre,
  type Fecha,
  type Tiempo,
} from "./fechas";
import {
  calcularGratificacion,
  fechaRemuneracionGratificacion,
  type ResultadoGratificacion,
  type Seguro,
  type TipoGratificacion,
} from "./gratificacion";
import { calcularIndemnizacion, type ResultadoIndemnizacion, type TipoContrato } from "./indemnizacion";
import { calcularRentaQuinta, calcularRetencionAlCese } from "./renta-quinta";
import { calcularSueldoNeto, type ResultadoSueldoNeto } from "./sueldo-neto";
import { calcularVacaciones, type ResultadoVacaciones } from "./vacaciones";

export type MotivoCese = "renuncia" | "despido_arbitrario" | "despido_causa_justa" | "fin_contrato" | "mutuo_acuerdo";

export const MOTIVOS_CESE: Record<MotivoCese, string> = {
  renuncia: "Renuncia",
  despido_arbitrario: "Despido sin causa (arbitrario)",
  despido_causa_justa: "Despido por falta grave o causa justa",
  fin_contrato: "Fin del contrato a plazo fijo",
  mutuo_acuerdo: "Mutuo acuerdo",
};

export interface EntradaGeneral {
  sueldo: number;
  tieneAsignacionFamiliar: boolean;
  otrosIngresos?: number;
  ingreso: Fecha;
  /** Último día trabajado; vacío si sigue trabajando. */
  cese?: Fecha | null;
  motivoCese?: MotivoCese;
  tipoContrato?: TipoContrato;
  finContrato?: Fecha | null;
  regimen: Regimen;
  seguro: Seguro;
  sistema: SistemaPension;
  faltas?: number;
  diasVacacionesGozados?: number;
  /** Días trabajados del último mes que aún no te pagaron (se suman a la liquidación). */
  diasPendientesUltimoMes?: number;
  /** Respuesta a "¿Ya te pagaron la gratificación de julio/diciembre?" (ver `pagosPendientesAlCese`). */
  gratificacionPendientePagada?: boolean;
  /** Respuesta a "¿Ya te depositaron la CTS de mayo/noviembre?" (ver `pagosPendientesAlCese`). */
  ctsPendienteDepositada?: boolean;
  /** Fecha de hoy (se pasa desde afuera para que el cálculo sea reproducible). */
  hoy: Fecha;
}

export interface PagosPendientesAlCese {
  /** Gratificación ya ganada cuya fecha de pago cae cerca del cese. */
  gratificacion?: { tipo: TipoGratificacion; anio: number; pregunta: string };
  /** Depósito de CTS de un período ya cerrado cuyo plazo aún no vencía al cese. */
  cts?: { deposito: DepositoCts; anio: number; pregunta: string };
}

/**
 * Pagos que pueden estar pendientes según la fecha de cese (el formulario pregunta por ellos):
 * - Cese del 1 al 14 de julio: la gratificación de julio ya se ganó (semestre enero–junio completo) pero aún no vencía su pago.
 * - Cese del 15 al 31 de diciembre: la gratificación de diciembre ya se ganó completa (trabajaba en la fecha de pago).
 * - Cese del 1 al 14 de mayo o de noviembre: la CTS del período que acaba de cerrar quizá aún no se depositó.
 */
export function pagosPendientesAlCese(cese: Fecha): PagosPendientesAlCese {
  if (!esFechaValida(cese)) return {};
  const { anio, mes, dia } = partes(cese);
  const r: PagosPendientesAlCese = {};
  if (mes === 7 && dia < DIA_LIMITE_PAGO) {
    r.gratificacion = { tipo: "julio", anio, pregunta: `¿Ya te pagaron la gratificación de julio ${anio}?` };
  }
  if (mes === 12 && dia >= DIA_LIMITE_PAGO) {
    r.gratificacion = { tipo: "diciembre", anio, pregunta: `¿Ya te pagaron la gratificación de diciembre ${anio}?` };
  }
  if ((mes === 5 || mes === 11) && dia < DIA_LIMITE_PAGO) {
    const deposito: DepositoCts = mes === 5 ? "mayo" : "noviembre";
    r.cts = { deposito, anio, pregunta: `¿Ya te depositaron la CTS de ${deposito} ${anio}?` };
  }
  return r;
}

export interface ConceptoLiquidacion {
  concepto: string;
  monto: number;
  /** Paga aporte de AFP/ONP. */
  afectoPension: boolean;
  /** Cuenta para la renta de 5ta. */
  afectoRenta: boolean;
}

export interface ResultadoLiquidacion {
  conceptos: ConceptoLiquidacion[];
  bruto: number;
  pension: ResultadoPension;
  retencionRenta: number;
  neto: number;
  pasos: string[];
  notas: string[];
}

export interface FilaResumen {
  concepto: string;
  monto: number;
  detalle?: string;
}

export interface ResultadoGeneral {
  valido: boolean;
  errores: string[];
  modo: "trabajando" | "cese";
  referencia: Fecha;
  remuneracion: Remuneracion;
  tiempoServicios: Tiempo;
  gratificaciones: (ResultadoGratificacion & { yaPagada?: boolean; enCurso?: boolean; ganadaAntesDelCese?: boolean })[];
  cts: (ResultadoCts & { enCurso?: boolean; yaDepositada?: boolean; ganadaAntesDelCese?: boolean })[];
  vacaciones: ResultadoVacaciones | null;
  indemnizacion: ResultadoIndemnizacion | null;
  sueldoNeto: ResultadoSueldoNeto | null;
  liquidacion: ResultadoLiquidacion | null;
  resumen: FilaResumen[];
  notas: string[];
}

export function validarEntrada(e: EntradaGeneral): string[] {
  const errores: string[] = [];
  if (!(e.sueldo > 0)) errores.push("Ingresa tu sueldo mensual.");
  if (!esFechaValida(e.ingreso)) errores.push("Ingresa una fecha de ingreso válida.");
  if (!esFechaValida(e.hoy)) errores.push("La fecha de cálculo no es válida.");
  if (e.cese) {
    if (!esFechaValida(e.cese)) errores.push("Ingresa una fecha de cese válida.");
    else if (esFechaValida(e.ingreso) && e.cese < e.ingreso) errores.push("La fecha de cese no puede ser anterior al ingreso.");
    if (!e.motivoCese) errores.push("Elige el motivo del cese.");
  } else if (esFechaValida(e.ingreso) && esFechaValida(e.hoy) && e.ingreso > e.hoy) {
    errores.push("La fecha de ingreso no puede ser posterior a hoy.");
  }
  if ((e.faltas ?? 0) < 0) errores.push("Las faltas no pueden ser negativas.");
  if ((e.diasVacacionesGozados ?? 0) < 0) errores.push("Los días de vacaciones gozados no pueden ser negativos.");
  const diasPendientes = e.diasPendientesUltimoMes ?? 0;
  if (diasPendientes < 0) errores.push("Los días trabajados no pagados no pueden ser negativos.");
  else if (e.cese && esFechaValida(e.cese) && diasPendientes > partes(e.cese).dia) {
    errores.push("Los días no pagados del último mes no pueden ser más que los días del mes hasta tu cese.");
  }
  if (e.cese && e.motivoCese === "despido_arbitrario" && e.tipoContrato === "plazo_fijo") {
    if (!e.finContrato || !esFechaValida(e.finContrato)) errores.push("Ingresa la fecha en que vencía tu contrato.");
    else if (e.finContrato <= e.cese) errores.push("La fecha de fin del contrato debe ser posterior al cese.");
  }
  return errores;
}

const anioDe = (f: Fecha) => partes(f).anio;
const mesDe = (f: Fecha) => partes(f).mes;

/** Gratificación cuyo sexto entra en la CTS del período: julio ↔ noviembre; diciembre del año anterior ↔ mayo. */
export function gratificacionParaCts(deposito: DepositoCts, anio: number): { tipo: TipoGratificacion; anio: number } {
  return deposito === "noviembre" ? { tipo: "julio", anio } : { tipo: "diciembre", anio: anio - 1 };
}

export interface EntradaCtsDelPeriodo {
  deposito: DepositoCts;
  anio: number;
  ingreso: Fecha;
  /** Último día trabajado; vacío si sigue trabajando. */
  cese?: Fecha | null;
  sueldo: number;
  tieneAsignacionFamiliar: boolean;
  otrosIngresos?: number;
  regimen: Regimen;
  faltas?: number;
  /** Gratificación del semestre (sin bonificación) escrita por la persona. Si es null, se calcula con el sueldo. */
  gratificacionManual?: number | null;
}

export type ResultadoCtsDelPeriodo = ResultadoCts & {
  gratificacionUsada: { tipo: TipoGratificacion; anio: number; monto: number; calculada: boolean };
};

/**
 * CTS de un depósito (calculadora /cts):
 * - Remuneración vigente al 30 de abril / 31 de octubre (art. 21 TUO), o al cese si es trunca (art. 3).
 * - Más 1/6 de la gratificación del semestre (art. 18): la escrita por la persona o la calculada con su sueldo.
 */
export function calcularCtsDelPeriodo(e: EntradaCtsDelPeriodo): ResultadoCtsDelPeriodo {
  const cese = e.cese ?? null;
  const cierre = e.deposito === "mayo" ? crear(e.anio, 4, 30) : crear(e.anio, 10, 31);
  const fechaRemuneracion = cese && cese < cierre ? cese : cierre;
  const remuneracionAl = (fecha: Fecha): Remuneracion => ({
    sueldo: e.sueldo,
    asignacionFamiliar: e.tieneAsignacionFamiliar ? asignacionFamiliarVigente(fecha) : 0,
    otros: e.otrosIngresos ?? 0,
  });

  const g = gratificacionParaCts(e.deposito, e.anio);
  let montoGrati: number;
  const calculada = e.gratificacionManual === null || e.gratificacionManual === undefined;
  if (calculada) {
    montoGrati = calcularGratificacion({
      tipo: g.tipo,
      anio: g.anio,
      ingreso: e.ingreso,
      cese,
      remuneracion: remuneracionAl(fechaRemuneracionGratificacion(g.tipo, g.anio, cese)),
      regimen: e.regimen,
      seguro: "essalud",
    }).gratificacion;
  } else {
    montoGrati = Math.max(0, e.gratificacionManual as number);
  }

  const r = calcularCts({
    deposito: e.deposito,
    anio: e.anio,
    ingreso: e.ingreso,
    cese,
    remuneracion: remuneracionAl(fechaRemuneracion),
    regimen: e.regimen,
    gratificacionDelSemestre: montoGrati,
    nombreGratificacion: `gratificación de ${g.tipo} ${g.anio}`,
    faltas: e.faltas,
  });
  return { ...r, gratificacionUsada: { ...g, monto: montoGrati, calculada } };
}

/**
 * Calculadora completa "¿Cuánto me corresponde?".
 * - Si sigues trabajando: gratificaciones (semestre anterior y en curso), CTS (último depósito y período en curso),
 *   vacaciones, sueldo neto y renta de 5ta.
 * - Si cesaste: liquidación con gratificación trunca, CTS trunca, vacaciones, indemnización (si aplica) y descuentos.
 */
export function calcularTodo(e: EntradaGeneral): ResultadoGeneral {
  const errores = validarEntrada(e);
  const referencia = e.cese && esFechaValida(e.cese) ? e.cese : e.hoy;
  const modo = e.cese ? "cese" : "trabajando";
  const remuneracion: Remuneracion = {
    sueldo: e.sueldo,
    asignacionFamiliar: e.tieneAsignacionFamiliar && esFechaValida(referencia) ? asignacionFamiliarVigente(referencia) : 0,
    otros: e.otrosIngresos ?? 0,
  };
  const vacio: ResultadoGeneral = {
    valido: false,
    errores,
    modo,
    referencia,
    remuneracion,
    tiempoServicios: { anios: 0, meses: 0, dias: 0 },
    gratificaciones: [],
    cts: [],
    vacaciones: null,
    indemnizacion: null,
    sueldoNeto: null,
    liquidacion: null,
    resumen: [],
    notas: [],
  };
  if (errores.length) return vacio;

  const cese = e.cese ?? null;
  const faltas = Math.max(0, Math.floor(e.faltas ?? 0));
  const comun = { ingreso: e.ingreso, remuneracion, regimen: e.regimen };
  const notas: string[] = [
    "Se asume el mismo sueldo durante todo el período calculado. Si tu sueldo cambió, los montos pueden variar.",
  ];
  if (remuneracion.asignacionFamiliar > 0) {
    notas.push(
      `La asignación familiar es el 10 % de la remuneración mínima vigente en la fecha de cada cálculo ` +
        `(al ${formatearFecha(referencia)}: ${soles(remuneracion.asignacionFamiliar)}).`,
    );
  }

  /** Remuneración con la asignación familiar vigente en la fecha en que se calcula cada beneficio. */
  const remuneracionAl = (fecha: Fecha): Remuneracion => ({
    ...remuneracion,
    asignacionFamiliar: e.tieneAsignacionFamiliar ? asignacionFamiliarVigente(fecha) : 0,
  });

  const grati = (tipo: TipoGratificacion, anio: number, conFaltas: boolean, conCese: boolean) => {
    // Remuneración vigente al 30 de junio / 30 de noviembre, o al mes anterior al cese si es trunca.
    return calcularGratificacion({
      ...comun,
      remuneracion: remuneracionAl(fechaRemuneracionGratificacion(tipo, anio, conCese ? cese : null)),
      tipo,
      anio,
      cese: conCese ? cese : null,
      seguro: e.seguro,
      faltas: conFaltas ? faltas : 0,
    });
  };

  const resultado: ResultadoGeneral = {
    ...vacio,
    valido: true,
    tiempoServicios: tiempoEntre(e.ingreso, referencia),
    notas,
  };

  if (modo === "trabajando") {
    /* ---------------- Sigue trabajando ---------------- */
    const anio = anioDe(e.hoy);
    const tipoActual: TipoGratificacion = mesDe(e.hoy) <= 6 ? "julio" : "diciembre";
    const anterior = tipoActual === "julio" ? { tipo: "diciembre" as const, anio: anio - 1 } : { tipo: "julio" as const, anio };
    const gratiAnterior = grati(anterior.tipo, anterior.anio, false, false);
    const gratiActual = { ...grati(tipoActual, anio, true, false), enCurso: true };
    resultado.gratificaciones = [gratiAnterior, gratiActual].filter((g) => g.semestreFin >= e.ingreso);

    const actual = depositoQueContiene(e.hoy);
    const previo: { deposito: DepositoCts; anio: number } =
      actual.deposito === "noviembre" ? { deposito: "mayo", anio: actual.anio } : { deposito: "noviembre", anio: actual.anio - 1 };
    const ctsDe = (p: { deposito: DepositoCts; anio: number }, conFaltas: boolean) => {
      const g = gratificacionParaCts(p.deposito, p.anio);
      const gr = grati(g.tipo, g.anio, false, false);
      const cierre = p.deposito === "mayo" ? crear(p.anio, 4, 30) : crear(p.anio, 10, 31);
      return calcularCts({
        ...comun,
        remuneracion: remuneracionAl(cierre),
        deposito: p.deposito,
        anio: p.anio,
        gratificacionDelSemestre: gr.gratificacion,
        nombreGratificacion: `gratificación de ${g.tipo} ${g.anio}`,
        faltas: conFaltas ? faltas : 0,
      });
    };
    resultado.cts = [ctsDe(previo, false), { ...ctsDe(actual, true), enCurso: true }].filter(
      (c) => c.periodoFin >= e.ingreso,
    );

    resultado.vacaciones = calcularVacaciones({
      ...comun,
      fechaCorte: e.hoy,
      cesa: false,
      diasGozados: e.diasVacacionesGozados ?? 0,
    });

    resultado.sueldoNeto = calcularSueldoNeto({
      remuneracion,
      sistema: e.sistema,
      regimen: e.regimen,
      seguro: e.seguro,
      anio,
      mes: mesDe(e.hoy),
      ingreso: e.ingreso,
    });

    for (const g of resultado.gratificaciones) {
      if (g.aplica) {
        resultado.resumen.push({
          concepto: g.titulo,
          monto: g.total,
          detalle: `${soles(g.gratificacion)} + ${soles(g.bonificacion)} de bonificación${g.enCurso ? " (si sigues hasta fin de semestre)" : ""}`,
        });
      }
    }
    for (const c of resultado.cts) {
      if (c.aplica) {
        resultado.resumen.push({
          concepto: c.titulo,
          monto: c.monto,
          detalle: c.enCurso ? "período en curso, si sigues hasta su cierre" : "último depósito",
        });
      }
    }
    if (resultado.vacaciones.indemnizacionVacacional > 0) {
      resultado.resumen.push({
        concepto: "Indemnización vacacional (vacaciones vencidas)",
        monto: resultado.vacaciones.indemnizacionVacacional,
      });
    }
    resultado.resumen.push({
      concepto: "Sueldo neto del mes",
      monto: resultado.sueldoNeto.neto,
      detalle: `bruto ${soles(resultado.sueldoNeto.bruto)}`,
    });
    if (REGIMENES[e.regimen].factorGratificacion === 0) {
      notas.push("En la microempresa (REMYPE) no hay gratificaciones ni CTS; las vacaciones son de 15 días por año.");
    }
    return resultado;
  }

  /* ---------------- Cese: liquidación ---------------- */
  const c = cese as Fecha;
  const anioCese = anioDe(c);
  const mesCese = mesDe(c);
  const pendientes = pagosPendientesAlCese(c);
  type GratiLiquidacion = ResultadoGratificacion & { yaPagada?: boolean; ganadaAntesDelCese?: boolean };
  const gratis: GratiLiquidacion[] = [];

  const tipoCese: TipoGratificacion = mesCese <= 6 ? "julio" : "diciembre";
  if (pendientes.gratificacion?.tipo === "diciembre") {
    // Cese desde el 15 de diciembre: trabajaba en la fecha de pago, así que le corresponde la gratificación completa.
    gratis.push({
      ...grati("diciembre", anioCese, true, false),
      yaPagada: e.gratificacionPendientePagada === true,
      ganadaAntesDelCese: true,
    });
  } else {
    if (pendientes.gratificacion?.tipo === "julio") {
      // Cese del 1 al 14 de julio: el semestre enero–junio ya se completó.
      gratis.push({
        ...grati("julio", anioCese, false, false),
        yaPagada: e.gratificacionPendientePagada === true,
        ganadaAntesDelCese: true,
      });
    }
    const trunca = grati(tipoCese, anioCese, true, true);
    if (trunca.meses > 0 || gratis.length === 0) gratis.push(trunca);
  }
  resultado.gratificaciones = gratis;

  /** Gratificación del semestre (la de la liquidación si ya está calculada) para el sexto de la CTS. */
  const gratiDe = (tipo: TipoGratificacion, anio: number) =>
    gratis.find((g) => g.tipo === tipo && g.anio === anio) ?? grati(tipo, anio, false, true);

  type CtsLiquidacion = ResultadoCts & { yaDepositada?: boolean; ganadaAntesDelCese?: boolean };
  const ctsLista: CtsLiquidacion[] = [];
  if (pendientes.cts) {
    // Cese del 1 al 14 de mayo/noviembre: la CTS del período que acaba de cerrar quizá no se depositó.
    const { deposito, anio } = pendientes.cts;
    const g = gratificacionParaCts(deposito, anio);
    const cierre = deposito === "mayo" ? crear(anio, 4, 30) : crear(anio, 10, 31);
    ctsLista.push({
      ...calcularCts({
        ...comun,
        remuneracion: remuneracionAl(cierre),
        deposito,
        anio,
        cese: c,
        gratificacionDelSemestre: gratiDe(g.tipo, g.anio).gratificacion,
        nombreGratificacion: `gratificación de ${g.tipo} ${g.anio}`,
      }),
      yaDepositada: e.ctsPendienteDepositada === true,
      ganadaAntesDelCese: true,
    });
  }
  const periodo = depositoQueContiene(c);
  const gPeriodo = gratificacionParaCts(periodo.deposito, periodo.anio);
  const ctsTrunca = calcularCts({
    ...comun,
    deposito: periodo.deposito,
    anio: periodo.anio,
    cese: c,
    gratificacionDelSemestre: gratiDe(gPeriodo.tipo, gPeriodo.anio).gratificacion,
    nombreGratificacion: `gratificación de ${gPeriodo.tipo} ${gPeriodo.anio}`,
    faltas,
  });
  ctsLista.push(ctsTrunca);
  resultado.cts = ctsLista;

  const vac = calcularVacaciones({
    ...comun,
    fechaCorte: c,
    cesa: true,
    diasGozados: e.diasVacacionesGozados ?? 0,
    faltas,
  });
  resultado.vacaciones = vac;

  if (e.motivoCese === "despido_arbitrario") {
    resultado.indemnizacion = calcularIndemnizacion({
      ...comun,
      cese: c,
      tipoContrato: e.tipoContrato ?? "indeterminado",
      finContrato: e.finContrato ?? null,
    });
  } else {
    const razones: Partial<Record<MotivoCese, string>> = {
      renuncia: "Por renuncia no corresponde indemnización.",
      despido_causa_justa: "Si el despido se basa en una falta grave o causa justa comprobada, no corresponde indemnización.",
      fin_contrato: "Al vencer el contrato a plazo fijo en su fecha no corresponde indemnización.",
      mutuo_acuerdo: "En un cese por mutuo acuerdo no corresponde indemnización legal (salvo que se pacte un incentivo).",
    };
    if (e.motivoCese && razones[e.motivoCese]) notas.push(razones[e.motivoCese] as string);
  }

  /* Conceptos de la liquidación */
  const sueldoMensual = remuneracion.sueldo + remuneracion.asignacionFamiliar + (remuneracion.otros ?? 0);
  const diasSinPagar = Math.max(0, Math.floor(e.diasPendientesUltimoMes ?? 0));
  const conceptos: (ConceptoLiquidacion & { esSueldo?: boolean })[] = [];
  if (diasSinPagar > 0) {
    // La asignación familiar se paga completa, no en proporción a los días (Manual de preguntas frecuentes del MTPE).
    const proporcional = ((remuneracion.sueldo + (remuneracion.otros ?? 0)) / 30) * diasSinPagar;
    conceptos.push({
      concepto:
        `Sueldo de ${diasSinPagar} ${diasSinPagar === 1 ? "día trabajado" : "días trabajados"} no pagados` +
        (remuneracion.asignacionFamiliar > 0 ? " (con asignación familiar completa)" : ""),
      monto: redondear(proporcional + remuneracion.asignacionFamiliar),
      afectoPension: true,
      afectoRenta: true,
      esSueldo: true,
    });
  }
  for (const g of gratis) {
    if (!g.aplica || g.yaPagada || g.total <= 0) continue;
    const nombre = g.ganadaAntesDelCese
      ? `Gratificación de ${g.tipo} ${g.anio} (no pagada)`
      : g.trunca
        ? "Gratificación trunca"
        : `Gratificación de ${g.tipo} ${g.anio}`;
    conceptos.push({ concepto: nombre, monto: g.gratificacion, afectoPension: false, afectoRenta: true });
    conceptos.push({
      concepto: g.ganadaAntesDelCese ? `Bonificación extraordinaria de ${g.tipo}` : "Bonificación extraordinaria",
      monto: g.bonificacion,
      afectoPension: false,
      afectoRenta: true,
    });
  }
  for (const x of ctsLista) {
    if (x.yaDepositada || x.monto <= 0) continue;
    const nombre = x.ganadaAntesDelCese
      ? `CTS de ${x.deposito} ${x.anio} (no depositada)`
      : x.trunca
        ? "CTS trunca"
        : "CTS del período (pendiente de depósito)";
    conceptos.push({ concepto: nombre, monto: x.monto, afectoPension: false, afectoRenta: false });
  }
  if (vac.truncas.monto > 0) {
    conceptos.push({ concepto: "Vacaciones truncas", monto: vac.truncas.monto, afectoPension: true, afectoRenta: true });
  }
  if (vac.montoNoGozadas > 0) {
    conceptos.push({ concepto: "Vacaciones ganadas no gozadas", monto: vac.montoNoGozadas, afectoPension: true, afectoRenta: true });
  }
  if (vac.indemnizacionVacacional > 0) {
    conceptos.push({ concepto: "Indemnización vacacional", monto: vac.indemnizacionVacacional, afectoPension: false, afectoRenta: false });
  }
  if (resultado.indemnizacion?.aplica && resultado.indemnizacion.monto > 0) {
    conceptos.push({
      concepto: "Indemnización por despido arbitrario",
      monto: resultado.indemnizacion.monto,
      afectoPension: false,
      afectoRenta: false,
    });
  }

  const bruto = redondear(conceptos.reduce((s, x) => s + x.monto, 0));
  const afectoPension = redondear(conceptos.filter((x) => x.afectoPension).reduce((s, x) => s + x.monto, 0));
  // El sueldo de los días no pagados ya está dentro de los sueldos del año (abajo), por eso no se suma dos veces.
  const afectoRentaLiquidacion = conceptos.filter((x) => x.afectoRenta && !x.esSueldo).reduce((s, x) => s + x.monto, 0);
  const pension = calcularPension(afectoPension, e.sistema);

  // Renta de 5ta: ajuste final del año al cese (art. 41 inciso d del Reglamento).
  const inicioAnio = mayor(e.ingreso, crear(anioCese, 1, 1));
  const sueldosDelAnio = (sueldoMensual * aDias30(tiempoEntre(inicioAnio, c))) / 30;
  const julioCobrada =
    c >= crear(anioCese, 7, DIA_LIMITE_PAGO) || (pendientes.gratificacion?.tipo === "julio" && e.gratificacionPendientePagada === true);
  const diciembreCobrada = pendientes.gratificacion?.tipo === "diciembre" && e.gratificacionPendientePagada === true;
  let gratisYaCobradas = 0;
  if (julioCobrada) gratisYaCobradas += grati("julio", anioCese, false, false).total;
  if (diciembreCobrada) gratisYaCobradas += gratiDe("diciembre", anioCese).total;
  const mesInicio = e.ingreso >= crear(anioCese, 1, 1) ? mesDe(e.ingreso) : 1;
  const proyeccion = calcularRentaQuinta({
    anio: anioCese,
    remuneracionMensual: sueldoMensual,
    mesInicio,
    gratificacionesDelAnio: (["julio", "diciembre"] as const).reduce((s, t) => s + grati(t, anioCese, false, false).total, 0),
  });
  const retencionesPrevias = proyeccion.retenciones.slice(0, mesCese - 1).reduce((s, r) => s + r, 0);
  const ajuste = calcularRetencionAlCese({
    anio: anioCese,
    ingresosDelAnio: sueldosDelAnio + gratisYaCobradas + afectoRentaLiquidacion,
    retencionesPrevias,
  });
  const retencionRenta = ajuste.ajuste;
  const neto = redondear(bruto - pension.total - retencionRenta);

  const pasos: string[] = conceptos.map((x) => `${x.concepto}: ${soles(x.monto)}.`);
  pasos.push(`Total bruto: ${soles(bruto)}.`);
  if (pension.total > 0) {
    pasos.push(
      `Descuento de ${pension.nombre} sobre lo que paga aportes (sueldo y vacaciones: ${soles(afectoPension)}): ${soles(pension.total)}.`,
    );
    pasos.push(...pension.pasos);
  } else if (e.sistema.tipo !== "ninguno") {
    pasos.push(`${pension.nombre}: no hay descuento porque nada de la liquidación paga aportes.`);
  }
  if (ajuste.impuestoAnual > 0) {
    pasos.push(
      `Renta de 5ta (ajuste final al cese): ingresos del año ${soles(ajuste.ingresosDelAnio)} − 7 UIT = ${soles(ajuste.rentaNeta)}; ` +
        `impuesto ${soles(ajuste.impuestoAnual)} − retenciones previas estimadas ${soles(ajuste.retencionesPrevias)} = ${soles(ajuste.ajuste)}.`,
    );
  } else {
    pasos.push("Renta de 5ta: tus ingresos del año no superan 7 UIT, así que no hay retención.");
  }
  pasos.push(`Neto a recibir: ${soles(neto)}.`);

  const notasLiq = ["El empleador debe pagar la liquidación dentro de las 48 horas siguientes al cese."];
  if (diasSinPagar === 0) {
    notasLiq.push("Si te deben días trabajados del último mes, indícalos en el formulario para sumarlos a la liquidación.");
  }
  notasLiq.push(
    "Se asume que ya recibiste las gratificaciones y los depósitos de CTS de períodos anteriores (salvo lo que indicaste como no pagado).",
  );
  if (retencionRenta < 0) {
    notasLiq.push("Te retuvieron renta de más en el año: el empleador debe devolverte la diferencia (art. 42 del Reglamento).");
  } else if (retencionRenta > 0) {
    notasLiq.push("La retención de renta es estimada y se aplica en tu último pago.");
  }
  for (const g of gratis) {
    if (g.ganadaAntesDelCese && g.yaPagada) notasLiq.push(`Indicaste que ya te pagaron la gratificación de ${g.tipo} ${g.anio}: no se suma.`);
  }
  for (const x of ctsLista) {
    if (x.ganadaAntesDelCese && x.yaDepositada) notasLiq.push(`Indicaste que ya te depositaron la CTS de ${x.deposito} ${x.anio}: no se suma.`);
  }

  resultado.liquidacion = {
    conceptos: conceptos.map((x) => ({
      concepto: x.concepto,
      monto: x.monto,
      afectoPension: x.afectoPension,
      afectoRenta: x.afectoRenta,
    })),
    bruto,
    pension,
    retencionRenta,
    neto,
    pasos,
    notas: notasLiq,
  };
  resultado.resumen = conceptos.map((x) => ({ concepto: x.concepto, monto: x.monto }));
  resultado.resumen.push({ concepto: "Liquidación neta (después de descuentos)", monto: neto, detalle: `bruto ${soles(bruto)}` });
  return resultado;
}
