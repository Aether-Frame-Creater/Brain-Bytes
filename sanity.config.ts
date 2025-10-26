// sanity.config.ts
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { apiVersion, dataset, projectId } from "./sanity/env";
import { schema } from "./sanity/schemaTypes"; // ✅ From schemaTypes folder
// import { structure } from './sanity/structure'; // ⚠️ Optional - only if you created it

export default defineConfig({
  name: "default",
  title: "Brain Bytes",

  basePath: "/studio",
  projectId,
  dataset,

  plugins: [
    structureTool(), // Or: structureTool({ structure }) if using custom structure
    visionTool({ defaultApiVersion: apiVersion }),
  ],

  schema: {
    types: schema.types, // ✅ Uses schema from schemaTypes/index.ts
  },
});
