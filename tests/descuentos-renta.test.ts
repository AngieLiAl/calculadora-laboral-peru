import { describe, expect, it } from "vitest";
import {
  calcularHorasExtras,
  calcularPension,
  calcularRentaDelAnio,
  calcularRentaQuinta,
  calcularSueldoNeto,
  impuestoSegunEscala,
} from "../lib/calculos";

describe("pensiones", () => {
  it("ONP 13 %", () => {
    expect(calcularPension(2000, { tipo: "onp" }).total).toBe(260);
  });
  it("ONP: 13 % de lo que se gana, aunque sea menos que la RMV", () => {
    expect(calcularPension(1000, { tipo: "onp" }).total).toBe(130);
  });
  it("AFP con comisión sobre el saldo: 10 % + prima 1.37 %", () => {
    expect(calcularPension(3000, { tipo: "afp", afp: "integra", comision: "saldo" }).total).toBe(341.1);
  });
  it("AFP con comisión por flujo: suma la comisión de la AFP", () => {
    // 300 + 41.10 + 44.10 (Habitat 1.47 %)
    expect(calcularPension(3000, { tipo: "afp", afp: "habitat", comision: "flujo" }).total).toBe(385.2);
  });
  it("AFP: la prima tiene tope (remuneración máxima asegurable)", () => {
    const r = calcularPension(20000, { tipo: "afp", afp: "prima", comision: "saldo" });
    expect(r.lineas[1].base).toBe(12732.7);
    expect(r.total).toBe(2174.44);
  });
});

describe("renta de 5ta categoría", () => {
  it("escala progresiva acumulativa con UIT 2026", () => {
    // 27,500 × 8 % + 72,500 × 14 %
    expect(impuestoSegunEscala(100000, 5500).impuesto).toBeCloseTo(12350, 6);
  });

  it("sueldo de S/ 5,000 todo el año: impuesto S/ 2,886, retención S/ 240.50 al mes", () => {
    const r = calcularRentaQuinta({ anio: 2026, remuneracionMensual: 5000, gratificacionesDelAnio: 10900 });
    expect(r.ingresoAnual).toBe(70900);
    expect(r.rentaNeta).toBe(32400);
    expect(r.impuestoAnual).toBe(2886);
    expect(r.retenciones).toEqual(Array(12).fill(240.5));
  });

  it("si no se pasa de 7 UIT, no hay impuesto", () => {
    const r = calcularRentaQuinta({ anio: 2026, remuneracionMensual: 2000, gratificacionesDelAnio: 4360 });
    expect(r.impuestoAnual).toBe(0);
    expect(r.retenciones.every((x) => x === 0)).toBe(true);
  });

  it("ingreso en julio: divisores 8, 5, 4 y ajuste en diciembre (art. 40 del Reglamento)", () => {
    const r = calcularRentaQuinta({ anio: 2026, remuneracionMensual: 10000, mesInicio: 7, gratificacionesDelAnio: 10900 });
    expect(r.impuestoAnual).toBe(2886);
    expect(r.retenciones.slice(0, 6)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(r.retenciones[6]).toBe(360.75); // julio: 2886 / 8
    expect(r.retenciones[7]).toBe(505.05); // agosto: (2886 − 360.75) / 5
    expect(r.retenciones[11]).toBe(505.05); // diciembre: ajuste
    expect(r.retenciones.reduce((s, x) => s + x, 0)).toBeCloseTo(2886, 2);
  });
});

describe("horas extras (D.S. 007-2002-TR)", () => {
  it("ejemplo del MTPE: S/ 1,300, jornada de 8 horas", () => {
    const r = calcularHorasExtras({ remuneracion: { sueldo: 1300, asignacionFamiliar: 0 }, horasPorDia: 3, dias: 1 });
    expect(r.valorHora).toBe(5.42);
    expect(r.valorHoraExtra25).toBe(6.77);
    // El MTPE muestra S/ 7.32 porque redondea el valor hora antes de multiplicar; sin redondear es 7.3125.
    expect(r.valorHoraExtra35).toBe(7.31);
    expect(r.monto).toBe(20.85);
  });

  it("jornada reducida de 6 horas: el valor hora se divide entre 6", () => {
    const r = calcularHorasExtras({
      remuneracion: { sueldo: 1500, asignacionFamiliar: 0 },
      horasJornada: 6,
      horasPorDia: 1.5,
      dias: 8,
    });
    expect(r.valorHora).toBe(8.33);
    expect(r.horasAl25).toBe(12);
    expect(r.horasAl35).toBe(0);
    // 12 × S/ 10.42
    expect(r.monto).toBe(125.04);
  });

  it("media hora y más de 2 horas por día", () => {
    const r = calcularHorasExtras({ remuneracion: { sueldo: 2000, asignacionFamiliar: 0 }, horasPorDia: 2.5, dias: 4 });
    expect(r.horasAl25).toBe(8);
    expect(r.horasAl35).toBe(2);
    // 8 × S/ 10.42 + 2 × S/ 11.25 = 83.36 + 22.50
    expect(r.monto).toBe(105.86);
  });
});

describe("sueldo neto", () => {
  it("S/ 2,500 + asignación familiar con ONP, sin renta de 5ta", () => {
    const r = calcularSueldoNeto({
      remuneracion: { sueldo: 2500, asignacionFamiliar: 123 },
      sistema: { tipo: "onp" },
      regimen: "general",
      seguro: "essalud",
      anio: 2026,
      mes: 11,
    });
    expect(r.bruto).toBe(2623);
    expect(r.pension.total).toBe(340.99);
    expect(r.retencionRenta).toBe(0);
    expect(r.neto).toBe(2282.01);
  });

  it("S/ 5,000 con AFP Integra (saldo): retiene renta", () => {
    const r = calcularSueldoNeto({
      remuneracion: { sueldo: 5000, asignacionFamiliar: 0 },
      sistema: { tipo: "afp", afp: "integra", comision: "saldo" },
      regimen: "general",
      seguro: "essalud",
      anio: 2026,
      mes: 11,
    });
    expect(r.pension.total).toBe(568.5);
    expect(r.retencionRenta).toBe(240.5);
    expect(r.neto).toBe(4191);
  });

  it("con asignación familiar, la renta coincide con la calculadora de renta de 5ta", () => {
    const r = calcularSueldoNeto({
      remuneracion: { sueldo: 5000, asignacionFamiliar: 123 },
      sistema: { tipo: "onp" },
      regimen: "general",
      seguro: "essalud",
      anio: 2026,
      mes: 11,
    });
    const renta = calcularRentaDelAnio({
      anio: 2026,
      sueldo: 5000,
      tieneAsignacionFamiliar: true,
      mesInicio: 1,
      regimen: "general",
      seguro: "essalud",
      fechaCalculo: "2026-11-15",
    });
    expect(r.renta.impuestoAnual).toBe(renta.renta.impuestoAnual);
    expect(r.retencionRenta).toBe(renta.renta.retenciones[10]);
    expect(r.neto).toBe(Math.round((5123 - 665.99 - r.retencionRenta) * 100) / 100);
  });

  it("si entró en julio, no hay retención antes de julio y la renta usa solo la gratificación de diciembre", () => {
    const comun = {
      remuneracion: { sueldo: 10000, asignacionFamiliar: 0 },
      sistema: { tipo: "ninguno" } as const,
      regimen: "general" as const,
      seguro: "essalud" as const,
      anio: 2026,
      ingreso: "2026-07-01",
    };
    expect(calcularSueldoNeto({ ...comun, mes: 7 }).retencionRenta).toBe(360.75);
    expect(calcularSueldoNeto({ ...comun, mes: 8 }).retencionRenta).toBe(505.05);
    expect(calcularSueldoNeto({ ...comun, mes: 8 }).neto).toBe(9494.95);
  });
});

describe("renta de 5ta del año (calculadora /renta-quinta)", () => {
  const base = {
    anio: 2026,
    tieneAsignacionFamiliar: false,
    regimen: "general",
    seguro: "essalud",
    fechaCalculo: "2026-12-02",
  } as const;

  it("S/ 5,000 todo el año: gratificaciones 2 × 5,450 e impuesto S/ 2,886", () => {
    const r = calcularRentaDelAnio({ ...base, sueldo: 5000, mesInicio: 1 });
    expect(r.gratificaciones.map((g) => g.total)).toEqual([5450, 5450]);
    expect(r.renta.impuestoAnual).toBe(2886);
    expect(r.renta.retenciones[0]).toBe(240.5);
  });

  it("ingreso en julio con S/ 10,000: la gratificación de julio no corresponde", () => {
    const r = calcularRentaDelAnio({ ...base, sueldo: 10000, mesInicio: 7 });
    expect(r.gratificaciones.map((g) => g.total)).toEqual([0, 10900]);
    expect(r.renta.impuestoAnual).toBe(2886);
    expect(r.renta.retenciones[6]).toBe(360.75);
  });

  it("asignación familiar: julio con S/ 113 y diciembre con S/ 123", () => {
    const r = calcularRentaDelAnio({ ...base, sueldo: 3000, tieneAsignacionFamiliar: true, mesInicio: 1 });
    expect(r.remuneracionMensual).toBe(3123);
    expect(r.gratificaciones.map((g) => g.total)).toEqual([3393.17, 3404.07]);
  });

  it("ingresos extra se suman a la proyección", () => {
    const r = calcularRentaDelAnio({ ...base, sueldo: 5000, mesInicio: 1, extrasDelAnio: 1000 });
    expect(r.renta.ingresoAnual).toBe(71900);
  });
});
