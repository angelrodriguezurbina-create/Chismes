import { NextRequest, NextResponse } from "next/server";
import { BEAUTY_CATEGORIES } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const origin = new URL(request.url).origin;

  const schema = {
    openapi: "3.1.0",
    info: {
      title: "El Chisme Beauty — Publicador Editorial",
      description:
        "Permite a un Custom GPT publicar noticias y chismes de belleza directamente en la portada del periódico.",
      version: "1.0.0",
    },
    servers: [{ url: origin }],
    paths: {
      "/api/publish": {
        post: {
          operationId: "publishBeautyArticle",
          summary: "Publica un artículo periodístico de belleza en la portada",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["title", "content", "category"],
                  properties: {
                    title: {
                      type: "string",
                      description: "Titular periodístico llamativo en español.",
                    },
                    subtitle: {
                      type: "string",
                      description: "Subtítulo informativo de una oración.",
                    },
                    content: {
                      type: "string",
                      description:
                        "Cuerpo del artículo en 3 a 4 párrafos separados por doble salto de línea (\\n\\n).",
                    },
                    category: {
                      type: "string",
                      enum: [...BEAUTY_CATEGORIES],
                      description: "Categoría exacta del periódico.",
                    },
                    tags: {
                      type: "array",
                      items: { type: "string" },
                      description: "Marcas o temas mencionados (máximo 5).",
                    },
                    source_name: {
                      type: "string",
                      description: "Nombre de la fuente citada.",
                    },
                    original_url: {
                      type: "string",
                      description: "URL de referencia si existe.",
                    },
                    image_url: {
                      type: "string",
                      description: "URL directa de imagen si existe.",
                    },
                  },
                },
              },
            },
          },
          responses: {
            "201": {
              description: "Artículo publicado exitosamente en la portada.",
            },
          },
        },
      },
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
        },
      },
    },
  };

  return NextResponse.json(schema);
}
