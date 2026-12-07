import type { Metadata } from "next";
import Link from "next/link";
import { CalculadoraSueldoNeto } from "@/components/CalculadoraSueldoNeto";
import { EspacioAnuncio } from "@/components/EspacioAnuncio";
import { JsonLd } from "@/components/JsonLd";
import { PreguntasFrecuentes, type Pregunta } from "@/components/PreguntasFrecuentes";
import {
  calcularSueldoNeto,
  formatearFecha,
  nombreMes,
  NORMAS,
  partes,
  porcentaje,
  soles,
  type ResultadoSueldoNeto,
  type SistemaPension,
} from "@/lib/calculos";
import {
  AFP,
  asignacionFamiliarVigente,
  BONIFICACION_EXTRAORDINARIA,
  ONP_TASA,
  rmvVigente,
  type NombreAfp,
} from "@/lib/parametros";
import { SITIO, urlAbsoluta } from "@/lib/sitio";

const { anio: ANIO, mes: MES } = partes(SITIO.revisado);
const RMV = rmvVigente(SITIO.revisado).monto;
const ASIGNACION = asignacionFamiliarVigente(SITIO.revisado);
const ESSALUD = 0.09;
const AFP_LISTA = Object.keys(AFP.nombres) as NombreAfp[];
const AFP_SALDO_TOTAL = AFP.aporteObligatorio + AFP.primaSeguro;

export const metadata: Metadata = {
  title: { absolute: `Calculadora de sueldo neto ${ANIO}: AFP, ONP y renta` },
  description: `Calcula cuánto recibes al mes después de los descuentos de AFP u ONP y la renta de 5ta categoría. Tasas de AFP de la SBS, ONP 13 % y ejemplos paso a paso.`,
  alternates: { canonical: "/sueldo-neto" },
  openGraph: {
    title: `Calculadora de sueldo neto ${ANIO}`,
    description: "Tu sueldo después de AFP u ONP y renta de 5ta, paso a paso.",
    url: "/sueldo-neto",
  },
};

// Ejemplos calculados con el mismo módulo que usa la calculadora.
const base = { regimen: "general", seguro: "essalud", anio: ANIO, mes: MES } as const;
const ejemplo = (sueldo: number, asignacion: number, sistema: SistemaPension) =>
  calcularSueldoNeto({ ...base, remuneracion: { sueldo, asignacionFamiliar: asignacion }, sistema });
const rosa = ejemplo(RMV, 0, { tipo: "onp" });
const carlos = ejemplo(2500, ASIGNACION, { tipo: "onp" });
const ana = ejemplo(5000, 0, { tipo: "afp", afp: "integra", comision: "saldo" });
const pedro = ejemplo(3000, 0, { tipo: "afp", afp: "profuturo", comision: "flujo" });

function TablaEjemplo({ r }: { r: ResultadoSueldoNeto }) {
  return (
    <table>
      <tbody>
        <tr>
          <td>Sueldo bruto</td>
          <td className="num">{soles(r.bruto)}</td>
        </tr>
        {r.pension.lineas.map((l) => (
          <tr key={l.concepto}>
            <td>
              {l.concepto}: {porcentaje(l.tasa)}
            </td>
            <td className="num">−{soles(l.monto)}</td>
          </tr>
        ))}
        <tr>
          <td>Renta de 5ta categoría</td>
          <td className="num">{r.retencionRenta > 0 ? `−${soles(r.retencionRenta)}` : soles(0)}</td>
        </tr>
        <tr>
          <td>
            <b>Sueldo neto</b>
          </td>
          <td className="num">
            <b>{soles(r.neto)}</b>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

const preguntas: Pregunta[] = [
  {
    pregunta: "¿Qué diferencia hay entre sueldo bruto y sueldo neto?",
    respuesta:
      "El sueldo bruto es el que figura en tu contrato. El sueldo neto es lo que realmente recibes en tu cuenta, después de restar el aporte a tu sistema de pensiones (AFP u ONP) y, si ganas lo suficiente, la renta de 5ta categoría.",
  },
  {
    pregunta: "¿Cuánto me descuenta la AFP?",
    respuesta: `El ${porcentaje(AFP.aporteObligatorio)} de tu sueldo va a tu fondo, más ${porcentaje(AFP.primaSeguro)} de prima de seguro (hasta un sueldo de ${soles(AFP.remuneracionMaximaAsegurable)}). Si tienes comisión sobre el saldo (la mayoría), no hay más descuento cada mes. Si tienes comisión sobre el sueldo (flujo), se suma entre ${porcentaje(Math.min(...AFP_LISTA.map((a) => AFP.comisionFlujo[a])))} y ${porcentaje(Math.max(...AFP_LISTA.map((a) => AFP.comisionFlujo[a])))}, según tu AFP.`,
  },
  {
    pregunta: "¿Cuánto me descuenta la ONP?",
    respuesta: `El ${porcentaje(ONP_TASA)} de tu remuneración del mes.`,
  },
  {
    pregunta: "¿Me descuentan EsSalud?",
    respuesta: `No. El aporte a EsSalud (${porcentaje(ESSALUD)} de tu remuneración) lo paga tu empleador, aparte de tu sueldo. Aparece en tu boleta como aporte del empleador, pero no se resta de lo que recibes.`,
  },
  {
    pregunta: "¿La gratificación tiene descuentos?",
    respuesta: `La gratificación de julio y diciembre no tiene descuento de AFP ni ONP. Por eso el empleador te paga además una bonificación extraordinaria (${porcentaje(BONIFICACION_EXTRAORDINARIA.essalud)} si estás en EsSalud). Lo que sí puede tener es retención de renta de 5ta, si tus ingresos del año superan 7 UIT.`,
  },
  {
    pregunta: "¿Por qué mi boleta tiene otros descuentos?",
    respuesta:
      "Esta calculadora solo incluye los descuentos de ley que tiene todo trabajador. Tu boleta puede tener otros, por ejemplo: días u horas no trabajados, adelantos de sueldo, préstamos de la empresa o una retención judicial por alimentos.",
  },
  {
    pregunta: "¿Cómo sé si estoy en AFP u ONP, y qué tipo de comisión tengo?",
    respuesta:
      "Revisa tu boleta de pago: allí aparece el sistema de pensiones y cada descuento. Si en tu boleta no hay una línea de comisión de la AFP, tienes comisión sobre el saldo. También puedes consultarlo en la página de tu AFP o de la SBS.",
  },
];

export default function PaginaSueldoNeto() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <JsonLd
        datos={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Calculadora de sueldo neto",
          url: urlAbsoluta("/sueldo-neto"),
          applicationCategory: "FinanceApplication",
          operatingSystem: "Web",
          inLanguage: "es-PE",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "PEN" },
        }}
      />

      <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">Calculadora de sueldo neto {ANIO}</h1>
      <p className="mt-3 text-lg text-suave">
        Calcula cuánto recibes al mes después del descuento de AFP u ONP y de la renta de 5ta categoría.
      </p>

      <div className="mt-6">
        <CalculadoraSueldoNeto />
      </div>

      <EspacioAnuncio id="neto-1" />

      <article className="articulo mt-10">
        <p className="text-sm text-suave">Actualizado el {formatearFecha(SITIO.revisado)}.</p>

        <h2>¿Qué es el sueldo neto?</h2>
        <p>
          Es lo que realmente llega a tu cuenta cada mes. Se calcula así: <b>sueldo bruto</b> (el de tu contrato, más la
          asignación familiar y otros pagos fijos) <b>menos</b> el aporte a tu sistema de pensiones <b>menos</b> la renta
          de 5ta categoría, si te corresponde.
        </p>

        <h2>Descuento de pensiones: ONP o AFP</h2>
        <p>Todo trabajador en planilla aporta a uno de los dos sistemas de pensiones:</p>
        <ul>
          <li>
            <b>ONP</b> (Sistema Nacional de Pensiones): {porcentaje(ONP_TASA)} de tu remuneración.
          </li>
          <li>
            <b>AFP</b> (Sistema Privado de Pensiones): {porcentaje(AFP.aporteObligatorio)} para tu fondo, más{" "}
            {porcentaje(AFP.primaSeguro)} de prima de seguro (se calcula hasta un sueldo de{" "}
            {soles(AFP.remuneracionMaximaAsegurable)}), más la comisión de la AFP si es sobre el sueldo.
          </li>
        </ul>
        <p>
          La comisión de la AFP puede ser de dos tipos. La mayoría tiene la comisión <b>sobre el saldo</b>: no se
          descuenta del sueldo, la AFP la cobra de tu fondo una vez al año. Quienes eligieron la comisión{" "}
          <b>sobre el sueldo (flujo)</b> tienen un descuento más cada mes. Estas son las tasas de la SBS vigentes en{" "}
          {nombreMes(Number(AFP.devengue.slice(5, 7)))} de {AFP.devengue.slice(0, 4)}:
        </p>
        <table>
          <thead>
            <tr>
              <th>AFP</th>
              <th>Comisión sobre el sueldo (flujo), al mes</th>
              <th>Comisión sobre el saldo, al año</th>
            </tr>
          </thead>
          <tbody>
            {AFP_LISTA.map((a) => (
              <tr key={a}>
                <td>{AFP.nombres[a]}</td>
                <td className="num">{porcentaje(AFP.comisionFlujo[a])}</td>
                <td className="num">{porcentaje(AFP.comisionSaldoAnual[a])}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Con comisión sobre el saldo, el descuento mensual de la AFP es {porcentaje(AFP_SALDO_TOTAL)} de tu sueldo, un
          poco menos que el {porcentaje(ONP_TASA)} de la ONP.
        </p>

        <h2>Renta de 5ta categoría</h2>
        <p>
          Si en el año ganas más de 7 UIT (contando también las gratificaciones), tu empleador te retiene cada mes una
          parte del impuesto a la renta. Si ganas menos, no te retienen nada. Para ver el impuesto del año y la
          retención de cada mes, usa la <Link href="/renta-quinta">calculadora de renta de quinta categoría</Link>.
        </p>

        <h2>Lo que no se descuenta de tu sueldo</h2>
        <ul>
          <li>
            <b>EsSalud</b>: es el {porcentaje(ESSALUD)} de tu remuneración (como mínimo sobre la remuneración mínima, hoy{" "}
            {soles(RMV)}), pero lo paga tu empleador.
          </li>
          <li>
            <b>Gratificaciones</b> de julio y diciembre: no tienen descuento de AFP ni ONP. Puedes calcularlas con la{" "}
            <Link href="/gratificacion">calculadora de gratificación</Link>.
          </li>
          <li>
            <b>CTS</b>: se deposita completa en tu cuenta CTS, sin descuentos.
          </li>
        </ul>

        <h2>Ejemplos con números ({nombreMes(MES)} de {ANIO})</h2>
        <h3>Rosa: gana la remuneración mínima ({soles(RMV)}) y está en la ONP</h3>
        <TablaEjemplo r={rosa} />

        <h3>Carlos: gana S/ 2,500 más asignación familiar y está en la ONP</h3>
        <TablaEjemplo r={carlos} />
        <p>
          Su sueldo bruto es {soles(carlos.bruto)}. No paga renta de 5ta porque sus ingresos del año no superan 7 UIT.
        </p>

        <h3>Ana: gana S/ 5,000 y está en AFP Integra con comisión sobre el saldo</h3>
        <TablaEjemplo r={ana} />
        <p>
          La comisión de su AFP no se descuenta del sueldo. Como sus ingresos del año sí superan 7 UIT, le retienen{" "}
          {soles(ana.retencionRenta)} de renta de 5ta (impuesto del año {soles(ana.renta.impuestoAnual)} ÷ 12).
        </p>

        <h3>Pedro: gana S/ 3,000 y está en Profuturo con comisión sobre el sueldo</h3>
        <TablaEjemplo r={pedro} />
        <p>
          A Pedro sí le descuentan la comisión cada mes. Sus ingresos del año ({soles(pedro.renta.ingresoAnual)}) superan
          7 UIT, así que también le retienen {soles(pedro.retencionRenta)} de renta.
        </p>
      </article>

      <EspacioAnuncio id="neto-2" />

      <PreguntasFrecuentes preguntas={preguntas} />

      <section className="articulo mt-10">
        <h2>Fuentes oficiales</h2>
        <ul>
          <li>
            <a href={AFP.fuente} target="_blank" rel="noopener noreferrer">
              SBS: comisiones y primas de seguro de las AFP
            </a>
          </li>
          <li>
            <a href={NORMAS.onp.url} target="_blank" rel="noopener noreferrer">
              SUNAT: tasa del aporte a la ONP ({porcentaje(ONP_TASA)})
            </a>
          </li>
          <li>
            <a
              href="https://orientacion.sunat.gob.pe/07-tasa-y-calculo-del-aporte-al-essalud"
              target="_blank"
              rel="noopener noreferrer"
            >
              SUNAT: tasa del aporte a EsSalud ({porcentaje(ESSALUD)}, a cargo del empleador)
            </a>
          </li>
          <li>
            <a href={NORMAS.rentaQuinta.url} target="_blank" rel="noopener noreferrer">
              Reglamento de la Ley del Impuesto a la Renta, art. 40 (retenciones de quinta categoría)
            </a>
          </li>
          <li>
            <a href={NORMAS.bonificacion.url} target="_blank" rel="noopener noreferrer">
              Guía de gratificaciones del Ministerio de Trabajo (gratificación sin aportes y bonificación extraordinaria)
            </a>
          </li>
        </ul>
      </section>
    </main>
  );
}
