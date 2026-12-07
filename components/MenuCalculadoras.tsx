"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

interface Enlace {
  ruta: string;
  menu: string;
  resumen?: string;
}

/**
 * Menú desplegable "Calculadoras" (celular y PC). Se cierra al cambiar de página,
 * al hacer clic fuera o con la tecla Escape.
 */
export function MenuCalculadoras({ enlaces }: { enlaces: Enlace[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const ruta = usePathname();

  useEffect(() => {
    ref.current?.removeAttribute("open");
  }, [ruta]);

  useEffect(() => {
    const cerrar = () => ref.current?.removeAttribute("open");
    const alHacerClic = (e: MouseEvent) => {
      if (ref.current?.open && !ref.current.contains(e.target as Node)) cerrar();
    };
    const alPresionarTecla = (e: KeyboardEvent) => {
      if (e.key === "Escape" && ref.current?.open) {
        cerrar();
        ref.current.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("click", alHacerClic);
    document.addEventListener("keydown", alPresionarTecla);
    return () => {
      document.removeEventListener("click", alHacerClic);
      document.removeEventListener("keydown", alPresionarTecla);
    };
  }, []);

  return (
    <details ref={ref} className="group relative">
      <summary className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-borde px-3 py-1.5 text-sm font-medium hover:border-marca-600 hover:text-marca-700">
        <span className="sm:hidden">Menú</span>
        <span className="hidden sm:inline">Calculadoras</span>
        <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4 transition-transform group-open:rotate-180">
          <path d="M5 7.5 10 12.5 15 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </summary>
      <nav
        aria-label="Calculadoras"
        className="absolute right-0 mt-2 grid w-[min(20rem,calc(100vw-2rem))] gap-0.5 rounded-xl border border-borde bg-white p-2 shadow-lg sm:w-[34rem] sm:grid-cols-2"
      >
        {enlaces.map((p) => (
          <Link
            key={p.ruta}
            href={p.ruta}
            aria-current={ruta === p.ruta ? "page" : undefined}
            className="block rounded-lg px-3 py-2 hover:bg-marca-50 aria-[current=page]:bg-marca-50"
          >
            <span className={`block font-medium ${ruta === p.ruta ? "text-marca-700" : ""}`}>{p.menu}</span>
            {p.resumen ? <span className="block text-xs text-suave">{p.resumen}</span> : null}
          </Link>
        ))}
      </nav>
    </details>
  );
}
