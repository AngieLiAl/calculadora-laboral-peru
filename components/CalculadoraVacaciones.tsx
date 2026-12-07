"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { calcularVacaciones, redondear, soles, sumarAnios, type ResultadoVacaciones } from "@/lib/calculos";
import { leerEntero, leerMonto, textoParaCompartir, useHoy } from "@/lib/formulario";
import { asignacionFamiliarVigente, type Regimen } from "@/lib/parametros";
import { TablaMontos, TarjetaResultado } from "./TarjetaResultado";
import { Aviso, Campo, claseInput, Opciones } from "./ui";

interface Formulario {
  sigueTrabajando: "si" | "no";
  sueldo: string;
  asignacion: "si" | "no";
  otros: string;
  ingreso: string;
  cese: string;
  regimen: Regimen;
  gozados: string;
  faltas: string;
}

const INICIAL: Formulario = {
  sigueTrabajando: "si",
  sueldo: "",
  asignacion: "no",
  otros: "",
  ingreso: "",
  cese: "",
  regimen: "general",
  gozados: "",
  faltas: "",
};

/** AAAA-MM-DD → DD/MM/AAAA */
const corta = (f: string) => f.split("-").reverse().join("/");

function calcular(f: Formulario, hoy: string): { resultado: ResultadoVacaciones | null; errores: string[]; ingreso: string } {
  const errores: string[] = [];
  const sueldo = leerMonto(f.sueldo);
  if (!sueldo) errores.push("Ingresa tu sueldo mensual.");
  if (!f.ingreso) errores.push("Ingresa tu fecha de ingreso.");
  const cesa = f.sigueTrabajando === "no";
  if (cesa && !f.cese) errores.push("Ingresa la fecha en que dejaste de trabajar.");
  const corte = cesa ? f.cese : hoy;
  if (f.ingreso && corte && corte < f.ingreso) {
    errores.push(cesa ? "La fecha de cese no puede ser anterior al ingreso." : "La fecha de ingreso no puede ser posterior a hoy.");
  }
  if (errores.length) return { resultado: null, errores, ingreso: f.ingreso };

  const resultado = calcularVacaciones({
    ingreso: f.ingreso,
    fechaCorte: corte,
    cesa,
    remuneracion: {
      sueldo,
      // Asignación familiar vigente en la fecha de cálculo (hoy o el cese).
      asignacionFamiliar: f.asignacion === "si" ? asignacionFamiliarVigente(corte) : 0,
      otros: leerMonto(f.otros),
    },
    regimen: f.regimen,
    diasGozados: leerEntero(f.gozados),
    faltas: cesa ? leerEntero(f.faltas) : 0,
  });
  return { resultado, errores, ingreso: f.ingreso };
}

export function CalculadoraVacaciones() {
  const hoy = useHoy();
  const [f, setF] = useState<Formulario>(INICIAL);
  const [calculado, setCalculado] = useState(false);
  const resultadosRef = useRef<HTMLDivElement>(null);
  const cambiar = <K extends keyof Formulario>(campo: K, valor: Formulario[K]) =>
    setF((previo) => ({ ...previo, [campo]: valor }));

  const salida = calculado && hoy ? calcular(f, hoy) : null;
  const cesa = f.sigueTrabajando === "no";

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    setCalculado(true);
    setTimeout(() => resultadosRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }

  return (
    <div>
      <form onSubmit={enviar} noValidate className="space-y-5 rounded-2xl border border-borde bg-white p-5 shadow-sm sm:p-6">
        <Opciones
          etiqueta="¿Sigues trabajando ahí?"
          nombre="v-sigue"
          valor={f.sigueTrabajando}
          onChange={(v) => cambiar("sigueTrabajando", v)}
          opciones={[
            { valor: "si", etiqueta: "Sí" },
            { valor: "no", etiqueta: "No, ya cesé" },
          ]}
          ayuda={
            cesa
              ? "Se calculan las vacaciones truncas, las no gozadas y la indemnización si alguna venció."
              : "Se calculan tus días pendientes y si alguno ya venció."
          }
        />
        <Campo etiqueta="Sueldo mensual bruto (S/)" htmlFor="v-sueldo">
          <input
            id="v-sueldo"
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
          nombre="v-asignacion"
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
          htmlFor="v-otros"
          ayuda="Bonos o comisiones regulares. No incluyas movilidad, utilidades ni gratificaciones."
        >
          <input
            id="v-otros"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Ej. 200"
            className={claseInput}
            value={f.otros}
            onChange={(e) => cambiar("otros", e.target.value)}
          />
        </Campo>
        <Campo etiqueta="Fecha de ingreso" htmlFor="v-ingreso">
          <input
            id="v-ingreso"
            type="date"
            className={claseInput}
            value={f.ingreso}
            onChange={(e) => cambiar("ingreso", e.target.value)}
          />
        </Campo>
        {cesa ? (
          <Campo etiqueta="Último día trabajado" htmlFor="v-cese">
            <input
              id="v-cese"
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
          nombre="v-regimen"
          valor={f.regimen}
          onChange={(v) => cambiar("regimen", v)}
          opciones={[
            { valor: "general", etiqueta: "General (30 días)" },
            { valor: "pequena", etiqueta: "Pequeña empresa (15)" },
            { valor: "micro", etiqueta: "Microempresa (15)" },
          ]}
          ayuda="Si no sabes, elige General."
        />
        <Campo
          etiqueta="Días de vacaciones que ya tomaste desde que ingresaste"
          htmlFor="v-gozados"
          ayuda="Suma todos los días de descanso vacacional, incluidos los adelantados y los que te pagaron por reducir tus vacaciones. Déjalo vacío si no tomaste ninguno."
        >
          <input
            id="v-gozados"
            inputMode="numeric"
            placeholder="0"
            className={claseInput}
            value={f.gozados}
            onChange={(e) => cambiar("gozados", e.target.value)}
          />
        </Campo>
        {cesa ? (
          <Campo
            etiqueta="Faltas injustificadas en tu último año incompleto"
            htmlFor="v-faltas"
            ayuda="Se descuentan de las vacaciones truncas. Déjalo vacío si no faltaste sin justificación."
          >
            <input
              id="v-faltas"
              inputMode="numeric"
              placeholder="0"
              className={claseInput}
              value={f.faltas}
              onChange={(e) => cambiar("faltas", e.target.value)}
            />
          </Campo>
        ) : null}
        <button
          type="submit"
          className="w-full rounded-xl bg-marca-700 px-5 py-3.5 text-lg font-bold text-white shadow-sm hover:bg-marca-800 focus:outline-none focus:ring-4 focus:ring-marca-100"
        >
          {calculado ? "Volver a calcular" : "Calcular mis vacaciones"}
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
        {salida?.resultado ? <ResultadoVacacionesVista r={salida.resultado} cesa={cesa} ingreso={salida.ingreso} /> : null}
      </div>
    </div>
  );
}

function TablaPeriodos({ r }: { r: ResultadoVacaciones }) {
  const conPendientes = r.periodos.filter((p) => p.pendientes > 0);
  if (conPendientes.length === 0) return null;
  return (
    <table className="mt-4 w-full text-[0.95rem]">
      <thead>
        <tr className="border-b border-borde text-left text-sm text-suave">
          <th className="py-2 pr-3 font-semibold">Año ganado el</th>
          <th className="py-2 pr-3 text-right font-semibold">Pendientes</th>
          <th className="py-2 text-right font-semibold">Gozar hasta</th>
        </tr>
      </thead>
      <tbody>
        {conPendientes.map((p) => (
          <tr key={p.numero} className="border-b border-borde last:border-b-0">
            <td className="py-2 pr-3">{corta(p.adquirido)}</td>
            <td className="py-2 pr-3 text-right">{p.pendientes} días</td>
            <td className={`py-2 text-right ${p.vencido ? "font-semibold text-red-700" : ""}`}>
              {p.vencido ? "Vencido" : corta(p.limiteGoce)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ResultadoVacacionesVista({ r, cesa, ingreso }: { r: ResultadoVacaciones; cesa: boolean; ingreso: string }) {
  const valorDia = r.remuneracionVacacional / 30;
  const enlace = (
    <p className="text-sm text-suave">
      ¿Quieres ver también tu gratificación, CTS y liquidación?{" "}
      <Link href="/" className="font-semibold text-marca-700 underline underline-offset-2">
        Usa la calculadora completa
      </Link>
      .
    </p>
  );

  if (cesa) {
    const filas = [
      r.truncas.monto > 0 ? { concepto: "Vacaciones truncas", detalle: `${r.truncas.dias} días`, monto: r.truncas.monto } : null,
      r.montoNoGozadas > 0
        ? { concepto: "Vacaciones ganadas y no gozadas", detalle: `${r.diasPendientes + r.diasVencidos} días`, monto: r.montoNoGozadas }
        : null,
      r.indemnizacionVacacional > 0
        ? { concepto: "Indemnización vacacional", detalle: `${r.diasVencidos} días vencidos`, monto: r.indemnizacionVacacional }
        : null,
    ].filter((x): x is { concepto: string; detalle: string; monto: number } => x !== null);
    const texto = textoParaCompartir([`Vacaciones al cese: ${soles(r.total)}`], "/vacaciones");
    return (
      <section aria-label="Resultado" className="mt-8 space-y-4">
        <TarjetaResultado
          titulo="Vacaciones al cese"
          monto={r.total}
          destacado
          descripcion="Se pagan con tu liquidación."
          pasos={r.pasos}
          notas={[
            ...r.notas,
            ...(r.montoAfecto > 0
              ? ["Las vacaciones truncas y las no gozadas tienen descuento de AFP u ONP y pueden tener retención de renta de 5ta."]
              : []),
          ]}
          normas={r.normas}
          textoCompartir={r.total > 0 ? texto : undefined}
        >
          {filas.length > 0 ? <TablaMontos filas={filas} total={{ concepto: "Total bruto", monto: r.total }} /> : null}
        </TarjetaResultado>
        {enlace}
      </section>
    );
  }

  const pendientes = r.diasPendientes + r.diasVencidos;
  const primerAnio = sumarAnios(ingreso, 1);
  return (
    <section aria-label="Resultado" className="mt-8 space-y-4">
      <TarjetaResultado
        titulo="Días de vacaciones pendientes"
        destacado
        descripcion={
          r.aniosCompletos === 0
            ? `Aún no cumples tu primer año. Ganas tus primeros ${r.diasPorAnio} días el ${corta(primerAnio)}.`
            : `Ganaste ${r.diasGanados} días por ${r.aniosCompletos} ${r.aniosCompletos === 1 ? "año" : "años"} y tomaste ${r.diasGozados}.`
        }
        pasos={r.pasos}
        notas={[
          `Cuando salgas de vacaciones, te pagan la remuneración vacacional antes de que empiece el descanso: ${soles(valorDia)} por día (${soles(redondear(valorDia * r.diasPorAnio))} por ${r.diasPorAnio} días).`,
          ...r.notas,
        ]}
        normas={r.normas}
      >
        <p className="monto text-3xl font-bold tracking-tight text-marca-800">
          {pendientes} {pendientes === 1 ? "día" : "días"}
        </p>
        {r.diasAdelantados > 0 ? (
          <p className="mt-1 text-[0.95rem] text-suave">
            Tomaste {r.diasAdelantados} días por adelantado: se descuentan de tu próximo período.
          </p>
        ) : null}
        <TablaPeriodos r={r} />
      </TarjetaResultado>
      {r.indemnizacionVacacional > 0 ? (
        <TarjetaResultado
          titulo="Indemnización vacacional (vacaciones vencidas)"
          monto={r.indemnizacionVacacional}
          descripcion={`Por ${r.diasVencidos} días que no gozaste dentro del año siguiente a cuando los ganaste. Es aparte de la remuneración por esos días.`}
          textoCompartir={textoParaCompartir(
            [`Me deben ${soles(r.indemnizacionVacacional)} de indemnización vacacional por ${r.diasVencidos} días vencidos`],
            "/vacaciones",
          )}
        />
      ) : null}
      {enlace}
    </section>
  );
}
