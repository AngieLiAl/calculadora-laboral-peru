import type { Metadata } from "next";
import Link from "next/link";
import { CalculadoraCts } from "@/components/CalculadoraCts";
import { EspacioAnuncio } from "@/components/EspacioAnuncio";
import { JsonLd } from "@/components/JsonLd";
import { PreguntasFrecuentes, type Pregunta } from "@/components/PreguntasFrecuentes";
import { calcularCtsDelPeriodo, formatearFecha, NORMAS, soles } from "@/lib/calculos";
import { asignacionFamiliarVigente } from "@/lib/parametros";
import { SITIO, urlAbsoluta } from "@/lib/sitio";

const ANIO = Number(SITIO.revisado.slice(0, 4));
const asignacionOctubre = asignacionFamiliarVigente(`${ANIO}-10-31`);
const asignacionJunio = asignacionFamiliarVigente(`${ANIO}-06-30`);

export const metadata: Metadata = {
  title: { absolute: "Calculadora de CTS: depósito de mayo, noviembre y trunca" },
  description:
    "Calcula tu CTS de mayo o noviembre, o tu CTS trunca si dejaste de trabajar. Incluye el sexto de la gratificación, pequeña empresa, faltas y ejemplos paso a paso.",
  alternates: { canonical: "/cts" },
  openGraph: {
    title: "Calculadora de CTS",
    description: "Depósito de mayo y noviembre, y CTS trunca, paso a paso.",
    url: "/cts",
  },
};

// Ejemplos calculados con el mismo módulo que usa la calculadora.
const comun = { deposito: "noviembre" as const, anio: ANIO, regimen: "general" as const };
const maria = calcularCtsDelPeriodo({
  ...comun,
  ingreso: `${ANIO - 2}-03-01`,
  sueldo: 2000,
  tieneAsignacionFamiliar: true,
});
const jorge = calcularCtsDelPeriodo({
  ...comun,
  ingreso: `${ANIO - 3}-01-15`,
  cese: `${ANIO}-09-10`,
  sueldo: 1800,
  tieneAsignacionFamiliar: false,
});
const lucia = calcularCtsDelPeriodo({
  ...comun,
  ingreso: `${ANIO}-07-20`,
  sueldo: 1500,
  tieneAsignacionFamiliar: false,
});
const pedro = calcularCtsDelPeriodo({
  ...comun,
  regimen: "pequena",
  ingreso: `${ANIO - 1}-02-01`,
  sueldo: 1500,
  tieneAsignacionFamiliar: false,
});

const preguntas: Pregunta[] = [
  {
    pregunta: `¿Hasta cuándo deben depositar la CTS de mayo ${ANIO + 1}?`,
    respuesta: `Hasta el 15 de mayo de ${ANIO + 1}. Ese depósito cubre de noviembre de ${ANIO} a abril de ${ANIO + 1}. Si el 15 cae en un día inhábil, el empleador puede depositar el primer día hábil siguiente.`,
  },
  {
    pregunta: "¿La bonificación extraordinaria del 9 % entra en la CTS?",
    respuesta:
      "No. Solo se suma un sexto de la gratificación de julio o diciembre. La bonificación extraordinaria no tiene carácter remunerativo y no forma parte de la remuneración computable para la CTS.",
  },
  {
    pregunta: "¿Tengo CTS si trabajo medio tiempo?",
    respuesta:
      "Sí, si trabajas en promedio 4 horas diarias o más. Si tu jornada promedio es menor de 4 horas, la ley no te da CTS, pero sí gratificaciones.",
  },
  {
    pregunta: "Recién entré a trabajar, ¿desde cuándo gano CTS?",
    respuesta:
      "Desde que cumples un mes completo de trabajo. Después de ese primer mes, cada día cuenta: los meses completos se pagan por dozavos y los días sueltos por treintavos.",
  },
  {
    pregunta: "¿Me descuentan AFP, ONP o EsSalud de la CTS?",
    respuesta: "No. La CTS no paga aportes de pensiones ni de salud: se deposita completa.",
  },
  {
    pregunta: "Si renuncio, ¿qué pasa con mi CTS?",
    respuesta:
      "El empleador te paga directamente la CTS trunca (el tiempo desde el último depósito) dentro de las 48 horas del cese. También debe darte en ese plazo una constancia de cese, con la que retiras del banco todo lo acumulado en tu cuenta CTS.",
  },
  {
    pregunta: "¿Puedo retirar mi CTS mientras sigo trabajando?",
    respuesta:
      "La ley de CTS permite retirar libremente hasta el 50 % de lo acumulado y sus intereses. En algunos años el Congreso ha aprobado leyes temporales que permiten retirar más: consulta en tu banco si hay una vigente cuando vayas a retirar.",
  },
];

export default function PaginaCts() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <JsonLd
        datos={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Calculadora de CTS",
          url: urlAbsoluta("/cts"),
          applicationCategory: "FinanceApplication",
          operatingSystem: "Web",
          inLanguage: "es-PE",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "PEN" },
        }}
      />

      <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">Calculadora de CTS</h1>
      <p className="mt-3 text-lg text-suave">
        Calcula tu depósito de CTS de mayo o noviembre, o tu CTS trunca si dejaste de trabajar. Próximo depósito: hasta el{" "}
        <b>15 de mayo de {ANIO + 1}</b>.
      </p>

      <div className="mt-6">
        <CalculadoraCts />
      </div>

      <EspacioAnuncio id="cts-1" />

      <article className="articulo mt-10">
        <p className="text-sm text-suave">Actualizado el {formatearFecha(SITIO.revisado)}.</p>

        <h2>¿Qué es la CTS?</h2>
        <p>
          La compensación por tiempo de servicios (CTS) es un ahorro que el empleador deposita dos veces al año en una cuenta
          a tu nombre, en el banco o la caja que tú elijas. Sirve para protegerte cuando dejes ese trabajo: mientras sigues
          trabajando solo puedes retirar una parte, y al cesar puedes retirarlo todo. Por cada semestre completo equivale a
          algo más de medio sueldo.
        </p>

        <h2>¿Quién tiene derecho?</h2>
        <ul>
          <li>
            Los trabajadores del régimen laboral privado en planilla que trabajan <b>en promedio 4 horas diarias o más</b>.
          </li>
          <li>Desde el primer mes completo de trabajo, con cualquier tipo de contrato.</li>
          <li>
            <b>Pequeña empresa</b> (inscrita en el REMYPE): la mitad, es decir, 15 remuneraciones diarias por año, con un
            tope de 90 remuneraciones diarias. <b>Microempresa</b>: no hay CTS.
          </li>
          <li>
            Los regímenes especiales (construcción civil, trabajadores del hogar y otros) tienen sus propias reglas, que esta
            calculadora no cubre.
          </li>
        </ul>

        <h2>¿Cómo se calcula?</h2>
        <ol>
          <li>
            Arma tu <b>remuneración computable</b>: sueldo básico + asignación familiar (si la recibes) + otros pagos fijos
            y regulares. Se usa la remuneración de <b>abril</b> (para el depósito de mayo) o de <b>octubre</b> (para el de
            noviembre). Si cesaste, la vigente a la fecha del cese.
          </li>
          <li>
            Súmale <b>1/6 de la gratificación</b> que recibiste en el semestre: la de julio para el depósito de noviembre, y
            la de diciembre para el de mayo.
          </li>
          <li>
            Cuenta el tiempo trabajado en el período: de <b>noviembre a abril</b> (depósito de mayo) o de{" "}
            <b>mayo a octubre</b> (depósito de noviembre). Resta un día por cada falta injustificada.
          </li>
          <li>
            CTS = remuneración computable ÷ 12 × meses completos + remuneración computable ÷ 360 × días sueltos. Si
            trabajaste todo el período, es la mitad de la remuneración computable.
          </li>
        </ol>
        <p>
          <b>No entran</b> en la remuneración computable: la bonificación extraordinaria del 9 %, las utilidades, la canasta
          de Navidad, la movilidad que depende de tu asistencia, los viáticos y lo que te dan para trabajar (uniformes,
          herramientas). Los pagos variables (horas extras, comisiones) entran si los recibiste al menos 3 meses de los 6
          del período: se suman y se dividen entre 6.
        </p>

        <h2>Ejemplos con números</h2>
        <h3>María: período completo con asignación familiar</h3>
        <p>
          Gana S/ 2,000 y recibe asignación familiar. En octubre la asignación era {soles(asignacionOctubre)}; su
          gratificación de julio fue de {soles(maria.gratificacionUsada.monto)} (calculada con la asignación de junio,{" "}
          {soles(asignacionJunio)}). Trabajó de mayo a octubre completos.
        </p>
        <table>
          <tbody>
            <tr>
              <td>Sueldo + asignación familiar de octubre</td>
              <td className="num">{soles(maria.remuneracionComputable - maria.sextoGratificacion)}</td>
            </tr>
            <tr>
              <td>1/6 de la gratificación de julio: {soles(maria.gratificacionUsada.monto)} ÷ 6</td>
              <td className="num">{soles(maria.sextoGratificacion)}</td>
            </tr>
            <tr>
              <td>Remuneración computable</td>
              <td className="num">{soles(maria.remuneracionComputable)}</td>
            </tr>
            <tr>
              <td>
                <b>CTS de noviembre {ANIO}</b>: {soles(maria.remuneracionComputable)} ÷ 12 × 6
              </td>
              <td className="num">
                <b>{soles(maria.monto)}</b>
              </td>
            </tr>
          </tbody>
        </table>

        <h3>Jorge: renunció en setiembre (CTS trunca)</h3>
        <p>
          Gana S/ 1,800, sin asignación familiar, y su último día fue el 10 de setiembre. Desde el 1 de mayo tiene{" "}
          {jorge.tiempoComputable.meses} meses y {jorge.tiempoComputable.dias} días. Su remuneración computable es S/ 1,800 +{" "}
          {soles(jorge.sextoGratificacion)} (1/6 de su gratificación de julio) = {soles(jorge.remuneracionComputable)}. CTS:{" "}
          {soles(jorge.remuneracionComputable)} ÷ 12 × {jorge.tiempoComputable.meses} +{" "}
          {soles(jorge.remuneracionComputable)} ÷ 360 × {jorge.tiempoComputable.dias} = <b>{soles(jorge.monto)}</b>, que el
          empleador le paga directamente dentro de las 48 horas.
        </p>

        <h3>Lucía: entró a mitad del período</h3>
        <p>
          Gana S/ 1,500 y entró el 20 de julio. Hasta el 31 de octubre tiene {lucia.tiempoComputable.meses} meses y{" "}
          {lucia.tiempoComputable.dias} días. No recibió gratificación de julio, así que no se suma ningún sexto: S/ 1,500 ÷
          12 × {lucia.tiempoComputable.meses} + S/ 1,500 ÷ 360 × {lucia.tiempoComputable.dias} = <b>{soles(lucia.monto)}</b>.
        </p>

        <h3>Pedro: trabaja en una pequeña empresa</h3>
        <p>
          Gana S/ 1,500 en una empresa inscrita como pequeña empresa en el REMYPE. Su gratificación de julio fue media
          remuneración ({soles(pedro.gratificacionUsada.monto)}), así que su remuneración computable es{" "}
          {soles(pedro.remuneracionComputable)}. La CTS del régimen general sería{" "}
          {soles(pedro.remuneracionComputable / 2)}; en la pequeña empresa es la mitad: <b>{soles(pedro.monto)}</b>.
        </p>

        <h2>¿Cuándo se deposita?</h2>
        <ul>
          <li>
            <b>Depósito de mayo</b>: hasta el 15 de mayo (cubre de noviembre a abril).
          </li>
          <li>
            <b>Depósito de noviembre</b>: hasta el 15 de noviembre (cubre de mayo a octubre).
          </li>
          <li>Si el día 15 es inhábil, el depósito puede hacerse el primer día hábil siguiente.</li>
          <li>
            <b>CTS trunca</b>: si cesas, el empleador te la paga directamente dentro de las 48 horas.
          </li>
          <li>
            Si tu contrato a plazo fijo dura 6 meses o menos (con sus renovaciones), el empleador te paga la CTS
            directamente al terminar el contrato, en lugar de depositarla.
          </li>
          <li>
            Dentro de los 5 días hábiles después del depósito, el empleador debe darte una liquidación firmada con el
            detalle del cálculo.
          </li>
        </ul>

        <h2>¿Qué hago si no me depositan o me depositan menos?</h2>
        <p>
          Revisa la liquidación que te entregan. Si no estás de acuerdo, obsérvala por escrito: el empleador tiene 3 días
          hábiles para revisarla y responderte. Si no te depositan o el monto sigue mal, puedes denunciarlo gratis ante la{" "}
          <a href="https://www.gob.pe/sunafil" target="_blank" rel="noopener noreferrer">
            SUNAFIL
          </a>
          . El empleador que no deposita a tiempo debe pagarte también los intereses que habría ganado tu depósito, además
          de la multa.
        </p>

        <p>
          ¿Dejaste de trabajar? Calcula todo lo que te deben (gratificación trunca, CTS trunca, vacaciones e indemnización)
          con la <Link href="/">calculadora completa “¿Cuánto me corresponde?”</Link>. Para la gratificación, usa la{" "}
          <Link href="/gratificacion">calculadora de gratificación</Link>.
        </p>
      </article>

      <EspacioAnuncio id="cts-2" />

      <PreguntasFrecuentes preguntas={preguntas} />

      <section className="articulo mt-10">
        <h2>Fuentes oficiales</h2>
        <ul>
          <li>
            <a href={NORMAS.cts.url} target="_blank" rel="noopener noreferrer">
              TUO de la Ley de Compensación por Tiempo de Servicios, D.S. 001-97-TR (arts. 2, 3, 4, 8, 9, 16, 18, 19, 21,
              22, 29, 30, 41, 56 y 58)
            </a>
          </li>
          <li>
            <a href={NORMAS.mype.url} target="_blank" rel="noopener noreferrer">
              Régimen laboral de la micro y pequeña empresa (Ley 32353 y D.S. 013-2013-PRODUCE)
            </a>
          </li>
          <li>
            <a href={NORMAS.gratificacion.url} target="_blank" rel="noopener noreferrer">
              Guía de gratificaciones del Ministerio de Trabajo (Ley 27735 y Ley 30334)
            </a>
          </li>
        </ul>
      </section>
    </main>
  );
}
