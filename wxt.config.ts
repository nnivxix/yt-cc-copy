import { defineConfig } from "wxt";

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ["@wxt-dev/module-vue"],
  manifest: {
    name: "Nukilang",
    description:
      "Heard it? Keep it. Copy, translate, and save YouTube captions as notes per video. Formerly YouTube CC Copy.",
    version: "0.5.0",
    short_name: "Nukilang",
    homepage_url: "https://nukilang.hanasalabs.id",
    permissions: ["storage", "tabs"],
    browser_specific_settings: {
      gecko: {
        id: "nukilang@hanasa",
        data_collection_permissions: {
          required: ["none"],
          optional: [],
        },
      },
    },
  },
});
