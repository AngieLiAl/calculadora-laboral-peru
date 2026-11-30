"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Menú desplegable para celular: se cierra solo al cambiar de página. */
export function MenuMovil({ enlaces }: { enlaces: { ruta: string; menu: string }[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const ruta = usePathname();

  useEffect(() => {
    ref.current?.removeAttribute("open");
  }, [ruta]);

  return (
    <details ref={ref} className="relative sm:hidden">
      <summary className="cursor-pointer rounded-lg border border-borde px-3 py-1.5 text-sm font-medium">Menú</summary>
      <nav aria-label="Calculadoras" className="absolute right-0 mt-2 w-60 rounded-xl border border-borde bg-white p-2 shadow-lg">
        {enlaces.map((p) => (
          <Link
            key={p.ruta}
            href={p.ruta}
            aria-current={ruta === p.ruta ? "page" : undefined}
            className="block rounded-lg px-3 py-2.5 hover:bg-marca-50 aria-[current=page]:font-semibold aria-[current=page]:text-marca-700"
          >
            {p.menu}
          </Link>
        ))}
      </nav>
    </details>
  );
}
