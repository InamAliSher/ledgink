// SPDX-License-Identifier: Apache-2.0
// @ts-expect-error node env at build time
const env = process.env;
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: { "import.meta.env.VITE_COMMIT": JSON.stringify(env.CF_PAGES_COMMIT_SHA ?? env.VITE_COMMIT ?? "") },
});
