import { asignacionFamiliarVigente, REGIMENES, type Regimen } from "../parametros";
import { describirRemuneracion, redondear, soles, totalRemuneracion, type Norma, type Paso, type Remuneracion } from "./dinero";
import { calcularPension, type ResultadoPension, type SistemaPension } from "./descuentos";
import { crear, nombreMes, type Fecha } from "./fechas";
import { calcularGratificacion, fechaRemuneracionGratificacion, type Seguro } from "./gratificacion";
import { calcularRentaQuinta, type ResultadoRentaQuinta } from "./renta-quinta";

export interface EntradaSueldoNeto {
  remuneracion: Remuneracion;
  sistema: SistemaPension;
  regimen: Regimen;
  seguro: Seguro;
  /** Año y mes que se quiere calcular. */
  anio: number;
  mes: number;
  /** Fecha de ingreso (para proyectar la renta si entraste este año). Si falta, se asume enero o antes. */
  ingreso?: Fecha;
}

export interface ResultadoSueldoNeto {
  bruto: number;
  pension: ResultadoPension;
  renta: ResultadoRentaQuinta;
  retencionRenta: number;
  neto: number;
  pasos: Paso[];
  notas: string[];
  normas: Norma[];
}

export function calcularSueldoNeto(e: EntradaSueldoNeto): ResultadoSueldoNeto {
  const bruto = totalRemuneracion(e.remuneracion);
  const ingreso = e.ingreso && e.ingreso > crear(e.anio - 1, 12, 31) ? e.ingreso : crear(e.anio - 1, 1, 1);
  const mesInicio = ingreso.startsWith(String(e.anio)) ? Number(ingreso.slice(5, 7)) : 1;

  const pension = calcularPension(bruto, e.sistema);

  // Gratificaciones del año (para la proyección de la renta), con la asignación familiar vigente en cada una.
  const gratis = (["julio", "diciembre"] as const).map((tipo) =>
    calcularGratificacion({
      tipo,
      anio: e.anio,
      ingreso,
      remuneracion:
        e.remuneracion.asignacionFamiliar > 0
          ? {
              ...e.remuneracion,
              asignacionFamiliar: asignacionFamiliarVigente(fechaRemuneracionGratificacion(tipo, e.anio, null)),
            }
          : e.remuneracion,
      regimen: e.regimen,
      seguro: e.seguro,
    }),
  );
  const totalGratis = gratis.reduce((s, g) => s + g.total, 0);

  const renta = calcularRentaQuinta({
    anio: e.anio,
    remuneracionMensual: bruto,
    mesInicio,
    gratificacionesDelAnio: totalGratis,
  });
  const retencionRenta = e.mes >= mesInicio ? renta.retenciones[e.mes - 1] : 0;
  const neto = redondear(bruto - pension.total - retencionRenta);

  const pasos: Paso[] = [`Sueldo bruto: ${describirRemuneracion(e.remuneracion)}.`];
  pasos.push(...pension.pasos);
  if (pension.total > 0) pasos.push(`Descuento de pensiones: ${soles(pension.total)}.`);
  pasos.push(
    retencionRenta > 0
      ? `Renta de 5ta categoría retenida en ${nombreMes(e.mes)}: ${soles(retencionRenta)} (impuesto anual estimado ${soles(renta.impuestoAnual)}).`
      : "Renta de 5ta categoría: S/ 0.00 (tus ingresos del año no superan 7 UIT).",
  );
  pasos.push(`Sueldo neto: ${soles(bruto)} − ${soles(pension.total)} − ${soles(retencionRenta)} = ${soles(neto)}.`);

  const notas = [
    "EsSalud (9 %) lo paga tu empleador: no se descuenta de tu sueldo.",
    `En julio y diciembre recibes además la gratificación${REGIMENES[e.regimen].factorGratificacion === 0 ? " (no aplica en microempresa)" : ""}, sin descuento de AFP/ONP.`,
  ];

  return {
    bruto: redondear(bruto),
    pension,
    renta,
    retencionRenta,
    neto,
    pasos,
    notas,
    normas: [...pension.normas, ...renta.normas],
  };
}
