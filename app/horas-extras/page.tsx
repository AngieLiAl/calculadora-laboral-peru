import type { Metadata } from "next";
import Link from "next/link";
import { CalculadoraHorasExtras } from "@/components/CalculadoraHorasExtras";
import { EspacioAnuncio } from "@/components/EspacioAnuncio";
import { JsonLd } from "@/components/JsonLd";
import { PreguntasFrecuentes, type Pregunta } from "@/components/PreguntasFrecuentes";
import { calcularHorasExtras, formatearFecha, NORMAS, soles } from "@/lib/calculos";
import { SITIO, urlAbsoluta } from "@/lib/sitio";

const ANIO = Number(SITIO.revisado.slice(0, 4));
const TUO_JORNADA =
  "https://www2.congreso.gob.pe/sicr/cendocbib/con4_uibd.nsf/34CB632FA0BEB31E05257E2300593BE4/$FILE/1_DECRETO_SUPREMO_007_04_07_2002.pdf";

export const metadata: Metadata = {
  title: { absolute: `Calculadora de horas extras ${ANIO}: 25 % y 35 %` },
  description:
    "Calcula cuánto te deben pagar por tus horas extras: valor hora, recargo del 25 % las dos primeras horas y 35 % las siguientes, con ejemplos y lo que dice la ley.",
  alternates: { canonical: "/horas-extras" },
  openGraph: {
    title: `Calculadora de horas extras ${ANIO}`,
    description: "Valor hora, recargos del 25 % y 35 % y ejemplos paso a paso.",
    url: "/horas-extras",
  },
};

// Ejemplos calculados con el mismo módulo que usa la calculadora.
const mtpe = calcularHorasExtras({ remuneracion: { sueldo: 1300, asignacionFamiliar: 0 }, horasPorDia: 3, dias: 1 });
const luis = calcularHorasExtras({ remuneracion: { sueldo: 2000, asignacionFamiliar: 0 }, horasPorDia: 2, dias: 10 });
const carmen = calcularHorasExtras({
  remuneracion: { sueldo: 1500, asignacionFamiliar: 0 },
  horasJornada: 6,
  horasPorDia: 1.5,
  dias: 8,
});

const preguntas: Pregunta[] = [
  {
    pregunta: "¿Me pueden obligar a hacer horas extras?",
    respuesta:
      "No. Las horas extras son voluntarias para ti y para el empleador. Solo pueden exigirse en casos de fuerza mayor o hecho fortuito que pongan en peligro a las personas, los bienes del centro de trabajo o la continuidad de la actividad. Si te las imponen, es una infracción y el empleador debe pagarte además una indemnización igual al 100 % del valor de la hora extra.",
  },
  {
    pregunta: "¿Puedo cambiar las horas extras por descanso?",
    respuesta:
      "Sí, si tú y tu empleador lo acuerdan. El acuerdo debe ser por escrito y el descanso debe darse, salvo que pacten otra cosa, dentro del mes siguiente a aquel en que hiciste las horas extras. Si no hay acuerdo, se pagan en dinero.",
  },
  {
    pregunta: "¿Cuándo me deben pagar las horas extras?",
    respuesta: "Junto con tu sueldo, en la misma fecha en que te pagan la remuneración del período.",
  },
  {
    pregunta: "¿Las horas extras tienen descuentos?",
    respuesta:
      "Sí. Son parte de tu remuneración: se les descuenta la AFP u ONP y cuentan para la renta de 5ta categoría. Puedes ver cuánto te queda con la calculadora de sueldo neto.",
  },
  {
    pregunta: "¿Las horas extras suben mi gratificación y mi CTS?",
    respuesta:
      "Sí, si las recibiste en al menos 3 meses del semestre. En ese caso se suman las horas extras pagadas en el semestre, se dividen entre 6 y ese promedio se agrega a tu remuneración para calcular la gratificación o la CTS.",
  },
  {
    pregunta: "¿Y si trabajo en mi día de descanso o en un feriado?",
    respuesta:
      "Eso no se paga como hora extra. Si trabajas en tu día de descanso semanal o en un feriado no laborable y no te dan otro día de descanso a cambio, te deben pagar ese trabajo con una sobretasa del 100 %.",
  },
  {
    pregunta: "¿Quiénes no cobran horas extras?",
    respuesta:
      "Los trabajadores de dirección, los que hacen labores intermitentes de espera, vigilancia o custodia, y los que trabajan sin supervisión inmediata del empleador (por ejemplo, fuera del centro de trabajo, acudiendo solo para dar cuenta de su trabajo).",
  },
  {
    pregunta: "¿Qué hago si no me pagan las horas extras?",
    respuesta:
      "Pide el pago por escrito y guarda tus pruebas: registro de asistencia, correos, mensajes o fotos. No pagar las horas extras es una infracción: puedes presentar una denuncia ante SUNAFIL. Aunque el registro de la empresa tenga fallas, igual te deben pagar si puedes probar las horas por otros medios.",
  },
];

export default function PaginaHorasExtras() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <JsonLd
        datos={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Calculadora de horas extras",
          url: urlAbsoluta("/horas-extras"),
          applicationCategory: "FinanceApplication",
          operatingSystem: "Web",
          inLanguage: "es-PE",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "PEN" },
        }}
      />

      <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">Calculadora de horas extras {ANIO}</h1>
      <p className="mt-3 text-lg text-suave">
        Calcula cuánto te deben pagar por el tiempo que trabajaste después (o antes) de tu horario.
      </p>

      <div className="mt-6">
        <CalculadoraHorasExtras />
      </div>

      <EspacioAnuncio id="horas-1" />

      <article className="articulo mt-10">
        <p className="text-sm text-suave">Actualizado el {formatearFecha(SITIO.revisado)}.</p>

        <h2>¿Qué son las horas extras?</h2>
        <p>
          Son las horas que trabajas por encima de tu jornada diaria, antes de tu hora de entrada o después de tu hora de
          salida. La jornada máxima es de <b>8 horas diarias o 48 semanales</b>. Si tu jornada es más corta (por ejemplo, 6
          horas), lo que trabajes después de esas 6 horas también es hora extra.
        </p>

        <h2>¿Cuánto se paga?</h2>
        <ul>
          <li>
            Las <b>2 primeras horas</b> extras de cada día: tu valor hora más <b>25 %</b> como mínimo.
          </li>
          <li>
            Desde la <b>tercera hora</b> extra del día: tu valor hora más <b>35 %</b> como mínimo.
          </li>
        </ul>
        <p>
          Son mínimos: tu empresa puede pagarte más si así lo acordaron. Si haces menos de una hora (por ejemplo, 30
          minutos), te pagan la parte proporcional.
        </p>

        <h2>¿Cómo se calcula el valor hora?</h2>
        <p>
          <b>Valor hora = remuneración mensual ÷ 30 ÷ horas de tu jornada diaria.</b>
        </p>
        <p>
          La remuneración incluye tu sueldo, la asignación familiar y los demás pagos fijos de cada mes (también la
          alimentación, si te la dan como parte del pago). No incluye pagos variables, como comisiones que cambian, ni los
          que no son mensuales, como la gratificación.
        </p>

        <h2>Ejemplos con números</h2>
        <h3>El ejemplo del Ministerio de Trabajo: S/ 1,300 y 3 horas extras en un día</h3>
        <table>
          <tbody>
            <tr>
              <td>Valor hora: S/ 1,300 ÷ 30 ÷ 8</td>
              <td className="num">{soles(mtpe.valorHora)}</td>
            </tr>
            <tr>
              <td>1.ª y 2.ª hora extra (+25 %)</td>
              <td className="num">{soles(mtpe.valorHoraExtra25)} cada una</td>
            </tr>
            <tr>
              <td>3.ª hora extra (+35 %)</td>
              <td className="num">{soles(mtpe.valorHoraExtra35)}</td>
            </tr>
            <tr>
              <td>
                <b>Total del día</b>
              </td>
              <td className="num">
                <b>{soles(mtpe.monto)}</b>
              </td>
            </tr>
          </tbody>
        </table>
        <p>
          La guía del Ministerio muestra S/ 7.32 para la tercera hora porque primero redondea el valor hora a S/ 5.42. Sin
          redondear, el resultado es {soles(mtpe.valorHoraExtra35)}.
        </p>

        <h3>Luis: gana S/ 2,000 y hizo 2 horas extras durante 10 días</h3>
        <p>
          Su valor hora es {soles(luis.valorHora)} (S/ 2,000 ÷ 30 ÷ 8) y cada hora extra con 25 % vale{" "}
          {soles(luis.valorHoraExtra25)}. Por sus {luis.horasAl25} horas extras le corresponden <b>{soles(luis.monto)}</b>.
        </p>

        <h3>Carmen: jornada de 6 horas, gana S/ 1,500 y hizo hora y media extra durante 8 días</h3>
        <p>
          Como su jornada es de 6 horas, su valor hora es {soles(carmen.valorHora)} (S/ 1,500 ÷ 30 ÷ 6). Cada hora extra
          vale {soles(carmen.valorHoraExtra25)} y por sus {carmen.horasAl25} horas extras le corresponden{" "}
          <b>{soles(carmen.monto)}</b>.
        </p>

        <h2>Lo que dice la ley</h2>
        <ul>
          <li>
            <b>Son voluntarias</b>, para ti y para el empleador. Nadie puede obligarte, salvo en casos de fuerza mayor.
            Imponerlas es una infracción, y el empleador debe pagarte además una indemnización del 100 % del valor de la
            hora extra.
          </li>
          <li>
            <b>Deben registrarse.</b> El empleador está obligado a registrar las horas extras. Si el registro falla,
            igual te las deben pagar si las pruebas por otros medios. Y si trabajaste horas extras sin una orden expresa,
            se entiende que el empleador las aceptó y debe pagarlas.
          </li>
          <li>
            <b>Se pagan con el sueldo</b>, o se compensan con descanso si lo acuerdan por escrito.
          </li>
          <li>
            <b>Trabajo nocturno</b> (entre las 10 p. m. y las 6 a. m.): las horas extras antes o después de una jornada
            nocturna se calculan con la remuneración de esa jornada.
          </li>
          <li>
            <b>Día de descanso o feriado</b>: no es hora extra; si no te dan otro día de descanso a cambio, se paga con
            100 % de sobretasa.
          </li>
        </ul>
        <p>
          Las horas extras también cuentan para tu <Link href="/sueldo-neto">sueldo neto</Link> (tienen descuento de AFP u
          ONP) y, si las recibes con regularidad, para tu <Link href="/gratificacion">gratificación</Link> y tu{" "}
          <Link href="/cts">CTS</Link>.
        </p>
      </article>

      <EspacioAnuncio id="horas-2" />

      <PreguntasFrecuentes preguntas={preguntas} />

      <section className="articulo mt-10">
        <h2>Fuentes oficiales</h2>
        <ul>
          <li>
            <a href={TUO_JORNADA} target="_blank" rel="noopener noreferrer">
              TUO de la Ley de Jornada de Trabajo, D.S. 007-2002-TR (arts. 1, 8, 9, 10, 10-A, 11 y 12)
            </a>
          </li>
          <li>
            <a href={NORMAS.horasExtras.url} target="_blank" rel="noopener noreferrer">
              Guía del Ministerio de Trabajo: ¿Cómo calcular las horas extras?
            </a>
          </li>
          <li>
            <a href={NORMAS.vacaciones.url} target="_blank" rel="noopener noreferrer">
              D. Leg. 713, arts. 3 y 9 (trabajo en día de descanso o feriado)
            </a>
          </li>
          <li>
            <a href={NORMAS.gratificacion.url} target="_blank" rel="noopener noreferrer">
              Guía de gratificaciones del Ministerio de Trabajo (remuneraciones regulares)
            </a>
          </li>
          <li>
            <a href={NORMAS.cts.url} target="_blank" rel="noopener noreferrer">
              TUO de la Ley de CTS, D.S. 001-97-TR, art. 16 (remuneraciones variables)
            </a>
          </li>
        </ul>
      </section>
    </main>
  );
}
