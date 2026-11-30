import type { Metadata } from "next";
import Link from "next/link";
import { CalculadoraGratificacion } from "@/components/CalculadoraGratificacion";
import { EspacioAnuncio } from "@/components/EspacioAnuncio";
import { JsonLd } from "@/components/JsonLd";
import { PreguntasFrecuentes, type Pregunta } from "@/components/PreguntasFrecuentes";
import { calcularGratificacion, formatearFecha, porcentaje, soles } from "@/lib/calculos";
import { asignacionFamiliarVigente, BONIFICACION_EXTRAORDINARIA, rmvVigente } from "@/lib/parametros";
import { SITIO, urlAbsoluta } from "@/lib/sitio";

const ANIO = Number(SITIO.revisado.slice(0, 4));
const asignacion = asignacionFamiliarVigente(`${ANIO}-11-30`);
const rmv = rmvVigente(`${ANIO}-11-30`);

export const metadata: Metadata = {
  title: { absolute: `Gratificación diciembre ${ANIO}: calculadora con bonificación` },
  description: `Calcula tu gratificación de diciembre ${ANIO} con la bonificación del 9 %. Incluye gratificación trunca, pequeña empresa, faltas y ejemplos paso a paso. Se paga hasta el 15 de diciembre.`,
  alternates: { canonical: "/gratificacion" },
  openGraph: {
    title: `Calculadora de gratificación diciembre ${ANIO}`,
    description: "Gratificación + bonificación extraordinaria, paso a paso.",
    url: "/gratificacion",
  },
};

// Ejemplos calculados con el mismo módulo que usa la calculadora.
const rosa = calcularGratificacion({
  tipo: "diciembre",
  anio: ANIO,
  ingreso: `${ANIO}-08-10`,
  remuneracion: { sueldo: 1800, asignacionFamiliar: asignacion },
  regimen: "general",
  seguro: "essalud",
});
const carlos = calcularGratificacion({
  tipo: "diciembre",
  anio: ANIO,
  ingreso: `${ANIO - 2}-02-01`,
  remuneracion: { sueldo: 2500, asignacionFamiliar: 0 },
  regimen: "general",
  seguro: "eps",
});
const luis = calcularGratificacion({
  tipo: "diciembre",
  anio: ANIO,
  ingreso: `${ANIO - 1}-03-01`,
  cese: `${ANIO}-10-20`,
  remuneracion: { sueldo: 2000, asignacionFamiliar: 0 },
  regimen: "general",
  seguro: "essalud",
});
const ana = calcularGratificacion({
  tipo: "diciembre",
  anio: ANIO,
  ingreso: `${ANIO - 1}-01-15`,
  remuneracion: { sueldo: 1500, asignacionFamiliar: 0 },
  regimen: "pequena",
  seguro: "essalud",
});

const preguntas: Pregunta[] = [
  {
    pregunta: `¿Hasta cuándo deben pagarme la gratificación de diciembre ${ANIO}?`,
    respuesta: `Hasta el 15 de diciembre de ${ANIO}. La ley dice que se paga en la primera quincena de diciembre y ese plazo no se puede cambiar por acuerdo.`,
  },
  {
    pregunta: "¿La gratificación incluye la nueva asignación familiar?",
    respuesta: `Sí. La gratificación de diciembre se calcula con la remuneración vigente al 30 de noviembre. Como la remuneración mínima subió a ${soles(rmv.monto)} desde el ${formatearFecha(rmv.desde)}, la asignación familiar que se suma es ${soles(asignacion)}.`,
  },
  {
    pregunta: "Si entré a trabajar a mitad de mes, ¿ese mes cuenta?",
    respuesta:
      "No. Solo cuentan los meses calendario completos. Si entraste el 10 de agosto, agosto no cuenta y la gratificación de diciembre se calcula por setiembre, octubre, noviembre y diciembre (4 sextos).",
  },
  {
    pregunta: "Si renuncio o me despiden antes del 15 de diciembre, ¿pierdo la gratificación?",
    respuesta:
      "No. Te corresponde la gratificación trunca: un sexto por cada mes completo trabajado en el semestre, siempre que tengas al menos un mes completo. Se paga con tu liquidación.",
  },
  {
    pregunta: "¿Me descuentan AFP u ONP de la gratificación?",
    respuesta:
      "No. La gratificación y la bonificación extraordinaria no tienen descuentos de AFP, ONP ni EsSalud. Solo puede haber retención de renta de 5ta categoría si tus ingresos del año superan 7 UIT, y los descuentos judiciales (por ejemplo, alimentos).",
  },
  {
    pregunta: "¿Cuenta el tiempo de vacaciones o descanso médico?",
    respuesta:
      "Sí. Las vacaciones, las licencias con goce de haber, los descansos con subsidio de EsSalud y el descanso por accidente de trabajo cuentan como tiempo trabajado para la gratificación.",
  },
  {
    pregunta: "¿Los que trabajan con recibo por honorarios reciben gratificación?",
    respuesta:
      "No, porque la gratificación es para trabajadores en planilla. Si en la práctica cumples horario, recibes órdenes y trabajas como cualquier empleado, podrías tener una relación laboral encubierta: consulta a la SUNAFIL.",
  },
];

export default function PaginaGratificacion() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <JsonLd
        datos={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: `Calculadora de gratificación ${ANIO}`,
          url: urlAbsoluta("/gratificacion"),
          applicationCategory: "FinanceApplication",
          operatingSystem: "Web",
          inLanguage: "es-PE",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "PEN" },
        }}
      />

      <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
        Calculadora de gratificación diciembre {ANIO}
      </h1>
      <p className="mt-3 text-lg text-suave">
        Calcula cuánto te toca de gratificación y de bonificación extraordinaria. Se paga hasta el{" "}
        <b>15 de diciembre de {ANIO}</b>.
      </p>

      <div className="mt-6">
        <CalculadoraGratificacion />
      </div>

      <EspacioAnuncio id="gratificacion-1" />

      <article className="articulo mt-10">
        <p className="text-sm text-suave">Actualizado el {formatearFecha(SITIO.revisado)}.</p>

        <h2>¿Qué es la gratificación?</h2>
        <p>
          Es un pago extra que reciben los trabajadores en planilla dos veces al año: en julio, por Fiestas Patrias, y en
          diciembre, por Navidad. Si trabajaste todo el semestre, cada gratificación equivale a un sueldo completo. Además,
          el empleador te paga una <b>bonificación extraordinaria</b>: el {porcentaje(BONIFICACION_EXTRAORDINARIA.essalud)}{" "}
          de la gratificación si estás en EsSalud, o el {porcentaje(BONIFICACION_EXTRAORDINARIA.eps)} si estás en una EPS.
          Esa bonificación es lo que el empleador habría aportado a tu seguro, porque la gratificación no paga aportes.
        </p>

        <h2>¿Quién tiene derecho?</h2>
        <ul>
          <li>Todos los trabajadores del régimen privado en planilla, con cualquier tipo de contrato (indefinido, a plazo fijo o a tiempo parcial).</li>
          <li>
            Debes estar trabajando cuando toca el pago, o estar de vacaciones, con licencia con goce de haber o con descanso
            pagado por EsSalud.
          </li>
          <li>
            Si dejaste de trabajar antes, recibes la <b>gratificación trunca</b>, siempre que tengas al menos un mes
            calendario completo en el semestre.
          </li>
          <li>
            <b>Pequeña empresa</b> (inscrita en el REMYPE): media remuneración por gratificación, más la bonificación sobre
            ese monto. <b>Microempresa</b>: no hay gratificación.
          </li>
        </ul>

        <h2>¿Cómo se calcula?</h2>
        <ol>
          <li>
            Suma tu <b>remuneración computable</b>: sueldo básico + asignación familiar (si la recibes) + otros pagos fijos
            y regulares. Para diciembre se usa la remuneración vigente al 30 de noviembre.
          </li>
          <li>
            Cuenta los <b>meses calendario completos</b> que trabajaste entre julio y diciembre (para la de julio, entre enero
            y junio).
          </li>
          <li>
            Gratificación = remuneración computable ÷ 6 × meses completos. Si trabajaste los 6 meses, es un sueldo entero.
          </li>
          <li>Si tuviste faltas injustificadas, se resta 1/30 de ese sexto por cada falta.</li>
          <li>Bonificación = gratificación × 9 % (EsSalud) o × 6.75 % (EPS).</li>
        </ol>

        <h2>Ejemplos con números</h2>
        <h3>Rosa: entró a mitad de semestre</h3>
        <p>
          Gana S/ 1,800, recibe asignación familiar ({soles(asignacion)}) y entró el 10 de agosto. Agosto no cuenta porque no
          lo trabajó completo, así que tiene {rosa.meses} meses (setiembre a diciembre).
        </p>
        <table>
          <tbody>
            <tr>
              <td>Remuneración computable</td>
              <td className="num">{soles(rosa.remuneracionComputable)}</td>
            </tr>
            <tr>
              <td>
                Gratificación: {soles(rosa.remuneracionComputable)} ÷ 6 × {rosa.meses}
              </td>
              <td className="num">{soles(rosa.gratificacion)}</td>
            </tr>
            <tr>
              <td>Bonificación extraordinaria (9 %)</td>
              <td className="num">{soles(rosa.bonificacion)}</td>
            </tr>
            <tr>
              <td>
                <b>Total</b>
              </td>
              <td className="num">
                <b>{soles(rosa.total)}</b>
              </td>
            </tr>
          </tbody>
        </table>

        <h3>Carlos: semestre completo, con EPS</h3>
        <p>
          Gana S/ 2,500, sin asignación familiar, y trabajó todo el semestre. Recibe {soles(carlos.gratificacion)} de
          gratificación + {soles(carlos.bonificacion)} de bonificación (6.75 % por estar en EPS) ={" "}
          <b>{soles(carlos.total)}</b>.
        </p>

        <h3>Luis: renunció en octubre (gratificación trunca)</h3>
        <p>
          Gana S/ 2,000 y su último día fue el 20 de octubre. Tiene {luis.meses} meses completos (julio, agosto y
          setiembre): S/ 2,000 ÷ 6 × {luis.meses} = {soles(luis.gratificacion)}, más {soles(luis.bonificacion)} de
          bonificación = <b>{soles(luis.total)}</b>, que se paga con su liquidación.
        </p>

        <h3>Ana: trabaja en una pequeña empresa</h3>
        <p>
          Gana S/ 1,500 en una empresa inscrita como pequeña empresa en el REMYPE. Su gratificación es media remuneración:{" "}
          {soles(ana.gratificacion)} + {soles(ana.bonificacion)} de bonificación = <b>{soles(ana.total)}</b>.
        </p>

        <h2>¿Cuándo se paga?</h2>
        <ul>
          <li>
            <b>Gratificación de julio</b>: hasta el 15 de julio (cubre enero a junio).
          </li>
          <li>
            <b>Gratificación de diciembre</b>: hasta el 15 de diciembre (cubre julio a diciembre).
          </li>
          <li>
            <b>Gratificación trunca</b>: con la liquidación, dentro de las 48 horas siguientes al cese.
          </li>
        </ul>

        <h2>¿Qué hago si no me pagan?</h2>
        <p>
          Primero pídela por escrito a tu empleador. Si no te pagan o te pagan menos, puedes presentar una denuncia gratuita
          ante la{" "}
          <a href="https://www.gob.pe/sunafil" target="_blank" rel="noopener noreferrer">
            SUNAFIL
          </a>
          . No pagar la gratificación completa y a tiempo es una infracción grave: además de la multa, el empleador debe
          pagarte lo adeudado con intereses.
        </p>

        <p>
          ¿Quieres ver también tu CTS, vacaciones o tu liquidación? Usa la{" "}
          <Link href="/">calculadora completa “¿Cuánto me corresponde?”</Link>.
        </p>
      </article>

      <EspacioAnuncio id="gratificacion-2" />

      <PreguntasFrecuentes preguntas={preguntas} />

      <section className="articulo mt-10">
        <h2>Fuentes oficiales</h2>
        <ul>
          <li>
            <a
              href="https://cdn.www.gob.pe/uploads/document/file/3321103/guia_gratificaciones.pdf"
              target="_blank"
              rel="noopener noreferrer"
            >
              Guía de gratificaciones del Ministerio de Trabajo (Ley 27735, D.S. 005-2002-TR y Ley 30334)
            </a>
          </li>
          <li>
            <a
              href="https://leyes.congreso.gob.pe/Documentos/2021_2026/ADLP/Texto_Consolidado/32353-TXM.pdf"
              target="_blank"
              rel="noopener noreferrer"
            >
              Régimen laboral de la micro y pequeña empresa (Ley 32353 y D.S. 013-2013-PRODUCE)
            </a>
          </li>
          <li>
            <a
              href="https://www.gob.pe/institucion/mtpe/normas-legales/8691054-015-2026-tr"
              target="_blank"
              rel="noopener noreferrer"
            >
              D.S. 015-2026-TR: remuneración mínima de {soles(rmv.monto)}
            </a>
          </li>
        </ul>
      </section>
    </main>
  );
}
