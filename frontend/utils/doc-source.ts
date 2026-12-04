import { defineDocs } from "fumadocs-mdx/macro";
import { loader } from "fumadocs-core/source";

const privacyDocs = defineDocs({
  dir: "../docs",
  docs: {
    files: ["privacy-policy.md"],
  },
});

export const privacySource = loader({
  baseUrl: "/privacy",
  source: privacyDocs.toFumadocsSource(),
  slugs(file, next) {
    // Keep /privacy as the public route, although the source file has a
    // descriptive filename in the repository.
    if (file.path === "privacy-policy.md") return [];
    return next();
  },
});
