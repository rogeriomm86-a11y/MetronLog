import react from "@vitejs/plugin-react";
import { defineConfig, PluginOption } from "vite";
import { enterDevPlugin, enterProdPlugin } from 'vite-plugin-enter-dev';
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({
  mode
}) => {
  const plugins = [...enterProdPlugin()];
  if (mode === 'development') {
    plugins.push(...[...enterDevPlugin({
      react: false
    }), ...react()]);
  }
  return {
    server: {
      host: "::",
      port: 8080,
      // Em Docker no Windows os eventos de arquivo não chegam ao container
      watch: process.env.VITE_USE_POLLING ? { usePolling: true, interval: 300 } : undefined,
      // WhatsApp (WAHA): o navegador chama /waha-api/* e o servidor do Vite repassa ao
      // WAHA com a chave. A chave nunca vai para o bundle do navegador.
      // Assistente de chat: /assistant-api/* -> server/assistant (a chave da IA fica lá).
      proxy: {
        ...(process.env.WAHA_URL
          ? {
              "/waha-api": {
                target: process.env.WAHA_URL,
                changeOrigin: true,
                rewrite: (p: string) => p.replace(/^\/waha-api/, ""),
                headers: { "X-Api-Key": process.env.WAHA_API_KEY ?? "" }
              }
            }
          : {}),
        ...(process.env.ASSISTANT_URL
          ? {
              "/assistant-api": {
                target: process.env.ASSISTANT_URL,
                changeOrigin: true,
                rewrite: (p: string) => p.replace(/^\/assistant-api/, "")
              }
            }
          : {})
      }
    },
    plugins: plugins.filter(Boolean) as PluginOption[],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src")
      }
    },
    base: '/',
    build: {
      outDir: 'dist'
    }
  };
});
