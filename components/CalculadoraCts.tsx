"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import {
  calcularCtsDelPeriodo,
  depositoQueContiene,
  formatearFecha,
  gratificacionParaCts,
  periodoDeCts,
  soles,
  type DepositoCts,
  type ResultadoCtsDelPeriodo,
} from "@/lib/calculos";
import { leerEntero, leerMonto, textoParaCompartir, useHoy } from "@/lib/formulario";
import type { Regimen } from "@/lib/parametros";
import { SITIO } from "@/lib/sitio";
import { TablaMontos, TarjetaResultado } from "./TarjetaResultado";
import { Aviso, Campo, claseInput, Opciones } from "./ui";

interface Periodo {
  deposito: DepositoCts;
  anio: number;
}

const clave = (p: Periodo) => `${p.deposito}-${p.anio}`;
const MESES_PERIODO: Record<DepositoCts, string> = { mayo: "noviembre a abril", noviembre: "mayo a octubre" };

function etiqueta(p: Periodo, enCurso: boolean): string {
  return `${p.deposito === "mayo" ? "Mayo" : "Noviembre"} ${p.anio} (${MESES_PERIODO[p.deposito]})${enCurso ? " – en curso" : ""}`;
}

/** Dos depósitos ya cerrados y el período en curso. Por defecto, el último depósito. */
function periodosCercanos(hoy: string): { lista: Periodo[]; ultimo: Periodo; enCurso: Periodo } {
  const enCurso = depositoQueContiene(hoy);
  const anterior = (p: Periodo): Periodo =>
    p.deposito === "noviembre" ? { deposito: "mayo", anio: p.anio } : { deposito: "noviembre", anio: p.anio - 1 };
  const ultimo = anterior(enCurso);
  return { lista: [anterior(ultimo), ultimo, enCurso], ultimo, enCurso };
}

interface Formulario {
  periodo: string | null;
  sueldo: string;
  asignacion: "si" | "no";
  otros: string;
  jornada: "si" | "no";
  ingreso: string;
  sigueTrabajando: "si" | "no";
  cese: string;
  regimen: Regimen;
  modoGrati: "calcular" | "escribir";
  grati: string;
  faltas: string;
}

const INICIAL: Formulario = {
  periodo: null,
  sueldo: "",
  asignacion: "no",
  otros: "",
  jornada: "si",
  ingreso: "",
  sigueTrabajando: "si",
  cese: "",
  regimen: "general",
  modoGrati: "calcular",
  grati: "",
  faltas: "",
};

type Salida =
  | { errores: string[] }
  | { menosDeCuatroHoras: true }
  | { resultado: ResultadoCtsDelPeriodo; enCurso: boolean };

function calcular(f: Formulario, periodo: Periodo, enCurso: boolean): Salida {
  if (f.jornada === "no") return { menosDeCuatroHoras: true };
  const errores: string[] = [];
  const sueldo = leerMonto(f.sueldo);
  if (!sueldo) errores.push("Ingresa tu sueldo mensual.");
  if (!f.ingreso) errores.push("Ingresa tu fecha de ingreso.");
  const cese = f.sigueTrabajando === "no" ? f.cese : null;
  if (f.sigueTrabajando === "no" && !f.cese) errores.push("Ingresa la fecha en que dejaste de trabajar.");
  if (cese && f.ingreso && cese < f.ingreso) errores.push("La fecha de cese no puede ser anterior al ingreso.");
  if (f.modoGrati === "escribir" && f.grati.trim() === "") {
    errores.push("Escribe el monto de tu gratificación (sin la bonificación) o elige «Calcularla con mi sueldo».");
  }
  if (errores.length) return { errores };

  const resultado = calcularCtsDelPeriodo({
    deposito: periodo.deposito,
    anio: periodo.anio,
    ingreso: f.ingreso,
    cese,
    sueldo,
    tieneAsignacionFamiliar: f.asignacion === "si",
    otrosIngresos: leerMonto(f.otros),
    regimen: f.regimen,
    faltas: leerEntero(f.faltas),
    gratificacionManual: f.modoGrati === "escribir" ? leerMonto(f.grati) : null,
  });
  return { resultado, enCurso: enCurso && !resultado.trunca };
}

export function CalculadoraCts() {
  const hoy = useHoy();
  const [f, setF] = useState<Formulario>(INICIAL);
  const [calculado, setCalculado] = useState(false);
  const resultadosRef = useRef<HTMLDivElement>(null);
  const cambiar = <K extends keyof Formulario>(campo: K, valor: Formulario[K]) =>
    setF((previo) => ({ ...previo, [campo]: valor }));

  const { lista, ultimo, enCurso } = periodosCercanos(hoy ?? SITIO.revisado);
  const periodo = lista.find((p) => clave(p) === f.periodo) ?? ultimo;
  const esEnCurso = clave(periodo) === clave(enCurso);
  const rango = periodoDeCts(periodo.deposito, periodo.anio);
  const grati = gratificacionParaCts(periodo.deposito, periodo.anio);
  const nombreGrati = `${grati.tipo} ${grati.anio}`;
  const salida = calculado ? calcular(f, periodo, esEnCurso) : null;

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    setCalculado(true);
    setTimeout(() => resultadosRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }

  return (
    <div>
      <form onSubmit={enviar} noValidate className="space-y-5 rounded-2xl border border-borde bg-white p-5 shadow-sm sm:p-6">
        <Campo
          etiqueta="¿Qué depósito de CTS quieres calcular?"
          htmlFor="c-periodo"
          ayuda={`Cubre del ${formatearFecha(rango.inicio)} al ${formatearFecha(rango.fin)}.`}
        >
          <select
            id="c-periodo"
            className={claseInput}
            value={clave(periodo)}
            onChange={(e) => cambiar("periodo", e.target.value)}
          >
            {lista.map((p) => (
              <option key={clave(p)} value={clave(p)}>
                {etiqueta(p, clave(p) === clave(enCurso))}
              </option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Sueldo mensual bruto (S/)" htmlFor="c-sueldo">
          <input
            id="c-sueldo"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Ej. 2500"
            className={claseInput}
            value={f.sueldo}
            onChange={(e) => cambiar("sueldo", e.target.value)}
          />
        </Campo>
        <Opciones
          etiqueta="¿Recibes asignación familiar?"
          nombre="c-asignacion"
          valor={f.asignacion}
          onChange={(v) => cambiar("asignacion", v)}
          opciones={[
            { valor: "si", etiqueta: "Sí" },
            { valor: "no", etiqueta: "No" },
          ]}
          ayuda="Corresponde si tienes hijos menores de 18 años (o hasta 24 si estudian)."
        />
        <Campo
          etiqueta="Otros ingresos fijos al mes (opcional)"
          htmlFor="c-otros"
          ayuda="Bonos o comisiones regulares. No incluyas movilidad ni utilidades."
        >
          <input
            id="c-otros"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Ej. 200"
            className={claseInput}
            value={f.otros}
            onChange={(e) => cambiar("otros", e.target.value)}
          />
        </Campo>
        <Opciones
          etiqueta="¿Trabajas 4 horas diarias o más, en promedio?"
          nombre="c-jornada"
          valor={f.jornada}
          onChange={(v) => cambiar("jornada", v)}
          opciones={[
            { valor: "si", etiqueta: "Sí" },
            { valor: "no", etiqueta: "No, menos de 4 horas" },
          ]}
        />
        <Campo etiqueta="Fecha de ingreso" htmlFor="c-ingreso">
          <input
            id="c-ingreso"
            type="date"
            className={claseInput}
            value={f.ingreso}
            onChange={(e) => cambiar("ingreso", e.target.value)}
          />
        </Campo>
        <Opciones
          etiqueta="¿Sigues trabajando ahí?"
          nombre="c-sigue"
          valor={f.sigueTrabajando}
          onChange={(v) => cambiar("sigueTrabajando", v)}
          opciones={[
            { valor: "si", etiqueta: "Sí" },
            { valor: "no", etiqueta: "No, ya cesé" },
          ]}
        />
        {f.sigueTrabajando === "no" ? (
          <Campo etiqueta="Último día trabajado" htmlFor="c-cese" ayuda="Si cesaste dentro del período, se calcula la CTS trunca.">
            <input
              id="c-cese"
              type="date"
              className={claseInput}
              value={f.cese}
              min={f.ingreso || undefined}
              onChange={(e) => cambiar("cese", e.target.value)}
            />
          </Campo>
        ) : null}
        <Opciones
          etiqueta="Régimen laboral"
          nombre="c-regimen"
          valor={f.regimen}
          onChange={(v) => cambiar("regimen", v)}
          opciones={[
            { valor: "general", etiqueta: "General" },
            { valor: "pequena", etiqueta: "Pequeña empresa" },
            { valor: "micro", etiqueta: "Microempresa" },
          ]}
          ayuda="Si no sabes, elige General."
        />
        <Opciones
          etiqueta={`Gratificación de ${nombreGrati}`}
          nombre="c-modo-grati"
          valor={f.modoGrati}
          onChange={(v) => cambiar("modoGrati", v)}
          opciones={[
            { valor: "calcular", etiqueta: "Calcularla con mi sueldo" },
            { valor: "escribir", etiqueta: "Escribir el monto" },
          ]}
          ayuda={`La CTS suma 1/6 de la gratificación de ${nombreGrati}. Si te pagaron otro monto, escríbelo.`}
        />
        {f.modoGrati === "escribir" ? (
          <Campo
            etiqueta={`Monto de tu gratificación de ${nombreGrati} (S/)`}
            htmlFor="c-grati"
            ayuda="Solo la gratificación, sin la bonificación extraordinaria del 9 %. Si no recibiste, escribe 0."
          >
            <input
              id="c-grati"
              inputMode="decimal"
              autoComplete="off"
              placeholder="Ej. 2500"
              className={claseInput}
              value={f.grati}
              onChange={(e) => cambiar("grati", e.target.value)}
            />
          </Campo>
        ) : null}
        <Campo
          etiqueta="Faltas injustificadas en el período"
          htmlFor="c-faltas"
          ayuda="Déjalo vacío si no faltaste sin justificación."
        >
          <input
            id="c-faltas"
            inputMode="numeric"
            placeholder="0"
            className={claseInput}
            value={f.faltas}
            onChange={(e) => cambiar("faltas", e.target.value)}
          />
        </Campo>
        <button
          type="submit"
          className="w-full rounded-xl bg-marca-700 px-5 py-3.5 text-lg font-bold text-white shadow-sm hover:bg-marca-800 focus:outline-none focus:ring-4 focus:ring-marca-100"
        >
          {calculado ? "Volver a calcular" : "Calcular mi CTS"}
        </button>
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
        {salida && "menosDeCuatroHoras" in salida ? (
          <div className="mt-6">
            <Aviso>
              Si trabajas menos de 4 horas diarias en promedio, la ley no te da CTS (art. 4 del TUO de la Ley de CTS). Sí
              tienes gratificaciones. Lo que cuenta es la jornada real en promedio, no solo lo que diga el contrato.
            </Aviso>
          </div>
        ) : null}
        {salida && "resultado" in salida ? <ResultadoCtsVista r={salida.resultado} enCurso={salida.enCurso} /> : null}
      </div>
    </div>
  );
}

function ResultadoCtsVista({ r, enCurso }: { r: ResultadoCtsDelPeriodo; enCurso: boolean }) {
  const { meses, dias } = r.tiempoComputable;
  const tiempo = [meses ? `${meses} ${meses === 1 ? "mes" : "meses"}` : "", dias ? `${dias} ${dias === 1 ? "día" : "días"}` : ""]
    .filter(Boolean)
    .join(" y ");
  const g = r.gratificacionUsada;
  const remuneracionBase = r.remuneracionComputable - r.sextoGratificacion;
  const notas = [...r.notas];
  if (enCurso) {
    notas.unshift(
      `Este período aún no termina: el monto supone que sigues trabajando hasta el ${formatearFecha(r.periodoFin)}.`,
    );
  }
  if (r.aplica && g.calculada && g.monto > 0) {
    notas.push(
      `Se usó una gratificación de ${g.tipo} ${g.anio} de ${soles(g.monto)}, calculada con tu sueldo. Si te pagaron otro monto, elige «Escribir el monto».`,
    );
  }
  const texto = textoParaCompartir([`${r.titulo}: ${soles(r.monto)}`], "/cts");
  return (
    <section aria-label="Resultado" className="mt-8 space-y-4">
      <TarjetaResultado
        titulo={r.titulo}
        monto={r.monto}
        destacado
        descripcion={
          r.aplica && r.monto > 0
            ? `${tiempo} computables · ${r.trunca ? "se paga" : "se deposita"} hasta el ${formatearFecha(r.fechaPago)}`
            : undefined
        }
        pasos={r.pasos}
        notas={notas}
        normas={r.normas}
        textoCompartir={r.monto > 0 ? texto : undefined}
      >
        {r.aplica && r.monto > 0 ? (
          <TablaMontos
            filas={[
              { concepto: "Sueldo y otros pagos fijos", monto: remuneracionBase },
              {
                concepto: `1/6 de la gratificación de ${g.tipo} ${g.anio}`,
                detalle: `${soles(g.monto)} ÷ 6`,
                monto: r.sextoGratificacion,
              },
            ]}
            total={{ concepto: "Remuneración computable", monto: r.remuneracionComputable }}
          />
        ) : null}
      </TarjetaResultado>
      <p className="text-sm text-suave">
        ¿Quieres ver también tu gratificación, vacaciones y sueldo neto?{" "}
        <Link href="/" className="font-semibold text-marca-700 underline underline-offset-2">
          Usa la calculadora completa
        </Link>
        .
      </p>
    </section>
  );
}
