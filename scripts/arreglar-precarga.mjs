/**
 * Se ejecuta solo después de `npm run build` (script "postbuild").
 *
 * Next.js 16.4 guarda los archivos de precarga de las páginas internas como
 *   out/gratificacion/__next.gratificacion/__PAGE__.txt
 * pero el navegador los pide como
 *   out/gratificacion/__next.gratificacion.__PAGE__.txt
 * Sin esta copia, la navegación igual funciona, pero cada enlace genera un error 404 en la consola.
 * Este script crea la copia con el nombre que pide el navegador. Si una versión futura de Next.js
 * lo corrige, el script no hace nada.
 */
import { copyFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

const SALIDA = path.resolve("out");

async function archivosDentro(carpeta, prefijo = "") {
  const lista = [];
  for (const nombre of await readdir(carpeta)) {
    const ruta = path.join(carpeta, nombre);
    if ((await stat(ruta)).isDirectory()) lista.push(...(await archivosDentro(ruta, `${prefijo}${nombre}.`)));
    else lista.push({ ruta, plano: `${prefijo}${nombre}` });
  }
  return lista;
}

async function recorrer(carpeta) {
  let copias = 0;
  for (const nombre of await readdir(carpeta)) {
    const ruta = path.join(carpeta, nombre);
    if (!(await stat(ruta)).isDirectory()) continue;
    if (nombre.startsWith("__next.")) {
      for (const archivo of await archivosDentro(ruta)) {
        const destino = path.join(carpeta, `${nombre}.${archivo.plano}`);
        const yaExiste = await stat(destino).then(() => true, () => false);
        if (!yaExiste) {
          await copyFile(archivo.ruta, destino);
          copias++;
        }
      }
    } else if (nombre !== "_next") {
      copias += await recorrer(ruta);
    }
  }
  return copias;
}

const copias = await recorrer(SALIDA);
console.log(`Precarga: ${copias} archivo(s) copiado(s) con el nombre que pide el navegador.`);
