# ★ El Chisme Beauty — Revista Digital Pop Y2K con IA

Periódico y revista digital automatizada de belleza, maquillaje, skincare, cuidado capilar y chismes (*tea*), con cobertura prioritaria de **marcas colombianas y LATAM** junto a lanzamientos globales, diseñada con estética **Pop Star Y2K de los años 2000**.

- **Producción:** [https://chismes-xi.vercel.app](https://chismes-xi.vercel.app)
- **Memoria técnica completa para IA y desarrolladores:** [AI_MEMORY.md](./AI_MEMORY.md)

## Características principales

- **Recolector automático (Fetcher):** Consulta Google News RSS (Colombia/LATAM y Global), comunidades de Reddit (`r/BeautyGuruChatter`, `r/MakeupAddiction`) y feeds RSS de revistas/redes, extrayendo fotografías reales (`media:*`, `enclosure`, `og:image`).
- **Redactor con IA (Gemini / OpenAI) + Modo Simulación:** Filtra relevancia *beauty*, traduce y redacta noticias originales en español, clasifica categoría y etiqueta marcas automáticamente.
- **Base de datos permanente en Supabase (con respaldo local SQLite):** Esquema listo en [`supabase/schema.sql`](./supabase/schema.sql).
- **VIP Backstage (`/admin`):** Sincronización manual en vivo, publicador 1-clic para textos de ChatGPT o Instagram, control de fuentes/marcas y registro detallado de ejecuciones.
- **Diseño Y2K Image-First:** Portada de revista a foto completa, Polaroids inclinadas, collage visual dinámico y stickers vectoriales 2000s propios.

## Arranque local

1. Copia `.env.example` a `.env.local` y configura tus claves (`GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
2. Ejecuta el servidor de desarrollo:
   ```bash
   npm run dev
   ```
3. Abre `http://localhost:3000` (portada) y `http://localhost:3000/admin` (panel VIP Backstage).
