import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// Web běží na GitHub Pages bez sestavení, proto se hotová aplikace ukládá do /app.
export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [react(), ...(mode === "ukazka" ? [viteSingleFile()] : []), {
    name: "csp", // Prohlížeč smí mluvit jen s naší databází. Měření Google se povolí až s VITE_GA_ID.
    transformIndexHtml: { order: "post" as const, handler: (html: string) => {
      if (mode !== "production") return html;
      const env = loadEnv(mode, process.cwd()), api = env.VITE_SUPABASE_URL, ga = env.VITE_GA_ID;
      const csp = `default-src 'none'; script-src 'self'${ga ? " https://www.googletagmanager.com" : ""}; style-src 'self'; font-src 'self'; img-src 'self' data:${ga ? " https://*.google-analytics.com" : ""}; connect-src ${api}${ga ? " https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com" : ""}; form-action 'none'; base-uri 'none'`;
      return html.replace('<meta name="viewport"', `<meta http-equiv="Content-Security-Policy" content="${csp}">\n<meta name="referrer" content="strict-origin-when-cross-origin">\n<meta name="viewport"`);
    } },
  }],
  build: mode === "ukazka"
    ? { outDir: "ukazka", emptyOutDir: true, assetsInlineLimit: 1e8 }
    : { outDir: "../app", emptyOutDir: true },
}));
