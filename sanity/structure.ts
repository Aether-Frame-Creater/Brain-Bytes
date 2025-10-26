// sanity/structure.ts
import { StructureResolver } from "sanity/structure";

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Brain Bytes Content")
    .items([
      S.documentTypeListItem("questions").title("Questions"),
      // Add more document types here as you create them
    ]);
