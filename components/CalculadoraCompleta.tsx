"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  calcularTodo,
  formatearFecha,
  MOTIVOS_CESE,
  NOTA_COMISION_AFP,
  pagosPendientesAlCese,
  soles,
  TIPOS_COMISION_AFP,
  type EntradaGeneral,
  type MotivoCese,
  type ResultadoGeneral,
  type Seguro,
  type SistemaPension,
  type TipoContrato,
} from "@/lib/calculos";
import { leerEntero, leerMonto, lineaMonto, textoParaCompartir, useHoy } from "@/lib/formulario";
import { AFP, asignacionFamiliarVigente, type NombreAfp, type Regimen } from "@/lib/parametros";
import { SITIO } from "@/lib/sitio";
import { TablaMontos, TarjetaResultado } from "./TarjetaResultado";
import { Aviso, Campo, claseInput, Opciones, Seccion } from "./ui";

interface Formulario {
  sueldo: string;
  asignacion: "si" | "no";
  otros: string;
  ingreso: string;
  sigueTrabajando: "si" | "no";
  cese: string;
  motivo: MotivoCese;
  tipoContrato: TipoContrato;
  finContrato: string;
  diasNoPagados: string;
  gratiPagada: "si" | "no";
  ctsDepositada: "si" | "no";
  regimen: Regimen;
  seguro: Seguro;
  pension: "afp" | "onp" | "ninguno";
  afp: NombreAfp;
  comision: "saldo" | "flujo";
  faltas: string;
  diasGozados: string;
}

const INICIAL: Formulario = {
  sueldo: "",
  asignacion: "no",
  otros: "",
  ingreso: "",
  sigueTrabajando: "si",
  cese: "",
  motivo: "renuncia",
  tipoContrato: "indeterminado",
  finContrato: "",
  diasNoPagados: "",
  gratiPagada: "no",
  ctsDepositada: "no",
  regimen: "general",
  seguro: "essalud",
  pension: "afp",
  afp: "habitat",
  comision: "saldo",
  faltas: "",
  diasGozados: "",
};

function aEntrada(f: Formulario, hoy: string): EntradaGeneral {
  const sistema: SistemaPension =
    f.pension === "onp"
      ? { tipo: "onp" }
      : f.pension === "afp"
        ? { tipo: "afp", afp: f.afp, comision: f.comision }
        : { tipo: "ninguno" };
  const cesa = f.sigueTrabajando === "no";
  return {
    sueldo: leerMonto(f.sueldo),
    tieneAsignacionFamiliar: f.asignacion === "si",
    otrosIngresos: leerMonto(f.otros),
    ingreso: f.ingreso,
    cese: cesa ? f.cese || "falta" : null,
    motivoCese: cesa ? f.motivo : undefined,
    tipoContrato: f.tipoContrato,
    finContrato: f.finContrato || null,
    regimen: f.regimen,
    seguro: f.seguro,
    sistema,
    faltas: leerEntero(f.faltas),
    diasVacacionesGozados: leerEntero(f.diasGozados),
    diasPendientesUltimoMes: cesa ? leerEntero(f.diasNoPagados) : 0,
    gratificacionPendientePagada: f.gratiPagada === "si",
    ctsPendienteDepositada: f.ctsDepositada === "si",
    hoy,
  };
}

interface Props {
  /** Solo para quien ya cesó: se oculta la pregunta «¿Sigues trabajando ahí?». */
  soloCese?: boolean;
  /** Página que se comparte por WhatsApp. */
  ruta?: string;
}

export function CalculadoraCompleta({ soloCese = false, ruta = "/" }: Props) {
  const hoy = useHoy();
  const [f, setF] = useState<Formulario>(soloCese ? { ...INICIAL, sigueTrabajando: "no" } : INICIAL);
  const [calculado, setCalculado] = useState(false);
  const resultadosRef = useRef<HTMLDivElement>(null);

  const cambiar = <K extends keyof Formulario>(campo: K, valor: Formulario[K]) =>
    setF((previo) => ({ ...previo, [campo]: valor }));

  const resultado = useMemo(() => (calculado && hoy ? calcularTodo(aEntrada(f, hoy)) : null), [calculado, hoy, f]);
  const cesa = f.sigueTrabajando === "no";
  const pendientes = cesa && f.cese ? pagosPendientesAlCese(f.cese) : {};
  const montoAsignacion = asignacionFamiliarVigente(cesa && f.cese ? f.cese : (hoy ?? SITIO.revisado));

  function calcular(evento: FormEvent) {
    evento.preventDefault();
    setCalculado(true);
    setTimeout(() => resultadosRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }

  return (
    <div>
      <form onSubmit={calcular} noValidate className="space-y-6 rounded-2xl border border-borde bg-white p-5 shadow-sm sm:p-6">
        <Seccion titulo="1. Tu sueldo">
          <Campo etiqueta="Sueldo mensual bruto (S/)" htmlFor="sueldo" ayuda="El monto de tu contrato, antes de descuentos.">
            <input
              id="sueldo"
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
            nombre="asignacion"
            valor={f.asignacion}
            onChange={(v) => cambiar("asignacion", v)}
            opciones={[
              { valor: "si", etiqueta: "Sí" },
              { valor: "no", etiqueta: "No" },
            ]}
            ayuda={`Corresponde si tienes hijos menores de 18 años (o hasta 24 si estudian). Hoy es ${soles(montoAsignacion)} al mes.`}
          />
          <Campo
            etiqueta="Otros ingresos fijos al mes (opcional)"
            htmlFor="otros"
            ayuda="Bonos o comisiones que recibes regularmente. Déjalo vacío si no tienes."
          >
            <input
              id="otros"
              inputMode="decimal"
              autoComplete="off"
              placeholder="Ej. 200"
              className={claseInput}
              value={f.otros}
              onChange={(e) => cambiar("otros", e.target.value)}
            />
          </Campo>
        </Seccion>

        <Seccion titulo="2. Tus fechas">
          <Campo etiqueta="Fecha de ingreso" htmlFor="ingreso">
            <input
              id="ingreso"
              type="date"
              className={claseInput}
              value={f.ingreso}
              max={hoy ?? undefined}
              onChange={(e) => cambiar("ingreso", e.target.value)}
            />
          </Campo>
          {soloCese ? null : (
            <Opciones
              etiqueta="¿Sigues trabajando ahí?"
              nombre="sigue"
              valor={f.sigueTrabajando}
              onChange={(v) => cambiar("sigueTrabajando", v)}
              opciones={[
                { valor: "si", etiqueta: "Sí, sigo trabajando" },
                { valor: "no", etiqueta: "No, ya dejé de trabajar" },
              ]}
            />
          )}
          {cesa ? (
            <div className={soloCese ? "space-y-5" : "space-y-5 rounded-xl bg-fondo p-4"}>
              <Campo etiqueta="Último día trabajado (fecha de cese)" htmlFor="cese">
                <input
                  id="cese"
                  type="date"
                  className={claseInput}
                  value={f.cese}
                  min={f.ingreso || undefined}
                  onChange={(e) => cambiar("cese", e.target.value)}
                />
              </Campo>
              <Campo etiqueta="Motivo del cese" htmlFor="motivo">
                <select
                  id="motivo"
                  className={claseInput}
                  value={f.motivo}
                  onChange={(e) => cambiar("motivo", e.target.value as MotivoCese)}
                >
                  {Object.entries(MOTIVOS_CESE).map(([valor, etiqueta]) => (
                    <option key={valor} value={valor}>
                      {etiqueta}
                    </option>
                  ))}
                </select>
              </Campo>
              {f.motivo === "despido_arbitrario" ? (
                <>
                  <Opciones
                    etiqueta="Tipo de contrato"
                    nombre="contrato"
                    valor={f.tipoContrato}
                    onChange={(v) => cambiar("tipoContrato", v)}
                    opciones={[
                      { valor: "indeterminado", etiqueta: "Indeterminado" },
                      { valor: "plazo_fijo", etiqueta: "A plazo fijo" },
                    ]}
                  />
                  {f.tipoContrato === "plazo_fijo" ? (
                    <Campo etiqueta="¿Hasta qué fecha era tu contrato?" htmlFor="fin">
                      <input
                        id="fin"
                        type="date"
                        className={claseInput}
                        value={f.finContrato}
                        min={f.cese || undefined}
                        onChange={(e) => cambiar("finContrato", e.target.value)}
                      />
                    </Campo>
                  ) : null}
                </>
              ) : null}
              <Campo
                etiqueta="Días trabajados del último mes que aún no te pagaron (opcional)"
                htmlFor="noPagados"
                ayuda="Por ejemplo, si cesaste el 20 y no te pagaron esos 20 días, escribe 20."
              >
                <input
                  id="noPagados"
                  inputMode="numeric"
                  placeholder="0"
                  className={claseInput}
                  value={f.diasNoPagados}
                  onChange={(e) => cambiar("diasNoPagados", e.target.value)}
                />
              </Campo>
              {pendientes.gratificacion ? (
                <Opciones
                  etiqueta={pendientes.gratificacion.pregunta}
                  nombre="gratiPagada"
                  valor={f.gratiPagada}
                  onChange={(v) => cambiar("gratiPagada", v)}
                  opciones={[
                    { valor: "no", etiqueta: "No, aún no" },
                    { valor: "si", etiqueta: "Sí, ya me la pagaron" },
                  ]}
                  ayuda="Ya la ganaste antes de cesar: si no te la pagaron, va en tu liquidación."
                />
              ) : null}
              {pendientes.cts ? (
                <Opciones
                  etiqueta={pendientes.cts.pregunta}
                  nombre="ctsDepositada"
                  valor={f.ctsDepositada}
                  onChange={(v) => cambiar("ctsDepositada", v)}
                  opciones={[
                    { valor: "no", etiqueta: "No, aún no" },
                    { valor: "si", etiqueta: "Sí, ya la depositaron" },
                  ]}
                  ayuda="Revisa tu cuenta CTS. Si no la depositaron, va en tu liquidación."
                />
              ) : null}
            </div>
          ) : null}
        </Seccion>

        <Seccion titulo="3. Tu empresa y tus aportes">
          <Opciones
            etiqueta="Régimen laboral de la empresa"
            nombre="regimen"
            valor={f.regimen}
            onChange={(v) => cambiar("regimen", v)}
            opciones={[
              { valor: "general", etiqueta: "General" },
              { valor: "pequena", etiqueta: "Pequeña empresa" },
              { valor: "micro", etiqueta: "Microempresa" },
            ]}
            ayuda="Si no sabes, elige General. Solo es pequeña empresa o microempresa si está inscrita en el REMYPE."
          />
          <Opciones
            etiqueta="Seguro de salud"
            nombre="seguro"
            valor={f.seguro}
            onChange={(v) => cambiar("seguro", v)}
            opciones={[
              { valor: "essalud", etiqueta: "EsSalud" },
              { valor: "eps", etiqueta: "EPS" },
            ]}
            ayuda="Cambia la bonificación de la gratificación: 9 % con EsSalud y 6.75 % con EPS."
          />
          <Opciones
            etiqueta="Sistema de pensiones"
            nombre="pension"
            valor={f.pension}
            onChange={(v) => cambiar("pension", v)}
            opciones={[
              { valor: "afp", etiqueta: "AFP" },
              { valor: "onp", etiqueta: "ONP" },
              { valor: "ninguno", etiqueta: "No aporto" },
            ]}
          />
          {f.pension === "afp" ? (
            <div className="space-y-5 rounded-xl bg-fondo p-4">
              <Campo etiqueta="¿Cuál es tu AFP?" htmlFor="afp">
                <select
                  id="afp"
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
                nombre="comision"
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
        </Seccion>

        <Seccion titulo="4. Faltas y vacaciones">
          <Campo
            etiqueta="Faltas injustificadas en el período actual"
            htmlFor="faltas"
            ayuda="Días que faltaste sin justificación en este semestre. Si no faltaste, déjalo vacío."
          >
            <input
              id="faltas"
              inputMode="numeric"
              placeholder="0"
              className={claseInput}
              value={f.faltas}
              onChange={(e) => cambiar("faltas", e.target.value)}
            />
          </Campo>
          <Campo
            etiqueta="Días de vacaciones que ya gozaste"
            htmlFor="gozados"
            ayuda="El total desde que ingresaste. Si nunca tomaste vacaciones, déjalo vacío."
          >
            <input
              id="gozados"
              inputMode="numeric"
              placeholder="0"
              className={claseInput}
              value={f.diasGozados}
              onChange={(e) => cambiar("diasGozados", e.target.value)}
            />
          </Campo>
        </Seccion>

        <button
          type="submit"
          className="w-full rounded-xl bg-marca-700 px-5 py-3.5 text-lg font-bold text-white shadow-sm hover:bg-marca-800 focus:outline-none focus:ring-4 focus:ring-marca-100"
        >
          {calculado ? "Volver a calcular" : "Calcular cuánto me corresponde"}
        </button>
        <p className="text-center text-sm text-suave">
          Tus datos no salen de tu celular o computadora: el cálculo se hace aquí mismo.
        </p>
      </form>

      <div ref={resultadosRef} className="scroll-mt-20">
        {resultado ? <Resultados r={resultado} ruta={ruta} /> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Resultados                                                          */
/* ------------------------------------------------------------------ */

function Resultados({ r, ruta }: { r: ResultadoGeneral; ruta: string }) {
  if (!r.valido) {
    return (
      <div className="mt-6">
        <Aviso tono="error">
          <p className="font-semibold">Revisa estos datos:</p>
          <ul className="mt-1 list-disc pl-5">
            {r.errores.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </Aviso>
      </div>
    );
  }
  return (
    <section aria-labelledby="titulo-resultado" className="mt-8 space-y-6">
      <h2 id="titulo-resultado" className="text-2xl font-bold">
        {r.modo === "cese" ? "Tu liquidación" : "Lo que te corresponde"}
      </h2>
      {r.modo === "cese" ? <ResultadosCese r={r} ruta={ruta} /> : <ResultadosTrabajando r={r} ruta={ruta} />}
      {r.notas.length > 0 ? (
        <ul className="space-y-1.5 text-sm text-suave">
          {r.notas.map((n) => (
            <li key={n} className="flex gap-2">
              <span aria-hidden>•</span>
              <span>{n}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <Aviso>
        Estos montos son referenciales. Si tu empleador no te paga lo que corresponde, puedes consultar gratis en la{" "}
        <a
          href="https://www.gob.pe/sunafil"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold underline underline-offset-2"
        >
          SUNAFIL
        </a>
        .
      </Aviso>
    </section>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="space-y-3">
      <h3 className="text-lg font-bold">{titulo}</h3>
      {children}
    </div>
  );
}

function ResultadosTrabajando({ r, ruta }: { r: ResultadoGeneral; ruta: string }) {
  const sn = r.sueldoNeto!;
  const vac = r.vacaciones!;
  const textoResumen = textoParaCompartir(
    [`Mis beneficios laborales al ${formatearFecha(r.referencia)}:`, ...r.resumen.map((x) => lineaMonto(x.concepto, x.monto))],
    ruta,
  );
  const filasNeto = [
    { concepto: "Sueldo bruto", monto: sn.bruto },
    ...sn.pension.lineas.map((l) => ({ concepto: l.concepto, monto: l.monto, negativo: true })),
    ...(sn.retencionRenta > 0 ? [{ concepto: "Renta de 5ta categoría", monto: sn.retencionRenta, negativo: true }] : []),
  ];

  return (
    <>
      <TarjetaResultado titulo={`Resumen al ${formatearFecha(r.referencia)}`} destacado textoCompartir={textoResumen}>
        <TablaMontos filas={r.resumen} />
      </TarjetaResultado>

      <Grupo titulo="Gratificaciones">
        {r.gratificaciones.map((g) => (
          <TarjetaResultado
            key={g.titulo}
            titulo={g.titulo + (g.enCurso ? " (semestre en curso)" : "")}
            monto={g.total}
            descripcion={
              g.aplica ? `${soles(g.gratificacion)} de gratificación + ${soles(g.bonificacion)} de bonificación extraordinaria` : undefined
            }
            pasos={g.pasos}
            notas={g.enCurso ? ["Monto si sigues trabajando hasta el fin del semestre.", ...g.notas] : g.notas}
            normas={g.normas}
            textoCompartir={textoParaCompartir([`${g.titulo}: ${soles(g.total)}`], "/gratificacion")}
          />
        ))}
      </Grupo>

      <Grupo titulo="CTS">
        {r.cts.map((c) => (
          <TarjetaResultado
            key={c.titulo}
            titulo={c.titulo + (c.enCurso ? " (período en curso)" : "")}
            monto={c.monto}
            pasos={c.pasos}
            notas={c.enCurso ? ["Monto si sigues trabajando hasta el cierre del período.", ...c.notas] : c.notas}
            normas={c.normas}
            textoCompartir={textoParaCompartir([`${c.titulo}: ${soles(c.monto)}`], ruta)}
          />
        ))}
      </Grupo>

      <Grupo titulo="Vacaciones">
        <TarjetaResultado
          titulo={vac.indemnizacionVacacional > 0 ? "Indemnización por vacaciones vencidas" : "Tus vacaciones"}
          monto={vac.indemnizacionVacacional > 0 ? vac.indemnizacionVacacional : undefined}
          descripcion={
            <span>
              Días ganados: <b>{vac.diasGanados}</b> · Gozados: <b>{vac.diasGozados}</b> · Por gozar:{" "}
              <b>{vac.diasPendientes + vac.diasVencidos}</b>
              {vac.diasVencidos > 0 ? ` (${vac.diasVencidos} vencidos)` : ""}
            </span>
          }
          pasos={vac.pasos}
          notas={vac.notas}
          normas={vac.normas}
        />
      </Grupo>

      <Grupo titulo="Sueldo neto y descuentos">
        <TarjetaResultado
          titulo="Sueldo neto del mes"
          monto={sn.neto}
          pasos={sn.pasos}
          notas={sn.notas}
          normas={sn.normas}
          textoCompartir={textoParaCompartir([`Mi sueldo neto: ${soles(sn.neto)}`], ruta)}
        >
          <TablaMontos filas={filasNeto} total={{ concepto: "Sueldo neto", monto: sn.neto }} />
        </TarjetaResultado>
        <TarjetaResultado
          titulo={`Renta de 5ta categoría ${sn.renta.anio}`}
          monto={sn.renta.impuestoAnual}
          descripcion={
            sn.renta.impuestoAnual > 0
              ? `Impuesto anual estimado. Retención aproximada: ${soles(sn.retencionRenta)} este mes.`
              : "No pagas: tus ingresos del año no superan 7 UIT."
          }
          pasos={sn.renta.pasos}
          notas={sn.renta.notas}
          normas={sn.renta.normas}
        />
      </Grupo>
    </>
  );
}

function ResultadosCese({ r, ruta }: { r: ResultadoGeneral; ruta: string }) {
  const liq = r.liquidacion!;
  const filas: { concepto: string; monto: number; negativo?: boolean; detalle?: string }[] = liq.conceptos.map((c) => ({
    concepto: c.concepto,
    monto: c.monto,
  }));
  if (liq.pension.total > 0) filas.push({ concepto: `Descuento ${liq.pension.nombre}`, monto: liq.pension.total, negativo: true });
  if (liq.retencionRenta > 0) filas.push({ concepto: "Retención de renta de 5ta (estimada)", monto: liq.retencionRenta, negativo: true });
  if (liq.retencionRenta < 0) filas.push({ concepto: "Devolución de renta retenida de más", monto: -liq.retencionRenta });

  const texto = textoParaCompartir(
    [
      `Mi liquidación estimada (cese el ${formatearFecha(r.referencia)}):`,
      ...liq.conceptos.map((c) => lineaMonto(c.concepto, c.monto)),
      `Neto: ${soles(liq.neto)}`,
    ],
    ruta,
  );

  return (
    <>
      <TarjetaResultado
        titulo="Liquidación estimada (neto a recibir)"
        monto={liq.neto}
        descripcion={`Bruto ${soles(liq.bruto)}. Debe pagarse dentro de las 48 horas del cese.`}
        destacado
        pasos={liq.pasos}
        notas={liq.notas}
        textoCompartir={texto}
      >
        {filas.length > 0 ? (
          <TablaMontos filas={filas} total={{ concepto: "Neto a recibir", monto: liq.neto }} />
        ) : (
          <p className="text-suave">Con estos datos no hay montos pendientes en la liquidación.</p>
        )}
      </TarjetaResultado>

      <Grupo titulo="Detalle de cada beneficio">
        {r.gratificaciones.map((g) => (
          <TarjetaResultado
            key={g.titulo}
            titulo={g.titulo + (g.trunca ? " (trunca)" : "")}
            monto={g.yaPagada ? undefined : g.total}
            descripcion={
              g.yaPagada
                ? "Indicaste que ya te la pagaron, por eso no se suma."
                : g.aplica
                  ? `${soles(g.gratificacion)} + ${soles(g.bonificacion)} de bonificación`
                  : undefined
            }
            pasos={g.pasos}
            notas={g.notas}
            normas={g.normas}
          />
        ))}
        {r.cts.map((c) => (
          <TarjetaResultado
            key={c.titulo}
            titulo={c.titulo}
            monto={c.yaDepositada ? undefined : c.monto}
            descripcion={c.yaDepositada ? "Indicaste que ya te la depositaron, por eso no se suma." : undefined}
            pasos={c.pasos}
            notas={c.notas}
            normas={c.normas}
          />
        ))}
        {r.vacaciones ? (
          <TarjetaResultado
            titulo="Vacaciones"
            monto={r.vacaciones.total}
            descripcion={`Truncas ${soles(r.vacaciones.truncas.monto)} · No gozadas ${soles(r.vacaciones.montoNoGozadas)} · Indemnización ${soles(r.vacaciones.indemnizacionVacacional)}`}
            pasos={r.vacaciones.pasos}
            notas={r.vacaciones.notas}
            normas={r.vacaciones.normas}
          />
        ) : null}
        {r.indemnizacion ? (
          <TarjetaResultado
            titulo={r.indemnizacion.titulo}
            monto={r.indemnizacion.monto}
            pasos={r.indemnizacion.pasos}
            notas={r.indemnizacion.notas}
            normas={r.indemnizacion.normas}
            textoCompartir={textoParaCompartir([`Indemnización por despido arbitrario: ${soles(r.indemnizacion.monto)}`], ruta)}
          />
        ) : null}
      </Grupo>
      <p className="text-sm text-suave">
        ¿Quieres revisar solo tu gratificación?{" "}
        <Link href="/gratificacion" className="font-semibold text-marca-700 underline underline-offset-2">
          Usa la calculadora de gratificación
        </Link>
        .
      </p>
    </>
  );
}
