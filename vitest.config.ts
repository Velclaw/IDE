import vue from "@vitejs/plugin-vue"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [vue()],
  oxc: {
    // The app tsconfig references Nuxt-generated files that are unavailable
    // without a database-backed `nuxt prepare`; unit tests do not need them.
    // @ts-expect-error Vite omits Oxc's supported tsconfig pass-through option.
    tsconfig: false,
  },
  test: {
    environment: "happy-dom",
    clearMocks: true,
    restoreMocks: true,
  },
})
