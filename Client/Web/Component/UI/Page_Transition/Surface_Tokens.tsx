import type { CSSProperties } from "react";
import type { Theme_Mode } from "../Button/Types";

// Namen van de kleurtokens (shadcn). Van elk token worden twee variabelen
// gelezen: --naam (Tailwind v3 en v4) en --color-naam (Tailwind v4 met @theme).
const Token_Names = [
  "background",
  "foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "primary",
  "primary-foreground",
  "secondary",
  "secondary-foreground",
  "muted",
  "muted-foreground",
  "accent",
  "accent-foreground",
  "destructive",
  "destructive-foreground",
  "border",
  "input",
  "ring",
];

const Cache = new Map<string, CSSProperties>();

// Geeft de kleurtokens van het gevraagde thema terug als inline CSS-variabelen.
//
// Zet je deze op een element, dan gebruiken alle onderdelen daarbinnen
// (text-foreground, text-muted-foreground, iconen, randen enzovoort) de kleuren
// van dat thema, ongeacht het thema van de pagina of van een ouder-vlak.
// Inline variabelen op het element zelf winnen altijd van wat er van boven
// wordt geërfd, en er hoeft niets in de CSS te veranderen.
//
// De waarden worden gelezen door tijdelijk .dark of .light op <html> te zetten.
// Dat gebeurt synchroon en wordt direct teruggezet, dus er is geen paint
// tussendoor. Het resultaat wordt per thema onthouden.
export const Read_Surface_Tokens = (Mode: Theme_Mode): CSSProperties => {
  if (typeof document === "undefined") return {};

  const Root = document.documentElement;
  const Other_Classes = Root.className
    .replace(/\b(dark|light)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const Key = `${Mode}|${Other_Classes}`;

  const Cached = Cache.get(Key);
  if (Cached) return Cached;

  const Had_Dark = Root.classList.contains("dark");
  const Had_Light = Root.classList.contains("light");

  Root.classList.toggle("dark", Mode === "Dark");
  Root.classList.toggle("light", Mode === "Light");

  const Style: Record<string, string> = {};

  try {
    const Computed = getComputedStyle(Root);

    for (const Name of Token_Names) {
      for (const Variable of [`--${Name}`, `--color-${Name}`]) {
        const Value = Computed.getPropertyValue(Variable).trim();

        if (Value) Style[Variable] = Value;
      }
    }
  } finally {
    Root.classList.toggle("dark", Had_Dark);
    Root.classList.toggle("light", Had_Light);
  }

  const Result = Style as CSSProperties;
  Cache.set(Key, Result);

  return Result;
};