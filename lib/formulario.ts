import { useSyncExternalStore } from "react";
import { crear, soles } from "./calculos";
import { SITIO, urlAbsoluta } from "./sitio";

/**
 * Lee un monto escrito por la persona: acepta "2500", "2,500.50", "S/ 2 500".
 * Las comas se toman como separador de miles (formato peruano).
 */
export function leerMonto(texto: string): number {
  const limpio = texto.replace(/s\/|\s/gi, "").replace(/,/g, "");
  const n = Number(limpio);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function leerEntero(texto: string): number {
  const n = Math.floor(Number(texto.replace(/\s/g, "")));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** Fecha de hoy en el celular o la computadora de la persona (AAAA-MM-DD). */
export function fechaLocalHoy(): string {
  const d = new Date();
  return crear(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

const sinSuscripcion = () => () => {};

/**
 * Fecha de hoy solo en el navegador. Durante la generación estática devuelve null,
 * así la página no queda "congelada" con la fecha en que se construyó.
 */
export function useHoy(): string | null {
  return useSyncExternalStore(sinSuscripcion, fechaLocalHoy, () => null);
}

/** Texto para compartir por WhatsApp. */
export function textoParaCompartir(lineas: string[], ruta: string): string {
  return [...lineas, "", `Calcula el tuyo gratis en ${SITIO.nombre}: ${urlAbsoluta(ruta)}`].join("\n");
}

export function lineaMonto(concepto: string, monto: number): string {
  return `• ${concepto}: ${soles(monto)}`;
}

export function enlaceWhatsApp(texto: string): string {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}
