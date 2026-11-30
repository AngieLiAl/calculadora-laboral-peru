import type { ReactNode } from "react";
import { soles, type Norma } from "@/lib/calculos";
import { BotonWhatsApp } from "./BotonWhatsApp";

export function TarjetaResultado({
  titulo,
  monto,
  descripcion,
  pasos,
  notas,
  normas,
  textoCompartir,
  children,
  destacado = false,
}: {
  titulo: string;
  monto?: number | null;
  descripcion?: ReactNode;
  pasos?: string[];
  notas?: string[];
  normas?: Norma[];
  textoCompartir?: string;
  children?: ReactNode;
  destacado?: boolean;
}) {
  return (
    <article
      className={`rounded-2xl border bg-white p-5 shadow-sm ${destacado ? "border-marca-600 ring-4 ring-marca-50" : "border-borde"}`}
    >
      <h3 className="text-base font-semibold text-suave">{titulo}</h3>
      {monto !== undefined && monto !== null ? (
        <p className="monto mt-1 text-3xl font-bold tracking-tight text-marca-800">{soles(monto)}</p>
      ) : null}
      {descripcion ? <div className="mt-1 text-[0.95rem] text-suave">{descripcion}</div> : null}
      {children ? <div className="mt-4">{children}</div> : null}

      {pasos && pasos.length > 0 ? (
        <details className="group mt-4 rounded-xl bg-fondo">
          <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-[0.95rem] font-semibold text-marca-700">
            Así se calculó
            <span aria-hidden className="transition group-open:rotate-180">
              ▾
            </span>
          </summary>
          <ol className="space-y-2 px-4 pb-4 text-[0.95rem] leading-relaxed">
            {pasos.map((p, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-marca-100 text-xs font-bold text-marca-800">
                  {i + 1}
                </span>
                <span>{p}</span>
              </li>
            ))}
          </ol>
        </details>
      ) : null}

      {notas && notas.length > 0 ? (
        <ul className="mt-3 space-y-1.5 text-sm text-suave">
          {notas.map((n, i) => (
            <li key={i} className="flex gap-2">
              <span aria-hidden>•</span>
              <span>{n}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {(normas && normas.length > 0) || textoCompartir ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-borde pt-3">
          {normas && normas.length > 0 ? (
            <p className="text-xs text-suave">
              Base legal:{" "}
              {normas.map((n, i) => (
                <span key={n.nombre}>
                  {i > 0 ? "; " : ""}
                  {n.url ? (
                    <a href={n.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                      {n.nombre}
                    </a>
                  ) : (
                    n.nombre
                  )}
                </span>
              ))}
            </p>
          ) : (
            <span />
          )}
          {textoCompartir ? <BotonWhatsApp texto={textoCompartir} /> : null}
        </div>
      ) : null}
    </article>
  );
}

/** Tabla simple de conceptos y montos (para resúmenes y liquidaciones). */
export function TablaMontos({
  filas,
  total,
}: {
  filas: { concepto: string; detalle?: string; monto: number; negativo?: boolean }[];
  total?: { concepto: string; monto: number };
}) {
  return (
    <table className="w-full text-[0.95rem]">
      <tbody>
        {filas.map((f, i) => (
          <tr key={i} className="border-b border-borde last:border-b-0">
            <td className="py-2 pr-3 align-top">
              {f.concepto}
              {f.detalle ? <span className="block text-sm text-suave">{f.detalle}</span> : null}
            </td>
            <td className={`monto py-2 text-right align-top whitespace-nowrap ${f.negativo ? "text-red-700" : ""}`}>
              {f.negativo ? "− " : ""}
              {soles(f.monto)}
            </td>
          </tr>
        ))}
      </tbody>
      {total ? (
        <tfoot>
          <tr className="border-t-2 border-tinta">
            <td className="pt-3 pr-3 font-bold">{total.concepto}</td>
            <td className="monto pt-3 text-right text-lg font-bold whitespace-nowrap text-marca-800">{soles(total.monto)}</td>
          </tr>
        </tfoot>
      ) : null}
    </table>
  );
}
