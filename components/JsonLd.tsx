/** Datos estructurados (schema.org) para Google. */
export function JsonLd({ datos }: { datos: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // Se escapa "<" para evitar inyección de HTML (recomendación de la documentación de Next.js).
      dangerouslySetInnerHTML={{ __html: JSON.stringify(datos).replace(/</g, "\\u003c") }}
    />
  );
}
