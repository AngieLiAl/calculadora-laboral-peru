import type { ReactNode } from "react";

export const claseInput =
  "mt-1.5 block w-full rounded-xl border border-borde bg-white px-3.5 py-3 text-base text-tinta " +
  "placeholder:text-slate-400 focus:border-marca-600 focus:outline-none focus:ring-4 focus:ring-marca-100";

export function Campo({
  etiqueta,
  ayuda,
  htmlFor,
  children,
}: {
  etiqueta: string;
  ayuda?: ReactNode;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-[0.95rem] font-semibold">
        {etiqueta}
      </label>
      {children}
      {ayuda ? <p className="mt-1.5 text-sm text-suave">{ayuda}</p> : null}
    </div>
  );
}

/** Grupo de botones excluyentes (como radio), cómodo de tocar en el celular. */
export function Opciones<T extends string>({
  etiqueta,
  nombre,
  valor,
  opciones,
  onChange,
  ayuda,
}: {
  etiqueta: string;
  nombre: string;
  valor: T;
  opciones: { valor: T; etiqueta: string }[];
  onChange: (v: T) => void;
  ayuda?: ReactNode;
}) {
  return (
    <fieldset>
      <legend className="block text-[0.95rem] font-semibold">{etiqueta}</legend>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {opciones.map((o) => (
          <label
            key={o.valor}
            className="cursor-pointer rounded-xl border border-borde bg-white px-3.5 py-2.5 text-[0.95rem] has-[:checked]:border-marca-600 has-[:checked]:bg-marca-50 has-[:checked]:font-semibold has-[:checked]:text-marca-800 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-marca-100"
          >
            <input
              type="radio"
              name={nombre}
              value={o.valor}
              checked={valor === o.valor}
              onChange={() => onChange(o.valor)}
              className="sr-only"
            />
            {o.etiqueta}
          </label>
        ))}
      </div>
      {ayuda ? <p className="mt-1.5 text-sm text-suave">{ayuda}</p> : null}
    </fieldset>
  );
}

export function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-5 border-t border-borde pt-5 first:border-t-0 first:pt-0">
      <h3 className="text-sm font-bold uppercase tracking-wide text-marca-700">{titulo}</h3>
      {children}
    </section>
  );
}

export function Aviso({ children, tono = "info" }: { children: ReactNode; tono?: "info" | "error" }) {
  const clase =
    tono === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-marca-100 bg-marca-50 text-marca-800";
  return <div className={`rounded-xl border px-4 py-3 text-[0.95rem] ${clase}`}>{children}</div>;
}
