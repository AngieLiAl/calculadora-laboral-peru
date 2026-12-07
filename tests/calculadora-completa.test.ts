import { describe, expect, it } from "vitest";
import {
  calcularCtsDelPeriodo,
  calcularTodo,
  fechaRemuneracionGratificacion,
  pagosPendientesAlCese,
  type EntradaGeneral,
} from "../lib/calculos";

const base: EntradaGeneral = {
  sueldo: 2000,
  tieneAsignacionFamiliar: true,
  ingreso: "2024-03-01",
  regimen: "general",
  seguro: "essalud",
  sistema: { tipo: "onp" },
  faltas: 0,
  diasVacacionesGozados: 30,
  hoy: "2026-11-30",
};

describe("calculadora completa — sigue trabajando", () => {
  const r = calcularTodo(base);

  it("es válida y usa la asignación familiar vigente (S/ 123)", () => {
    expect(r.valido).toBe(true);
    expect(r.modo).toBe("trabajando");
    expect(r.remuneracion.asignacionFamiliar).toBe(123);
  });

  it("gratificaciones de julio (asignación S/ 113) y diciembre 2026 (asignación S/ 123)", () => {
    expect(r.gratificaciones.map((g) => g.titulo)).toEqual(["Gratificación de julio 2026", "Gratificación de diciembre 2026"]);
    expect(r.gratificaciones.map((g) => g.total)).toEqual([2303.17, 2314.07]);
  });

  it("CTS: último depósito (noviembre 2026, igual al ejemplo de El Peruano) y período en curso (mayo 2027)", () => {
    expect(r.cts.map((c) => c.titulo)).toEqual(["CTS de noviembre 2026", "CTS de mayo 2027"]);
    expect(r.cts.map((c) => c.monto)).toEqual([1237.58, 1238.42]);
  });

  it("vacaciones: 30 días pendientes del segundo año, ninguno vencido", () => {
    expect(r.vacaciones?.diasPendientes).toBe(30);
    expect(r.vacaciones?.diasVencidos).toBe(0);
  });

  it("sueldo neto con ONP", () => {
    expect(r.sueldoNeto?.neto).toBe(1847.01); // 2123 − 275.99
  });
});

describe("calculadora completa — despido arbitrario", () => {
  const r = calcularTodo({
    ...base,
    sueldo: 3000,
    tieneAsignacionFamiliar: false,
    ingreso: "2023-02-01",
    cese: "2026-11-30",
    motivoCese: "despido_arbitrario",
    tipoContrato: "indeterminado",
    sistema: { tipo: "afp", afp: "integra", comision: "saldo" },
    diasVacacionesGozados: 60,
  });

  it("arma la liquidación con todos los conceptos", () => {
    expect(r.valido).toBe(true);
    const montos = Object.fromEntries(r.liquidacion!.conceptos.map((c) => [c.concepto, c.monto]));
    expect(montos).toEqual({
      "Gratificación trunca": 2500, // julio a noviembre: 5 meses
      "Bonificación extraordinaria": 225,
      "CTS trunca": 284.72, // noviembre: (3000 + 2500/6) / 12
      "Vacaciones truncas": 2500, // 10 meses
      "Vacaciones ganadas no gozadas": 3000,
      "Indemnización por despido arbitrario": 17250, // 4500 × 3 + 4500/12 × 10
    });
    expect(r.liquidacion!.bruto).toBe(25759.72);
  });

  it("descuenta AFP solo sobre las vacaciones y estima la renta del ajuste final", () => {
    expect(r.liquidacion!.pension.total).toBe(625.35); // 5500 × 11.37 %
    expect(r.liquidacion!.retencionRenta).toBe(210.3);
    expect(r.liquidacion!.neto).toBe(24924.07);
  });

  it("deja claro el tipo de comisión AFP usado", () => {
    expect(r.liquidacion!.pension.nombre).toBe("AFP Integra, comisión sobre el saldo (mixta)");
    expect(r.liquidacion!.pasos.join(" ")).toContain("no se descuenta de tu sueldo (S/ 0.00)");
  });

  it("suma los días trabajados no pagados del último mes (afectos a AFP; la renta no se duplica)", () => {
    const conDias = calcularTodo({
      ...base,
      sueldo: 3000,
      tieneAsignacionFamiliar: false,
      ingreso: "2023-02-01",
      cese: "2026-11-30",
      motivoCese: "despido_arbitrario",
      tipoContrato: "indeterminado",
      sistema: { tipo: "afp", afp: "integra", comision: "saldo" },
      diasVacacionesGozados: 60,
      diasPendientesUltimoMes: 20,
    });
    const liq = conDias.liquidacion!;
    expect(liq.conceptos[0]).toEqual({
      concepto: "Sueldo de 20 días trabajados no pagados",
      monto: 2000,
      afectoPension: true,
      afectoRenta: true,
    });
    expect(liq.bruto).toBe(27759.72);
    expect(liq.pension.total).toBe(852.75); // 7500 × 11.37 %
    expect(liq.retencionRenta).toBe(210.3); // ese sueldo ya estaba en los ingresos del año
    expect(liq.neto).toBe(26696.67);
  });

  it("la asignación familiar de los días no pagados se paga completa (no proporcional)", () => {
    const r = calcularTodo({ ...base, cese: "2026-11-10", motivoCese: "renuncia", diasPendientesUltimoMes: 10 });
    const sueldo = r.liquidacion!.conceptos.find((c) => c.concepto.startsWith("Sueldo de 10"))!;
    expect(sueldo.monto).toBe(789.67); // 2000 ÷ 30 × 10 + 123
  });
});

describe("calculadora completa — corrección de la CTS con la gratificación realmente percibida", () => {
  it("S/ 1,500 + asignación, ingreso 1/8/2025: CTS de noviembre 2026 = S/ 945.92", () => {
    const r = calcularTodo({ ...base, sueldo: 1500, ingreso: "2025-08-01", diasVacacionesGozados: 0 });
    const ctsNoviembre = r.cts.find((c) => c.titulo === "CTS de noviembre 2026")!;
    // Julio se pagó con asignación de S/ 113: 1,613 ÷ 6 = 268.83; octubre con S/ 123: 1,623.
    expect(r.gratificaciones[0].gratificacion).toBe(1613);
    expect(ctsNoviembre.sextoGratificacion).toBe(268.83);
    expect(ctsNoviembre.remuneracionComputable).toBe(1891.83);
    expect(ctsNoviembre.monto).toBe(945.92);
  });
});

describe("calculadora completa — pagos ganados que vencían cerca del cese", () => {
  const sinAsignacion = { ...base, tieneAsignacionFamiliar: false, ingreso: "2025-01-01", motivoCese: "renuncia" as const };
  const conceptos = (r: ReturnType<typeof calcularTodo>) =>
    Object.fromEntries(r.liquidacion!.conceptos.map((c) => [c.concepto, c.monto]));

  it("pregunta solo cuando corresponde", () => {
    expect(pagosPendientesAlCese("2026-07-10").gratificacion?.pregunta).toBe("¿Ya te pagaron la gratificación de julio 2026?");
    expect(pagosPendientesAlCese("2026-07-15").gratificacion).toBeUndefined();
    expect(pagosPendientesAlCese("2026-12-14").gratificacion).toBeUndefined();
    expect(pagosPendientesAlCese("2026-12-15").gratificacion?.tipo).toBe("diciembre");
    expect(pagosPendientesAlCese("2026-05-14").cts?.pregunta).toBe("¿Ya te depositaron la CTS de mayo 2026?");
    expect(pagosPendientesAlCese("2026-11-15").cts).toBeUndefined();
  });

  it("cese el 10 de julio sin pago: entra la gratificación de julio completa", () => {
    const r = calcularTodo({ ...sinAsignacion, cese: "2026-07-10" });
    expect(conceptos(r)).toMatchObject({
      "Gratificación de julio 2026 (no pagada)": 2000,
      "Bonificación extraordinaria de julio": 180,
      "CTS trunca": 453.7, // 1 may – 10 jul: (2000 + 2000/6) ÷ 12 × 2 + ÷ 360 × 10
    });
  });

  it("cese el 10 de julio con la gratificación ya pagada: no se suma", () => {
    const r = calcularTodo({ ...sinAsignacion, cese: "2026-07-10", gratificacionPendientePagada: true });
    expect(Object.keys(conceptos(r)).some((k) => k.startsWith("Gratificación"))).toBe(false);
    expect(r.liquidacion!.notas).toContain("Indicaste que ya te pagaron la gratificación de julio 2026: no se suma.");
  });

  it("cese el 20 de diciembre sin pago: entra la gratificación de diciembre completa", () => {
    const r = calcularTodo({ ...base, cese: "2026-12-20", motivoCese: "renuncia" });
    expect(conceptos(r)["Gratificación de diciembre 2026 (no pagada)"]).toBe(2123);
    const pagada = calcularTodo({ ...base, cese: "2026-12-20", motivoCese: "renuncia", gratificacionPendientePagada: true });
    expect(Object.keys(conceptos(pagada)).some((k) => k.startsWith("Gratificación"))).toBe(false);
  });

  it("cese el 10 de noviembre sin depósito: entra la CTS de noviembre además de la trunca", () => {
    const r = calcularTodo({ ...base, cese: "2026-11-10", motivoCese: "renuncia" });
    expect(conceptos(r)).toMatchObject({
      "CTS de noviembre 2026 (no depositada)": 1237.58, // igual al ejemplo de El Peruano
      "CTS trunca": 65.52, // 10 días: (2123 + 1/6 de la gratificación trunca de 4 meses) ÷ 360 × 10
    });
    const depositada = calcularTodo({ ...base, cese: "2026-11-10", motivoCese: "renuncia", ctsPendienteDepositada: true });
    expect(conceptos(depositada)["CTS de noviembre 2026 (no depositada)"]).toBeUndefined();
  });
});

describe("calculadora completa — casos especiales", () => {
  it("microempresa con renuncia: sin gratificación ni CTS, solo vacaciones", () => {
    const r = calcularTodo({
      ...base,
      sueldo: 1500,
      tieneAsignacionFamiliar: false,
      regimen: "micro",
      ingreso: "2025-01-01",
      cese: "2026-06-30",
      motivoCese: "renuncia",
      diasVacacionesGozados: 15,
    });
    expect(r.liquidacion!.conceptos.map((c) => c.concepto)).toEqual(["Vacaciones truncas"]);
    expect(r.liquidacion!.bruto).toBe(375);
    expect(r.indemnizacion).toBeNull();
  });

  it("valida que los días no pagados no superen los días del mes hasta el cese", () => {
    const r = calcularTodo({ ...base, cese: "2026-11-10", motivoCese: "renuncia", diasPendientesUltimoMes: 15 });
    expect(r.valido).toBe(false);
  });

  it("valida los datos de entrada", () => {
    const r = calcularTodo({ ...base, sueldo: 0, ingreso: "2027-01-01" });
    expect(r.valido).toBe(false);
    expect(r.errores).toContain("Ingresa tu sueldo mensual.");
    expect(r.errores).toContain("La fecha de ingreso no puede ser posterior a hoy.");
  });

  it("pide la fecha de fin del contrato a plazo fijo", () => {
    const r = calcularTodo({
      ...base,
      cese: "2026-11-30",
      motivoCese: "despido_arbitrario",
      tipoContrato: "plazo_fijo",
    });
    expect(r.valido).toBe(false);
  });
});

describe("CTS de un depósito (calculadora /cts)", () => {
  const ctsBase = {
    deposito: "noviembre" as const,
    anio: 2026,
    ingreso: "2024-01-01",
    sueldo: 2000,
    tieneAsignacionFamiliar: true,
    regimen: "general" as const,
  };

  it("gratificación calculada: igual al ejemplo de El Peruano (S/ 1,237.58)", () => {
    const r = calcularCtsDelPeriodo(ctsBase);
    expect(r.gratificacionUsada).toEqual({ tipo: "julio", anio: 2026, monto: 2113, calculada: true });
    expect(r.remuneracionComputable).toBe(2475.17);
    expect(r.monto).toBe(1237.58);
  });

  it("gratificación escrita por la persona", () => {
    const r = calcularCtsDelPeriodo({ ...ctsBase, gratificacionManual: 2000 });
    expect(r.gratificacionUsada.calculada).toBe(false);
    expect(r.monto).toBe(1228.17); // (2123 + 2000/6) ÷ 2
  });

  it("CTS trunca: remuneración al cese, meses y días", () => {
    const r = calcularCtsDelPeriodo({ ...ctsBase, sueldo: 1800, tieneAsignacionFamiliar: false, cese: "2026-09-10" });
    expect(r.trunca).toBe(true);
    expect(r.tiempoComputable).toEqual({ meses: 4, dias: 10 });
    expect(r.monto).toBe(758.33); // (1800 + 300) ÷ 12 × 4 + 2100 ÷ 360 × 10
    expect(r.fechaPago).toBe("2026-09-12");
  });

  it("ingreso después de julio: no hay sexto de gratificación", () => {
    const r = calcularCtsDelPeriodo({ ...ctsBase, sueldo: 1500, tieneAsignacionFamiliar: false, ingreso: "2026-07-20" });
    expect(r.gratificacionUsada.monto).toBe(0);
    expect(r.tiempoComputable).toEqual({ meses: 3, dias: 12 });
    expect(r.monto).toBe(425);
  });

  it("depósito de mayo: usa la gratificación de diciembre del año anterior", () => {
    const r = calcularCtsDelPeriodo({ ...ctsBase, deposito: "mayo", anio: 2027 });
    expect(r.gratificacionUsada).toEqual({ tipo: "diciembre", anio: 2026, monto: 2123, calculada: true });
    expect(r.monto).toBe(1238.42);
  });

  it("pequeña empresa: media gratificación y media CTS", () => {
    const r = calcularCtsDelPeriodo({ ...ctsBase, sueldo: 1500, tieneAsignacionFamiliar: false, regimen: "pequena" });
    expect(r.gratificacionUsada.monto).toBe(750);
    expect(r.monto).toBe(406.25);
  });
});

describe("gratificación trunca: remuneración del mes anterior al cese (guía MTPE)", () => {
  it("elige la fecha de la remuneración", () => {
    expect(fechaRemuneracionGratificacion("julio", 2026, null)).toBe("2026-06-30");
    expect(fechaRemuneracionGratificacion("diciembre", 2026, "2026-10-20")).toBe("2026-09-30");
    expect(fechaRemuneracionGratificacion("diciembre", 2026, "2026-12-05")).toBe("2026-11-30");
    expect(fechaRemuneracionGratificacion("diciembre", 2026, "2026-12-31")).toBe("2026-11-30");
    expect(fechaRemuneracionGratificacion("julio", 2026, "2026-03-15")).toBe("2026-02-28");
    expect(fechaRemuneracionGratificacion("julio", 2027, "2027-01-10")).toBe("2026-12-31");
  });

  it("cese el 20/10/2026: la gratificación trunca usa la asignación de setiembre (S/ 113)", () => {
    const r = calcularTodo({ ...base, cese: "2026-10-20", motivoCese: "renuncia" });
    const trunca = r.gratificaciones.find((g) => g.trunca);
    expect(trunca?.meses).toBe(3);
    expect(trunca?.remuneracionComputable).toBe(2113);
    expect(trunca?.gratificacion).toBe(1056.5);
  });
});
