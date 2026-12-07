import type { Metadata } from "next";
import Link from "next/link";
import { CalculadoraVacaciones } from "@/components/CalculadoraVacaciones";
import { EspacioAnuncio } from "@/components/EspacioAnuncio";
import { JsonLd } from "@/components/JsonLd";
import { PreguntasFrecuentes, type Pregunta } from "@/components/PreguntasFrecuentes";
import { calcularVacaciones, formatearFecha, NORMAS, soles } from "@/lib/calculos";
import { SITIO, urlAbsoluta } from "@/lib/sitio";

const ANIO = Number(SITIO.revisado.slice(0, 4));

export const metadata: Metadata = {
  title: { absolute: "Calculadora de vacaciones truncas, vencidas y no gozadas" },
  description:
    "Calcula tus vacaciones truncas, las no gozadas y la indemnización por vacaciones vencidas (triple vacacional). Régimen general y MYPE, con ejemplos paso a paso.",
  alternates: { canonical: "/vacaciones" },
  openGraph: {
    title: "Calculadora de vacaciones",
    description: "Vacaciones truncas, no gozadas y vencidas, paso a paso.",
    url: "/vacaciones",
  },
};

// Ejemplos calculados con el mismo módulo que usa la calculadora.
const sinAsignacion = (sueldo: number) => ({ sueldo, asignacionFamiliar: 0 });
const carmen = calcularVacaciones({
  ingreso: `${ANIO}-01-01`,
  fechaCorte: `${ANIO}-07-18`,
  cesa: true,
  remuneracion: sinAsignacion(2000),
  regimen: "general",
  diasGozados: 0,
});
const raul = calcularVacaciones({
  ingreso: `${ANIO - 4}-03-01`,
  fechaCorte: `${ANIO}-11-30`,
  cesa: true,
  remuneracion: sinAsignacion(3000),
  regimen: "general",
  diasGozados: 30,
});
const javier = calcularVacaciones({
  ingreso: `${ANIO - 2}-06-01`,
  fechaCorte: `${ANIO}-11-30`,
  cesa: false,
  remuneracion: sinAsignacion(1500),
  regimen: "general",
  diasGozados: 0,
});
const sofia = calcularVacaciones({
  ingreso: `${ANIO - 1}-01-01`,
  fechaCorte: `${ANIO}-06-30`,
  cesa: true,
  remuneracion: sinAsignacion(1500),
  regimen: "micro",
  diasGozados: 15,
});

const preguntas: Pregunta[] = [
  {
    pregunta: "¿Cuántos días de vacaciones me corresponden?",
    respuesta:
      "En el régimen general, 30 días calendario por cada año completo de trabajo. En la micro y pequeña empresa inscrita en el REMYPE, 15 días por año.",
  },
  {
    pregunta: "¿Puedo vender mis vacaciones?",
    respuesta:
      "Puedes acordar por escrito con tu empleador reducir tus vacaciones de 30 a 15 días. A cambio, te pagan 15 días de remuneración adicionales. Los otros 15 días tienes que descansarlos.",
  },
  {
    pregunta: "¿Puedo dividir mis vacaciones en varias partes?",
    respuesta:
      "Sí, si lo pides por escrito. 15 días deben tomarse en bloques de al menos 7 y 8 días seguidos; los otros 15 los puedes tomar en partes más pequeñas, incluso de un día.",
  },
  {
    pregunta: "¿Quién decide cuándo salgo de vacaciones?",
    respuesta:
      "La fecha se fija de común acuerdo, teniendo en cuenta lo que necesita la empresa y lo que te conviene a ti. Si no se ponen de acuerdo, decide el empleador.",
  },
  {
    pregunta: "¿Cuándo me pagan las vacaciones?",
    respuesta:
      "La remuneración vacacional se paga antes de que empiece tu descanso. Si cesas, las vacaciones truncas y las no gozadas se pagan con tu liquidación.",
  },
  {
    pregunta: "¿Me descuentan AFP u ONP de las vacaciones?",
    respuesta:
      "Sí. La remuneración vacacional (incluidas las truncas y las no gozadas) es remuneración: tiene descuento de AFP u ONP y puede tener retención de renta de 5ta. La indemnización por vacaciones vencidas no tiene ningún descuento.",
  },
  {
    pregunta: "¿Pueden darme vacaciones si estoy con descanso médico?",
    respuesta:
      "No. Las vacaciones no pueden empezar mientras estás incapacitado por enfermedad o accidente. Si te enfermas cuando ya estás de vacaciones, el descanso sigue corriendo.",
  },
];

export default function PaginaVacaciones() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <JsonLd
        datos={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Calculadora de vacaciones",
          url: urlAbsoluta("/vacaciones"),
          applicationCategory: "FinanceApplication",
          operatingSystem: "Web",
          inLanguage: "es-PE",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "PEN" },
        }}
      />

      <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">Calculadora de vacaciones</h1>
      <p className="mt-3 text-lg text-suave">
        Calcula tus días pendientes, tus vacaciones truncas si dejaste de trabajar y la indemnización si alguna venció.
      </p>

      <div className="mt-6">
        <CalculadoraVacaciones />
      </div>

      <EspacioAnuncio id="vacaciones-1" />

      <article className="articulo mt-10">
        <p className="text-sm text-suave">Actualizado el {formatearFecha(SITIO.revisado)}.</p>

        <h2>¿Qué son las vacaciones?</h2>
        <p>
          Son 30 días calendario de descanso pagado por cada año completo de trabajo. Durante ese descanso recibes tu
          remuneración normal, que se llama <b>remuneración vacacional</b> y se paga antes de que empiece el descanso. Si
          dejas de trabajar antes de completar el año, se te paga la parte proporcional: las{" "}
          <b>vacaciones truncas</b>.
        </p>

        <h2>¿Quién tiene derecho?</h2>
        <ul>
          <li>Los trabajadores del régimen laboral privado en planilla con una jornada de al menos 4 horas diarias.</li>
          <li>
            Debes cumplir un año completo de trabajo y el <b>récord vacacional</b>: haber trabajado al menos 260 días en el
            año si trabajas 6 días por semana, o 210 días si trabajas 5. Si trabajas 4 o 3 días por semana, no debes tener
            más de 10 faltas injustificadas.
          </li>
          <li>
            Para el récord cuentan como días trabajados, entre otros, las vacaciones del año anterior, el descanso pre y
            post natal, los permisos autorizados y hasta 60 días al año de descanso por enfermedad o accidente.
          </li>
          <li>
            <b>Micro y pequeña empresa</b> (inscrita en el REMYPE): 15 días por año.
          </li>
        </ul>

        <h2>¿Cómo se calcula?</h2>
        <ol>
          <li>
            La <b>remuneración vacacional</b> es lo que ganarías si siguieras trabajando: sueldo + asignación familiar + otros
            pagos fijos y regulares. A diferencia de la CTS, <b>no</b> se le suma el sexto de la gratificación.
          </li>
          <li>
            <b>Vacaciones truncas</b> (al cesar): remuneración vacacional ÷ 12 × meses trabajados + remuneración vacacional ÷
            360 × días, desde que cumpliste tu último año. Se necesita al menos un mes de trabajo.
          </li>
          <li>
            <b>Vacaciones ganadas y no gozadas</b> (al cesar): se pagan completas, una remuneración por cada 30 días.
          </li>
          <li>
            <b>Vacaciones vencidas</b>: si no las tomaste dentro del año siguiente a cuando las ganaste, además te deben una{" "}
            <b>indemnización</b> igual a una remuneración. Es el llamado <b>triple vacacional</b>: la remuneración por el
            trabajo que hiciste, la remuneración por el descanso no gozado y la indemnización.
          </li>
        </ol>

        <h2>Ejemplos con números</h2>
        <h3>Carmen: renunció antes de cumplir un año (vacaciones truncas)</h3>
        <p>
          Gana S/ 2,000 y trabajó del 1 de enero al 18 de julio: {carmen.truncas.tiempo.meses} meses y{" "}
          {carmen.truncas.tiempo.dias} días. Este es el ejemplo de la guía del Ministerio de Trabajo.
        </p>
        <table>
          <tbody>
            <tr>
              <td>Por meses: S/ 2,000 ÷ 12 × {carmen.truncas.tiempo.meses}</td>
              <td className="num">{soles((2000 / 12) * carmen.truncas.tiempo.meses)}</td>
            </tr>
            <tr>
              <td>Por días: S/ 2,000 ÷ 360 × {carmen.truncas.tiempo.dias}</td>
              <td className="num">{soles((2000 / 360) * carmen.truncas.tiempo.dias)}</td>
            </tr>
            <tr>
              <td>
                <b>Vacaciones truncas</b>
              </td>
              <td className="num">
                <b>{soles(carmen.truncas.monto)}</b>
              </td>
            </tr>
          </tbody>
        </table>

        <h3>Raúl: cesó con vacaciones vencidas</h3>
        <p>
          Gana S/ 3,000, entró el 1 de marzo de {ANIO - 4} y cesó el 30 de noviembre de {ANIO}. Ganó{" "}
          {raul.diasGanados} días por {raul.aniosCompletos} años, pero solo tomó 30. De los {raul.diasPendientes +
            raul.diasVencidos}{" "}
          días pendientes, {raul.diasVencidos} ya vencieron.
        </p>
        <table>
          <tbody>
            <tr>
              <td>Vacaciones truncas ({raul.truncas.tiempo.meses} meses desde el 1 de marzo)</td>
              <td className="num">{soles(raul.truncas.monto)}</td>
            </tr>
            <tr>
              <td>Vacaciones no gozadas: {raul.diasPendientes + raul.diasVencidos} días</td>
              <td className="num">{soles(raul.montoNoGozadas)}</td>
            </tr>
            <tr>
              <td>Indemnización por {raul.diasVencidos} días vencidos</td>
              <td className="num">{soles(raul.indemnizacionVacacional)}</td>
            </tr>
            <tr>
              <td>
                <b>Total</b>
              </td>
              <td className="num">
                <b>{soles(raul.total)}</b>
              </td>
            </tr>
          </tbody>
        </table>

        <h3>Javier: sigue trabajando y nunca salió de vacaciones</h3>
        <p>
          Gana S/ 1,500 y entró el 1 de junio de {ANIO - 2}. Al 30 de noviembre de {ANIO} tiene{" "}
          {javier.diasPendientes + javier.diasVencidos} días pendientes. Los 30 días que ganó en junio de {ANIO - 1} debió
          gozarlos hasta mayo de {ANIO}: como no los tomó, su empleador le debe además una indemnización de{" "}
          <b>{soles(javier.indemnizacionVacacional)}</b>. Los otros 30 días, ganados en junio de {ANIO}, puede tomarlos
          hasta mayo de {ANIO + 1}.
        </p>

        <h3>Sofía: trabaja en una microempresa</h3>
        <p>
          Gana S/ 1,500, entró el 1 de enero de {ANIO - 1}, ya tomó sus 15 días del primer año y cesó el 30 de junio de{" "}
          {ANIO}. Por los 6 meses de su segundo año le tocan {sofia.truncas.dias} días: {sofia.truncas.dias} × S/ 50 ={" "}
          <b>{soles(sofia.truncas.monto)}</b>.
        </p>

        <h2>Reglas útiles</h2>
        <ul>
          <li>
            <b>Fecha de salida</b>: se acuerda entre tú y el empleador; si no hay acuerdo, decide el empleador.
          </li>
          <li>
            <b>Fraccionar</b>: a tu pedido por escrito, 15 días se toman en bloques de 7 y 8 días seguidos, y los otros 15 en
            partes más pequeñas, de mínimo un día.
          </li>
          <li>
            <b>Reducir (“vender”)</b>: por acuerdo escrito, puedes descansar 15 días y recibir 15 días de remuneración
            adicionales.
          </li>
          <li>
            <b>Acumular</b>: por acuerdo escrito, puedes juntar hasta dos períodos, siempre que cada año descanses al menos 7
            días.
          </li>
          <li>
            <b>Adelantar</b>: por acuerdo escrito, puedes tomar días antes de ganarlos. Si cesas, se descuentan de tus
            vacaciones truncas; si no alcanzan, no tienes que devolver nada.
          </li>
        </ul>

        <h2>¿Qué hago si no me pagan?</h2>
        <p>
          Pide el pago por escrito a tu empleador. Si no te pagan las vacaciones, las truncas o la indemnización por las
          vencidas, puedes denunciarlo gratis ante la{" "}
          <a href="https://www.gob.pe/sunafil" target="_blank" rel="noopener noreferrer">
            SUNAFIL
          </a>
          .
        </p>

        <p>
          ¿Dejaste de trabajar? Calcula toda tu liquidación (gratificación, CTS, vacaciones e indemnización) con la{" "}
          <Link href="/">calculadora completa “¿Cuánto me corresponde?”</Link>. Para tu depósito de CTS, usa la{" "}
          <Link href="/cts">calculadora de CTS</Link>.
        </p>
      </article>

      <EspacioAnuncio id="vacaciones-2" />

      <PreguntasFrecuentes preguntas={preguntas} />

      <section className="articulo mt-10">
        <h2>Fuentes oficiales</h2>
        <ul>
          <li>
            <a href={NORMAS.vacaciones.url} target="_blank" rel="noopener noreferrer">
              D. Leg. 713 (arts. 10 a 23) y su reglamento, D.S. 012-92-TR (arts. 11 a 24), texto actualizado de El Peruano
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
