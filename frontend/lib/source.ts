import { defineDocs } from "fumadocs-mdx/macro";
import { loader } from "fumadocs-core/source";

const privacy = defineDocs({
  dir: "../app/privacy",
});

export const source = loader({
  baseUrl: "/privacy",
  source: privacy.toFumadocsSource(),
});
