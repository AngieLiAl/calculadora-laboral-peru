"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import {
  calcularGratificacion,
  crear,
  partes,
  porcentaje,
  soles,
  type ResultadoGratificacion,
  type Seguro,
  type TipoGratificacion,
} from "@/lib/calculos";
import { leerEntero, leerMonto, textoParaCompartir, useHoy } from "@/lib/formulario";
import { asignacionFamiliarVigente, type Regimen } from "@/lib/parametros";
import { SITIO } from "@/lib/sitio";
import { TablaMontos, TarjetaResultado } from "./TarjetaResultado";
import { Aviso, Campo, claseInput, Opciones } from "./ui";

interface Periodo {
  tipo: TipoGratificacion;
  anio: number;
}

const clave = (p: Periodo) => `${p.tipo}-${p.anio}`;
const etiqueta = (p: Periodo) =>
  p.tipo === "julio" ? `Julio ${p.anio} (Fiestas Patrias)` : `Diciembre ${p.anio} (Navidad)`;

/** Semestre anterior, actual y siguiente según la fecha de hoy. */
function periodosCercanos(hoy: string): { lista: Periodo[]; actual: Periodo } {
  const { anio, mes } = partes(hoy);
  const actual: Periodo = mes <= 6 ? { tipo: "julio", anio } : { tipo: "diciembre", anio };
  const anterior: Periodo = actual.tipo === "julio" ? { tipo: "diciembre", anio: anio - 1 } : { tipo: "julio", anio };
  const siguiente: Periodo = actual.tipo === "julio" ? { tipo: "diciembre", anio } : { tipo: "julio", anio: anio + 1 };
  return { lista: [anterior, actual, siguiente], actual };
}

interface Formulario {
  periodo: string | null;
  sueldo: string;
  asignacion: "si" | "no";
  otros: string;
  ingreso: string;
  sigueTrabajando: "si" | "no";
  cese: string;
  regimen: Regimen;
  seguro: Seguro;
  faltas: string;
}

const INICIAL: Formulario = {
  periodo: null,
  sueldo: "",
  asignacion: "no",
  otros: "",
  ingreso: "",
  sigueTrabajando: "si",
  cese: "",
  regimen: "general",
  seguro: "essalud",
  faltas: "",
};

function calcular(f: Formulario, periodo: Periodo): { resultado: ResultadoGratificacion | null; errores: string[] } {
  const errores: string[] = [];
  const sueldo = leerMonto(f.sueldo);
  if (!sueldo) errores.push("Ingresa tu sueldo mensual.");
  if (!f.ingreso) errores.push("Ingresa tu fecha de ingreso.");
  const cese = f.sigueTrabajando === "no" ? f.cese : null;
  if (f.sigueTrabajando === "no" && !f.cese) errores.push("Ingresa la fecha en que dejaste de trabajar.");
  if (cese && f.ingreso && cese < f.ingreso) errores.push("La fecha de cese no puede ser anterior al ingreso.");
  if (errores.length) return { resultado: null, errores };

  // Remuneración vigente al 30 de junio / 30 de noviembre (o al cese, si fue antes).
  const fechaCalculo = periodo.tipo === "julio" ? crear(periodo.anio, 6, 30) : crear(periodo.anio, 11, 30);
  const fechaAsignacion = cese && cese < fechaCalculo ? cese : fechaCalculo;
  const resultado = calcularGratificacion({
    tipo: periodo.tipo,
    anio: periodo.anio,
    ingreso: f.ingreso,
    cese,
    remuneracion: {
      sueldo,
      asignacionFamiliar: f.asignacion === "si" ? asignacionFamiliarVigente(fechaAsignacion) : 0,
      otros: leerMonto(f.otros),
    },
    regimen: f.regimen,
    seguro: f.seguro,
    faltas: leerEntero(f.faltas),
  });
  return { resultado, errores };
}

export function CalculadoraGratificacion() {
  const hoy = useHoy();
  const [f, setF] = useState<Formulario>(INICIAL);
  const [calculado, setCalculado] = useState(false);
  const resultadosRef = useRef<HTMLDivElement>(null);
  const cambiar = <K extends keyof Formulario>(campo: K, valor: Formulario[K]) =>
    setF((previo) => ({ ...previo, [campo]: valor }));

  const { lista, actual } = periodosCercanos(hoy ?? SITIO.revisado);
  const periodo = lista.find((p) => clave(p) === f.periodo) ?? actual;
  const salida = calculado ? calcular(f, periodo) : null;

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    setCalculado(true);
    setTimeout(() => resultadosRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }

  return (
    <div>
      <form onSubmit={enviar} noValidate className="space-y-5 rounded-2xl border border-borde bg-white p-5 shadow-sm sm:p-6">
        <Campo etiqueta="¿Qué gratificación quieres calcular?" htmlFor="periodo">
          <select
            id="periodo"
            className={claseInput}
            value={clave(periodo)}
            onChange={(e) => cambiar("periodo", e.target.value)}
          >
            {lista.map((p) => (
              <option key={clave(p)} value={clave(p)}>
                {etiqueta(p)}
              </option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Sueldo mensual bruto (S/)" htmlFor="g-sueldo">
          <input
            id="g-sueldo"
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
          nombre="g-asignacion"
          valor={f.asignacion}
          onChange={(v) => cambiar("asignacion", v)}
          opciones={[
            { valor: "si", etiqueta: "Sí" },
            { valor: "no", etiqueta: "No" },
          ]}
          ayuda="Corresponde si tienes hijos menores de 18 años (o hasta 24 si estudian)."
        />
        <Campo etiqueta="Otros ingresos fijos al mes (opcional)" htmlFor="g-otros" ayuda="Bonos o comisiones regulares.">
          <input
            id="g-otros"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Ej. 200"
            className={claseInput}
            value={f.otros}
            onChange={(e) => cambiar("otros", e.target.value)}
          />
        </Campo>
        <Campo etiqueta="Fecha de ingreso" htmlFor="g-ingreso">
          <input
            id="g-ingreso"
            type="date"
            className={claseInput}
            value={f.ingreso}
            onChange={(e) => cambiar("ingreso", e.target.value)}
          />
        </Campo>
        <Opciones
          etiqueta="¿Sigues trabajando ahí?"
          nombre="g-sigue"
          valor={f.sigueTrabajando}
          onChange={(v) => cambiar("sigueTrabajando", v)}
          opciones={[
            { valor: "si", etiqueta: "Sí" },
            { valor: "no", etiqueta: "No, ya cesé" },
          ]}
        />
        {f.sigueTrabajando === "no" ? (
          <Campo etiqueta="Último día trabajado" htmlFor="g-cese" ayuda="Se calculará la gratificación trunca.">
            <input
              id="g-cese"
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
          nombre="g-regimen"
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
          etiqueta="Seguro de salud"
          nombre="g-seguro"
          valor={f.seguro}
          onChange={(v) => cambiar("seguro", v)}
          opciones={[
            { valor: "essalud", etiqueta: "EsSalud (+9 %)" },
            { valor: "eps", etiqueta: "EPS (+6.75 %)" },
          ]}
        />
        <Campo
          etiqueta="Faltas injustificadas en el semestre"
          htmlFor="g-faltas"
          ayuda="Déjalo vacío si no faltaste sin justificación."
        >
          <input
            id="g-faltas"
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
          {calculado ? "Volver a calcular" : "Calcular mi gratificación"}
        </button>
      </form>

      <div ref={resultadosRef} className="scroll-mt-20">
        {salida && salida.errores.length > 0 ? (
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
        {salida?.resultado ? <ResultadoGratificacionVista r={salida.resultado} /> : null}
      </div>
    </div>
  );
}

function ResultadoGratificacionVista({ r }: { r: ResultadoGratificacion }) {
  const texto = textoParaCompartir(
    [
      `${r.titulo}${r.trunca ? " (trunca)" : ""}: ${soles(r.total)}`,
      r.aplica ? `(${soles(r.gratificacion)} + ${soles(r.bonificacion)} de bonificación extraordinaria)` : "",
    ].filter(Boolean),
    "/gratificacion",
  );
  return (
    <section aria-label="Resultado" className="mt-8 space-y-4">
      <TarjetaResultado
        titulo={`${r.titulo}${r.trunca ? " (trunca)" : ""}`}
        monto={r.total}
        destacado
        descripcion={r.aplica && r.meses > 0 ? `${r.meses} de 6 meses completos` : undefined}
        pasos={r.pasos}
        notas={r.notas}
        normas={r.normas}
        textoCompartir={texto}
      >
        {r.aplica && r.total > 0 ? (
          <TablaMontos
            filas={[
              { concepto: "Gratificación", monto: r.gratificacion },
              { concepto: `Bonificación extraordinaria (${porcentaje(r.tasaBonificacion)})`, monto: r.bonificacion },
            ]}
            total={{ concepto: "Total a recibir", monto: r.total }}
          />
        ) : null}
      </TarjetaResultado>
      <p className="text-sm text-suave">
        ¿Quieres ver también tu CTS, vacaciones y sueldo neto?{" "}
        <Link href="/" className="font-semibold text-marca-700 underline underline-offset-2">
          Usa la calculadora completa
        </Link>
        .
      </p>
    </section>
  );
}
