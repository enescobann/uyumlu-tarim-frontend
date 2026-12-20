import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// Geliştirmede /v1 ve /saglik istekleri backend'e yönlendirilir (CORS derdi olmaz).
// Backend adresi: BACKEND_ADRESI (varsayılan http://127.0.0.1:8000).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const hedef = env.BACKEND_ADRESI || "http://127.0.0.1:8000";
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: { "/v1": hedef, "/saglik": hedef },
    },
    preview: { proxy: { "/v1": hedef, "/saglik": hedef } },
  };
});
