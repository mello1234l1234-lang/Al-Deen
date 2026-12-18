import React, {
  createContext,
  useContext,
  useEffect,
  useReducer,
  type ReactNode,
} from "react";
import { Read_Surface_Tokens } from "./Surface_Tokens";

// De cover waar de inhoud direct op staat. In Settings is dat de tweede cover
// (het inhoudsvlak), niet de cover van de hele pagina. Buiten Settings is er
// geen eigen vlak: dan geldt de cover van de pagina.
//
// Een Container levert ook zo'n vlak (Is_Container). Dat vlak telt altijd,
// ook als page transitions uit staan.
export interface Cover_Surface {
  Is_Dark: boolean;
  Text_Color?: string;
  Is_Container?: boolean;
}

const Cover_Surface_Context = createContext<Cover_Surface | null>(null);

// Zet het vlak in de context EN geeft alles daarbinnen de tekst- en
// iconkleuren van dat vlak: een donker vlak krijgt de tokens van het Dark-thema
// (lichte tekst), een licht vlak die van het Light-thema (donkere tekst).
//
// De wrapper heeft display: contents, dus de layout verandert niet.
// Een lege waarde (null of undefined) mag, net als bij de gewone Context-provider:
// dan is er geen eigen vlak en blijft alles zoals het was.
export const Cover_Surface_Provider: React.FC<{
  value: Cover_Surface | null | undefined;
  children?: ReactNode;
}> = ({ value, children }) => {
  // Opnieuw tekenen als het thema of een toegankelijkheidsklasse op <html>
  // verandert, zodat de tokens nooit verouderd zijn.
  const [, Refresh] = useReducer((Count: number) => Count + 1, 0);

  useEffect(() => {
    if (typeof MutationObserver === "undefined") return;

    const Observer = new MutationObserver(() => Refresh());
    Observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => Observer.disconnect();
  }, []);

  if (!value) {
    return (
      <Cover_Surface_Context.Provider value={null}>
        {children}
      </Cover_Surface_Context.Provider>
    );
  }

  const Mode = value.Is_Dark ? "Dark" : "Light";

  return (
    <Cover_Surface_Context.Provider value={value}>
      <div
        style={{
          display: "contents",
          colorScheme: value.Is_Dark ? "dark" : "light",
          color: value.Text_Color ?? "var(--foreground, var(--color-foreground))",
          ...Read_Surface_Tokens(Mode),
        }}
      >
        {children}
      </div>
    </Cover_Surface_Context.Provider>
  );
};

export const Use_Cover_Surface = () => useContext(Cover_Surface_Context);