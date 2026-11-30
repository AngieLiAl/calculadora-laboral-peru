import { JsonLd } from "./JsonLd";

export interface Pregunta {
  pregunta: string;
  respuesta: string;
}

/** Preguntas frecuentes desplegables + datos estructurados FAQPage. */
export function PreguntasFrecuentes({ preguntas, titulo = "Preguntas frecuentes" }: { preguntas: Pregunta[]; titulo?: string }) {
  return (
    <section aria-labelledby="preguntas-frecuentes">
      <h2 id="preguntas-frecuentes" className="mt-10 mb-4 text-[1.375rem] font-bold">
        {titulo}
      </h2>
      <div className="divide-y divide-borde rounded-2xl border border-borde bg-white">
        {preguntas.map((p) => (
          <details key={p.pregunta} className="group">
            <summary className="flex cursor-pointer items-start justify-between gap-4 px-5 py-4 font-semibold">
              <span>{p.pregunta}</span>
              <span aria-hidden className="mt-0.5 text-marca-700 transition group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="px-5 pb-5 leading-relaxed text-suave">{p.respuesta}</p>
          </details>
        ))}
      </div>
      <JsonLd
        datos={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: preguntas.map((p) => ({
            "@type": "Question",
            name: p.pregunta,
            acceptedAnswer: { "@type": "Answer", text: p.respuesta },
          })),
        }}
      />
    </section>
  );
}
