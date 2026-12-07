"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import {
  calcularSueldoNeto,
  crear,
  nombreMes,
  NOTA_COMISION_AFP,
  partes,
  soles,
  TIPOS_COMISION_AFP,
  type ResultadoSueldoNeto,
  type Seguro,
  type SistemaPension,
} from "@/lib/calculos";
import { leerMonto, textoParaCompartir, useHoy } from "@/lib/formulario";
import { AFP, asignacionFamiliarVigente, type NombreAfp, type Regimen } from "@/lib/parametros";
import { SITIO } from "@/lib/sitio";
import { TablaMontos, TarjetaResultado } from "./TarjetaResultado";
import { Aviso, Campo, claseInput, Opciones } from "./ui";

interface Formulario {
  sueldo: string;
  asignacion: "si" | "no";
  otros: string;
  pension: "afp" | "onp" | "ninguno";
  afp: NombreAfp;
  comision: "saldo" | "flujo";
  mesInicio: string;
  regimen: Regimen;
  seguro: Seguro;
}

const INICIAL: Formulario = {
  sueldo: "",
  asignacion: "no",
  otros: "",
  pension: "afp",
  afp: "habitat",
  comision: "saldo",
  mesInicio: "1",
  regimen: "general",
  seguro: "essalud",
};

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function CalculadoraSueldoNeto() {
  const hoy = useHoy() ?? SITIO.revisado;
  const { anio, mes: mesActual } = partes(hoy);
  const [f, setF] = useState<Formulario>(INICIAL);
  const [calculado, setCalculado] = useState(false);
  const resultadosRef = useRef<HTMLDivElement>(null);
  const cambiar = <K extends keyof Formulario>(campo: K, valor: Formulario[K]) =>
    setF((previo) => ({ ...previo, [campo]: valor }));

  const sueldo = leerMonto(f.sueldo);
  const mesInicio = Number(f.mesInicio);
  const mes = Math.max(mesActual, mesInicio);
  const error = calculado && !sueldo ? "Ingresa tu sueldo mensual." : null;
  const sistema: SistemaPension =
    f.pension === "afp" ? { tipo: "afp", afp: f.afp, comision: f.comision } : { tipo: f.pension };
  const resultado =
    calculado && sueldo
      ? calcularSueldoNeto({
          remuneracion: {
            sueldo,
            asignacionFamiliar: f.asignacion === "si" ? asignacionFamiliarVigente(hoy) : 0,
            otros: leerMonto(f.otros),
          },
          sistema,
          regimen: f.regimen,
          seguro: f.seguro,
          anio,
          mes,
          ingreso: mesInicio > 1 ? crear(anio, mesInicio, 1) : undefined,
        })
      : null;

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    setCalculado(true);
    setTimeout(() => resultadosRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }

  return (
    <div>
      <form onSubmit={enviar} noValidate className="space-y-5 rounded-2xl border border-borde bg-white p-5 shadow-sm sm:p-6">
        <Campo etiqueta="Sueldo mensual bruto (S/)" htmlFor="n-sueldo" ayuda="El monto de tu contrato, antes de descuentos.">
          <input
            id="n-sueldo"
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
          nombre="n-asignacion"
          valor={f.asignacion}
          onChange={(v) => cambiar("asignacion", v)}
          opciones={[
            { valor: "si", etiqueta: "Sí" },
            { valor: "no", etiqueta: "No" },
          ]}
          ayuda={`Corresponde si tienes hijos menores de 18 años (o hasta 24 si estudian). Hoy es ${soles(asignacionFamiliarVigente(hoy))} al mes.`}
        />
        <Campo
          etiqueta="Otros ingresos fijos al mes (opcional)"
          htmlFor="n-otros"
          ayuda="Bonos o comisiones que recibes todos los meses. Déjalo vacío si no tienes."
        >
          <input
            id="n-otros"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Ej. 200"
            className={claseInput}
            value={f.otros}
            onChange={(e) => cambiar("otros", e.target.value)}
          />
        </Campo>
        <Opciones
          etiqueta="Sistema de pensiones"
          nombre="n-pension"
          valor={f.pension}
          onChange={(v) => cambiar("pension", v)}
          opciones={[
            { valor: "afp", etiqueta: "AFP" },
            { valor: "onp", etiqueta: "ONP" },
            { valor: "ninguno", etiqueta: "No aporto" },
          ]}
          ayuda="Lo ves en tu boleta de pago."
        />
        {f.pension === "afp" ? (
          <div className="space-y-5 rounded-xl bg-fondo p-4">
            <Campo etiqueta="¿Cuál es tu AFP?" htmlFor="n-afp">
              <select
                id="n-afp"
                className={claseInput}
                value={f.afp}
                onChange={(e) => cambiar("afp", e.target.value as NombreAfp)}
              >
                {(Object.keys(AFP.nombres) as NombreAfp[]).map((a) => (
                  <option key={a} value={a}>
                    {AFP.nombres[a]}
                  </option>
                ))}
              </select>
            </Campo>
            <Opciones
              etiqueta="Tipo de comisión"
              nombre="n-comision"
              valor={f.comision}
              onChange={(v) => cambiar("comision", v)}
              opciones={[
                { valor: "saldo", etiqueta: TIPOS_COMISION_AFP.saldo },
                { valor: "flujo", etiqueta: `${TIPOS_COMISION_AFP.flujo}: ${(AFP.comisionFlujo[f.afp] * 100).toFixed(2)} %` },
              ]}
              ayuda={NOTA_COMISION_AFP}
            />
          </div>
        ) : null}
        <Campo
          etiqueta={`¿Desde qué mes trabajas con este empleador en ${anio}?`}
          htmlFor="n-mes"
          ayuda="Sirve para calcular la renta de 5ta. Si entraste a mitad de mes, elige ese mes."
        >
          <select id="n-mes" className={claseInput} value={f.mesInicio} onChange={(e) => cambiar("mesInicio", e.target.value)}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {m === 1 ? "Enero o antes" : mayuscula(nombreMes(m))}
              </option>
            ))}
          </select>
        </Campo>
        <Opciones
          etiqueta="Régimen laboral"
          nombre="n-regimen"
          valor={f.regimen}
          onChange={(v) => cambiar("regimen", v)}
          opciones={[
            { valor: "general", etiqueta: "General" },
            { valor: "pequena", etiqueta: "Pequeña empresa" },
            { valor: "micro", etiqueta: "Microempresa" },
          ]}
          ayuda="Cambia las gratificaciones, que cuentan para la renta de 5ta. Si no sabes, elige General."
        />
        <Opciones
          etiqueta="Seguro de salud"
          nombre="n-seguro"
          valor={f.seguro}
          onChange={(v) => cambiar("seguro", v)}
          opciones={[
            { valor: "essalud", etiqueta: "EsSalud" },
            { valor: "eps", etiqueta: "EPS" },
          ]}
          ayuda="No se descuenta de tu sueldo: lo paga tu empleador. Solo cambia la bonificación de la gratificación."
        />
        <button
          type="submit"
          className="w-full rounded-xl bg-marca-700 px-5 py-3.5 text-lg font-bold text-white shadow-sm hover:bg-marca-800 focus:outline-none focus:ring-4 focus:ring-marca-100"
        >
          {calculado ? "Volver a calcular" : "Calcular mi sueldo neto"}
        </button>
        <p className="text-center text-sm text-suave">
          Tus datos no salen de tu celular o computadora: el cálculo se hace aquí mismo.
        </p>
      </form>

      <div ref={resultadosRef} className="scroll-mt-20">
        {error ? (
          <div className="mt-6">
            <Aviso tono="error">{error}</Aviso>
          </div>
        ) : null}
        {resultado ? <Resultado r={resultado} mes={mes} /> : null}
      </div>
    </div>
  );
}

function Resultado({ r, mes }: { r: ResultadoSueldoNeto; mes: number }) {
  const filas = [
    { concepto: "Sueldo bruto", monto: r.bruto },
    ...r.pension.lineas.map((l) => ({ concepto: l.concepto, monto: l.monto, negativo: true })),
    ...(r.retencionRenta > 0 ? [{ concepto: "Renta de 5ta categoría", monto: r.retencionRenta, negativo: true }] : []),
  ];
  const descuentos = r.bruto - r.neto;
  const texto = textoParaCompartir(
    [`Mi sueldo neto de ${nombreMes(mes)}: ${soles(r.neto)} (bruto ${soles(r.bruto)}).`],
    "/sueldo-neto",
  );

  return (
    <section aria-label="Resultado" className="mt-8 space-y-4">
      <TarjetaResultado
        titulo={`Tu sueldo neto de ${nombreMes(mes)} ${r.renta.anio}`}
        monto={r.neto}
        destacado
        descripcion={`Bruto ${soles(r.bruto)} menos ${soles(descuentos)} de descuentos (${r.pension.nombre}${r.retencionRenta > 0 ? " y renta de 5ta" : ""}).`}
        pasos={r.pasos}
        notas={r.notas}
        normas={r.normas}
        textoCompartir={texto}
      >
        <TablaMontos filas={filas} total={{ concepto: "Sueldo neto", monto: r.neto }} />
      </TarjetaResultado>
      <p className="text-sm text-suave">
        ¿Quieres ver la retención de renta de cada mes?{" "}
        <Link href="/renta-quinta" className="font-semibold text-marca-700 underline underline-offset-2">
          Calcula tu renta de 5ta
        </Link>
        .
      </p>
    </section>
  );
}
