import { asignacionFamiliarVigente, RENTA_DEDUCCION_UIT, RENTA_TRAMOS, uitDelAnio, type Regimen } from "../parametros";
import { porcentaje, redondear, soles, totalRemuneracion, type Norma, type Paso, type Remuneracion } from "./dinero";
import { crear, nombreMes, type Fecha } from "./fechas";
import { calcularGratificacion, fechaRemuneracionGratificacion, type Seguro } from "./gratificacion";
import { NORMAS } from "./normas";

export interface TramoAplicado {
  desde: number;
  hasta: number;
  tasa: number;
  base: number;
  impuesto: number;
}

/** Impuesto anual con la escala progresiva acumulativa (art. 53 LIR). */
export function impuestoSegunEscala(rentaNeta: number, uit: number): { impuesto: number; tramos: TramoAplicado[] } {
  const tramos: TramoAplicado[] = [];
  let desde = 0;
  let impuesto = 0;
  for (const t of RENTA_TRAMOS) {
    const hasta = t.hastaUit * uit;
    const base = Math.max(0, Math.min(rentaNeta, hasta) - desde);
    if (base > 0) {
      const parcial = base * t.tasa;
      impuesto += parcial;
      tramos.push({ desde, hasta, tasa: t.tasa, base, impuesto: parcial });
    }
    desde = hasta;
    if (rentaNeta <= hasta) break;
  }
  return { impuesto, tramos };
}

/**
 * Retención del mes según el art. 40 inciso d) del Reglamento de la LIR:
 * enero–marzo ÷ 12; abril (− ene–mar) ÷ 9; mayo–julio (− ene–abr) ÷ 8; agosto (− ene–jul) ÷ 5;
 * setiembre–noviembre (− ene–ago) ÷ 4; diciembre: ajuste final (− ene–nov).
 */
export function retencionDelMes(mes: number, impuestoAnual: number, retenciones: number[]): number {
  const suma = (hasta: number) => retenciones.slice(0, hasta).reduce((s, r) => s + r, 0);
  let r: number;
  if (mes <= 3) r = impuestoAnual / 12;
  else if (mes === 4) r = (impuestoAnual - suma(3)) / 9;
  else if (mes <= 7) r = (impuestoAnual - suma(4)) / 8;
  else if (mes === 8) r = (impuestoAnual - suma(7)) / 5;
  else if (mes <= 11) r = (impuestoAnual - suma(8)) / 4;
  else r = impuestoAnual - suma(11);
  return Math.max(0, r);
}

export interface EntradaRentaQuinta {
  anio: number;
  /** Remuneración mensual afecta (sueldo + asignación familiar + otros). */
  remuneracionMensual: number;
  /** Mes en que empezaste a trabajar con este empleador en el año (1 = enero). */
  mesInicio?: number;
  /** Gratificaciones del año (julio + diciembre) incluida la bonificación extraordinaria. */
  gratificacionesDelAnio: number;
  /** Otros ingresos afectos del año (opcional). */
  otrosIngresos?: number;
}

export interface ResultadoRentaQuinta {
  anio: number;
  uit: number;
  uitExacta: boolean;
  ingresoAnual: number;
  deduccion: number;
  rentaNeta: number;
  impuestoAnual: number;
  tramos: TramoAplicado[];
  /** Retención de cada mes (índice 0 = enero). */
  retenciones: number[];
  pasos: Paso[];
  notas: string[];
  normas: Norma[];
}

/** Proyección anual y retenciones mensuales de renta de 5ta categoría, con sueldo constante. */
export function calcularRentaQuinta(e: EntradaRentaQuinta): ResultadoRentaQuinta {
  const { monto: uit, exacta: uitExacta, anio: anioUit } = uitDelAnio(e.anio);
  const mesInicio = Math.min(12, Math.max(1, e.mesInicio ?? 1));
  const mesesConSueldo = 12 - mesInicio + 1;
  const ingresoAnual = e.remuneracionMensual * mesesConSueldo + e.gratificacionesDelAnio + (e.otrosIngresos ?? 0);
  const deduccion = RENTA_DEDUCCION_UIT * uit;
  const rentaNeta = Math.max(0, ingresoAnual - deduccion);
  const { impuesto, tramos } = impuestoSegunEscala(rentaNeta, uit);
  const pasos: Paso[] = [];
  const notas: string[] = [];

  pasos.push(
    `Ingresos proyectados del año ${e.anio}: ${soles(e.remuneracionMensual)} × ${mesesConSueldo} ${mesesConSueldo === 1 ? "mes" : "meses"}` +
      ` + ${soles(e.gratificacionesDelAnio)} de gratificaciones y bonificaciones` +
      (e.otrosIngresos ? ` + ${soles(e.otrosIngresos)} de otros ingresos` : "") +
      ` = ${soles(ingresoAnual)}.`,
  );
  pasos.push(
    `Se restan 7 UIT (${RENTA_DEDUCCION_UIT} × ${soles(uit)} = ${soles(deduccion)}). Renta neta: ${soles(rentaNeta)}.`,
  );

  if (rentaNeta <= 0) {
    pasos.push("Como tus ingresos del año no pasan de 7 UIT, no pagas impuesto a la renta de 5ta categoría.");
  } else {
    for (const t of tramos) {
      const rango = t.hasta === Infinity ? `Más de ${soles(t.desde)}` : `De ${soles(t.desde)} a ${soles(t.hasta)}`;
      pasos.push(`${rango}: ${soles(t.base)} × ${porcentaje(t.tasa)} = ${soles(t.impuesto)}.`);
    }
    pasos.push(`Impuesto anual: ${soles(impuesto)}.`);
  }

  const retenciones: number[] = Array(12).fill(0);
  for (let mes = mesInicio; mes <= 12; mes++) {
    retenciones[mes - 1] = retencionDelMes(mes, impuesto, retenciones);
  }
  if (impuesto > 0) {
    const ejemplo = retenciones[mesInicio - 1];
    pasos.push(
      `El empleador lo retiene mes a mes (art. 40 del Reglamento): en ${nombreMes(mesInicio)} ${soles(ejemplo)}` +
        (mesInicio < 12 ? `, y así hasta diciembre, donde se hace el ajuste final.` : "."),
    );
  }

  if (!uitExacta) {
    notas.push(`Aún no está cargada la UIT de ${e.anio}; se usó la de ${anioUit}.`);
  }
  notas.push(
    "Es una estimación con sueldo constante. No incluye ingresos de otros empleadores ni la deducción adicional de hasta 3 UIT " +
      "por gastos (alquiler, restaurantes, honorarios, etc.), que se recupera con la declaración anual.",
  );

  return {
    anio: e.anio,
    uit,
    uitExacta,
    ingresoAnual: redondear(ingresoAnual),
    deduccion,
    rentaNeta: redondear(rentaNeta),
    impuestoAnual: redondear(impuesto),
    tramos,
    retenciones: retenciones.map(redondear),
    pasos,
    notas,
    normas: [NORMAS.rentaQuinta],
  };
}

export interface EntradaRetencionCese {
  anio: number;
  /** Todo lo afecto cobrado en el año hasta el cese, incluido lo que se paga en la liquidación. */
  ingresosDelAnio: number;
  /** Retenciones ya hechas en los meses anteriores al cese. */
  retencionesPrevias: number;
}

/** Ajuste final al cese (art. 41 inciso d) del Reglamento): impuesto del año − retenciones previas. */
export function calcularRetencionAlCese(e: EntradaRetencionCese) {
  const { monto: uit } = uitDelAnio(e.anio);
  const deduccion = RENTA_DEDUCCION_UIT * uit;
  const rentaNeta = Math.max(0, e.ingresosDelAnio - deduccion);
  const { impuesto } = impuestoSegunEscala(rentaNeta, uit);
  const ajuste = impuesto - e.retencionesPrevias;
  return {
    ingresosDelAnio: redondear(e.ingresosDelAnio),
    deduccion,
    rentaNeta: redondear(rentaNeta),
    impuestoAnual: redondear(impuesto),
    retencionesPrevias: redondear(e.retencionesPrevias),
    /** Positivo: se retiene en el último pago. Negativo: el empleador devuelve el exceso (art. 42). */
    ajuste: redondear(ajuste),
  };
}

export interface EntradaRentaDelAnio {
  anio: number;
  sueldo: number;
  tieneAsignacionFamiliar: boolean;
  /** Otros pagos fijos al mes. */
  otrosFijos?: number;
  /** Mes en que empezaste con este empleador en el año (1 = enero o antes). */
  mesInicio: number;
  regimen: Regimen;
  seguro: Seguro;
  /** Ingresos extra del año (utilidades, bonos no mensuales, etc.). */
  extrasDelAnio?: number;
  /** Fecha de cálculo: define la asignación familiar del sueldo mensual. */
  fechaCalculo: Fecha;
}

export interface ResultadoRentaDelAnio {
  renta: ResultadoRentaQuinta;
  remuneracionMensual: number;
  gratificaciones: { tipo: "julio" | "diciembre"; total: number }[];
}

/**
 * Proyección de la renta de 5ta del año para la calculadora /renta-quinta:
 * sueldo constante, gratificaciones de julio y diciembre con su bonificación (calculadas con el régimen y la
 * fecha de ingreso) y los ingresos extra que la persona indique.
 */
export function calcularRentaDelAnio(e: EntradaRentaDelAnio): ResultadoRentaDelAnio {
  const mesInicio = Math.min(12, Math.max(1, Math.floor(e.mesInicio)));
  const ingreso = mesInicio > 1 ? crear(e.anio, mesInicio, 1) : crear(e.anio - 1, 1, 1);
  const remuneracionAl = (fecha: Fecha): Remuneracion => ({
    sueldo: e.sueldo,
    asignacionFamiliar: e.tieneAsignacionFamiliar ? asignacionFamiliarVigente(fecha) : 0,
    otros: e.otrosFijos ?? 0,
  });
  const gratificaciones = (["julio", "diciembre"] as const).map((tipo) => ({
    tipo,
    total: calcularGratificacion({
      tipo,
      anio: e.anio,
      ingreso,
      remuneracion: remuneracionAl(fechaRemuneracionGratificacion(tipo, e.anio, null)),
      regimen: e.regimen,
      seguro: e.seguro,
    }).total,
  }));
  const remuneracionMensual = totalRemuneracion(remuneracionAl(e.fechaCalculo));
  const renta = calcularRentaQuinta({
    anio: e.anio,
    remuneracionMensual,
    mesInicio,
    gratificacionesDelAnio: gratificaciones.reduce((s, g) => s + g.total, 0),
    otrosIngresos: e.extrasDelAnio ?? 0,
  });
  return { renta, remuneracionMensual, gratificaciones };
}
