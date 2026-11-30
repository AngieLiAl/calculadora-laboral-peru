# Calculadora Laboral Perú

Calculadoras laborales gratuitas para trabajadores en Perú: https://calculadoras.tikealo.app

Sitio estático hecho con Next.js (`output: 'export'`) y publicado en Cloudflare Pages.

## Comandos

| Comando | Para qué sirve |
|---|---|
| `npm install` | Instala las dependencias (la primera vez) |
| `npm run dev` | Abre el sitio en http://localhost:3000 para revisarlo mientras se edita (muestra los espacios de anuncios) |
| `npm test` | Corre las pruebas de los cálculos |
| `npm run build` | Genera el sitio final en la carpeta `out/` |

## Dónde está cada cosa

- `lib/parametros.ts`: **RMV, UIT, ONP, AFP y tasas. Es lo único que hay que actualizar cada año.**
- `lib/calculos/`: fórmulas de cada beneficio (funciones puras, sin interfaz).
- `tests/`: pruebas automáticas, incluidos los ejemplos oficiales del MTPE y de El Peruano.
- `lib/sitio.ts`: nombre, contacto y lista de páginas (de aquí salen el menú y el sitemap).
- `app/`: páginas del sitio. `components/`: formularios y tarjetas de resultados.

## Actualización anual

1. En diciembre, el MEF publica la UIT del año siguiente: agrégala en `UIT_POR_ANIO`.
2. Si sale un decreto de RMV, agrega una fila en `RMV_HISTORIAL` (sin borrar las anteriores).
3. Revisa las tasas de la SBS en el navegador y actualiza `AFP`.
4. Cambia `ACTUALIZADO_AL` y `SITIO.revisado`, corre `npm test` y publica.
