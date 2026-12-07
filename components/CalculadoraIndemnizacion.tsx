"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import {
  calcularIndemnizacion,
  describirTiempo,
  soles,
  tiempoEntre,
  type ResultadoIndemnizacion,
  type TipoContrato,
} from "@/lib/calculos";
import { leerMonto, textoParaCompartir } from "@/lib/formulario";
import { asignacionFamiliarVigente, type Regimen } from "@/lib/parametros";
import { TarjetaResultado } from "./TarjetaResultado";
import { Aviso, Campo, claseInput, Opciones } from "./ui";

type Motivo = "sin_causa" | "con_causa" | "otro";

interface Formulario {
  motivo: Motivo;
  jornada: "si" | "no";
  sueldo: string;
  asignacion: "si" | "no";
  otros: string;
  ingreso: string;
  cese: string;
  tipoContrato: TipoContrato;
  finContrato: string;
  regimen: Regimen;
}

const INICIAL: Formulario = {
  motivo: "sin_causa",
  jornada: "si",
  sueldo: "",
  asignacion: "no",
  otros: "",
  ingreso: "",
  cese: "",
  tipoContrato: "indeterminado",
  finContrato: "",
  regimen: "general",
};

type Salida =
  | { errores: string[] }
  | { aviso: "otro" | "jornada" }
  | { resultado: ResultadoIndemnizacion; conCausa: boolean; tiempo: string };

function calcular(f: Formulario): Salida {
  if (f.motivo === "otro") return { aviso: "otro" };
  if (f.jornada === "no") return { aviso: "jornada" };
  const errores: string[] = [];
  const sueldo = leerMonto(f.sueldo);
  if (!sueldo) errores.push("Ingresa tu sueldo mensual.");
  if (!f.ingreso) errores.push("Ingresa tu fecha de ingreso.");
  if (!f.cese) errores.push("Ingresa la fecha del despido (tu último día de trabajo).");
  if (f.ingreso && f.cese && f.cese < f.ingreso) errores.push("La fecha del despido no puede ser anterior al ingreso.");
  if (f.tipoContrato === "plazo_fijo" && f.regimen === "general") {
    if (!f.finContrato) errores.push("Ingresa la fecha en que terminaba tu contrato.");
    else if (f.cese && f.finContrato <= f.cese) errores.push("La fecha de fin del contrato debe ser posterior al despido.");
  }
  if (errores.length) return { errores };

  const resultado = calcularIndemnizacion({
    ingreso: f.ingreso,
    cese: f.cese,
    remuneracion: {
      sueldo,
      asignacionFamiliar: f.asignacion === "si" ? asignacionFamiliarVigente(f.cese) : 0,
      otros: leerMonto(f.otros),
    },
    regimen: f.regimen,
    tipoContrato: f.tipoContrato,
    finContrato: f.tipoContrato === "plazo_fijo" ? f.finContrato : null,
  });
  return { resultado, conCausa: f.motivo === "con_causa", tiempo: describirTiempo(tiempoEntre(f.ingreso, f.cese)) };
}

export function CalculadoraIndemnizacion() {
  const [f, setF] = useState<Formulario>(INICIAL);
  const [calculado, setCalculado] = useState(false);
  const resultadosRef = useRef<HTMLDivElement>(null);
  const cambiar = <K extends keyof Formulario>(campo: K, valor: Formulario[K]) =>
    setF((previo) => ({ ...previo, [campo]: valor }));
  const salida = calculado ? calcular(f) : null;

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    setCalculado(true);
    setTimeout(() => resultadosRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }

  return (
    <div>
      <form onSubmit={enviar} noValidate className="space-y-5 rounded-2xl border border-borde bg-white p-5 shadow-sm sm:p-6">
        <Opciones
          etiqueta="¿Cómo terminó tu trabajo?"
          nombre="i-motivo"
          valor={f.motivo}
          onChange={(v) => cambiar("motivo", v)}
          opciones={[
            { valor: "sin_causa", etiqueta: "Me despidieron sin causa" },
            { valor: "con_causa", etiqueta: "Me despidieron por una falta" },
            { valor: "otro", etiqueta: "Renuncié o terminó mi contrato" },
          ]}
        />
        <Opciones
          etiqueta="¿Trabajabas 4 horas diarias o más?"
          nombre="i-jornada"
          valor={f.jornada}
          onChange={(v) => cambiar("jornada", v)}
          opciones={[
            { valor: "si", etiqueta: "Sí" },
            { valor: "no", etiqueta: "No, menos de 4 horas" },
          ]}
        />
        <Campo etiqueta="Sueldo mensual bruto (S/)" htmlFor="i-sueldo" ayuda="El que tenías al momento del despido.">
          <input
            id="i-sueldo"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Ej. 2500"
            className={claseInput}
            value={f.sueldo}
            onChange={(e) => cambiar("sueldo", e.target.value)}
          />
        </Campo>
        <Opciones
          etiqueta="¿Recibías asignación familiar?"
          nombre="i-asignacion"
          valor={f.asignacion}
          onChange={(v) => cambiar("asignacion", v)}
          opciones={[
            { valor: "si", etiqueta: "Sí" },
            { valor: "no", etiqueta: "No" },
          ]}
          ayuda="Se suma la vigente en la fecha del despido (10 % de la remuneración mínima)."
        />
        <Campo
          etiqueta="Otros ingresos fijos al mes (opcional)"
          htmlFor="i-otros"
          ayuda="Bonos o comisiones que recibías todos los meses. Déjalo vacío si no tenías."
        >
          <input
            id="i-otros"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Ej. 200"
            className={claseInput}
            value={f.otros}
            onChange={(e) => cambiar("otros", e.target.value)}
          />
        </Campo>
        <Campo etiqueta="Fecha de ingreso" htmlFor="i-ingreso">
          <input
            id="i-ingreso"
            type="date"
            className={claseInput}
            value={f.ingreso}
            onChange={(e) => cambiar("ingreso", e.target.value)}
          />
        </Campo>
        <Campo etiqueta="Fecha del despido (último día trabajado)" htmlFor="i-cese">
          <input
            id="i-cese"
            type="date"
            className={claseInput}
            value={f.cese}
            min={f.ingreso || undefined}
            onChange={(e) => cambiar("cese", e.target.value)}
          />
        </Campo>
        <Opciones
          etiqueta="Régimen laboral"
          nombre="i-regimen"
          valor={f.regimen}
          onChange={(v) => cambiar("regimen", v)}
          opciones={[
            { valor: "general", etiqueta: "General" },
            { valor: "pequena", etiqueta: "Pequeña empresa" },
            { valor: "micro", etiqueta: "Microempresa" },
          ]}
          ayuda="Si no sabes, elige General. Solo es pequeña o microempresa si está inscrita en el REMYPE."
        />
        <Opciones
          etiqueta="Tipo de contrato"
          nombre="i-contrato"
          valor={f.tipoContrato}
          onChange={(v) => cambiar("tipoContrato", v)}
          opciones={[
            { valor: "indeterminado", etiqueta: "Indeterminado" },
            { valor: "plazo_fijo", etiqueta: "A plazo fijo" },
          ]}
          ayuda="Si no firmaste contrato o no tiene fecha de fin, es indeterminado."
        />
        {f.tipoContrato === "plazo_fijo" && f.regimen === "general" ? (
          <Campo
            etiqueta="¿Hasta qué fecha era tu contrato?"
            htmlFor="i-fin"
            ayuda="La fecha de fin del contrato o de la última renovación firmada."
          >
            <input
              id="i-fin"
              type="date"
              className={claseInput}
              value={f.finContrato}
              min={f.cese || undefined}
              onChange={(e) => cambiar("finContrato", e.target.value)}
            />
          </Campo>
        ) : null}
        <button
          type="submit"
          className="w-full rounded-xl bg-marca-700 px-5 py-3.5 text-lg font-bold text-white shadow-sm hover:bg-marca-800 focus:outline-none focus:ring-4 focus:ring-marca-100"
        >
          {calculado ? "Volver a calcular" : "Calcular mi indemnización"}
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
        {salida && "aviso" in salida ? (
          <div className="mt-6">
            <Aviso>
              {salida.aviso === "otro" ? (
                <>
                  Si renunciaste, terminó tu contrato en la fecha pactada o acordaron el cese, no corresponde
                  indemnización por despido. Sí te deben tus beneficios truncos: calcúlalos con la{" "}
                  <Link href="/liquidacion" className="font-semibold underline underline-offset-2">
                    calculadora de liquidación
                  </Link>
                  .
                </>
              ) : (
                <>
                  La protección contra el despido arbitrario es para quienes trabajan 4 horas diarias o más (art. 22 del
                  D.S. 003-97-TR). Igual te deben tus beneficios: revísalos con la{" "}
                  <Link href="/liquidacion" className="font-semibold underline underline-offset-2">
                    calculadora de liquidación
                  </Link>
                  .
                </>
              )}
            </Aviso>
          </div>
        ) : null}
        {salida && "resultado" in salida ? <Resultado {...salida} /> : null}
      </div>
    </div>
  );
}

function Resultado({ resultado: r, conCausa, tiempo }: { resultado: ResultadoIndemnizacion; conCausa: boolean; tiempo: string }) {
  const notas = [...r.notas];
  if (conCausa) {
    notas.unshift(
      "Si el despido fue por una falta grave comprobada, no hay indemnización. Este monto corresponde solo si la empresa no expresó la causa o no puede probarla en un juicio (art. 34 del D.S. 003-97-TR).",
    );
  }
  return (
    <section aria-label="Resultado" className="mt-8 space-y-4">
      {conCausa ? (
        <Aviso>
          Si la falta está comprobada, no corresponde indemnización. Abajo ves cuánto sería si el despido se declara
          arbitrario.
        </Aviso>
      ) : null}
      <TarjetaResultado
        titulo={r.titulo}
        monto={r.aplica ? r.monto : undefined}
        destacado
        descripcion={
          r.aplica
            ? `Tiempo de servicios: ${tiempo}. Remuneración mensual: ${soles(r.remuneracionOrdinaria)}.${r.topeAplicado ? " Se aplicó el tope." : ""}`
            : r.pasos[r.pasos.length - 1]
        }
        pasos={r.pasos}
        notas={notas}
        normas={r.normas}
        textoCompartir={
          r.aplica ? textoParaCompartir([`Indemnización por despido arbitrario: ${soles(r.monto)}`], "/indemnizacion") : undefined
        }
      />
      <p className="text-sm text-suave">
        La indemnización se suma a tus beneficios truncos (gratificación, CTS y vacaciones).{" "}
        <Link href="/liquidacion" className="font-semibold text-marca-700 underline underline-offset-2">
          Calcula toda tu liquidación
        </Link>
        .
      </p>
    </section>
  );
}
