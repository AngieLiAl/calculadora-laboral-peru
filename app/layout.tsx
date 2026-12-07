import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { MenuCalculadoras } from "@/components/MenuCalculadoras";
import { PAGINAS, SITIO } from "@/lib/sitio";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITIO.url),
  title: {
    default: `${SITIO.nombre}: gratificación, CTS, vacaciones y liquidación`,
    template: `%s | ${SITIO.nombre}`,
  },
  description: SITIO.descripcion,
  applicationName: SITIO.nombre,
  openGraph: {
    type: "website",
    locale: "es_PE",
    siteName: SITIO.nombre,
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0d5f59",
  width: "device-width",
  initialScale: 1,
};

function Cabecera() {
  const enlaces = PAGINAS.filter((p) => p.enMenu);
  return (
    <header className="sticky top-0 z-20 border-b border-borde bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-bold text-marca-800">
          <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-lg bg-marca-700 text-sm text-white">
            S/
          </span>
          <span className="leading-tight">{SITIO.nombre}</span>
        </Link>
        <MenuCalculadoras enlaces={enlaces.map((p) => ({ ruta: p.ruta, menu: p.menu, resumen: p.resumen }))} />
      </div>
    </header>
  );
}

function Pie() {
  const calculadoras = PAGINAS.filter((p) => p.enMenu);
  const legales = PAGINAS.filter((p) => !p.enMenu);
  return (
    <footer className="mt-16 border-t border-borde bg-white">
      <div className="mx-auto grid max-w-3xl gap-8 px-4 py-10 text-sm sm:grid-cols-2">
        <div>
          <p className="font-semibold">Calculadoras</p>
          <ul className="mt-2 space-y-1.5">
            {calculadoras.map((p) => (
              <li key={p.ruta}>
                <Link href={p.ruta} className="text-suave hover:text-marca-700">
                  {p.titulo}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-semibold">Información</p>
          <ul className="mt-2 space-y-1.5">
            {legales.map((p) => (
              <li key={p.ruta}>
                <Link href={p.ruta} className="text-suave hover:text-marca-700">
                  {p.titulo}
                </Link>
              </li>
            ))}
            <li className="text-suave">
              Contacto:{" "}
              <a href={`mailto:${SITIO.correo}`} className="hover:text-marca-700">
                {SITIO.correo}
              </a>
            </li>
          </ul>
        </div>
        <div className="space-y-3 text-suave sm:col-span-2">
          <p>
            Los resultados son referenciales y no reemplazan la asesoría de un especialista ni la consulta a la SUNAFIL o al
            Ministerio de Trabajo.
          </p>
          <p>
            Hecho por el {SITIO.responsable} en {SITIO.ubicacion}.{" "}
            <a href={SITIO.tikealo} className="text-marca-700 underline underline-offset-2">
              ¿Tienes un negocio? Lleva tus ventas con Tikéalo
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-PE">
      <head>
        {/* Código de AdSense: va en el <head> de todas las páginas, como pide Google. */}
        <script
          async
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${SITIO.adsenseCliente}`}
          crossOrigin="anonymous"
        />
      </head>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <Cabecera />
        <div className="flex-1">{children}</div>
        <Pie />
      </body>
    </html>
  );
}
