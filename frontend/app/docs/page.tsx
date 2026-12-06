import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { userGuideSource } from "@/utils/doc-source";

export const metadata: Metadata = {
  title: "Help | OSM Road Closures",
  description: "Help for viewing and reporting road closures and planning routes.",
};

export default function DocsPage() {
  const page = userGuideSource.getPage([]);
  if (!page) notFound();

  const Content = page.data.body;

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <nav aria-label="On this page" className="mb-10 rounded-lg border border-gray-200 p-4">
        <h2 className="mb-3 font-semibold text-gray-900">On this page</h2>
        <ul className="space-y-2 text-sm">
          {page.data.toc
            .filter((item) => item.depth === 2 || item.depth === 3)
            .map((item) => (
              <li key={item.url} className={item.depth === 3 ? "ml-4" : ""}>
                <a className="text-blue-700 underline" href={item.url}>
                  {item.title}
                </a>
              </li>
            ))}
        </ul>
      </nav>

      <article className="privacy-content text-gray-700">
        <Content />
      </article>
    </main>
  );
}
