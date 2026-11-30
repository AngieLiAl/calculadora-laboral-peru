import { describe, expect, it } from "vitest";
import {
  calcularCts,
  calcularGratificacion,
  calcularIndemnizacion,
  calcularVacaciones,
} from "../lib/calculos";

const rem = (sueldo: number, asignacionFamiliar = 0) => ({ sueldo, asignacionFamiliar });

describe("gratificación (Ley 27735 + Ley 30334)", () => {
  it("semestre completo: una remuneración + 9 % (EsSalud)", () => {
    const r = calcularGratificacion({
      tipo: "diciembre",
      anio: 2026,
      ingreso: "2025-01-01",
      remuneracion: rem(2000, 123),
      regimen: "general",
      seguro: "essalud",
    });
    expect(r.meses).toBe(6);
    expect(r.gratificacion).toBe(2123);
    expect(r.bonificacion).toBe(191.07);
    expect(r.total).toBe(2314.07);
    expect(r.fechaPago).toBe("2026-12-15");
  });

  it("ingreso a mitad de semestre: un sexto por mes completo; EPS 6.75 %", () => {
    const r = calcularGratificacion({
      tipo: "diciembre",
      anio: 2026,
      ingreso: "2026-09-10", // setiembre no cuenta: octubre, noviembre, diciembre
      remuneracion: rem(2000),
      regimen: "general",
      seguro: "eps",
    });
    expect(r.meses).toBe(3);
    expect(r.gratificacion).toBe(1000);
    expect(r.bonificacion).toBe(67.5);
    expect(r.total).toBe(1067.5);
  });

  it("faltas: cada una descuenta 1/30 del sexto", () => {
    const r = calcularGratificacion({
      tipo: "julio",
      anio: 2026,
      ingreso: "2024-01-01",
      remuneracion: rem(1800),
      regimen: "general",
      seguro: "essalud",
      faltas: 2,
    });
    // 1800/6 = 300; 300/30 × 2 = 20
    expect(r.gratificacion).toBe(1780);
    expect(r.total).toBe(1940.2);
  });

  it("pequeña empresa: media remuneración + bonificación sobre esa mitad", () => {
    const r = calcularGratificacion({
      tipo: "diciembre",
      anio: 2026,
      ingreso: "2024-01-01",
      remuneracion: rem(1500),
      regimen: "pequena",
      seguro: "essalud",
    });
    expect(r.gratificacion).toBe(750);
    expect(r.bonificacion).toBe(67.5);
  });

  it("microempresa: no corresponde", () => {
    const r = calcularGratificacion({
      tipo: "diciembre",
      anio: 2026,
      ingreso: "2024-01-01",
      remuneracion: rem(1500),
      regimen: "micro",
      seguro: "essalud",
    });
    expect(r.aplica).toBe(false);
    expect(r.total).toBe(0);
  });

  it("trunca por cese: solo meses completos hasta el cese", () => {
    const r = calcularGratificacion({
      tipo: "diciembre",
      anio: 2026,
      ingreso: "2025-01-01",
      cese: "2026-09-15",
      remuneracion: rem(2400),
      regimen: "general",
      seguro: "essalud",
    });
    expect(r.trunca).toBe(true);
    expect(r.meses).toBe(2); // julio y agosto
    expect(r.gratificacion).toBe(800);
    expect(r.total).toBe(872);
  });
});

describe("CTS (D.S. 001-97-TR)", () => {
  it("ejemplo de El Peruano: S/ 2,000 + asignación familiar, semestre completo ≈ S/ 1,238", () => {
    // Remuneración de octubre: 2000 + 123. Gratificación de julio calculada con la asignación de entonces (113).
    const r = calcularCts({
      deposito: "noviembre",
      anio: 2026,
      ingreso: "2024-01-01",
      remuneracion: rem(2000, 123),
      regimen: "general",
      gratificacionDelSemestre: 2113,
    });
    expect(r.tiempoComputable).toEqual({ meses: 6, dias: 0 });
    expect(r.monto).toBe(1237.58);
    expect(Math.round(r.monto)).toBe(1238);
  });

  it("período incompleto: dozavos por meses y treintavos por días", () => {
    const r = calcularCts({
      deposito: "noviembre",
      anio: 2026,
      ingreso: "2026-06-16",
      remuneracion: rem(1800),
      regimen: "general",
      gratificacionDelSemestre: 0,
    });
    expect(r.tiempoComputable).toEqual({ meses: 4, dias: 16 });
    expect(r.monto).toBe(680); // 1800/12×4 + 1800/360×16
  });

  it("faltas: se descuentan 1/30 por día del tiempo computable", () => {
    const r = calcularCts({
      deposito: "mayo",
      anio: 2026,
      ingreso: "2020-01-01",
      remuneracion: rem(1200),
      regimen: "general",
      gratificacionDelSemestre: 1200,
      faltas: 3,
    });
    expect(r.tiempoComputable).toEqual({ meses: 5, dias: 27 });
    expect(r.monto).toBe(688.33); // RC 1400: 700 − 3 × 1400/360
  });

  it("pequeña empresa: la mitad (15 remuneraciones diarias por año)", () => {
    const r = calcularCts({
      deposito: "noviembre",
      anio: 2026,
      ingreso: "2024-01-01",
      remuneracion: rem(1500),
      regimen: "pequena",
      gratificacionDelSemestre: 750,
    });
    expect(r.monto).toBe(406.25); // (1500 + 125) / 2 × 50 %
  });

  it("pequeña empresa: tope de 90 remuneraciones diarias (6 años)", () => {
    const r = calcularCts({
      deposito: "noviembre",
      anio: 2026,
      ingreso: "2019-01-01",
      remuneracion: rem(1500),
      regimen: "pequena",
      gratificacionDelSemestre: 750,
    });
    expect(r.monto).toBe(0);
  });

  it("microempresa: no corresponde", () => {
    const r = calcularCts({
      deposito: "noviembre",
      anio: 2026,
      ingreso: "2024-01-01",
      remuneracion: rem(1500),
      regimen: "micro",
      gratificacionDelSemestre: 0,
    });
    expect(r.aplica).toBe(false);
  });

  it("menos de un mes de servicios: no hay CTS en ese período", () => {
    const r = calcularCts({
      deposito: "noviembre",
      anio: 2026,
      ingreso: "2026-10-15",
      remuneracion: rem(1500),
      regimen: "general",
      gratificacionDelSemestre: 0,
    });
    expect(r.monto).toBe(0);
  });
});

describe("vacaciones (D. Leg. 713)", () => {
  it("ejemplo oficial del MTPE: S/ 2,000, 6 meses y 18 días → S/ 1,100", () => {
    const r = calcularVacaciones({
      ingreso: "2026-01-01",
      fechaCorte: "2026-07-18",
      cesa: true,
      remuneracion: rem(2000),
      regimen: "general",
      diasGozados: 0,
    });
    expect(r.truncas.tiempo).toEqual({ meses: 6, dias: 18 });
    expect(r.truncas.monto).toBe(1100);
    expect(r.total).toBe(1100);
  });

  it("al cese: truncas + no gozadas + indemnización por las vencidas", () => {
    const r = calcularVacaciones({
      ingreso: "2022-03-01",
      fechaCorte: "2026-11-30",
      cesa: true,
      remuneracion: rem(3000),
      regimen: "general",
      diasGozados: 30,
    });
    expect(r.aniosCompletos).toBe(4);
    expect(r.diasVencidos).toBe(60);
    expect(r.diasPendientes).toBe(30);
    expect(r.truncas.monto).toBe(2250); // 9 meses
    expect(r.montoNoGozadas).toBe(9000);
    expect(r.indemnizacionVacacional).toBe(6000);
    expect(r.montoAfecto).toBe(11250);
    expect(r.total).toBe(17250);
  });

  it("MYPE: 15 días por año", () => {
    const r = calcularVacaciones({
      ingreso: "2025-01-01",
      fechaCorte: "2026-06-30",
      cesa: true,
      remuneracion: rem(1500),
      regimen: "micro",
      diasGozados: 15,
    });
    expect(r.diasPorAnio).toBe(15);
    expect(r.diasPendientes + r.diasVencidos).toBe(0);
    expect(r.truncas.dias).toBe(7.5);
    expect(r.truncas.monto).toBe(375);
  });

  it("días gozados por adelantado se descuentan de las truncas (D. Leg. 1405)", () => {
    const r = calcularVacaciones({
      ingreso: "2026-01-01",
      fechaCorte: "2026-07-31",
      cesa: true,
      remuneracion: rem(3000),
      regimen: "general",
      diasGozados: 10,
    });
    expect(r.diasAdelantados).toBe(10);
    expect(r.truncas.dias).toBe(7.5); // 17.5 − 10
    expect(r.truncas.monto).toBe(750);
  });

  it("sigue trabajando: muestra días pendientes y la indemnización de las vencidas", () => {
    const r = calcularVacaciones({
      ingreso: "2024-06-01",
      fechaCorte: "2026-11-30",
      cesa: false,
      remuneracion: rem(1500),
      regimen: "general",
      diasGozados: 0,
    });
    expect(r.diasVencidos).toBe(30);
    expect(r.diasPendientes).toBe(30);
    expect(r.indemnizacionVacacional).toBe(1500);
    expect(r.montoNoGozadas).toBe(0);
    expect(r.truncas.monto).toBe(0);
  });
});

describe("indemnización por despido arbitrario (D.S. 003-97-TR)", () => {
  it("1.5 remuneraciones por año, con dozavos y treintavos", () => {
    const r = calcularIndemnizacion({
      ingreso: "2020-03-15",
      cese: "2026-11-20",
      remuneracion: rem(3000),
      regimen: "general",
      tipoContrato: "indeterminado",
    });
    expect(r.monto).toBe(30075); // 27000 + 3000 + 75
  });

  it("tope de 12 remuneraciones", () => {
    const r = calcularIndemnizacion({
      ingreso: "2010-01-01",
      cese: "2026-11-30",
      remuneracion: rem(2000),
      regimen: "general",
      tipoContrato: "indeterminado",
    });
    expect(r.topeAplicado).toBe(true);
    expect(r.monto).toBe(24000);
  });

  it("dentro del período de prueba no corresponde", () => {
    const r = calcularIndemnizacion({
      ingreso: "2026-10-01",
      cese: "2026-11-30",
      remuneracion: rem(2000),
      regimen: "general",
      tipoContrato: "indeterminado",
    });
    expect(r.aplica).toBe(false);
    expect(r.monto).toBe(0);
  });

  it("plazo fijo: 1.5 remuneraciones por mes que faltaba (art. 76)", () => {
    const r = calcularIndemnizacion({
      ingreso: "2026-01-01",
      cese: "2026-06-30",
      remuneracion: rem(2000),
      regimen: "general",
      tipoContrato: "plazo_fijo",
      finContrato: "2026-12-31",
    });
    expect(r.monto).toBe(18000);
  });

  it("microempresa: 10 remuneraciones diarias por año", () => {
    const r = calcularIndemnizacion({
      ingreso: "2022-01-01",
      cese: "2026-06-30",
      remuneracion: rem(1500),
      regimen: "micro",
      tipoContrato: "indeterminado",
    });
    expect(r.monto).toBe(2250); // 50 × 10 × 4.5
  });

  it("pequeña empresa: 20 remuneraciones diarias por año, tope 120", () => {
    const r = calcularIndemnizacion({
      ingreso: "2016-01-01",
      cese: "2026-06-30",
      remuneracion: rem(1500),
      regimen: "pequena",
      tipoContrato: "indeterminado",
    });
    expect(r.topeAplicado).toBe(true);
    expect(r.monto).toBe(6000);
  });
});
