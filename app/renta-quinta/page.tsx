import type { Metadata } from "next";
import Link from "next/link";
import { CalculadoraRenta } from "@/components/CalculadoraRenta";
import { EspacioAnuncio } from "@/components/EspacioAnuncio";
import { JsonLd } from "@/components/JsonLd";
import { PreguntasFrecuentes, type Pregunta } from "@/components/PreguntasFrecuentes";
import { calcularRentaDelAnio, formatearFecha, NORMAS, porcentaje, soles } from "@/lib/calculos";
import {
  BONIFICACION_EXTRAORDINARIA,
  RENTA_DEDUCCION_UIT,
  RENTA_TRAMOS,
  UIT_POR_ANIO,
  uitDelAnio,
} from "@/lib/parametros";
import { SITIO, urlAbsoluta } from "@/lib/sitio";

const ANIO = Number(SITIO.revisado.slice(0, 4));
const UIT = uitDelAnio(ANIO);
const DEDUCCION = RENTA_DEDUCCION_UIT * UIT.monto;
/** Sueldo a partir del cual se paga, con 12 sueldos + 2 gratificaciones con bonificación del 9 %. */
const SUELDO_MINIMO_AFECTO = DEDUCCION / (12 + 2 * (1 + BONIFICACION_EXTRAORDINARIA.essalud));

export const metadata: Metadata = {
  title: { absolute: `Calculadora de renta de quinta categoría ${ANIO}` },
  description: `Calcula el impuesto a la renta de 5ta categoría de ${ANIO} y la retención de cada mes. UIT S/ ${UIT.monto.toLocaleString("en-US")}, 7 UIT, escala del 8 % al 30 % y ejemplos paso a paso.`,
  alternates: { canonical: "/renta-quinta" },
  openGraph: {
    title: `Calculadora de renta de quinta categoría ${ANIO}`,
    description: "Impuesto anual y retención mensual, paso a paso.",
    url: "/renta-quinta",
  },
};

// Ejemplos calculados con el mismo módulo que usa la calculadora.
const base = {
  anio: ANIO,
  tieneAsignacionFamiliar: false,
  regimen: "general",
  seguro: "essalud",
  fechaCalculo: SITIO.revisado,
} as const;
const ana = calcularRentaDelAnio({ ...base, sueldo: 5000, mesInicio: 1 });
const luis = calcularRentaDelAnio({ ...base, sueldo: 12000, mesInicio: 1 });
const julia = calcularRentaDelAnio({ ...base, sueldo: 10000, mesInicio: 7 });
const mario = calcularRentaDelAnio({ ...base, sueldo: 2500, mesInicio: 1 });

const escala = (() => {
  let desde = 0;
  return RENTA_TRAMOS.map((t) => {
    const hasta = t.hastaUit * UIT.monto;
    const fila = {
      tramo:
        t.hastaUit === Infinity
          ? `Más de ${RENTA_TRAMOS[RENTA_TRAMOS.length - 2].hastaUit} UIT`
          : desde === 0
            ? `Hasta ${t.hastaUit} UIT`
            : `Más de ${desde / UIT.monto} hasta ${t.hastaUit} UIT`,
      soles: t.hastaUit === Infinity ? `Más de ${soles(desde)}` : `${desde === 0 ? "Hasta" : `${soles(desde)} a`} ${soles(hasta)}`,
      tasa: porcentaje(t.tasa),
    };
    desde = hasta;
    return fila;
  });
})();

const preguntas: Pregunta[] = [
  {
    pregunta: "¿Desde qué sueldo se paga renta de quinta categoría?",
    respuesta: `Si trabajas todo el año en el régimen general con EsSalud, desde un sueldo de unos ${soles(Math.ceil(SUELDO_MINIMO_AFECTO))} al mes. Con ese sueldo, 12 sueldos más 2 gratificaciones con su bonificación superan las ${RENTA_DEDUCCION_UIT} UIT (${soles(DEDUCCION)}). Si ganas menos, normalmente no te retienen nada.`,
  },
  {
    pregunta: `¿Cuánto vale la UIT en ${ANIO}?`,
    respuesta: `${soles(UIT.monto)}. La fija el Ministerio de Economía y Finanzas cada año (${UIT.norma}). Por eso las ${RENTA_DEDUCCION_UIT} UIT que no pagan impuesto equivalen a ${soles(DEDUCCION)} en ${ANIO}.`,
  },
  {
    pregunta: "¿La gratificación paga renta de quinta?",
    respuesta:
      "Sí. La gratificación y la bonificación extraordinaria no tienen descuento de AFP ni ONP, pero sí cuentan para el impuesto a la renta. La CTS y las indemnizaciones laborales no pagan impuesto.",
  },
  {
    pregunta: "¿Por qué me retienen montos distintos en algunos meses?",
    respuesta:
      "Porque el empleador recalcula el impuesto cada mes con lo que ya ganaste y lo que falta del año, y lo divide entre 12, 9, 8, 5 o 4 según el mes. Si te suben el sueldo o recibes un pago extra (como utilidades), la retención cambia. En diciembre se hace el ajuste final.",
  },
  {
    pregunta: "¿Puedo pagar menos impuesto?",
    respuesta: `Sí, con la deducción adicional de hasta 3 UIT (${soles(3 * UIT.monto)}) por gastos: el 30 % del alquiler de vivienda, el 30 % de honorarios de médicos y odontólogos, el 30 % de otros servicios pagados con recibo por honorarios y los aportes a EsSalud de trabajadores del hogar. Deben estar sustentados con comprobante electrónico y pagados por un medio bancario. Tu empleador no la aplica en las retenciones: lo que pagaste de más lo recuperas con SUNAT después de que termina el año.`,
  },
  {
    pregunta: "Cambié de trabajo este año, ¿qué pasa con mi renta?",
    respuesta:
      "Tu nuevo empleador debe considerar lo que ganaste y lo que te retuvieron antes en el año, para que el cálculo sea correcto. Pide a tu empleador anterior el documento con tus ingresos y retenciones del año y entrégalo al nuevo.",
  },
  {
    pregunta: "¿Qué hago si me retuvieron de más?",
    respuesta:
      "Si cesaste, el empleador hace el cálculo final del año y debe devolverte lo retenido de más. Si la diferencia viene de la deducción adicional por gastos u otros motivos, puedes pedir la devolución a SUNAT después de que termina el año.",
  },
];

export default function PaginaRentaQuinta() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <JsonLd
        datos={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Calculadora de renta de quinta categoría",
          url: urlAbsoluta("/renta-quinta"),
          applicationCategory: "FinanceApplication",
          operatingSystem: "Web",
          inLanguage: "es-PE",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "PEN" },
        }}
      />

      <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
        Calculadora de renta de quinta categoría {ANIO}
      </h1>
      <p className="mt-3 text-lg text-suave">
        Calcula cuánto impuesto a la renta pagas al año por tu sueldo y cuánto te debe retener tu empleador cada mes.
      </p>

      <div className="mt-6">
        <CalculadoraRenta />
      </div>

      <EspacioAnuncio id="renta-1" />

      <article className="articulo mt-10">
        <p className="text-sm text-suave">Actualizado el {formatearFecha(SITIO.revisado)}.</p>

        <h2>¿Qué es la renta de quinta categoría?</h2>
        <p>
          Es el impuesto a la renta que pagan los trabajadores en planilla por lo que ganan: sueldo, asignación familiar,
          gratificaciones, bonificaciones, horas extras, vacaciones y utilidades, entre otros. No lo pagas tú
          directamente: tu empleador lo <b>retiene</b> cada mes de tu sueldo y lo entrega a SUNAT.
        </p>

        <h2>¿Quién paga?</h2>
        <p>
          Solo quien gana en el año más de <b>{RENTA_DEDUCCION_UIT} UIT</b>: {soles(DEDUCCION)} en {ANIO} (UIT de{" "}
          {soles(UIT.monto)}). Si trabajas todo el año en el régimen general, eso equivale a un sueldo mayor a unos{" "}
          <b>{soles(Math.ceil(SUELDO_MINIMO_AFECTO))}</b> al mes, porque también cuentan las dos gratificaciones y su
          bonificación.
        </p>
        <p>No pagan impuesto la CTS ni las indemnizaciones laborales (por ejemplo, por despido arbitrario).</p>

        <h2>¿Cómo se calcula?</h2>
        <ol>
          <li>
            Se suman los ingresos del año: los sueldos (desde el mes en que entraste), las gratificaciones de julio y
            diciembre con su bonificación, y cualquier otro pago.
          </li>
          <li>
            Se restan las {RENTA_DEDUCCION_UIT} UIT ({soles(DEDUCCION)}). Lo que queda es la <b>renta neta</b>.
          </li>
          <li>A la renta neta se le aplica la escala por tramos: cada tramo paga su propia tasa.</li>
        </ol>
        <table>
          <thead>
            <tr>
              <th>Renta neta</th>
              <th>En {ANIO}</th>
              <th>Tasa</th>
            </tr>
          </thead>
          <tbody>
            {escala.map((e) => (
              <tr key={e.tramo}>
                <td>{e.tramo}</td>
                <td>{e.soles}</td>
                <td className="num">{e.tasa}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          La escala es acumulativa: si tu renta neta es S/ 40,000, los primeros {soles(5 * UIT.monto)} pagan 8 % y solo
          el resto paga 14 %.
        </p>

        <h2>¿Cómo se reparte en el año?</h2>
        <p>El empleador calcula el impuesto del año cada mes y lo va dividiendo así:</p>
        <ul>
          <li>Enero a marzo: impuesto del año ÷ 12.</li>
          <li>Abril: (impuesto − lo retenido de enero a marzo) ÷ 9.</li>
          <li>Mayo a julio: (impuesto − lo retenido de enero a abril) ÷ 8.</li>
          <li>Agosto: (impuesto − lo retenido de enero a julio) ÷ 5.</li>
          <li>Setiembre a noviembre: (impuesto − lo retenido de enero a agosto) ÷ 4.</li>
          <li>Diciembre: ajuste final, el impuesto del año menos todo lo retenido.</li>
        </ul>
        <p>Si tu sueldo no cambia en el año, la retención sale igual todos los meses.</p>

        <h2>Ejemplos con números</h2>
        <h3>Ana: gana S/ 5,000 todo el año</h3>
        <table>
          <tbody>
            <tr>
              <td>12 sueldos de S/ 5,000</td>
              <td className="num">{soles(60000)}</td>
            </tr>
            <tr>
              <td>Gratificaciones de julio y diciembre con bonificación del 9 %</td>
              <td className="num">{soles(ana.gratificaciones.reduce((s, g) => s + g.total, 0))}</td>
            </tr>
            <tr>
              <td>Ingresos del año</td>
              <td className="num">{soles(ana.renta.ingresoAnual)}</td>
            </tr>
            <tr>
              <td>Menos {RENTA_DEDUCCION_UIT} UIT</td>
              <td className="num">−{soles(DEDUCCION)}</td>
            </tr>
            <tr>
              <td>Renta neta</td>
              <td className="num">{soles(ana.renta.rentaNeta)}</td>
            </tr>
            {ana.renta.tramos.map((t) => (
              <tr key={t.desde}>
                <td>
                  {soles(t.base)} × {porcentaje(t.tasa)}
                </td>
                <td className="num">{soles(t.impuesto)}</td>
              </tr>
            ))}
            <tr>
              <td>
                <b>Impuesto del año</b>
              </td>
              <td className="num">
                <b>{soles(ana.renta.impuestoAnual)}</b>
              </td>
            </tr>
          </tbody>
        </table>
        <p>
          Su empleador le retiene <b>{soles(ana.renta.retenciones[0])}</b> cada mes ({soles(ana.renta.impuestoAnual)} ÷
          12).
        </p>

        <h3>Luis: gana S/ 12,000 todo el año</h3>
        <p>
          Sus ingresos del año son {soles(luis.renta.ingresoAnual)} y su renta neta {soles(luis.renta.rentaNeta)}, que
          llega al tercer tramo:{" "}
          {luis.renta.tramos.map((t) => `${soles(t.base)} × ${porcentaje(t.tasa)}`).join(" + ")} ={" "}
          <b>{soles(luis.renta.impuestoAnual)}</b> al año, es decir, {soles(luis.renta.retenciones[0])} al mes.
        </p>

        <h3>Julia: entró a trabajar en julio con S/ 10,000</h3>
        <p>
          De julio a diciembre gana 6 sueldos ({soles(60000)}) y la gratificación de diciembre con su bonificación (
          {soles(julia.gratificaciones[1].total)}); la de julio no le corresponde porque no trabajó ningún mes completo
          del primer semestre. Su impuesto del año es {soles(julia.renta.impuestoAnual)}: en julio le retienen{" "}
          {soles(julia.renta.retenciones[6])} (÷ 8) y de agosto a diciembre {soles(julia.renta.retenciones[7])} cada mes.
        </p>

        <h3>Mario: gana S/ 2,500</h3>
        <p>
          Sus ingresos del año son {soles(mario.renta.ingresoAnual)}, menos que {soles(DEDUCCION)}: <b>no paga</b> renta
          de quinta y no le deben retener nada.
        </p>

        <h2>La deducción adicional de hasta 3 UIT</h2>
        <p>
          Además de las {RENTA_DEDUCCION_UIT} UIT, puedes restar hasta 3 UIT ({soles(3 * UIT.monto)}) por algunos
          gastos pagados en el año: el 30 % del alquiler de tu vivienda, el 30 % de honorarios de médicos y
          odontólogos, el 30 % de otros servicios pagados con recibo por honorarios y los aportes a EsSalud por
          trabajadores del hogar. Tu empleador no la considera en las retenciones, así que esta calculadora tampoco: lo
          que pagaste de más lo recuperas con SUNAT después de que termina el año.
        </p>

        <p>
          ¿Quieres saber cuánto recibes al mes después de la AFP u ONP y la renta? Usa la{" "}
          <Link href="/sueldo-neto">calculadora de sueldo neto</Link>.
        </p>
      </article>

      <EspacioAnuncio id="renta-2" />

      <PreguntasFrecuentes preguntas={preguntas} />

      <section className="articulo mt-10">
        <h2>Fuentes oficiales</h2>
        <ul>
          <li>
            <a href="https://www.sunat.gob.pe/legislacion/renta/ley/capvi.pdf" target="_blank" rel="noopener noreferrer">
              Ley del Impuesto a la Renta, art. 46 (7 UIT y deducción adicional de hasta 3 UIT)
            </a>
          </li>
          <li>
            <a href="https://www.sunat.gob.pe/legislacion/renta/ley/capvii.pdf" target="_blank" rel="noopener noreferrer">
              Ley del Impuesto a la Renta, art. 53 (escala del 8 % al 30 %)
            </a>
          </li>
          <li>
            <a href={NORMAS.rentaQuinta.url} target="_blank" rel="noopener noreferrer">
              Reglamento de la Ley del Impuesto a la Renta, arts. 40 y 41 (retenciones de quinta categoría)
            </a>
          </li>
          <li>
            <a href="https://www.sunat.gob.pe/legislacion/renta/ley/capiv.pdf" target="_blank" rel="noopener noreferrer">
              Ley del Impuesto a la Renta, art. 18 (la CTS y las indemnizaciones laborales no pagan impuesto)
            </a>
          </li>
          {UIT_POR_ANIO[ANIO] ? (
            <li>
              <a href={UIT_POR_ANIO[ANIO].fuente} target="_blank" rel="noopener noreferrer">
                Valor de la UIT {ANIO}: {soles(UIT.monto)} ({UIT.norma})
              </a>
            </li>
          ) : null}
        </ul>
      </section>
    </main>
  );
}
