import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface ProjectFile {
  file_path: string;
  content: string | null;
  file_type: string;
  is_binary: boolean | null;
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Build a single self-contained HTML preview from project files.
 * Strategy:
 *  - If an index.html exists, inline its referenced css/js where possible.
 *  - Otherwise, render React/TSX projects using Babel standalone in-browser
 *    by compiling src/App.tsx (and dependencies) on the fly.
 *  - Fallback: show a file listing.
 */
function buildStaticBundle(files: ProjectFile[], projectName: string): string {
  const byPath = new Map(files.map((f) => [f.file_path, f]));

  // Case 1: classic index.html project
  const indexHtml =
    byPath.get("index.html") || byPath.get("public/index.html");
  if (indexHtml?.content) {
    let html = indexHtml.content;
    // Inline local CSS
    html = html.replace(
      /<link[^>]+href=["']([^"']+\.css)["'][^>]*>/g,
      (_m, href) => {
        const f = byPath.get(href) || byPath.get(href.replace(/^\.?\//, ""));
        return f?.content ? `<style>${f.content}</style>` : "";
      },
    );
    // Inline local JS
    html = html.replace(
      /<script[^>]+src=["']([^"']+\.js)["'][^>]*><\/script>/g,
      (_m, src) => {
        const f = byPath.get(src) || byPath.get(src.replace(/^\.?\//, ""));
        return f?.content ? `<script>${f.content}</script>` : "";
      },
    );
    return html;
  }

  // Case 2: React project — bundle TSX files into in-browser Babel runtime
  const tsxFiles = files.filter(
    (f) =>
      f.file_path.startsWith("src/") &&
      (f.file_path.endsWith(".tsx") ||
        f.file_path.endsWith(".ts") ||
        f.file_path.endsWith(".jsx") ||
        f.file_path.endsWith(".js")) &&
      !f.file_path.endsWith(".d.ts"),
  );
  const cssFiles = files.filter((f) => f.file_path.endsWith(".css"));

  if (tsxFiles.length > 0) {
    const moduleScripts = tsxFiles
      .map((f) => {
        const content = (f.content || "").replace(/<\/script>/g, "<\\/script>");
        return `<script type="text/babel" data-type="module" data-presets="env,react,typescript" data-plugins="transform-modules-umd" data-filename="${f.file_path}">\n${content}\n</script>`;
      })
      .join("\n");

    const inlinedCss = cssFiles
      .map((f) => `/* ${f.file_path} */\n${f.content || ""}`)
      .join("\n");

    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(projectName)}</title>
<script src="https://cdn.tailwindcss.com"></script>
<script crossorigin src="https://unpkg.com/react@18/umd/react.development.js"></script>
<script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
<script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
<style>${inlinedCss}</style>
<style>body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;}</style>
</head>
<body>
<div id="root"></div>
<div id="__deploy_error" style="display:none;padding:20px;background:#fee;color:#900;font-family:monospace;white-space:pre-wrap;"></div>
<script>
window.addEventListener('error', function(e){
  var el = document.getElementById('__deploy_error');
  el.style.display='block';
  el.textContent = 'Error en runtime: ' + (e.error ? (e.error.stack || e.error.message) : e.message);
});
</script>
${moduleScripts}
<script type="text/babel" data-presets="env,react,typescript">
try {
  const App = (window.__modules && (window.__modules['src/App.tsx'] || window.__modules['src/App.jsx'])) || null;
  const RootComponent = App && (App.default || App.App || App);
  if (RootComponent) {
    const root = ReactDOM.createRoot(document.getElementById('root'));
    root.render(React.createElement(RootComponent));
  } else {
    document.getElementById('root').innerHTML = '<div style="padding:40px;font-family:sans-serif;"><h1>${escapeHtml(projectName)}</h1><p>No se encontró src/App.tsx. Pide al asistente IA que genere el componente raíz.</p></div>';
  }
} catch (err) {
  var el = document.getElementById('__deploy_error');
  el.style.display='block';
  el.textContent = 'Error al renderizar: ' + (err.stack || err.message);
}
</script>
</body>
</html>`;
  }

  // Case 3: fallback file listing
  const list = files
    .map(
      (f) =>
        `<li><strong>${escapeHtml(f.file_path)}</strong> <em>(${escapeHtml(
          f.file_type,
        )})</em></li>`,
    )
    .join("");
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${escapeHtml(
    projectName,
  )}</title><style>body{font-family:sans-serif;max-width:800px;margin:40px auto;padding:20px;}</style></head><body><h1>${escapeHtml(
    projectName,
  )}</h1><p>Este proyecto aún no tiene un punto de entrada visible. Archivos:</p><ul>${list}</ul></body></html>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { project_id, deployment_id } = await req.json();
    if (!project_id || !deployment_id) {
      return new Response(
        JSON.stringify({ error: "project_id y deployment_id requeridos" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey);

    // Load project
    const { data: project, error: pErr } = await admin
      .from("projects")
      .select("id, name, user_id")
      .eq("id", project_id)
      .single();
    if (pErr || !project) throw new Error("Proyecto no encontrado");

    // Load files
    const { data: files, error: fErr } = await admin
      .from("project_files")
      .select("file_path, content, file_type, is_binary")
      .eq("project_id", project_id);
    if (fErr) throw fErr;

    const html = buildStaticBundle(
      (files || []) as ProjectFile[],
      project.name,
    );

    // Upload to storage
    const path = `${project.user_id}/${project_id}/index.html`;
    const { error: upErr } = await admin.storage
      .from("deployments")
      .upload(path, new Blob([html], { type: "text/html" }), {
        contentType: "text/html",
        upsert: true,
      });
    if (upErr) throw upErr;

    const { data: pub } = admin.storage.from("deployments").getPublicUrl(path);
    const deployedUrl = pub.publicUrl;

    // Update deployment + project
    await admin
      .from("deployments")
      .update({
        status: "deployed",
        deployed_url: deployedUrl,
        completed_at: new Date().toISOString(),
      })
      .eq("id", deployment_id);

    await admin
      .from("projects")
      .update({ deployed_url: deployedUrl, status: "published" })
      .eq("id", project_id);

    return new Response(
      JSON.stringify({ success: true, deployed_url: deployedUrl }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    try {
      const { deployment_id } = await req.clone().json();
      if (deployment_id) {
        const admin = createClient(
          Deno.env.get("SUPABASE_URL")!,
          Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
        );
        await admin
          .from("deployments")
          .update({
            status: "failed",
            error_message: msg,
            completed_at: new Date().toISOString(),
          })
          .eq("id", deployment_id);
      }
    } catch (_) { /* ignore */ }
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});