# 🧠 AI MEMORY — El Chisme Beauty (Contexto Completo del Proyecto)

> **Propósito de este archivo:** Servir como memoria persistente y fuente de verdad técnica/editorial para cualquier agente de IA o desarrollador que retome este proyecto en futuras sesiones.

---

## 1. Visión General del Proyecto
- **Nombre:** **El Chisme Beauty** (`chismes-beauty`)
- **Concepto:** Revista / periódico digital automatizado de noticias, lanzamientos, tendencias y chismes (*tea*) de la industria de la belleza (maquillaje, skincare, cuidado capilar), con **fuerte prioridad en marcas locales de Colombia y LATAM** además de íconos globales.
- **Identidad Visual:** **Pop Star Y2K de los años 2000** (inspirada en revistas juveniles glam de los 2000 como *Teen Vogue*, *CosmoGirl*, *Tiger Beat* y estética *Burn Book / Bratz*). Diseño **centrado en imágenes (70–75% foto sobre texto)**, formas orgánicas/redondeadas, Polaroids inclinadas, sombras neón desplazadas y stickers vectoriales Y2K propios.
- **Repositorio GitHub:** `https://github.com/angelrodriguezurbina-create/Chismes.git` (rama `main`)
- **Despliegue Producción (Vercel):** `https://chismes-xi.vercel.app`

---

## 2. Stack Tecnológico y Decisiones Clave (¡Importante para futuros agentes!)
- **Framework:** Next.js `16.5.3` (App Router + Turbopack) con React `19.3.1` y TypeScript `5`.
- **Estilos:** Tailwind CSS v4 (`@tailwindcss/turbopack`) + utilidades Y2K personalizadas en `src/app/globals.css`.
- **Tipografías (`next/font/google` en `src/app/layout.tsx`):**
  - `Syne` (`--font-display`) para badges, tickers y títulos pop audaces.
  - `Playfair Display` (`--font-serif`, normal + italic) para titulares editoriales de revista glam.
  - `Plus Jakarta Sans` (`--font-sans`) para lectura fluida e interfaz.
- **Cero dependencias problemáticas en Windows / Serverless:**
  - **NO usar `lucide-react`:** En Windows causaba bloqueos/lentitud extrema en `npm`/`pnpm` por sus +5.000 archivos. Se reemplazó por `src/components/Icons.tsx` (iconos SVG ligeros propios) y `src/components/Y2kStickers.tsx` (ilustraciones vectoriales Y2K propias).
  - **NO usar `rss-parser`:** Causaba errores de empaquetado con Turbopack (`Cannot find module 'xmlbuilder'`). Se reemplazó por un parser XML RSS 2.0 / Atom nativo sin dependencias en `src/lib/fetcher.ts`.
- **Base de Datos Dual (Supabase PostgreSQL + Respaldo SQLite):**
  - **Producción / Nube (Principal):** **Supabase PostgreSQL** consumido directamente mediante su API REST PostgREST en `src/lib/supabase.ts` (`fetch` nativo, sin SDK pesado). Soporta tanto claves legacy JWT (`eyJ...`) como el nuevo formato de claves secretas opacas de Supabase (`sb_secret_...`, donde solo se envía el header `apikey` sin `Authorization: Bearer`).
  - **Fallback Local / Vercel `/tmp`:** Si `SUPABASE_URL` o `SUPABASE_SERVICE_ROLE_KEY` no están definidas, `src/lib/db.ts` cae automáticamente en **SQLite nativo de Node.js** (`import { DatabaseSync } from "node:sqlite"`, importante mantenerlo como `import` estático arriba para compatibilidad con Turbopack; en Vercel usa `/tmp/chismes.db` para evitar `EROFS`).

---

## 3. Flujo de Automatización (Pipeline End-to-End)

1. **Recolección (`src/lib/fetcher.ts`):**
   - **Google News RSS (`es-419 / CO` y `en-US`):** Consulta búsquedas configuradas en la tabla `sources` + lotes automáticos divididos de a 5 marcas para **Marcas Colombia/LATAM** y **Marcas Globales** desde la tabla `brands`.
   - **Prioridad Colombia / Español:** Las fuentes en español traen mayor límite por corrida (`8` vs `5`) y se ordenan **primero** en la cola de procesamiento para garantizar alto volumen de noticias colombianas.
   - **Comunidades Reddit (`JSON` con fallback `.rss`):** Monitorea `r/BeautyGuruChatter` y `r/MakeupAddiction`, extrayendo imágenes en alta resolución desde `preview.images[0].source.url` o enlaces directos.
   - **Portales y Puentes RSS (Instagram vía RSS.app / RSSHub):** Soporta cualquier URL RSS externa (Allure, Byrdie, feeds generados para cuentas de Instagram, etc.).
   - **Extracción de Imágenes:** Lee `<media:content>`, `<media:thumbnail>`, `<enclosure>`, etiquetas `<img>` embebidas en descripciones RSS y, si falta imagen, hace scraping ligero (`fetchOgImage` con timeout de 4s) buscando `og:image` y `twitter:image` en la URL original.

2. **Deduplicación (`src/lib/db.ts`):**
   - Normaliza URLs (`normalizeUrl`, limpiando `utm_*` y hashes) y verifica `original_url` (constraint `UNIQUE`) antes de gastar tokens de IA o insertar duplicados.

3. **Redactor Periodístico con IA + Modo Simulación (`src/lib/ai-rewriter.ts`):**
   - **Proveedores soportados:**
     - **Google Gemini API** (`GEMINI_API_KEY`, modelo por defecto `gemini-2.5-flash` con `responseMimeType: "application/json"`).
     - **OpenAI API** (`OPENAI_API_KEY`, modelo por defecto `gpt-4o-mini` con `response_format: { type: "json_object" }`).
     - **Modo Simulación automático:** Si no hay claves configuradas (o `SIMULATION_MODE=true` o la API falla), filtra por palabras clave/marcas beauty y genera una nota estructurada en español para que la página **nunca se rompa**.
   - **Categorías exactas (`BEAUTY_CATEGORIES` en `src/lib/types.ts`):**
     `Maquillaje`, `Skincare`, `Cuidado Capilar`, `Polémicas y Chismes`, `Lanzamientos`, `Marcas LATAM`, `Internacionales`.

4. **Orquestación y Ejecución Programada (`src/lib/sync.ts` y `src/lib/cron.ts`):**
   - Procesa hasta `MAX_NEW_ARTICLES_PER_RUN = 20` noticias nuevas por ejecución y guarda trazabilidad detallada por noticia (`published`, `duplicate`, `irrelevant`, `error`) en la tabla `sync_logs`.
   - **Cron en servidor Node:** `src/instrumentation.ts` inicia un intervalo automático cada 6 horas.
   - **Cron en Vercel / Externo:** `vercel.json` configura `/api/cron/sync` a diario (`0 12 * * *` para compatibilidad con el plan gratuito Hobby de Vercel); para frecuencia de cada 6 horas gratis en producción se recomienda disparar `GET /api/cron/sync` desde `cron-job.org` enviando `Authorization: Bearer <CRON_SECRET>`.

---

## 4. Marcas Monitoreadas por Defecto
- **Colombia & LATAM (20 marcas):** Atenea, Trendy, Montoc, Ruby Rose, Natura, Yuya, Vogue Cosméticos, Samy Cosmetics, Dolce Bella, Ani-K, Ame Cosméticos, Raquel Cosméticos, Kaba, Milagros, Pócima, D'Luchi, Yanbal, Ésika, Cyzone, L'Bel.
- **Globales (6 marcas):** Rare Beauty, Rhode, Fenty Beauty, Dior Beauty, Olaplex, K18.
*(Todas administrables dinámicamente desde `/admin`).*

---

## 5. Mapa de Archivos y Rutas API

### Backend & Librerías
- `src/lib/types.ts` — Tipos TypeScript y categorías oficiales.
- `src/lib/supabase.ts` — Cliente ligero REST para Supabase (`sb_secret_` y JWT compatible, limpia `/rest/v1` si se pega en `SUPABASE_URL`).
- `src/lib/db.ts` — Capa de datos unificada asíncrona (Supabase PostgreSQL + fallback SQLite).
- `src/lib/fetcher.ts` — Parser XML RSS/Atom nativo, conector Reddit JSON/RSS y extractor `og:image`.
- `src/lib/ai-rewriter.ts` — Integración Gemini / OpenAI + Modo Simulación.
- `src/lib/sync.ts` — Orquestador de sincronización con bloqueo anti-concurrencia y logs.
- `src/lib/cron.ts` & `src/instrumentation.ts` — Cron job en segundo plano (cada 6h en servidor Node).
- `src/lib/images.ts` — Pool curado de fotografía editorial glam por categoría como respaldo infalible.
- `supabase/schema.sql` — Script SQL completo para inicializar tablas, índices, datos semilla y permisos `GRANT` para `service_role`.

### Endpoints API (Next.js Route Handlers)
- `GET /api/articles` — Lista noticias filtradas por `category`, `tag`, `search`, `limit`, `offset`.
- `GET / POST /api/sync` — Consulta historial de logs + modo IA / Dispara sincronización manual.
- `GET /api/cron/sync` — Endpoint protegido por `CRON_SECRET` para cron automático.
- `GET / POST / PATCH / DELETE /api/sources` — CRUD y activación/pausa de fuentes RSS, Google News y Reddit.
- `GET / POST / PATCH /api/brands` — Listado, creación y activación/pausa de marcas monitoreadas.
- `POST /api/quick-publish` — **Publicador 1-Clic desde `/admin`**: recibe texto crudo pegado de ChatGPT o un caption de Instagram, lo formatea con Gemini AI y lo publica en portada con imagen.
- `POST /api/publish` & `GET /api/openapi.json` — Webhook protegido con `PUBLISH_API_KEY` + esquema OpenAPI 3.1.0 listo para conectar Actions de Custom GPTs o automatizaciones externas (Make/Zapier/n8n).

### Frontend & Sistema de Diseño Y2K
- `src/components/Y2kStickers.tsx` — Stickers SVG propios: `FlipPhoneSticker` (celular de tapita 2000s), `LipKissSticker` (labios glossy), `HoloDiscSticker` (CD holográfico giratorio), `ButterflySticker`, `StarburstBadge` y estilos neón por categoría (`getCategoryY2kStyle`).
- `src/components/ArticleImage.tsx` — Componente cliente con fallback automático `onError` para que jamás aparezca una imagen rota.
- `src/components/NewspaperHeader.tsx` — Marquee estilo MTV, logo 3D `EL CHISME Beauty!`, buscador burbuja y navegación en píldoras *candy*.
- `src/app/page.tsx` — Portada visual: Hero tipo tapa de revista a foto completa + Top 3 en Polaroids inclinadas + Muro Bento Collage donde predomina la fotografía sobre el texto.
- `src/app/article/[slug]/page.tsx` — Vista de artículo tipo póster de revista con foto gigante superior, letra capital fucsia y artículos relacionados en Polaroids.
- `src/app/admin/page.tsx` & `src/components/AdminDashboard.tsx` — Panel **VIP Backstage** con botón *"Sincronizar Noticias Ahora"*, publicador 1-clic desde ChatGPT/Instagram, toggles de fuentes/marcas y visor desplegable de logs.

---

## 6. Variables de Entorno Requeridas (`.env.local` / Vercel)

*(Nunca subir valores reales al repositorio; usar `.env.local` en local y Environment Variables en Vercel)*:

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=<TU_CLAVE_DE_GOOGLE_AI_STUDIO>
GEMINI_MODEL=gemini-2.5-flash

OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
SIMULATION_MODE=false

SUPABASE_URL=<URL_DEL_PROYECTO_SUPABASE_SIN_REST_V1>
SUPABASE_SERVICE_ROLE_KEY=<CLAVE_SB_SECRET_O_SERVICE_ROLE>

DATABASE_PATH=./data/chismes.db
CRON_SECRET=<SECRETO_PARA_CRON>
PUBLISH_API_KEY=<SECRETO_PARA_API_PUBLISH>
```

---

## 7. Notas Operativas y Solución de Problemas Conocidos
1. **Permisos en Supabase (`42501 permission denied`):** Si se recrean tablas en Supabase SQL Editor, asegurarse de ejecutar los bloques `GRANT ALL ON TABLE ... TO service_role;` incluidos al final de `supabase/schema.sql`.
2. **Instalación de paquetes en Windows:** En caso de agregar paquetes nuevos localmente en Windows, preferir `pnpm` o mantener dependencias mínimas para evitar bloqueos de extracción en disco.
3. **AGENTS.md:** Mantener intactos los bloques `<!-- BEGIN:nextjs-agent-rules -->` y `<!-- BEGIN:nextjs-agent-upgrade -->` generados automáticamente por Next.js 16.
