import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { SITIO, urlAbsoluta } from "@/lib/sitio";

export const metadata: Metadata = {
  title: "Contacto",
  description: `Escríbenos a ${SITIO.correo} para reportar un error en un cálculo o enviarnos una sugerencia.`,
  alternates: { canonical: "/contacto" },
};

export default function Contacto() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <JsonLd
        datos={{
          "@context": "https://schema.org",
          "@type": "ContactPage",
          name: "Contacto",
          url: urlAbsoluta("/contacto"),
          inLanguage: "es-PE",
          mainEntity: {
            "@type": "Organization",
            name: SITIO.responsable,
            email: SITIO.correo,
            url: SITIO.url,
            address: { "@type": "PostalAddress", addressLocality: "Lima", addressCountry: "PE" },
          },
        }}
      />
      <article className="articulo">
        <h1 className="text-3xl font-bold leading-tight">Contacto</h1>
        <p>
          {SITIO.nombre} es un proyecto del {SITIO.responsable}, en {SITIO.ubicacion}. La forma de comunicarte con
          nosotros es por correo:
        </p>
        <p className="text-xl">
          <a href={`mailto:${SITIO.correo}`} className="font-semibold">
            {SITIO.correo}
          </a>
        </p>

        <h2>¿Para qué puedes escribirnos?</h2>
        <ul>
          <li>
            <b>Reportar un error</b> en un cálculo o en un texto. Cuéntanos qué calculadora usaste, qué datos pusiste y
            qué resultado esperabas. Revisamos cada caso con la norma oficial.
          </li>
          <li>
            <b>Sugerir mejoras</b> o una calculadora nueva.
          </li>
          <li>
            <b>Consultas sobre el sitio</b>, la <Link href="/privacidad">política de privacidad</Link> o los{" "}
            <Link href="/terminos">términos de uso</Link>.
          </li>
        </ul>
        <p>
          No incluyas en tu correo datos que no sean necesarios, como tu DNI o datos de tu empleador.
        </p>

        <h2>Lo que no podemos hacer</h2>
        <p>
          No somos abogados ni una entidad del Estado, así que no damos asesoría legal sobre casos particulares ni podemos
          intervenir ante tu empleador. Si tienes un problema laboral, te pueden orientar gratis:
        </p>
        <ul>
          <li>
            El <b>Ministerio de Trabajo y Promoción del Empleo</b>: consulta gratuita al 0800 16 872 o en{" "}
            <a href="https://www.gob.pe/mtpe" target="_blank" rel="noopener noreferrer">
              gob.pe/mtpe
            </a>
            .
          </li>
          <li>
            La <b>SUNAFIL</b>, si quieres presentar una denuncia contra tu empleador:{" "}
            <a href="https://www.gob.pe/sunafil" target="_blank" rel="noopener noreferrer">
              gob.pe/sunafil
            </a>
            .
          </li>
        </ul>

        <p>
          ¿Quieres saber quiénes hacemos este sitio y cómo revisamos las normas? Lee{" "}
          <Link href="/quienes-somos">quiénes somos</Link>.
        </p>
      </article>
    </main>
  );
}
