import type { Metadata } from "next";
import Link from "next/link";
import { CalculadoraCompleta } from "@/components/CalculadoraCompleta";
import { EspacioAnuncio } from "@/components/EspacioAnuncio";
import { JsonLd } from "@/components/JsonLd";
import { PreguntasFrecuentes, type Pregunta } from "@/components/PreguntasFrecuentes";
import { formatearFecha, porcentaje, soles } from "@/lib/calculos";
import {
  AFP,
  asignacionFamiliarVigente,
  BONIFICACION_EXTRAORDINARIA,
  ONP_TASA,
  RENTA_DEDUCCION_UIT,
  rmvVigente,
  uitDelAnio,
} from "@/lib/parametros";
import { SITIO } from "@/lib/sitio";

export const metadata: Metadata = {
  title: { absolute: "Calculadora laboral Perú 2026: gratificación, CTS, vacaciones y liquidación" },
  description:
    "¿Cuánto me corresponde? Calcula gratis tu gratificación, CTS, vacaciones, liquidación, indemnización y sueldo neto con las normas peruanas vigentes. Explicación paso a paso.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "¿Cuánto me corresponde? Calculadora laboral Perú 2026",
    description: "Gratificación, CTS, vacaciones, liquidación e indemnización en un solo cálculo, paso a paso.",
    url: "/",
  },
};

const rmv = rmvVigente(SITIO.revisado);
const uit = uitDelAnio(Number(SITIO.revisado.slice(0, 4)));
const asignacion = asignacionFamiliarVigente(SITIO.revisado);

const preguntas: Pregunta[] = [
  {
    pregunta: "¿Qué beneficios me corresponden si trabajo en planilla?",
    respuesta:
      "En el régimen general: dos gratificaciones al año (julio y diciembre) con su bonificación extraordinaria, la CTS (depósitos en mayo y noviembre), 30 días de vacaciones por año y, si te despiden sin causa, una indemnización. En la pequeña empresa la gratificación y la CTS son la mitad y las vacaciones son de 15 días; en la microempresa no hay gratificación ni CTS.",
  },
  {
    pregunta: "¿Qué es la liquidación de beneficios sociales?",
    respuesta:
      "Es el pago que te corresponde cuando dejas de trabajar: gratificación trunca, CTS trunca, vacaciones truncas y no gozadas, y la indemnización si fue un despido arbitrario. El empleador debe pagarla dentro de las 48 horas siguientes al cese.",
  },
  {
    pregunta: "¿Si renuncio me corresponde liquidación?",
    respuesta:
      "Sí. Al renunciar igual te corresponden la gratificación, la CTS y las vacaciones proporcionales al tiempo trabajado. Lo único que no corresponde es la indemnización por despido.",
  },
  {
    pregunta: `¿Cuánto es la asignación familiar en ${SITIO.revisado.slice(0, 4)}?`,
    respuesta: `Es el 10 % de la remuneración mínima vital. Desde el ${formatearFecha(rmv.desde)} la remuneración mínima es ${soles(rmv.monto)}, así que la asignación familiar es ${soles(asignacion)} al mes. La reciben quienes tienen hijos menores de 18 años, o hasta 24 si siguen estudios superiores.`,
  },
  {
    pregunta: "¿La calculadora guarda mis datos?",
    respuesta:
      "No. Todo el cálculo se hace en tu celular o computadora; los datos que escribes no se envían ni se guardan en ningún servidor.",
  },
  {
    pregunta: "¿Los resultados son exactos?",
    respuesta:
      "Usamos las fórmulas de las normas oficiales y los valores vigentes, pero el resultado es referencial: tu caso puede tener detalles (comisiones variables, licencias, convenios colectivos) que cambien el monto. Ante dudas, consulta a la SUNAFIL.",
  },
];

export default function Inicio() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <JsonLd
        datos={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: SITIO.nombre,
          url: SITIO.url,
          description: SITIO.descripcion,
          applicationCategory: "FinanceApplication",
          operatingSystem: "Web",
          inLanguage: "es-PE",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "PEN" },
          publisher: { "@type": "Organization", name: SITIO.responsable, email: SITIO.correo },
        }}
      />

      <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
        ¿Cuánto me corresponde? Calculadora laboral {SITIO.revisado.slice(0, 4)}
      </h1>
      <p className="mt-3 text-lg text-suave">
        Calcula en minutos tu gratificación, CTS, vacaciones, liquidación, indemnización y sueldo neto con las normas
        peruanas vigentes. Cada resultado te explica cómo se calculó.
      </p>

      <Link
        href="/gratificacion"
        className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900 hover:bg-amber-100"
      >
        <span>
          <b>Gratificación de diciembre:</b> se paga hasta el 15 de diciembre. Calcula la tuya →
        </span>
      </Link>

      <div className="mt-6">
        <CalculadoraCompleta />
      </div>

      <EspacioAnuncio id="inicio-1" />

      <article className="articulo mt-10">
        <h2>¿Qué calcula esta herramienta?</h2>
        <ul>
          <li>
            <b>Gratificaciones</b> de julio y diciembre, con la bonificación extraordinaria de{" "}
            {porcentaje(BONIFICACION_EXTRAORDINARIA.essalud)} (EsSalud) o {porcentaje(BONIFICACION_EXTRAORDINARIA.eps)}{" "}
            (EPS). <Link href="/gratificacion">Ver calculadora de gratificación</Link>.
          </li>
          <li>
            <b>CTS</b> de mayo y noviembre, sumando la sexta parte de la gratificación.
          </li>
          <li>
            <b>Vacaciones</b>: días ganados, pendientes, vencidas (con su indemnización) y truncas.
          </li>
          <li>
            <b>Liquidación</b> al dejar de trabajar, con sus descuentos.
          </li>
          <li>
            <b>Indemnización por despido arbitrario</b>, incluida la de contratos a plazo fijo y la de MYPE.
          </li>
          <li>
            <b>Sueldo neto</b>: descuentos de AFP u ONP y retención de renta de 5ta categoría.
          </li>
        </ul>

        <h2>Valores que usamos</h2>
        <p>Revisados el {formatearFecha(SITIO.revisado)}. Si cambian, actualizamos la calculadora.</p>
        <table>
          <tbody>
            <tr>
              <td>Remuneración mínima vital</td>
              <td className="num">{soles(rmv.monto)}</td>
            </tr>
            <tr>
              <td>Asignación familiar (10 % de la remuneración mínima)</td>
              <td className="num">{soles(asignacion)}</td>
            </tr>
            <tr>
              <td>UIT {uit.anio}</td>
              <td className="num">{soles(uit.monto)}</td>
            </tr>
            <tr>
              <td>Deducción para la renta de 5ta ({RENTA_DEDUCCION_UIT} UIT)</td>
              <td className="num">{soles(uit.monto * RENTA_DEDUCCION_UIT)}</td>
            </tr>
            <tr>
              <td>Aporte a la ONP</td>
              <td className="num">{porcentaje(ONP_TASA)}</td>
            </tr>
            <tr>
              <td>AFP: aporte + prima de seguro</td>
              <td className="num">
                {porcentaje(AFP.aporteObligatorio)} + {porcentaje(AFP.primaSeguro)}
              </td>
            </tr>
          </tbody>
        </table>

        <h2>Cómo usarla</h2>
        <ol>
          <li>Escribe tu sueldo bruto (el de tu contrato) y marca si recibes asignación familiar.</li>
          <li>Pon tu fecha de ingreso. Si ya dejaste de trabajar, indica la fecha y el motivo del cese.</li>
          <li>Elige el régimen de tu empresa, tu seguro de salud y tu sistema de pensiones.</li>
          <li>Presiona “Calcular”. Abre “Así se calculó” en cada resultado para ver la fórmula con tus números.</li>
        </ol>
      </article>

      <EspacioAnuncio id="inicio-2" />

      <PreguntasFrecuentes preguntas={preguntas} />
    </main>
  );
}
