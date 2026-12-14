import { useState } from "react";
import { UI } from "@Web/Context/UI";
import page1 from "./Pagina/1.json";

interface BookPage {
  pageNumber: number;
  title: string;
  body: string;
}

// Voeg straks hier eenvoudig nieuwe pagina's toe, bijvoorbeeld:
// import page2 from "./Pagina/2.json";
const PAGES: BookPage[] = [page1];

export function Kitab() {
  const [pageIndex, setPageIndex] = useState(0);
  const currentPage = PAGES[pageIndex] ?? PAGES[0];

  return (
    <UI>
      <div className="w-full bg-white text-black p-6">
        <div className="max-w-2xl mx-auto space-y-6">
          <header className="border-b border-black pb-4 flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-black">Al-Deen</h1>
              <p className="text-sm text-black">
                Blad {currentPage.pageNumber} van {PAGES.length}
              </p>
            </div>

            {PAGES.length > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPageIndex((i) => Math.max(0, i - 1))}
                  disabled={pageIndex === 0}
                  className="border border-black bg-white text-black px-3 py-1.5 text-sm disabled:opacity-30"
                >
                  Vorige
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPageIndex((i) => Math.min(PAGES.length - 1, i + 1))
                  }
                  disabled={pageIndex === PAGES.length - 1}
                  className="border border-black bg-white text-black px-3 py-1.5 text-sm disabled:opacity-30"
                >
                  Volgende
                </button>
              </div>
            )}
          </header>

          <article
            lang="nl"
            className="border border-black bg-white text-black p-8 min-h-[750px] flex flex-col justify-between"
          >
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-black text-center">
                {currentPage.title}
              </h2>
              <p
                style={{ textAlignLast: "justify" }}
                className="text-base leading-relaxed text-black text-justify hyphens-auto whitespace-pre-line"
              >
                {currentPage.body}
              </p>
            </div>

            <footer className="border-t border-black pt-4 text-xs text-black flex justify-between">
              <span>Al-Deen</span>
              <span>{currentPage.pageNumber}</span>
            </footer>
          </article>
        </div>
      </div>
    </UI>
  );
}