import { defineDocs } from "fumadocs-mdx/macro";
import { loader } from "fumadocs-core/source";

const userGuideDocs = defineDocs({
  dir: "../docs",
  docs: {
    files: ["user-guide.md"],
  },
});

const dataLicenceDocs = defineDocs({
  dir: "../docs",
  docs: {
    files: ["data-licence.md"],
  },
});

const privacyDocs = defineDocs({
  dir: "../docs",
  docs: {
    files: ["privacy-policy.md"],
  },
});

const termsOfUseDocs = defineDocs({
  dir: "../docs",
  docs: {
    files: ["terms-of-use.md"],
  },
});

export const userGuideSource = loader({
  baseUrl: "/docs",
  source: userGuideDocs.toFumadocsSource(),
  slugs(file, next) {
    if (file.path === "user-guide.md") return [];
    return next();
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

export const dataLicenceSource = loader({
  baseUrl: "/data-licence",
  source: dataLicenceDocs.toFumadocsSource(),
  slugs(file, next) {
    if (file.path === "data-licence.md") return [];
    return next();
  },
});

export const termsOfUseSource = loader({
  baseUrl: "/terms-of-use",
  source: termsOfUseDocs.toFumadocsSource(),
  slugs(file, next) {
    if (file.path === "terms-of-use.md") return [];
    return next();
  },
});
