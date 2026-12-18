import { UI } from "@Web/Context/UI";
import page1 from "./Pagina/1.json";
import page2 from "./Pagina/2.json";

interface BookPage {
  pageNumber: number;
  hoofdstuk?: number;
  title: string;
  body: string;
}

const PAGES: BookPage[] = [page1, page2];

function toRoman(num: number): string {
  const map: [number, string][] = [
    [1000, "M"],
    [900, "CM"],
    [500, "D"],
    [400, "CD"],
    [100, "C"],
    [90, "XC"],
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let n = Math.max(1, Math.floor(num));
  let out = "";
  for (const [val, sym] of map) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

export function Kitab() {
  return (
    <UI>
      <div className="w-full bg-white text-black p-6">
        <div className="max-w-2xl mx-auto">
          <header className="border-b border-black pb-4">
            <h1 className="text-2xl font-bold text-black">Al-Deen</h1>
            <p className="text-sm text-black">
              {PAGES.length} {PAGES.length === 1 ? "blad" : "bladen"}
            </p>
          </header>

          <br />

          <main lang="nl">
            {PAGES.map((page, index) => (
              <section key={page.pageNumber} className="space-y-6">
                <div className="space-y-2 text-center">
                  {typeof page.hoofdstuk === "number" && (
                    <p className="text-xs font-bold tracking-wider text-black">
                      HOOFDSTUK {toRoman(page.hoofdstuk)}
                    </p>
                  )}
                  <h2 className="text-xl font-bold text-black">{page.title}</h2>
                </div>

                <p
                  style={{ textAlignLast: "justify" }}
                  className="text-base leading-relaxed text-black text-justify hyphens-auto whitespace-pre-line"
                >
                  {page.body}
                </p>

                <footer className="border-t border-black pt-3 text-xs text-black flex justify-between">
                  <span>Al-Deen</span>
                  <span>{page.pageNumber}</span>
                </footer>

                {index < PAGES.length - 1 && (
                  <>
                    <br />
                    <br />
                  </>
                )}
              </section>
            ))}
          </main>
        </div>
      </div>
    </UI>
  );
}