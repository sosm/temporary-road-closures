import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { termsOfUseSource } from "@/utils/doc-source";
import BackToApplication from "@/components/Layout/BackToApplication";

export const metadata: Metadata = {
  title: "Terms of Use | OSM Road Closures",
  description: "Terms for using the Temporary Road Closures service.",
};

export default function TermsOfUsePage() {
  const page = termsOfUseSource.getPage([]);
  if (!page) notFound();

  const Content = page.data.body;
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <article className="privacy-content text-gray-700">
        <Content />
        <p className="mt-6">
          <BackToApplication />
        </p>
      </article>
    </main>
  );
}
