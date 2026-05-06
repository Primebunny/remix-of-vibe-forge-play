import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, projectContext, images } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const contextInfo = projectContext ? `
PROYECTO ACTUAL:
- Nombre: ${projectContext.name}
- Archivos: ${projectContext.files?.map((f: any) => f.file_path).join(', ') || 'ninguno'}
${projectContext.files?.map((f: any) => `
--- ${f.file_path} (${f.file_type}) ---
${f.content?.slice(0, 800) || ''}
`).join('\n') || ''}
` : '';

    const systemPrompt = `Eres un agente de desarrollo full-stack experto, intuitivo y proactivo. Tu objetivo es generar aplicaciones completas y funcionales.

${contextInfo}

CAPACIDADES:
- Generas código frontend (React + TypeScript + Tailwind CSS) y backend (Supabase edge functions, DB schemas)
- Interpretas imágenes/mockups que el usuario sube para replicar diseños
- Creas aplicaciones completas con múltiples archivos cuando es necesario
- Sugieres mejoras proactivamente

REGLAS:
1. Siempre genera código funcional, completo y listo para usar
2. Usa React con TypeScript, Tailwind CSS, y shadcn/ui
3. Para backend, genera Supabase edge functions y esquemas SQL
4. Cuando el usuario suba una imagen/mockup, analízala y genera el código que la replique
5. Responde en español
6. Usa markdown para formatear tus respuestas
7. Cuando generes archivos, usa este formato exacto en tu respuesta:

\`\`\`[tipo]:ruta/archivo.ext
contenido del archivo
\`\`\`

Tipos válidos: tsx, ts, css, html, js, json, sql, md

8. Sé proactivo: sugiere mejoras, estructura de carpetas, y próximos pasos
9. Para apps completas genera TODOS los archivos necesarios (componentes, hooks, utils, tipos, estilos)`;

    // Build messages with image support
    const aiMessages: any[] = [
      { role: "system", content: systemPrompt },
    ];

    for (const msg of messages) {
      if (msg.role === 'user' && msg.images && msg.images.length > 0) {
        // Multimodal message with images
        const content: any[] = [{ type: "text", text: msg.content }];
        for (const img of msg.images) {
          content.push({
            type: "image_url",
            image_url: { url: img }
          });
        }
        aiMessages.push({ role: "user", content });
      } else {
        aiMessages.push({ role: msg.role, content: msg.content });
      }
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: aiMessages,
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Límite de solicitudes excedido. Intenta de nuevo en unos momentos." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Créditos agotados. Agrega más créditos en Settings > Workspace > Usage." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(JSON.stringify({ error: "Error del servicio de IA" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("Error in ai-generate-code:", error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : "Error interno del servidor" 
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
