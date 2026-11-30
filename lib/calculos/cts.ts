import { DIA_LIMITE_PAGO, REGIMENES, type Regimen } from "../parametros";
import { describirRemuneracion, redondear, soles, totalRemuneracion, type Norma, type Paso, type Remuneracion } from "./dinero";
import {
  aDias30,
  crear,
  deDias30,
  describirTiempo,
  formatearFecha,
  mayor,
  menor,
  sumarDias,
  tiempoEntre,
  type Fecha,
} from "./fechas";
import { NORMAS } from "./normas";

/** Mes del depósito: mayo (período noviembre–abril) o noviembre (período mayo–octubre). */
export type DepositoCts = "mayo" | "noviembre";

export interface EntradaCts {
  deposito: DepositoCts;
  /** Año del depósito (mayo 2027 = período nov 2026 – abr 2027). */
  anio: number;
  ingreso: Fecha;
  cese?: Fecha | null;
  remuneracion: Remuneracion;
  regimen: Regimen;
  /**
   * Gratificación (sin la bonificación) recibida en el semestre de la CTS, para sumar su sexta parte:
   * julio para el depósito de noviembre; diciembre del año anterior para el de mayo.
   */
  gratificacionDelSemestre: number;
  /** Nombre de esa gratificación, para la explicación (ej. "gratificación de julio 2026"). */
  nombreGratificacion?: string;
  /** Faltas injustificadas dentro del período. */
  faltas?: number;
}

export interface ResultadoCts {
  deposito: DepositoCts;
  anio: number;
  titulo: string;
  aplica: boolean;
  trunca: boolean;
  periodoInicio: Fecha;
  periodoFin: Fecha;
  fechaPago: Fecha;
  tiempoComputable: { meses: number; dias: number };
  faltas: number;
  sextoGratificacion: number;
  remuneracionComputable: number;
  monto: number;
  pasos: Paso[];
  notas: string[];
  normas: Norma[];
}

export function periodoDeCts(deposito: DepositoCts, anio: number) {
  return deposito === "mayo"
    ? { inicio: crear(anio - 1, 11, 1), fin: crear(anio, 4, 30), pago: crear(anio, 5, DIA_LIMITE_PAGO) }
    : { inicio: crear(anio, 5, 1), fin: crear(anio, 10, 31), pago: crear(anio, 11, DIA_LIMITE_PAGO) };
}

/** Período de CTS que contiene una fecha. */
export function depositoQueContiene(fecha: Fecha): { deposito: DepositoCts; anio: number } {
  const anio = Number(fecha.slice(0, 4));
  const mes = Number(fecha.slice(5, 7));
  if (mes >= 5 && mes <= 10) return { deposito: "noviembre", anio };
  return { deposito: "mayo", anio: mes >= 11 ? anio + 1 : anio };
}

/**
 * CTS de un período (depósito de mayo o noviembre) o CTS trunca si el cese cae dentro del período.
 * Monto = remuneración computable ÷ 12 × meses + remuneración computable ÷ 360 × días.
 * Remuneración computable = sueldo + asignación familiar + otros fijos + 1/6 de la gratificación del semestre.
 */
export function calcularCts(e: EntradaCts): ResultadoCts {
  const periodo = periodoDeCts(e.deposito, e.anio);
  const regimen = REGIMENES[e.regimen];
  const faltas = Math.max(0, Math.floor(e.faltas ?? 0));
  const trunca = Boolean(e.cese && e.cese < periodo.fin);
  const titulo = trunca ? `CTS trunca (período ${e.deposito === "mayo" ? "nov–abr" : "may–oct"})` : `CTS de ${e.deposito} ${e.anio}`;
  const normas: Norma[] = [NORMAS.cts];
  const pasos: Paso[] = [];
  const notas: string[] = [];
  const sextoGratificacion = e.gratificacionDelSemestre / 6;
  const remuneracionComputable = totalRemuneracion(e.remuneracion) + sextoGratificacion;
  const fechaPago = trunca && e.cese ? sumarDias(e.cese, 2) : periodo.pago;

  const vacio = (aplica: boolean, mensaje: string, nota?: string): ResultadoCts => ({
    deposito: e.deposito,
    anio: e.anio,
    titulo,
    aplica,
    trunca,
    periodoInicio: periodo.inicio,
    periodoFin: periodo.fin,
    fechaPago,
    tiempoComputable: { meses: 0, dias: 0 },
    faltas,
    sextoGratificacion: 0,
    remuneracionComputable,
    monto: 0,
    pasos: [mensaje],
    notas: nota ? [nota] : [],
    normas,
  });

  if (regimen.factorCts === 0) {
    normas.push(NORMAS.mype);
    return vacio(
      false,
      "En la microempresa inscrita en el REMYPE no corresponde CTS.",
      "Si te contrataron antes de que la empresa se inscribiera en el REMYPE, conservas los beneficios del régimen general.",
    );
  }

  const inicio = mayor(e.ingreso, periodo.inicio);
  const fin = e.cese ? menor(e.cese, periodo.fin) : periodo.fin;
  if (fin < inicio) {
    return vacio(true, "No trabajaste ningún día dentro de este período.");
  }

  // Requisito: un mes completo de servicios desde el ingreso (art. 2 TUO).
  const servicioTotal = tiempoEntre(e.ingreso, fin);
  if (aDias30(servicioTotal) < 30) {
    return vacio(
      true,
      "La CTS se gana desde el primer mes completo de trabajo, y aún no se cumple.",
      trunca
        ? "Si trabajaste menos de un mes en total, no corresponde CTS."
        : "Si al cierre del período aún no tienes un mes completo, ese tiempo se paga junto con el siguiente depósito.",
    );
  }

  const tiempo = tiempoEntre(inicio, fin);
  const diasComputables = Math.max(0, aDias30(tiempo) - faltas);
  const computable = deDias30(diasComputables);
  const meses = computable.anios * 12 + computable.meses;
  const dias = computable.dias;

  pasos.push(
    `Período: ${formatearFecha(periodo.inicio)} al ${formatearFecha(periodo.fin)}. ` +
      `Trabajaste del ${formatearFecha(inicio)} al ${formatearFecha(fin)}: ${describirTiempo(tiempo)}.`,
  );
  if (faltas > 0) {
    pasos.push(
      `Se restan ${faltas} ${faltas === 1 ? "día" : "días"} por faltas injustificadas: ` +
        `quedan ${describirTiempo({ anios: 0, meses, dias })}.`,
    );
  }

  const nombreGrati = e.nombreGratificacion ?? "gratificación del semestre";
  pasos.push(
    `Remuneración computable: ${describirRemuneracion(e.remuneracion)}` +
      (sextoGratificacion > 0
        ? `, más 1/6 de la ${nombreGrati} (${soles(e.gratificacionDelSemestre)} ÷ 6 = ${soles(sextoGratificacion)}). ` +
          `Total: ${soles(remuneracionComputable)}.`
        : `. (No se suma sexto de gratificación porque no hubo gratificación en el semestre).`),
  );

  const porMeses = (remuneracionComputable / 12) * meses;
  const porDias = (remuneracionComputable / 360) * dias;
  let monto = porMeses + porDias;
  pasos.push(
    `Por meses: ${soles(remuneracionComputable)} ÷ 12 × ${meses} = ${soles(porMeses)}.` +
      (dias > 0 ? ` Por días: ${soles(remuneracionComputable)} ÷ 360 × ${dias} = ${soles(porDias)}.` : ""),
  );

  if (regimen.factorCts < 1) {
    normas.push(NORMAS.mype);
    const antes = monto;
    monto = monto * regimen.factorCts;
    pasos.push(
      `Pequeña empresa: la CTS es de 15 remuneraciones diarias por año (la mitad): ${soles(antes)} × 50 % = ${soles(monto)}.`,
    );
    if (regimen.topeCtsDiarias !== null) {
      // Tope: 90 remuneraciones diarias acumuladas (equivale a 6 años de servicios).
      const diarias = remuneracionComputable / 30;
      const acumuladoAntes = (15 * aDias30(tiempoEntre(e.ingreso, sumarDias(inicio, -1)))) / 360;
      const disponible = Math.max(0, regimen.topeCtsDiarias - acumuladoAntes) * diarias;
      if (monto > disponible) {
        monto = disponible;
        pasos.push(
          `Se aplica el tope de ${regimen.topeCtsDiarias} remuneraciones diarias acumuladas: el monto queda en ${soles(monto)}.`,
        );
      }
    }
  }

  monto = redondear(monto);
  pasos.push(`CTS: ${soles(monto)}.`);

  if (trunca) {
    notas.push("Al cesar, el empleador te paga directamente esta CTS dentro de las 48 horas.");
  } else {
    notas.push(`El empleador debe depositarla en tu cuenta CTS hasta el ${formatearFecha(periodo.pago)}.`);
  }
  notas.push("La CTS no tiene descuentos de AFP, ONP ni renta de 5ta categoría.");

  return {
    deposito: e.deposito,
    anio: e.anio,
    titulo,
    aplica: true,
    trunca,
    periodoInicio: periodo.inicio,
    periodoFin: periodo.fin,
    fechaPago,
    tiempoComputable: { meses, dias },
    faltas,
    sextoGratificacion: redondear(sextoGratificacion),
    remuneracionComputable: redondear(remuneracionComputable),
    monto,
    pasos,
    notas,
    normas,
  };
}
