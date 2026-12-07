import type { Metadata } from "next";
import Link from "next/link";
import { CalculadoraIndemnizacion } from "@/components/CalculadoraIndemnizacion";
import { EspacioAnuncio } from "@/components/EspacioAnuncio";
import { JsonLd } from "@/components/JsonLd";
import { PreguntasFrecuentes, type Pregunta } from "@/components/PreguntasFrecuentes";
import { calcularIndemnizacion, formatearFecha, NORMAS, soles, tiempoEntre } from "@/lib/calculos";
import { SITIO, urlAbsoluta } from "@/lib/sitio";

const ANIO = Number(SITIO.revisado.slice(0, 4));

export const metadata: Metadata = {
  title: { absolute: "Calculadora de indemnización por despido arbitrario" },
  description:
    "Calcula tu indemnización por despido arbitrario: 1.5 sueldos por año (hasta 12), contratos a plazo fijo y micro o pequeña empresa. Con ejemplos, plazos para reclamar y despido nulo.",
  alternates: { canonical: "/indemnizacion" },
  openGraph: {
    title: "Calculadora de indemnización por despido arbitrario",
    description: "Cuánto te corresponde si te despidieron sin causa, paso a paso.",
    url: "/indemnizacion",
  },
};

// Ejemplos calculados con el mismo módulo que usa la calculadora.
const sinAsignacion = (sueldo: number) => ({ sueldo, asignacionFamiliar: 0 });
const luisFechas = { ingreso: `${ANIO - 6}-03-15`, cese: `${ANIO}-11-20` };
const luisTiempo = tiempoEntre(luisFechas.ingreso, luisFechas.cese);
const luis = calcularIndemnizacion({
  ...luisFechas,
  remuneracion: sinAsignacion(3000),
  regimen: "general",
  tipoContrato: "indeterminado",
});
const marta = calcularIndemnizacion({
  ingreso: `${ANIO - 16}-01-01`,
  cese: `${ANIO}-11-30`,
  remuneracion: sinAsignacion(2000),
  regimen: "general",
  tipoContrato: "indeterminado",
});
const jorge = calcularIndemnizacion({
  ingreso: `${ANIO}-01-01`,
  cese: `${ANIO}-06-30`,
  remuneracion: sinAsignacion(2000),
  regimen: "general",
  tipoContrato: "plazo_fijo",
  finContrato: `${ANIO}-12-31`,
});
const mypeBase = {
  ingreso: `${ANIO - 4}-01-01`,
  cese: `${ANIO}-06-30`,
  remuneracion: sinAsignacion(1500),
  tipoContrato: "indeterminado",
} as const;
const micro = calcularIndemnizacion({ ...mypeBase, regimen: "micro" });
const pequena = calcularIndemnizacion({ ...mypeBase, regimen: "pequena" });

const preguntas: Pregunta[] = [
  {
    pregunta: "¿Me corresponde indemnización si me despiden durante el período de prueba?",
    respuesta:
      "No. La protección contra el despido arbitrario empieza cuando superas el período de prueba, que normalmente es de 3 meses. Igual te deben pagar los días trabajados y tus beneficios truncos.",
  },
  {
    pregunta: "Si no me renuevan el contrato a plazo fijo, ¿me pagan indemnización?",
    respuesta:
      "No. Que el contrato termine en la fecha pactada es una forma normal de terminar la relación laboral. La indemnización a plazo fijo corresponde cuando te despiden sin causa antes de esa fecha.",
  },
  {
    pregunta: "¿Me pueden despedir sin darme una carta?",
    respuesta:
      "El despido debe comunicarse por escrito, con una carta que diga la causa y la fecha del cese. Si te despiden sin expresar una causa, el despido es arbitrario y te corresponde la indemnización.",
  },
  {
    pregunta: "¿La indemnización tiene descuentos?",
    respuesta:
      "No. La indemnización por despido arbitrario no tiene descuento de AFP ni ONP, y las indemnizaciones previstas por las normas laborales no pagan impuesto a la renta.",
  },
  {
    pregunta: "¿Cuánto tiempo tengo para reclamar?",
    respuesta:
      "Para demandar por despido arbitrario, despido nulo u hostilidad, la ley da un plazo de 30 días desde el despido. Es un plazo corto: busca asesoría cuanto antes. Para cobrar otras deudas, como beneficios sociales impagos, el plazo es distinto.",
  },
  {
    pregunta: "Si renuncio porque me hostilizan, ¿tengo indemnización?",
    respuesta:
      "Puede corresponderte. Ante actos de hostilidad (por ejemplo, que no te paguen el sueldo a tiempo o que te bajen el sueldo o la categoría sin motivo), puedes pedir que cese la hostilidad o dar por terminado el contrato y demandar la indemnización. Antes de ir al juez debes reclamar por escrito al empleador y darle al menos 6 días naturales para que corrija su conducta. Busca asesoría.",
  },
  {
    pregunta: "¿Qué es el despido nulo?",
    respuesta:
      "Es el despido por un motivo prohibido: por estar en un sindicato, por presentar una queja contra el empleador, por discriminación, o por embarazo (durante la gestación o hasta 90 días después del parto). Si un juez lo declara nulo, te reponen en tu trabajo, salvo que prefieras la indemnización.",
  },
];

export default function PaginaIndemnizacion() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <JsonLd
        datos={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Calculadora de indemnización por despido arbitrario",
          url: urlAbsoluta("/indemnizacion"),
          applicationCategory: "FinanceApplication",
          operatingSystem: "Web",
          inLanguage: "es-PE",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "PEN" },
        }}
      />

      <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
        Calculadora de indemnización por despido
      </h1>
      <p className="mt-3 text-lg text-suave">
        Si te despidieron sin causa, calcula cuánto te deben pagar de indemnización, con contrato indeterminado, a plazo
        fijo o en una micro o pequeña empresa.
      </p>

      <div className="mt-6">
        <CalculadoraIndemnizacion />
      </div>

      <EspacioAnuncio id="indemnizacion-1" />

      <article className="articulo mt-10">
        <p className="text-sm text-suave">Actualizado el {formatearFecha(SITIO.revisado)}.</p>

        <h2>¿Qué es el despido arbitrario?</h2>
        <p>
          Para despedir a un trabajador que labora 4 horas diarias o más, el empleador necesita una <b>causa justa</b>{" "}
          prevista en la ley (relacionada con tu conducta o tu capacidad) y debe poder probarla. Si te despiden sin
          expresar una causa, o la empresa no puede probarla en un juicio, el despido es <b>arbitrario</b> y te
          corresponde una indemnización.
        </p>
        <p>Antes de despedirte por una causa, la empresa debe seguir un procedimiento:</p>
        <ul>
          <li>
            Darte por escrito un plazo de al menos <b>6 días naturales</b> para defenderte de los cargos (o 30 días para
            demostrar tu capacidad, si el motivo es tu rendimiento). La excepción es una falta grave flagrante.
          </li>
          <li>
            Comunicarte el despido con una <b>carta</b> que diga de forma precisa la causa y la fecha del cese. Después no
            puede alegar una causa distinta.
          </li>
        </ul>

        <h2>¿Quién tiene derecho?</h2>
        <ul>
          <li>Trabajadores del régimen laboral privado con una jornada de 4 horas diarias o más.</li>
          <li>
            Que hayan superado el <b>período de prueba</b>: 3 meses. Por acuerdo escrito puede ampliarse hasta 6 meses
            para trabajadores calificados o de confianza, y hasta 1 año para personal de dirección.
          </li>
          <li>
            Que hayan sido despedidos sin causa o sin que la causa se pueda probar. Si renunciaste, terminó tu contrato en
            la fecha pactada o acordaron el cese, no hay indemnización.
          </li>
        </ul>

        <h2>¿Cómo se calcula?</h2>
        <p>
          Se usa tu <b>remuneración mensual ordinaria</b>: sueldo, asignación familiar y otros pagos fijos que recibías
          cada mes.
        </p>
        <table>
          <thead>
            <tr>
              <th>Caso</th>
              <th>Indemnización</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Régimen general, contrato indeterminado</td>
              <td>1.5 remuneraciones por cada año. Los meses y días se pagan en proporción. Máximo 12 remuneraciones.</td>
            </tr>
            <tr>
              <td>Régimen general, contrato a plazo fijo</td>
              <td>1.5 remuneraciones por cada mes que faltaba para el fin del contrato. Máximo 12 remuneraciones.</td>
            </tr>
            <tr>
              <td>Pequeña empresa (REMYPE)</td>
              <td>20 remuneraciones diarias por año. Los meses se pagan en proporción. Máximo 120 remuneraciones diarias.</td>
            </tr>
            <tr>
              <td>Microempresa (REMYPE)</td>
              <td>10 remuneraciones diarias por año. Los meses se pagan en proporción. Máximo 90 remuneraciones diarias.</td>
            </tr>
          </tbody>
        </table>
        <p>La remuneración diaria es la remuneración mensual ÷ 30.</p>

        <h2>Ejemplos con números</h2>
        <h3>Luis: contrato indeterminado</h3>
        <p>
          Ganaba S/ 3,000. Entró el 15 de marzo de {ANIO - 6} y lo despidieron sin causa el 20 de noviembre de {ANIO}:{" "}
          {luisTiempo.anios} años, {luisTiempo.meses} meses y {luisTiempo.dias} días.
        </p>
        <table>
          <tbody>
            <tr>
              <td>Por años: S/ 4,500 × {luisTiempo.anios}</td>
              <td className="num">{soles(4500 * luisTiempo.anios)}</td>
            </tr>
            <tr>
              <td>Por meses: S/ 4,500 ÷ 12 × {luisTiempo.meses}</td>
              <td className="num">{soles((4500 / 12) * luisTiempo.meses)}</td>
            </tr>
            <tr>
              <td>Por días: S/ 4,500 ÷ 360 × {luisTiempo.dias}</td>
              <td className="num">{soles((4500 / 360) * luisTiempo.dias)}</td>
            </tr>
            <tr>
              <td>
                <b>Indemnización</b>
              </td>
              <td className="num">
                <b>{soles(luis.monto)}</b>
              </td>
            </tr>
          </tbody>
        </table>

        <h3>Marta: 16 años en la empresa (llega al tope)</h3>
        <p>
          Ganaba S/ 2,000 y trabajó desde enero de {ANIO - 16}. Por los años le corresponderían más de S/ 48,000, pero el
          máximo es 12 remuneraciones: <b>{soles(marta.monto)}</b>.
        </p>

        <h3>Jorge: contrato a plazo fijo</h3>
        <p>
          Tenía un contrato de S/ 2,000 del 1 de enero al 31 de diciembre de {ANIO} y lo despidieron sin causa el 30 de
          junio. Le faltaban 6 meses: S/ 2,000 × 1.5 × 6 = <b>{soles(jorge.monto)}</b>.
        </p>

        <h3>Micro y pequeña empresa</h3>
        <p>
          Con un sueldo de S/ 1,500 (S/ 50 diarios) y 4 años y 6 meses de trabajo, la indemnización en una{" "}
          <b>microempresa</b> es S/ 50 × 10 × 4.5 = <b>{soles(micro.monto)}</b>, y en una <b>pequeña empresa</b> es S/ 50
          × 20 × 4.5 = <b>{soles(pequena.monto)}</b>.
        </p>

        <h2>¿Qué es el despido nulo?</h2>
        <p>
          Es el despido por un motivo prohibido: estar afiliado a un sindicato o ser representante de los trabajadores,
          presentar una queja o un proceso contra el empleador, discriminación, o embarazo (durante la gestación o hasta
          90 días después del parto). En estos casos el juez puede ordenar que te <b>repongan</b> en tu trabajo; si lo
          prefieres, puedes pedir la indemnización en su lugar.
        </p>

        <h2>¿Qué hago si me despidieron?</h2>
        <ul>
          <li>
            Actúa rápido: el plazo para demandar por despido arbitrario o nulo es de <b>30 días</b> desde el despido.
          </li>
          <li>Guarda la carta de despido, tu contrato, tus boletas y cualquier mensaje sobre el cese.</li>
          <li>
            La indemnización no tiene descuento de AFP, ONP ni impuesto a la renta, y se suma a tus beneficios truncos.
            Calcula todo con la <Link href="/liquidacion">calculadora de liquidación</Link>.
          </li>
          <li>
            Si no te pagan tus beneficios, puedes denunciarlo gratis ante la{" "}
            <a href="https://www.gob.pe/sunafil" target="_blank" rel="noopener noreferrer">
              SUNAFIL
            </a>
            .
          </li>
        </ul>
      </article>

      <EspacioAnuncio id="indemnizacion-2" />

      <PreguntasFrecuentes preguntas={preguntas} />

      <section className="articulo mt-10">
        <h2>Fuentes oficiales</h2>
        <ul>
          <li>
            <a href={NORMAS.indemnizacion.url} target="_blank" rel="noopener noreferrer">
              TUO del D. Leg. 728, D.S. 003-97-TR: art. 10 (período de prueba), 22 (causa justa), 29 (despido nulo), 31 y
              32 (procedimiento y carta), 34 a 36 (despido arbitrario, hostilidad y plazo), 38 y 76 (indemnización)
            </a>
          </li>
          <li>
            <a href={NORMAS.mype.url} target="_blank" rel="noopener noreferrer">
              Ley 32353, art. 50 (indemnización en la micro y pequeña empresa)
            </a>
          </li>
          <li>
            <a href="https://www.sunat.gob.pe/legislacion/renta/ley/capiv.pdf" target="_blank" rel="noopener noreferrer">
              Ley del Impuesto a la Renta, art. 18 (las indemnizaciones laborales no pagan impuesto)
            </a>
          </li>
        </ul>
      </section>
    </main>
  );
}
