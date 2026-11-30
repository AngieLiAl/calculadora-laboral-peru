import { describe, expect, it } from "vitest";
import {
  asignacionFamiliarVigente,
  rmvVigente,
  uitDelAnio,
} from "../lib/parametros";
import {
  describirTiempo,
  mesesCalendarioCompletos,
  porcentaje,
  redondear,
  soles,
  sumarAnios,
  tiempoEntre,
} from "../lib/calculos";

describe("fechas", () => {
  it("cuenta el tiempo de servicios incluyendo el último día", () => {
    expect(tiempoEntre("2026-05-01", "2026-10-31")).toEqual({ anios: 0, meses: 6, dias: 0 });
    expect(tiempoEntre("2020-03-15", "2026-11-20")).toEqual({ anios: 6, meses: 8, dias: 6 });
    expect(tiempoEntre("2026-01-01", "2026-07-18")).toEqual({ anios: 0, meses: 6, dias: 18 });
    expect(tiempoEntre("2026-11-30", "2026-11-30")).toEqual({ anios: 0, meses: 0, dias: 1 });
  });

  it("cuenta solo meses calendario completos (regla de la gratificación)", () => {
    // Entró el 2 de marzo: marzo no cuenta (abril, mayo, junio sí).
    expect(mesesCalendarioCompletos("2026-03-02", null, "2026-01-01", "2026-06-30")).toBe(3);
    expect(mesesCalendarioCompletos("2026-03-01", null, "2026-01-01", "2026-06-30")).toBe(4);
    // Cesó el 30 de agosto: agosto no cuenta.
    expect(mesesCalendarioCompletos("2025-01-01", "2026-08-30", "2026-07-01", "2026-12-31")).toBe(1);
    expect(mesesCalendarioCompletos("2025-01-01", "2026-08-31", "2026-07-01", "2026-12-31")).toBe(2);
  });

  it("maneja el 29 de febrero en aniversarios", () => {
    expect(sumarAnios("2024-02-29", 1)).toBe("2025-02-28");
  });

  it("describe el tiempo en palabras", () => {
    expect(describirTiempo({ anios: 1, meses: 2, dias: 3 })).toBe("1 año, 2 meses y 3 días");
    expect(describirTiempo({ anios: 0, meses: 6, dias: 0 })).toBe("6 meses");
  });
});

describe("dinero", () => {
  it("formatea en soles al estilo peruano (con espacio que no se corta)", () => {
    expect(soles(1234.5)).toBe("S/ 1,234.50");
    expect(soles(1000000)).toBe("S/ 1,000,000.00");
    expect(soles(0)).toBe("S/ 0.00");
  });
  it("redondea a céntimos", () => {
    expect(redondear(1.005)).toBe(1.01);
    expect(redondear(1237.5833)).toBe(1237.58);
  });
  it("muestra porcentajes", () => {
    expect(porcentaje(0.0675)).toBe("6.75 %");
    expect(porcentaje(0.09)).toBe("9 %");
  });
});

describe("parámetros vigentes", () => {
  it("RMV: S/ 1,130 hasta setiembre 2026 y S/ 1,230 desde octubre 2026", () => {
    expect(rmvVigente("2026-09-30").monto).toBe(1130);
    expect(rmvVigente("2026-10-01").monto).toBe(1230);
  });
  it("asignación familiar = 10 % de la RMV", () => {
    expect(asignacionFamiliarVigente("2026-06-30")).toBe(113);
    expect(asignacionFamiliarVigente("2026-11-30")).toBe(123);
  });
  it("UIT 2026 = S/ 5,500", () => {
    expect(uitDelAnio(2026)).toMatchObject({ monto: 5500, exacta: true });
    expect(uitDelAnio(2027)).toMatchObject({ monto: 5500, exacta: false });
  });
});
