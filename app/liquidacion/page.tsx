import type { Metadata } from "next";
import Link from "next/link";
import { CalculadoraCompleta } from "@/components/CalculadoraCompleta";
import { EspacioAnuncio } from "@/components/EspacioAnuncio";
import { JsonLd } from "@/components/JsonLd";
import { PreguntasFrecuentes, type Pregunta } from "@/components/PreguntasFrecuentes";
import { calcularTodo, formatearFecha, NORMAS, soles, type ResultadoGeneral } from "@/lib/calculos";
import { SITIO, urlAbsoluta } from "@/lib/sitio";

const ANIO = Number(SITIO.revisado.slice(0, 4));

export const metadata: Metadata = {
  title: { absolute: `Calculadora de liquidación de beneficios sociales ${ANIO}` },
  description:
    "Calcula tu liquidación si renunciaste, te despidieron o terminó tu contrato: gratificación y CTS truncas, vacaciones, días no pagados, indemnización y descuentos, paso a paso.",
  alternates: { canonical: "/liquidacion" },
  openGraph: {
    title: "Calculadora de liquidación de beneficios sociales",
    description: "Todo lo que te deben pagar al dejar de trabajar, paso a paso.",
    url: "/liquidacion",
  },
};

// Ejemplos calculados con el mismo módulo que usa la calculadora.
const base = { regimen: "general", seguro: "essalud", hoy: SITIO.revisado } as const;
const ana = calcularTodo({
  ...base,
  sueldo: 2000,
  tieneAsignacionFamiliar: false,
  ingreso: `${ANIO - 2}-03-01`,
  cese: `${ANIO}-09-30`,
  motivoCese: "renuncia",
  sistema: { tipo: "onp" },
  diasVacacionesGozados: 60,
});
const pedro = calcularTodo({
  ...base,
  sueldo: 3000,
  tieneAsignacionFamiliar: true,
  ingreso: `${ANIO - 3}-06-01`,
  cese: `${ANIO}-10-31`,
  motivoCese: "despido_arbitrario",
  tipoContrato: "indeterminado",
  sistema: { tipo: "afp", afp: "integra", comision: "saldo" },
  diasVacacionesGozados: 60,
});
const rosa = calcularTodo({
  ...base,
  sueldo: 1500,
  tieneAsignacionFamiliar: false,
  ingreso: `${ANIO}-02-01`,
  cese: `${ANIO}-08-15`,
  motivoCese: "fin_contrato",
  sistema: { tipo: "onp" },
  diasPendientesUltimoMes: 15,
});

/** Tabla del ejemplo: los mismos conceptos y descuentos que muestra la calculadora. */
function TablaEjemplo({ r }: { r: ResultadoGeneral }) {
  const liq = r.liquidacion!;
  return (
    <table>
      <tbody>
        {liq.conceptos.map((c) => (
          <tr key={c.concepto}>
            <td>{c.concepto}</td>
            <td className="num">{soles(c.monto)}</td>
          </tr>
        ))}
        <tr>
          <td>
            <b>Total bruto</b>
          </td>
          <td className="num">
            <b>{soles(liq.bruto)}</b>
          </td>
        </tr>
        {liq.pension.total > 0 ? (
          <tr>
            <td>Descuento {liq.pension.nombre} (solo sobre sueldo y vacaciones)</td>
            <td className="num">−{soles(liq.pension.total)}</td>
          </tr>
        ) : null}
        {liq.retencionRenta > 0 ? (
          <tr>
            <td>Retención de renta de 5ta (estimada)</td>
            <td className="num">−{soles(liq.retencionRenta)}</td>
          </tr>
        ) : null}
        {liq.retencionRenta < 0 ? (
          <tr>
            <td>Devolución de renta retenida de más en el año (estimada)</td>
            <td className="num">{soles(-liq.retencionRenta)}</td>
          </tr>
        ) : null}
        <tr>
          <td>
            <b>Neto a recibir</b>
          </td>
          <td className="num">
            <b>{soles(liq.neto)}</b>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

const preguntas: Pregunta[] = [
  {
    pregunta: "Si renuncio, ¿me pagan liquidación?",
    respuesta:
      "Sí. La liquidación se paga siempre que termina la relación laboral, sea cual sea el motivo. Si renuncias recibes tus beneficios truncos (gratificación, CTS y vacaciones) y lo que te deban, pero no indemnización.",
  },
  {
    pregunta: "Si me despiden por falta grave, ¿pierdo mis beneficios?",
    respuesta:
      "No. Igual te deben pagar la gratificación trunca, la CTS trunca, las vacaciones y los días trabajados. Lo único que no corresponde en un despido con causa justa es la indemnización por despido.",
  },
  {
    pregunta: "¿En cuánto tiempo deben pagarme la liquidación?",
    respuesta:
      "Dentro de las 48 horas siguientes al cese. En ese mismo plazo el empleador debe entregarte la constancia de cese, que necesitas para retirar tu CTS del banco.",
  },
  {
    pregunta: "Trabajé menos de un mes, ¿me corresponde algo?",
    respuesta:
      "Te deben pagar los días trabajados. La gratificación trunca, la CTS trunca y las vacaciones truncas se calculan desde el primer mes completo, así que con menos de un mes no corresponden.",
  },
  {
    pregunta: "¿Me descuentan AFP u ONP de la liquidación?",
    respuesta:
      "Solo del sueldo de los días no pagados y de las vacaciones (truncas y no gozadas). La gratificación, la bonificación extraordinaria, la CTS y las indemnizaciones no tienen descuento de AFP ni ONP.",
  },
  {
    pregunta: "¿Puedo sacar toda mi CTS del banco cuando dejo de trabajar?",
    respuesta:
      "Sí. Al cesar puedes retirar todo lo acumulado en tu cuenta CTS y sus intereses. El banco te pedirá la constancia de cese que te entrega el empleador.",
  },
  {
    pregunta: "¿Cómo es la liquidación en una micro o pequeña empresa?",
    respuesta:
      "Si la empresa está inscrita en el REMYPE, cambian los montos. En la microempresa no hay gratificación ni CTS y las vacaciones son de 15 días por año. En la pequeña empresa la gratificación y la CTS son la mitad, y las vacaciones también son de 15 días. La indemnización por despido arbitrario es menor en ambos casos. Elige el régimen en la calculadora.",
  },
];

export default function PaginaLiquidacion() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <JsonLd
        datos={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Calculadora de liquidación de beneficios sociales",
          url: urlAbsoluta("/liquidacion"),
          applicationCategory: "FinanceApplication",
          operatingSystem: "Web",
          inLanguage: "es-PE",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "PEN" },
        }}
      />

      <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">Calculadora de liquidación</h1>
      <p className="mt-3 text-lg text-suave">
        Si renunciaste, te despidieron o terminó tu contrato, calcula cuánto te deben pagar: gratificación y CTS truncas,
        vacaciones, días no pagados e indemnización.
      </p>

      <div className="mt-6">
        <CalculadoraCompleta soloCese ruta="/liquidacion" />
      </div>

      <EspacioAnuncio id="liquidacion-1" />

      <article className="articulo mt-10">
        <p className="text-sm text-suave">Actualizado el {formatearFecha(SITIO.revisado)}.</p>

        <h2>¿Qué es la liquidación de beneficios sociales?</h2>
        <p>
          Es el pago final que te hace el empleador cuando termina la relación laboral, sea cual sea el motivo: renuncia,
          despido, fin del contrato o mutuo acuerdo. Reúne todo lo que ganaste mientras trabajabas y que todavía no te
          pagaron.
        </p>

        <h2>¿Qué incluye?</h2>
        <ul>
          <li>
            <b>Días trabajados no pagados</b> del último mes. La asignación familiar se paga completa.
          </li>
          <li>
            <b>Gratificación trunca</b> y su <b>bonificación extraordinaria</b>: un sexto por cada mes completo trabajado
            en el semestre en que cesaste (enero a junio o julio a diciembre). Más detalles en la{" "}
            <Link href="/gratificacion">calculadora de gratificación</Link>.
          </li>
          <li>
            <b>CTS trunca</b>: el tiempo desde el último depósito hasta el cese. Ver la{" "}
            <Link href="/cts">calculadora de CTS</Link>.
          </li>
          <li>
            <b>Vacaciones</b>: las truncas (el año que no llegaste a completar), las ganadas que no tomaste y la
            indemnización por las vencidas. Ver la <Link href="/vacaciones">calculadora de vacaciones</Link>.
          </li>
          <li>
            <b>Indemnización por despido arbitrario</b>, solo si te despidieron sin causa. Ver la{" "}
            <Link href="/indemnizacion">calculadora de indemnización</Link>.
          </li>
          <li>
            Una <b>gratificación o un depósito de CTS ya ganados</b> que todavía no te pagaron, si cesaste justo antes de la
            fecha de pago. La calculadora te pregunta por ellos cuando corresponde.
          </li>
        </ul>

        <h2>¿Qué cambia según el motivo del cese?</h2>
        <p>
          Los beneficios truncos se pagan siempre. Lo que cambia es la indemnización:
        </p>
        <table>
          <thead>
            <tr>
              <th>Motivo</th>
              <th>¿Indemnización?</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <b>Renuncia</b>. Debes avisar por escrito con 30 días de anticipación, salvo que el empleador te exonere de
                ese plazo.
              </td>
              <td>No</td>
            </tr>
            <tr>
              <td>
                <b>Despido sin causa</b> (arbitrario), con contrato indeterminado
              </td>
              <td>Sí: 1.5 sueldos por año, hasta 12 sueldos</td>
            </tr>
            <tr>
              <td>
                <b>Despido antes de que termine un contrato a plazo fijo</b>, sin causa
              </td>
              <td>Sí: 1.5 sueldos por cada mes que faltaba, hasta 12 sueldos</td>
            </tr>
            <tr>
              <td>
                <b>Despido por falta grave</b> o causa justa
              </td>
              <td>No</td>
            </tr>
            <tr>
              <td>
                <b>Fin del contrato a plazo fijo</b> en la fecha pactada
              </td>
              <td>No</td>
            </tr>
            <tr>
              <td>
                <b>Mutuo acuerdo</b>
              </td>
              <td>No</td>
            </tr>
          </tbody>
        </table>
        <p>
          La indemnización por despido arbitrario se paga si ya pasaste el período de prueba (normalmente 3 meses).
        </p>

        <h2>¿Qué descuentos tiene?</h2>
        <ul>
          <li>
            <b>AFP u ONP</b>: solo se descuenta del sueldo de los días no pagados y de las vacaciones. La gratificación y la
            bonificación extraordinaria no tienen aportes, y la CTS y las indemnizaciones tampoco.
          </li>
          <li>
            <b>Renta de 5ta categoría</b>: al cese, el empleador hace el cálculo final del impuesto del año. La CTS y las
            indemnizaciones laborales no pagan impuesto a la renta. Si en el año te retuvieron de más, te deben devolver la
            diferencia.
          </li>
          <li>
            <b>EsSalud</b> lo paga el empleador: no se descuenta de tu liquidación.
          </li>
        </ul>

        <h2>Ejemplos con números</h2>
        <h3>Ana: renunció</h3>
        <p>
          Ganaba S/ 2,000, sin asignación familiar, y aportaba a la ONP. Entró el 1 de marzo de {ANIO - 2} y renunció el
          30 de setiembre de {ANIO}, con el sueldo de setiembre ya pagado. Tomó sus vacaciones de los dos primeros años.
        </p>
        <TablaEjemplo r={ana} />

        <h3>Pedro: lo despidieron sin causa</h3>
        <p>
          Ganaba S/ 3,000 más asignación familiar y está en la AFP. Entró el 1 de junio de {ANIO - 3} y lo despidieron el
          31 de octubre de {ANIO}: {pedro.tiempoServicios.anios} años y {pedro.tiempoServicios.meses} meses. De sus 90 días
          de vacaciones ganadas solo tomó 60. Como cesó el 31 de octubre, la CTS de mayo a octubre aún no se había
          depositado y va en la liquidación.
        </p>
        <TablaEjemplo r={pedro} />
        <p>
          La indemnización es 1.5 × {soles(pedro.remuneracion.sueldo + pedro.remuneracion.asignacionFamiliar)} por cada
          año, más la parte proporcional de los meses: {soles(pedro.indemnizacion?.monto ?? 0)}. No paga AFP ni impuesto a
          la renta.
        </p>

        <h3>Rosa: terminó su contrato a plazo fijo</h3>
        <p>
          Ganaba S/ 1,500 y su contrato fue del 1 de febrero al 15 de agosto de {ANIO}. No le pagaron los 15 días de
          agosto. Al terminar el contrato en la fecha pactada no hay indemnización, pero sí todos sus beneficios truncos.
        </p>
        <TablaEjemplo r={rosa} />

        <h2>¿Cuándo deben pagarla?</h2>
        <p>
          Dentro de las <b>48 horas</b> siguientes al cese. En ese mismo plazo el empleador debe entregarte la{" "}
          <b>constancia de cese</b>, con la que retiras del banco todo lo acumulado en tu cuenta CTS. Si el empleador no
          te la da, la autoridad de inspección de trabajo puede emitirla.
        </p>

        <h2>¿Qué hago si no me pagan?</h2>
        <ul>
          <li>Pide el pago por escrito y guarda tu contrato, tus boletas y cualquier mensaje sobre tu cese.</li>
          <li>
            Puedes denunciar gratis ante la{" "}
            <a href="https://www.gob.pe/sunafil" target="_blank" rel="noopener noreferrer">
              SUNAFIL
            </a>
            .
          </li>
          <li>
            Si te despidieron sin causa y quieres demandar la indemnización o tu reposición, el plazo es muy corto:{" "}
            <b>30 días</b> desde el despido. Busca asesoría cuanto antes.
          </li>
        </ul>

        <p>
          ¿Sigues trabajando? Revisa tu gratificación, CTS, vacaciones y sueldo neto con la{" "}
          <Link href="/">calculadora completa “¿Cuánto me corresponde?”</Link>.
        </p>
      </article>

      <EspacioAnuncio id="liquidacion-2" />

      <PreguntasFrecuentes preguntas={preguntas} />

      <section className="articulo mt-10">
        <h2>Fuentes oficiales</h2>
        <ul>
          <li>
            <a href={NORMAS.indemnizacion.url} target="_blank" rel="noopener noreferrer">
              TUO del D. Leg. 728, D.S. 003-97-TR (art. 18 renuncia, art. 34 despido, art. 36 plazo de 30 días, art. 38 y
              76 indemnización)
            </a>
          </li>
          <li>
            <a href={NORMAS.gratificacion.url} target="_blank" rel="noopener noreferrer">
              Guía de gratificaciones del Ministerio de Trabajo (gratificación trunca y pago en 48 horas)
            </a>
          </li>
          <li>
            <a href={NORMAS.cts.url} target="_blank" rel="noopener noreferrer">
              TUO de la Ley de CTS, D.S. 001-97-TR (art. 3 CTS trunca, arts. 44 a 46 constancia de cese)
            </a>
          </li>
          <li>
            <a href={NORMAS.vacaciones.url} target="_blank" rel="noopener noreferrer">
              D. Leg. 713 y D.S. 012-92-TR (vacaciones)
            </a>
          </li>
          <li>
            <a
              href="https://www.sunat.gob.pe/legislacion/renta/ley/capiv.pdf"
              target="_blank"
              rel="noopener noreferrer"
            >
              Ley del Impuesto a la Renta, art. 18 (indemnizaciones laborales y CTS no pagan impuesto)
            </a>
          </li>
          <li>
            <a href={NORMAS.mype.url} target="_blank" rel="noopener noreferrer">
              Régimen laboral de la micro y pequeña empresa (Ley 32353 y D.S. 013-2013-PRODUCE)
            </a>
          </li>
        </ul>
      </section>
    </main>
  );
}
