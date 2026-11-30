/**
 * Espacio reservado para un anuncio de Google AdSense.
 *
 * Mientras AdSense no esté aprobado, en el sitio publicado NO se muestra nada.
 * Para ver los espacios al revisar el diseño: `npm run dev` (o NEXT_PUBLIC_VER_ESPACIOS_ANUNCIOS=1 al construir).
 * Cuando AdSense apruebe el sitio, aquí se pondrá el bloque <ins class="adsbygoogle"> con su ID.
 */
const MOSTRAR_ESPACIOS =
  process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_VER_ESPACIOS_ANUNCIOS === "1";

export function EspacioAnuncio({ id }: { id: string }) {
  if (!MOSTRAR_ESPACIOS) return null;
  return (
    <aside
      aria-label="Publicidad"
      data-espacio-anuncio={id}
      className="my-8 flex min-h-[120px] items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs uppercase tracking-wider text-slate-400"
    >
      Espacio para anuncio ({id})
    </aside>
  );
}
