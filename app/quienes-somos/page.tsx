import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { formatearFecha } from "@/lib/calculos";
import { PAGINAS, SITIO, urlAbsoluta } from "@/lib/sitio";

export const metadata: Metadata = {
  title: "Quiénes somos",
  description: `Quiénes hacen ${SITIO.nombre}, por qué creamos estas calculadoras y cómo revisamos las normas laborales que usamos.`,
  alternates: { canonical: "/quienes-somos" },
};

const calculadoras = PAGINAS.filter((p) => p.enMenu);

export default function QuienesSomos() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <JsonLd
        datos={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: "Quiénes somos",
          url: urlAbsoluta("/quienes-somos"),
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
        <h1 className="text-3xl font-bold leading-tight">Quiénes somos</h1>
        <p>
          {SITIO.nombre} está hecho por el <b>{SITIO.responsable}</b>, en {SITIO.ubicacion}. Creamos estas calculadoras
          para que cualquier trabajador pueda revisar en pocos minutos si le están pagando lo correcto: su gratificación,
          su CTS, sus vacaciones, su liquidación y su sueldo.
        </p>
        <p>
          Las normas laborales usan términos difíciles y fórmulas con muchos casos especiales. Nuestro objetivo es que el
          cálculo sea fácil de usar y, a la vez, que puedas ver <b>paso a paso</b> de dónde sale cada monto y qué norma lo
          respalda, para que puedas conversarlo con tu empleador con datos claros.
        </p>

        <h2>Cómo revisamos las normas</h2>
        <ul>
          <li>
            Cada regla de cálculo se revisa en el <b>texto oficial</b> de la norma o en publicaciones de las entidades del
            Estado: El Peruano, el Ministerio de Trabajo y Promoción del Empleo, SUNAT, SUNAFIL, la SBS y el Congreso.
            En cada página enlazamos las fuentes que usamos.
          </li>
          <li>
            Los montos que cambian con el tiempo (remuneración mínima, UIT, tasas de las AFP) están en un solo lugar del
            sistema y se actualizan cuando sale una nueva norma o una nueva tabla de la SBS.
          </li>
          <li>
            Los ejemplos de cada artículo se calculan con el mismo programa que usa la calculadora, y los comparamos con
            los ejemplos de las guías oficiales del Ministerio de Trabajo.
          </li>
          <li>Cuando una regla no está clara o no la pudimos confirmar en una fuente oficial, lo decimos en la página.</li>
        </ul>
        <p>
          Última revisión de normas y montos: <b>{formatearFecha(SITIO.revisado)}</b>.
        </p>

        <h2>Tus datos son tuyos</h2>
        <p>
          Los cálculos se hacen en tu celular o computadora. No guardamos ni vemos lo que escribes en las calculadoras.
          Más detalles en la <Link href="/privacidad">política de privacidad</Link>.
        </p>

        <h2>Lo que no somos</h2>
        <p>
          No somos una entidad del Estado ni un estudio de abogados. Los resultados son referenciales: si tu caso es
          complicado o tienes un conflicto con tu empleador, consulta con el Ministerio de Trabajo, la SUNAFIL o un
          abogado laboralista. El sitio es gratuito para todos.
        </p>

        <h2>Nuestras calculadoras</h2>
        <ul>
          {calculadoras.map((p) => (
            <li key={p.ruta}>
              <Link href={p.ruta}>{p.titulo}</Link>
            </li>
          ))}
        </ul>

        <h2>Contacto</h2>
        <p>
          Si encuentras un error o tienes una sugerencia, escríbenos a{" "}
          <a href={`mailto:${SITIO.correo}`}>{SITIO.correo}</a>. Más información en la página de{" "}
          <Link href="/contacto">contacto</Link>.
        </p>
      </article>
    </main>
  );
}
