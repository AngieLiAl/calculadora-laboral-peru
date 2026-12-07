"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { calcularRentaDelAnio, nombreMes, partes, soles, type ResultadoRentaDelAnio, type Seguro } from "@/lib/calculos";
import { leerMonto, textoParaCompartir, useHoy } from "@/lib/formulario";
import { RENTA_DEDUCCION_UIT, type Regimen } from "@/lib/parametros";
import { SITIO } from "@/lib/sitio";
import { TablaMontos, TarjetaResultado } from "./TarjetaResultado";
import { Aviso, Campo, claseInput, Opciones } from "./ui";

interface Formulario {
  sueldo: string;
  asignacion: "si" | "no";
  otros: string;
  mesInicio: string;
  regimen: Regimen;
  seguro: Seguro;
  extras: string;
}

const INICIAL: Formulario = {
  sueldo: "",
  asignacion: "no",
  otros: "",
  mesInicio: "1",
  regimen: "general",
  seguro: "essalud",
  extras: "",
};

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function CalculadoraRenta() {
  const hoy = useHoy() ?? SITIO.revisado;
  const { anio, mes: mesActual } = partes(hoy);
  const [f, setF] = useState<Formulario>(INICIAL);
  const [calculado, setCalculado] = useState(false);
  const resultadosRef = useRef<HTMLDivElement>(null);
  const cambiar = <K extends keyof Formulario>(campo: K, valor: Formulario[K]) =>
    setF((previo) => ({ ...previo, [campo]: valor }));

  const sueldo = leerMonto(f.sueldo);
  const error = calculado && !sueldo ? "Ingresa tu sueldo mensual." : null;
  const resultado =
    calculado && sueldo
      ? calcularRentaDelAnio({
          anio,
          sueldo,
          tieneAsignacionFamiliar: f.asignacion === "si",
          otrosFijos: leerMonto(f.otros),
          mesInicio: Number(f.mesInicio),
          regimen: f.regimen,
          seguro: f.seguro,
          extrasDelAnio: leerMonto(f.extras),
          fechaCalculo: hoy,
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
        <Campo etiqueta="Sueldo mensual bruto (S/)" htmlFor="r-sueldo" ayuda="El monto de tu contrato, antes de descuentos.">
          <input
            id="r-sueldo"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Ej. 5000"
            className={claseInput}
            value={f.sueldo}
            onChange={(e) => cambiar("sueldo", e.target.value)}
          />
        </Campo>
        <Opciones
          etiqueta="¿Recibes asignación familiar?"
          nombre="r-asignacion"
          valor={f.asignacion}
          onChange={(v) => cambiar("asignacion", v)}
          opciones={[
            { valor: "si", etiqueta: "Sí" },
            { valor: "no", etiqueta: "No" },
          ]}
        />
        <Campo
          etiqueta="Otros ingresos fijos al mes (opcional)"
          htmlFor="r-otros"
          ayuda="Bonos o comisiones que recibes todos los meses."
        >
          <input
            id="r-otros"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Ej. 200"
            className={claseInput}
            value={f.otros}
            onChange={(e) => cambiar("otros", e.target.value)}
          />
        </Campo>
        <Campo
          etiqueta={`¿Desde qué mes trabajas con este empleador en ${anio}?`}
          htmlFor="r-mes"
          ayuda="Si entraste a mitad de mes, elige ese mes."
        >
          <select id="r-mes" className={claseInput} value={f.mesInicio} onChange={(e) => cambiar("mesInicio", e.target.value)}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {m === 1 ? `Enero o antes` : mayuscula(nombreMes(m))}
              </option>
            ))}
          </select>
        </Campo>
        <Opciones
          etiqueta="Régimen laboral"
          nombre="r-regimen"
          valor={f.regimen}
          onChange={(v) => cambiar("regimen", v)}
          opciones={[
            { valor: "general", etiqueta: "General" },
            { valor: "pequena", etiqueta: "Pequeña empresa" },
            { valor: "micro", etiqueta: "Microempresa" },
          ]}
          ayuda="Cambia las gratificaciones, que también pagan renta. Si no sabes, elige General."
        />
        <Opciones
          etiqueta="Seguro de salud"
          nombre="r-seguro"
          valor={f.seguro}
          onChange={(v) => cambiar("seguro", v)}
          opciones={[
            { valor: "essalud", etiqueta: "EsSalud" },
            { valor: "eps", etiqueta: "EPS" },
          ]}
          ayuda="Cambia la bonificación de la gratificación: 9 % con EsSalud y 6.75 % con EPS."
        />
        <Campo
          etiqueta={`Otros ingresos de ${anio} con este empleador (opcional)`}
          htmlFor="r-extras"
          ayuda="Utilidades, bonos por única vez u otros pagos del año que no sean mensuales."
        >
          <input
            id="r-extras"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Ej. 3000"
            className={claseInput}
            value={f.extras}
            onChange={(e) => cambiar("extras", e.target.value)}
          />
        </Campo>
        <button
          type="submit"
          className="w-full rounded-xl bg-marca-700 px-5 py-3.5 text-lg font-bold text-white shadow-sm hover:bg-marca-800 focus:outline-none focus:ring-4 focus:ring-marca-100"
        >
          {calculado ? "Volver a calcular" : "Calcular mi renta de 5ta"}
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
        {resultado ? <Resultado r={resultado} mesActual={mesActual} mesInicio={Number(f.mesInicio)} /> : null}
      </div>
    </div>
  );
}

function Resultado({ r, mesActual, mesInicio }: { r: ResultadoRentaDelAnio; mesActual: number; mesInicio: number }) {
  const { renta } = r;
  const paga = renta.impuestoAnual > 0;
  const mesMostrado = Math.max(mesActual, mesInicio);
  const filas = renta.retenciones
    .map((monto, i) => ({ concepto: mayuscula(nombreMes(i + 1)), monto, mes: i + 1 }))
    .filter((x) => x.mes >= mesInicio)
    .map((x) => ({ concepto: x.concepto, monto: x.monto, detalle: x.mes === mesActual ? "este mes" : undefined }));
  const texto = textoParaCompartir(
    [`Mi renta de 5ta ${renta.anio}: ${soles(renta.impuestoAnual)} al año (${soles(renta.retenciones[mesMostrado - 1])} en ${nombreMes(mesMostrado)}).`],
    "/renta-quinta",
  );

  return (
    <section aria-label="Resultado" className="mt-8 space-y-4">
      <TarjetaResultado
        titulo={`Impuesto a la renta de 5ta categoría ${renta.anio}`}
        monto={renta.impuestoAnual}
        destacado
        descripcion={
          paga
            ? `Ingresos del año: ${soles(renta.ingresoAnual)}. Retención en ${nombreMes(mesMostrado)}: ${soles(renta.retenciones[mesMostrado - 1])}.`
            : `No pagas: tus ingresos del año (${soles(renta.ingresoAnual)}) no superan ${RENTA_DEDUCCION_UIT} UIT (${soles(renta.deduccion)}).`
        }
        pasos={renta.pasos}
        notas={renta.notas}
        normas={renta.normas}
        textoCompartir={paga ? texto : undefined}
      >
        {paga ? (
          <>
            <p className="mb-2 text-sm font-semibold">Retención de cada mes</p>
            <TablaMontos filas={filas} total={{ concepto: "Total del año", monto: renta.impuestoAnual }} />
          </>
        ) : null}
      </TarjetaResultado>
      <p className="text-sm text-suave">
        ¿Quieres ver cuánto te queda después de AFP u ONP y renta?{" "}
        <Link href="/sueldo-neto" className="font-semibold text-marca-700 underline underline-offset-2">
          Calcula tu sueldo neto
        </Link>
        .
      </p>
    </section>
  );
}
