import Link from "next/link";

export default function NoEncontrada() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="text-3xl font-bold">No encontramos esta página</h1>
      <p className="mt-3 text-suave">Puede que el enlace esté mal escrito o que la página ya no exista.</p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-xl bg-marca-700 px-5 py-3 font-semibold text-white hover:bg-marca-800"
      >
        Ir a la calculadora
      </Link>
    </main>
  );
}
