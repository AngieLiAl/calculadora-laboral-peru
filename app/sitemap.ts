import type { MetadataRoute } from "next";
import { PAGINAS, SITIO, urlAbsoluta } from "@/lib/sitio";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGINAS.map((p) => ({
    url: urlAbsoluta(p.ruta),
    lastModified: SITIO.revisado,
    changeFrequency: p.prioridad >= 0.5 ? "monthly" : "yearly",
    priority: p.prioridad,
  }));
}
