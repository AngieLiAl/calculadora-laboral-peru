"use client";

import { useRef, useState, type FormEvent } from "react";
import { calcularHorasExtras, soles, type ResultadoHorasExtras } from "@/lib/calculos";
import { leerEntero, leerMonto, textoParaCompartir, useHoy } from "@/lib/formulario";
import { asignacionFamiliarVigente, HORAS_EXTRAS } from "@/lib/parametros";
import { SITIO } from "@/lib/sitio";
import { TablaMontos, TarjetaResultado } from "./TarjetaResultado";
import { Aviso, Campo, claseInput, Opciones } from "./ui";

interface Fila {
  horas: string;
  dias: string;
}

interface Formulario {
  sueldo: string;
  asignacion: "si" | "no";
  otros: string;
  jornada: string;
  filas: Fila[];
}

const INICIAL: Formulario = {
  sueldo: "",
  asignacion: "no",
  otros: "",
  jornada: String(HORAS_EXTRAS.jornadaOrdinariaHoras),
  filas: [{ horas: "", dias: "" }],
};

const MAX_FILAS = 5;

/** Horas con decimales: acepta punto o coma ("1.5" o "1,5"). */
function leerHoras(texto: string): number {
  const n = Number(texto.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

const textoHoras = (h: number) => `${Math.round(h * 100) / 100} ${h === 1 ? "hora" : "horas"}`;
const textoDias = (d: number) => `${d} ${d === 1 ? "día" : "días"}`;

type Salida =
  | { errores: string[] }
  | { grupos: { horas: number; dias: number; r: ResultadoHorasExtras }[]; total: number };

function calcular(f: Formulario, asignacion: number): Salida {
  const errores: string[] = [];
  const sueldo = leerMonto(f.sueldo);
  const jornada = leerHoras(f.jornada);
  if (!sueldo) errores.push("Ingresa tu sueldo mensual.");
  if (!jornada || jornada > 12) errores.push("Ingresa las horas de tu jornada diaria (normalmente 8).");
  const grupos = f.filas
    .map((x) => ({ horas: leerHoras(x.horas), dias: leerEntero(x.dias) }))
    .filter((x) => x.horas > 0 || x.dias > 0);
  if (!grupos.length) errores.push("Ingresa cuántas horas extras hiciste y en cuántos días.");
  for (const g of grupos) {
    if (!g.horas) errores.push("Falta indicar las horas extras por día en una de las filas.");
    else if (!g.dias) errores.push("Falta indicar el número de días en una de las filas.");
    else if (g.horas + (jornada || 0) > 24) errores.push("Las horas extras de un día no pueden sumar más de 24 horas con tu jornada.");
  }
  if (errores.length) return { errores: [...new Set(errores)] };

  const remuneracion = { sueldo, asignacionFamiliar: f.asignacion === "si" ? asignacion : 0, otros: leerMonto(f.otros) };
  const resultados = grupos.map((g) => ({
    ...g,
    r: calcularHorasExtras({ remuneracion, horasJornada: jornada, horasPorDia: g.horas, dias: g.dias }),
  }));
  const total = Math.round(resultados.reduce((s, g) => s + g.r.monto25 + g.r.monto35, 0) * 100) / 100;
  return { grupos: resultados, total };
}

export function CalculadoraHorasExtras() {
  const hoy = useHoy() ?? SITIO.revisado;
  const asignacion = asignacionFamiliarVigente(hoy);
  const [f, setF] = useState<Formulario>(INICIAL);
  const [calculado, setCalculado] = useState(false);
  const resultadosRef = useRef<HTMLDivElement>(null);
  const cambiar = <K extends keyof Formulario>(campo: K, valor: Formulario[K]) =>
    setF((previo) => ({ ...previo, [campo]: valor }));
  const cambiarFila = (i: number, campo: keyof Fila, valor: string) =>
    setF((previo) => ({ ...previo, filas: previo.filas.map((x, j) => (j === i ? { ...x, [campo]: valor } : x)) }));
  const salida = calculado ? calcular(f, asignacion) : null;

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    setCalculado(true);
    setTimeout(() => resultadosRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }

  return (
    <div>
      <form onSubmit={enviar} noValidate className="space-y-5 rounded-2xl border border-borde bg-white p-5 shadow-sm sm:p-6">
        <Campo etiqueta="Sueldo mensual bruto (S/)" htmlFor="h-sueldo" ayuda="El monto de tu contrato, antes de descuentos.">
          <input
            id="h-sueldo"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Ej. 1500"
            className={claseInput}
            value={f.sueldo}
            onChange={(e) => cambiar("sueldo", e.target.value)}
          />
        </Campo>
        <Opciones
          etiqueta="¿Recibes asignación familiar?"
          nombre="h-asignacion"
          valor={f.asignacion}
          onChange={(v) => cambiar("asignacion", v)}
          opciones={[
            { valor: "si", etiqueta: "Sí" },
            { valor: "no", etiqueta: "No" },
          ]}
          ayuda={`Corresponde si tienes hijos menores de 18 años (o hasta 24 si estudian). Hoy es ${soles(asignacion)} al mes.`}
        />
        <Campo
          etiqueta="Otros ingresos fijos al mes (opcional)"
          htmlFor="h-otros"
          ayuda="Solo pagos fijos de todos los meses. No incluyas comisiones o bonos que cambian."
        >
          <input
            id="h-otros"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Ej. 200"
            className={claseInput}
            value={f.otros}
            onChange={(e) => cambiar("otros", e.target.value)}
          />
        </Campo>
        <Campo
          etiqueta="Horas de tu jornada diaria"
          htmlFor="h-jornada"
          ayuda="Normalmente 8. Si tu jornada es más corta (por ejemplo, 6 horas), escribe ese número."
        >
          <input
            id="h-jornada"
            inputMode="decimal"
            autoComplete="off"
            className={claseInput}
            value={f.jornada}
            onChange={(e) => cambiar("jornada", e.target.value)}
          />
        </Campo>

        <fieldset className="space-y-3 rounded-xl bg-fondo p-4">
          <legend className="sr-only">Horas extras trabajadas</legend>
          <p className="font-semibold">Horas extras trabajadas</p>
          <p className="text-sm text-suave">
            Escribe cuántas horas extras hiciste por día y en cuántos días. Si algunos días hiciste más horas que otros,
            agrega otra fila. Media hora = 0.5.
          </p>
          {f.filas.map((fila, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-end gap-3">
              <Campo etiqueta="Horas por día" htmlFor={`h-horas-${i}`}>
                <input
                  id={`h-horas-${i}`}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Ej. 2"
                  className={claseInput}
                  value={fila.horas}
                  onChange={(e) => cambiarFila(i, "horas", e.target.value)}
                />
              </Campo>
              <Campo etiqueta="Número de días" htmlFor={`h-dias-${i}`}>
                <input
                  id={`h-dias-${i}`}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="Ej. 10"
                  className={claseInput}
                  value={fila.dias}
                  onChange={(e) => cambiarFila(i, "dias", e.target.value)}
                />
              </Campo>
              {f.filas.length > 1 ? (
                <button
                  type="button"
                  aria-label={`Quitar fila ${i + 1}`}
                  className="mb-1 rounded-lg px-3 py-2 text-xl leading-none text-suave hover:bg-white hover:text-red-700"
                  onClick={() => cambiar("filas", f.filas.filter((_, j) => j !== i))}
                >
                  ×
                </button>
              ) : (
                <span className="w-10" aria-hidden="true" />
              )}
            </div>
          ))}
          {f.filas.length < MAX_FILAS ? (
            <button
              type="button"
              className="text-sm font-semibold text-marca-700 underline underline-offset-2"
              onClick={() => cambiar("filas", [...f.filas, { horas: "", dias: "" }])}
            >
              + Agregar otra fila
            </button>
          ) : null}
        </fieldset>

        <button
          type="submit"
          className="w-full rounded-xl bg-marca-700 px-5 py-3.5 text-lg font-bold text-white shadow-sm hover:bg-marca-800 focus:outline-none focus:ring-4 focus:ring-marca-100"
        >
          {calculado ? "Volver a calcular" : "Calcular mis horas extras"}
        </button>
        <p className="text-center text-sm text-suave">
          Tus datos no salen de tu celular o computadora: el cálculo se hace aquí mismo.
        </p>
      </form>

      <div ref={resultadosRef} className="scroll-mt-20">
        {salida && "errores" in salida ? (
          <div className="mt-6">
            <Aviso tono="error">
              <ul className="list-disc pl-5">
                {salida.errores.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </Aviso>
          </div>
        ) : null}
        {salida && "grupos" in salida ? <Resultado {...salida} /> : null}
      </div>
    </div>
  );
}

function Resultado({
  grupos,
  total,
}: {
  grupos: { horas: number; dias: number; r: ResultadoHorasExtras }[];
  total: number;
}) {
  const primero = grupos[0].r;
  const horas25 = grupos.reduce((s, g) => s + g.r.horasAl25, 0);
  const horas35 = grupos.reduce((s, g) => s + g.r.horasAl35, 0);
  const pasos = [
    ...primero.pasos.slice(0, 4),
    ...grupos.map(
      (g) =>
        `${textoDias(g.dias)} con ${textoHoras(g.horas)} extras: ` +
        [
          g.r.horasAl25 > 0 ? `${textoHoras(g.r.horasAl25)} × ${soles(g.r.valorHoraExtra25)}` : null,
          g.r.horasAl35 > 0 ? `${textoHoras(g.r.horasAl35)} × ${soles(g.r.valorHoraExtra35)}` : null,
        ]
          .filter(Boolean)
          .join(" + ") +
        ` = ${soles(g.r.monto25 + g.r.monto35)}.`,
    ),
    `Total por horas extras: ${soles(total)}.`,
  ];
  const monto25 = Math.round(grupos.reduce((s, g) => s + g.r.monto25, 0) * 100) / 100;
  const monto35 = Math.round(grupos.reduce((s, g) => s + g.r.monto35, 0) * 100) / 100;
  const filas = [
    ...(horas25 > 0
      ? [{ concepto: `${textoHoras(horas25)} con 25 %`, detalle: `${soles(primero.valorHoraExtra25)} cada una`, monto: monto25 }]
      : []),
    ...(horas35 > 0
      ? [{ concepto: `${textoHoras(horas35)} con 35 %`, detalle: `${soles(primero.valorHoraExtra35)} cada una`, monto: monto35 }]
      : []),
  ];
  const texto = textoParaCompartir([`Mis horas extras: ${soles(total)} (${textoHoras(horas25 + horas35)}).`], "/horas-extras");

  return (
    <section aria-label="Resultado" className="mt-8 space-y-4">
      <TarjetaResultado
        titulo="Pago por tus horas extras"
        monto={total}
        destacado
        descripcion={`Tu hora normal vale ${soles(primero.valorHora)}. Las 2 primeras horas extras de cada día valen ${soles(primero.valorHoraExtra25)} y las siguientes ${soles(primero.valorHoraExtra35)}.`}
        pasos={pasos}
        notas={primero.notas}
        normas={primero.normas}
        textoCompartir={texto}
      >
        <TablaMontos filas={filas} total={{ concepto: "Total", monto: total }} />
      </TarjetaResultado>
    </section>
  );
}
