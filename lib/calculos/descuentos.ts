import { AFP, ONP_TASA, type NombreAfp } from "../parametros";
import { porcentaje, redondear, soles, type Norma, type Paso } from "./dinero";
import { NORMAS } from "./normas";

export type SistemaPension =
  | { tipo: "onp" }
  | { tipo: "afp"; afp: NombreAfp; comision: "saldo" | "flujo" }
  | { tipo: "ninguno" };

export interface LineaDescuento {
  concepto: string;
  tasa: number;
  base: number;
  monto: number;
}

export interface ResultadoPension {
  nombre: string;
  lineas: LineaDescuento[];
  total: number;
  pasos: Paso[];
  normas: Norma[];
}

export const TIPOS_COMISION_AFP = {
  saldo: "Sobre el saldo (mixta)",
  flujo: "Sobre el sueldo (flujo)",
} as const;

export const NOTA_COMISION_AFP =
  "Desde 2013 casi todos los afiliados tienen la comisión sobre el saldo (mixta). Desde febrero de 2023 esa comisión " +
  "ya no descuenta nada de tu sueldo cada mes: la AFP la cobra de tu fondo una vez al año. " +
  "Elige \"sobre el sueldo (flujo)\" solo si en tu boleta ves un descuento de comisión de tu AFP.";

/** Nombre del sistema, incluyendo el tipo de comisión si es AFP. */
export function nombreSistema(s: SistemaPension): string {
  if (s.tipo === "onp") return "ONP";
  if (s.tipo === "afp") return `${AFP.nombres[s.afp]}, comisión ${TIPOS_COMISION_AFP[s.comision].toLowerCase()}`;
  return "Sin sistema de pensiones";
}

/**
 * Descuento de pensiones sobre un monto afecto (sueldo, vacaciones; NO gratificación, CTS ni indemnizaciones).
 * - ONP: 13 %. Si se indica `baseMinima` (la RMV), el aporte se calcula sobre ese mínimo.
 * - AFP: 10 % de aporte + prima de seguro (hasta la remuneración máxima asegurable)
 *   + comisión sobre el sueldo solo si eligió "comisión por flujo".
 */
export function calcularPension(montoAfecto: number, sistema: SistemaPension, baseMinima = 0): ResultadoPension {
  const lineas: LineaDescuento[] = [];
  const pasos: Paso[] = [];
  const normas: Norma[] = [];
  const nombre = nombreSistema(sistema);

  if (montoAfecto <= 0 || sistema.tipo === "ninguno") {
    return { nombre, lineas, total: 0, pasos, normas };
  }

  if (sistema.tipo === "onp") {
    normas.push(NORMAS.onp);
    const base = Math.max(montoAfecto, baseMinima);
    const monto = redondear(base * ONP_TASA);
    lineas.push({ concepto: "Aporte ONP", tasa: ONP_TASA, base, monto });
    pasos.push(
      `ONP: ${soles(base)} × ${porcentaje(ONP_TASA)} = ${soles(monto)}` +
        (base > montoAfecto ? " (se aporta como mínimo sobre la RMV)." : "."),
    );
  } else {
    normas.push(NORMAS.afp);
    const aporte = redondear(montoAfecto * AFP.aporteObligatorio);
    lineas.push({ concepto: "Aporte obligatorio AFP", tasa: AFP.aporteObligatorio, base: montoAfecto, monto: aporte });
    pasos.push(`Aporte al fondo: ${soles(montoAfecto)} × ${porcentaje(AFP.aporteObligatorio)} = ${soles(aporte)}.`);

    const basePrima = Math.min(montoAfecto, AFP.remuneracionMaximaAsegurable);
    const prima = redondear(basePrima * AFP.primaSeguro);
    lineas.push({ concepto: "Prima de seguro AFP", tasa: AFP.primaSeguro, base: basePrima, monto: prima });
    pasos.push(
      `Prima de seguro: ${soles(basePrima)} × ${porcentaje(AFP.primaSeguro)} = ${soles(prima)}` +
        (basePrima < montoAfecto ? ` (tope: remuneración máxima asegurable ${soles(AFP.remuneracionMaximaAsegurable)}).` : "."),
    );

    if (sistema.comision === "flujo") {
      const tasa = AFP.comisionFlujo[sistema.afp];
      const comision = redondear(montoAfecto * tasa);
      lineas.push({ concepto: "Comisión AFP (flujo)", tasa, base: montoAfecto, monto: comision });
      pasos.push(
        `Comisión sobre el sueldo (flujo) de ${AFP.nombres[sistema.afp]}: ${soles(montoAfecto)} × ${porcentaje(tasa)} = ${soles(comision)}.`,
      );
    } else {
      pasos.push(
        `Comisión sobre el saldo (mixta): ${AFP.nombres[sistema.afp]} cobra ${porcentaje(AFP.comisionSaldoAnual[sistema.afp])} ` +
          "al año de tu fondo; no se descuenta de tu sueldo (S/ 0.00).",
      );
    }
  }

  const total = redondear(lineas.reduce((s, l) => s + l.monto, 0));
  return { nombre, lineas, total, pasos, normas };
}
