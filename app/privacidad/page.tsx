import type { Metadata } from "next";
import { formatearFecha } from "@/lib/calculos";
import { SITIO } from "@/lib/sitio";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: `Cómo ${SITIO.nombre} trata tu información, qué cookies se usan y cómo funcionan los anuncios de Google AdSense.`,
  alternates: { canonical: "/privacidad" },
};

const ACTUALIZADA = "2026-11-30";

export default function Privacidad() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <article className="articulo">
        <h1 className="text-3xl font-bold leading-tight">Política de privacidad</h1>
        <p className="text-sm text-suave">Última actualización: {formatearFecha(ACTUALIZADA)}.</p>

        <h2>1. Quiénes somos</h2>
        <p>
          {SITIO.nombre} ({SITIO.url}) es un sitio de calculadoras laborales gratuitas hecho por el {SITIO.responsable},
          con sede en {SITIO.ubicacion}. Para cualquier consulta sobre esta política puedes escribirnos a{" "}
          <a href={`mailto:${SITIO.correo}`}>{SITIO.correo}</a>.
        </p>

        <h2>2. Los datos que escribes en las calculadoras</h2>
        <p>
          Los datos que ingresas (sueldo, fechas, régimen laboral, etc.) se procesan <b>solo en tu navegador</b>. No se
          envían a nuestros servidores, no los guardamos y no los vemos. Si cierras o recargas la página, desaparecen.
        </p>
        <p>
          Si usas el botón “Compartir por WhatsApp”, el texto con tu resultado se abre en WhatsApp y tú decides si lo envías y
          a quién. Ese envío se rige por las condiciones de WhatsApp.
        </p>

        <h2>3. Datos técnicos de la visita</h2>
        <p>
          Como cualquier sitio web, nuestro proveedor de alojamiento (Cloudflare) puede registrar datos técnicos de las
          visitas, como la dirección IP, el tipo de navegador y la página visitada, para que el sitio funcione y para
          protegerlo de ataques. No usamos esos datos para identificarte.
        </p>

        <h2>4. Cookies</h2>
        <p>
          Las cookies son pequeños archivos que un sitio guarda en tu navegador. Nuestras calculadoras no necesitan cookies
          para funcionar. Sin embargo, los servicios de publicidad de terceros que se describen abajo sí pueden usar cookies
          o tecnologías similares.
        </p>
        <p>
          Puedes bloquear o borrar las cookies desde la configuración de tu navegador. Si lo haces, el sitio seguirá
          funcionando, aunque los anuncios que veas podrían ser menos relevantes.
        </p>

        <h2>5. Publicidad: Google AdSense</h2>
        <p>
          Para mantener el sitio gratuito, mostramos (o mostraremos) anuncios a través de Google AdSense, un servicio de
          Google LLC. Sobre esos anuncios:
        </p>
        <ul>
          <li>
            Google, como proveedor externo, utiliza cookies para publicar anuncios en este sitio, basándose en tus visitas
            anteriores a este y a otros sitios web.
          </li>
          <li>
            Las cookies de publicidad permiten a Google y a sus socios mostrarte <b>anuncios personalizados</b> según tus
            visitas a este sitio y a otros sitios de Internet.
          </li>
          <li>
            Puedes desactivar los anuncios personalizados en la{" "}
            <a href="https://myadcenter.google.com/" target="_blank" rel="noopener noreferrer">
              configuración de anuncios de Google
            </a>
            . Si los desactivas, seguirás viendo anuncios, pero no basados en tus intereses.
          </li>
          <li>
            También puedes desactivar las cookies de otros proveedores de publicidad personalizada en{" "}
            <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">
              www.aboutads.info
            </a>
            .
          </li>
          <li>
            Más información sobre cómo Google usa los datos de los sitios que utilizan sus servicios:{" "}
            <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">
              policies.google.com/technologies/partner-sites
            </a>
            .
          </li>
        </ul>
        <p>
          Los anuncios son de terceros y no significan que recomendemos los productos o servicios anunciados. En los espacios
          de anuncios no aparece ningún dato que hayas escrito en las calculadoras.
        </p>

        <h2>6. Enlaces a otros sitios</h2>
        <p>
          Incluimos enlaces a fuentes oficiales (gob.pe, SUNAT, SUNAFIL, El Peruano, entre otros) y a otros sitios. No somos
          responsables de sus prácticas de privacidad; te recomendamos revisar sus políticas.
        </p>

        <h2>7. Tus derechos</h2>
        <p>
          De acuerdo con la Ley N.° 29733, Ley de Protección de Datos Personales del Perú, puedes pedirnos información sobre
          tus datos personales y solicitar su acceso, rectificación, cancelación u oposición escribiendo a{" "}
          <a href={`mailto:${SITIO.correo}`}>{SITIO.correo}</a>. Como no guardamos los datos de las calculadoras, normalmente
          no tendremos información tuya, salvo los correos que nos envíes.
        </p>

        <h2>8. Menores de edad</h2>
        <p>
          El sitio está dirigido a trabajadores y no busca reunir información de menores de edad.
        </p>

        <h2>9. Cambios en esta política</h2>
        <p>
          Podemos actualizar esta política, por ejemplo, cuando se activen los anuncios o se agreguen nuevos servicios. La
          fecha de la última actualización aparece al inicio de esta página.
        </p>
      </article>
    </main>
  );
}
