import type { Metadata } from "next";
import Link from "next/link";
import { formatearFecha } from "@/lib/calculos";
import { SITIO } from "@/lib/sitio";

export const metadata: Metadata = {
  title: "Términos de uso",
  description: `Condiciones de uso de ${SITIO.nombre}. Los cálculos son referenciales y no reemplazan la asesoría profesional.`,
  alternates: { canonical: "/terminos" },
};

const ACTUALIZADOS = "2026-11-30";

export default function Terminos() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <article className="articulo">
        <h1 className="text-3xl font-bold leading-tight">Términos de uso</h1>
        <p className="text-sm text-suave">Última actualización: {formatearFecha(ACTUALIZADOS)}.</p>

        <h2>1. Aceptación</h2>
        <p>
          Al usar {SITIO.nombre} ({SITIO.url}) aceptas estos términos. Si no estás de acuerdo, por favor no uses el sitio.
        </p>

        <h2>2. Los cálculos son referenciales</h2>
        <p>
          <b>
            Los resultados de las calculadoras son estimaciones referenciales, no montos oficiales ni definitivos.
          </b>{" "}
          Se basan en las normas laborales y tributarias peruanas y en los valores vigentes a la fecha de revisión indicada
          en cada página (por ejemplo, la remuneración mínima vital y la UIT), y en los datos que tú ingresas.
        </p>
        <p>
          Tu caso puede tener particularidades que la calculadora no considera: remuneraciones variables, convenios
          colectivos, licencias, regímenes especiales (agrario, construcción civil, trabajo del hogar, sector público, entre
          otros) o acuerdos con tu empleador. Por eso, el monto real puede ser distinto.
        </p>
        <p>
          La información del sitio no constituye asesoría legal, laboral, contable ni tributaria. Antes de tomar decisiones o
          de presentar un reclamo, verifica tu caso con un profesional o consulta gratuitamente a la SUNAFIL, al Ministerio
          de Trabajo y Promoción del Empleo o a la SUNAT.
        </p>

        <h2>3. Actualización de la información</h2>
        <p>
          Revisamos las normas y los valores con fuentes oficiales y los actualizamos cuando cambian, pero no podemos
          garantizar que el sitio esté libre de errores o que refleje un cambio normativo el mismo día en que se publica. Si
          encuentras un error, escríbenos a <a href={`mailto:${SITIO.correo}`}>{SITIO.correo}</a>.
        </p>

        <h2>4. Responsabilidad</h2>
        <p>
          El sitio se ofrece gratis y “tal como está”. En la medida que lo permita la ley, el {SITIO.responsable} no es
          responsable por daños o perjuicios derivados del uso de los cálculos o de la información publicada, ni por
          decisiones tomadas en base a ellos.
        </p>

        <h2>5. Uso permitido</h2>
        <p>
          Puedes usar las calculadoras y compartir tus resultados libremente para fines personales. No está permitido copiar
          el contenido del sitio para publicarlo como propio, ni usar el sitio de forma que afecte su funcionamiento.
        </p>

        <h2>6. Propiedad intelectual</h2>
        <p>
          Los textos, el diseño y el código del sitio pertenecen a sus autores. Las normas legales citadas son de dominio
          público y se enlazan a sus fuentes oficiales.
        </p>

        <h2>7. Publicidad y enlaces</h2>
        <p>
          El sitio puede mostrar anuncios de terceros (Google AdSense) y enlaces a otros sitios. No somos responsables del
          contenido de esos anuncios ni de los sitios enlazados. Más detalles en la{" "}
          <Link href="/privacidad">política de privacidad</Link>.
        </p>

        <h2>8. Ley aplicable</h2>
        <p>Estos términos se rigen por las leyes de la República del Perú.</p>

        <h2>9. Contacto</h2>
        <p>
          {SITIO.responsable} · {SITIO.ubicacion} · <a href={`mailto:${SITIO.correo}`}>{SITIO.correo}</a>
        </p>
      </article>
    </main>
  );
}
