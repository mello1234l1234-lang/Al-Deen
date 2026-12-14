import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";

import {
  Button_Configuration_Map,
  Theme_Mode,
  Button_Variant,
  Button_State,
} from "@Web/Component/UI/Button/Types";

import {
  Default_Button_Configuration,
} from "@Web/Component/UI/Button/Preset/Default";

import type {
  Container_Configuration_Map,
} from "@Web/Component/UI/Container/Types";

import {
  Default_Container_Configuration,
} from "@Web/Component/UI/Container/Preset/Default";

import {
  Page_Transition_Type_List,
  type Page_Transition_Type,
  type Page_Transition_Configuration_Map,
} from "@Web/Component/UI/Page_Transition/Types";

import {
  Default_Page_Transition_Configuration,
  Default_Page_Transition_Type,
} from "@Web/Component/UI/Page_Transition/Preset/Default";

import { Layout } from "@Web/Component/UI/Layout/Index";

/* ---------------------------------------------------------- */
/* Theme                                                      */
/* ---------------------------------------------------------- */

// De keuze van de gebruiker. "auto" volgt de instelling van het apparaat.
export type Theme_Preference = "light" | "dark" | "auto";

const THEME_STORAGE_KEY = "ui_theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

const Get_System_Theme = (): Theme_Mode =>
  typeof window !== "undefined" &&
  window.matchMedia?.(DARK_QUERY).matches
    ? "Dark"
    : "Light";

const Load_Theme_Preference = (): Theme_Preference => {
  try {
    const Saved = localStorage.getItem(THEME_STORAGE_KEY);

    if (Saved === "light" || Saved === "dark" || Saved === "auto") {
      return Saved;
    }
  } catch {
    // localStorage niet beschikbaar: val terug op auto.
  }

  return "auto";
};

/* ---------------------------------------------------------- */
/* General + Accessibility                                    */
/* ---------------------------------------------------------- */

export type Text_Size = "sm" | "md" | "lg";

export const UI_Text_Scale_Min = 0.85;
export const UI_Text_Scale_Max = 1.5;

interface General_Settings {
  // General
  textSize: Text_Size;
  High_Contrast: boolean;

  // Accessibility
  Reduce_Motion: boolean;
  Underline_Links: boolean;
  Screen_Reader_Hints: boolean;
  UI_Text_Scale: number; // 0.85 - 1.5
}

const Default_General_Settings: General_Settings = {
  textSize: "md",
  High_Contrast: false,
  Reduce_Motion: false,
  Underline_Links: false,
  Screen_Reader_Hints: false,
  UI_Text_Scale: 1,
};

const GENERAL_STORAGE_KEY = "ui_general_v1";

// Sleutels van de oude plekken (App.tsx), alleen gelezen voor migratie.
const LEGACY_APP_STATE_KEY = "appState";
const LEGACY_QURAN_SETTINGS_KEY = "app-Settings";

const Clamp_Scale = (Value: number) =>
  Math.max(
    UI_Text_Scale_Min,
    Math.min(UI_Text_Scale_Max, Math.round(Value * 100) / 100)
  );

const Read_Json = (Key: string): Record<string, any> | null => {
  try {
    const Raw = localStorage.getItem(Key);
    if (!Raw) return null;

    const Parsed = JSON.parse(Raw);

    return typeof Parsed === "object" && Parsed !== null ? Parsed : null;
  } catch {
    return null;
  }
};

// Neemt alleen waarden over die van het juiste type zijn.
const Sanitize_General = (Source: Record<string, any>): General_Settings => {
  const Pick_Boolean = (Key: keyof General_Settings) =>
    typeof Source[Key] === "boolean"
      ? (Source[Key] as boolean)
      : (Default_General_Settings[Key] as boolean);

  return {
    textSize:
      Source.textSize === "sm" ||
      Source.textSize === "md" ||
      Source.textSize === "lg"
        ? Source.textSize
        : Default_General_Settings.textSize,
    High_Contrast: Pick_Boolean("High_Contrast"),
    Reduce_Motion: Pick_Boolean("Reduce_Motion"),
    Underline_Links: Pick_Boolean("Underline_Links"),
    Screen_Reader_Hints: Pick_Boolean("Screen_Reader_Hints"),
    UI_Text_Scale:
      typeof Source.UI_Text_Scale === "number" &&
      Number.isFinite(Source.UI_Text_Scale)
        ? Clamp_Scale(Source.UI_Text_Scale)
        : Default_General_Settings.UI_Text_Scale,
  };
};

const Load_General_Settings = (): General_Settings => {
  const Saved = Read_Json(GENERAL_STORAGE_KEY);

  if (Saved) return Sanitize_General(Saved);

  // Eenmalige migratie vanuit App.tsx (oude opslag).
  const Legacy_App = Read_Json(LEGACY_APP_STATE_KEY) ?? {};
  const Legacy_Quran = Read_Json(LEGACY_QURAN_SETTINGS_KEY) ?? {};

  return Sanitize_General({
    textSize: Legacy_App.textSize,
    High_Contrast:
      typeof Legacy_App.High_Contrast === "boolean"
        ? Legacy_App.High_Contrast
        : Legacy_Quran.High_Contrast,
    Reduce_Motion: Legacy_Quran.Reduce_Motion,
    Underline_Links: Legacy_Quran.Underline_Links,
    Screen_Reader_Hints: Legacy_Quran.Screen_Reader_Hints,
    UI_Text_Scale: Legacy_Quran.UI_Text_Scale,
  });
};

/* ---------------------------------------------------------- */
/* LocalStorage                                               */
/* ---------------------------------------------------------- */

// Verhoog dit getal zodra de presets of de vorm van de configuratie
// veranderen. Oude opgeslagen waarden worden dan genegeerd, zodat de
// presets weer de bron van waarheid zijn.
const STORAGE_VERSION = 5;

const BUTTON_STORAGE_KEY = `ui_button_customization_v${STORAGE_VERSION}`;
const CONTAINER_STORAGE_KEY = `ui_container_customization_v${STORAGE_VERSION}`;

// Sleutels van vorige versies: worden bij het laden opgeruimd.
const LEGACY_STORAGE_KEYS = [
  "ui_button_customization",
  "ui_container_customization",
  "ui_button_customization_v2",
  "ui_container_customization_v2",
];

/* ---------------------------------------------------------- */
/* Deep merge                                                 */
/* ---------------------------------------------------------- */

const Is_Plain_Object = (
  Value: unknown
): Value is Record<string, unknown> =>
  typeof Value === "object" && Value !== null && !Array.isArray(Value);

// Optionele velden die niet in Default_Button_Configuration staan maar
// wel in andere presets (Glassmorphism). Zonder deze lijst worden ze bij
// het laden uit localStorage weggegooid.
const OPTIONAL_KEYS = [
  "Has_Shadow",
  "Shadow",
  "Transparency",
  "Cursor",
  "Transform",
  "Glass_Inner_Shadow",
  "Glass_Backdrop_Filter",
];

// Vult de opgeslagen waarden aan met de preset: ontbrekende of verkeerd
// getypeerde velden komen uit de preset, onbekende sleutels vallen weg
// (behalve de sleutels in OPTIONAL_KEYS).
export function Deep_Merge<T>(Base: T, Override: unknown): T {
  if (Is_Plain_Object(Base)) {
    if (!Is_Plain_Object(Override)) {
      return Base;
    }

    const Result: Record<string, unknown> = { ...Base };

    for (const Key of Object.keys(Base)) {
      Result[Key] = Deep_Merge(
        (Base as Record<string, unknown>)[Key],
        Override[Key]
      );
    }

    for (const Key of OPTIONAL_KEYS) {
      const Value = Override[Key];

      if (
        typeof Value === "string" ||
        typeof Value === "number" ||
        typeof Value === "boolean"
      ) {
        Result[Key] = Value;
      }
    }

    return Result as T;
  }

  return Override !== undefined && typeof Override === typeof Base
    ? (Override as T)
    : Base;
}

// Geeft null terug als er niets is opgeslagen of als de JSON kapot is.
const Load_Saved = <T,>(Key: string, Base: T): T | null => {
  try {
    const Saved = localStorage.getItem(Key);

    if (!Saved) return null;

    return Deep_Merge(Base, JSON.parse(Saved));
  } catch (Fout) {
    console.error(`Fout bij het laden van "${Key}":`, Fout);
    return null;
  }
};

/* ---------------------------------------------------------- */
/* Page transition                                            */
/* ---------------------------------------------------------- */

interface Page_Transition_State {
  Enabled: boolean;
  Type: Page_Transition_Type;
  Configuration: Page_Transition_Configuration_Map;
}

const PAGE_TRANSITION_STORAGE_KEY = "ui_page_transition_v1";

const Load_Page_Transition = (): Page_Transition_State => {
  const Defaults: Page_Transition_State = {
    Enabled: true,
    Type: Default_Page_Transition_Type,
    Configuration: Default_Page_Transition_Configuration,
  };

  const Saved = Read_Json(PAGE_TRANSITION_STORAGE_KEY);

  if (!Saved) return Defaults;

  return {
    Enabled: typeof Saved.Enabled === "boolean" ? Saved.Enabled : true,
    Type: Page_Transition_Type_List.includes(Saved.Type)
      ? Saved.Type
      : Default_Page_Transition_Type,
    Configuration: Deep_Merge(
      Default_Page_Transition_Configuration,
      Saved.Configuration
    ),
  };
};

/* ---------------------------------------------------------- */
/* Context Type                                               */
/* ---------------------------------------------------------- */

export interface UI_Context_Type {
  // Keuze van de gebruiker: "light" | "dark" | "auto"
  theme: Theme_Preference;

  // Het effectieve thema ("Light" | "Dark"), ook wanneer theme "auto" is.
  // Gebruik dit om de juiste Button/Container-configuratie te kiezen.
  Resolved_Theme: Theme_Mode;

  Set_Theme: (New_Theme: Theme_Preference) => void;

  // General
  textSize: Text_Size;
  Set_Text_Size: (Value: Text_Size) => void;
  High_Contrast: boolean;
  Set_High_Contrast: (Value: boolean) => void;

  // Accessibility
  Reduce_Motion: boolean;
  Set_Reduce_Motion: (Value: boolean) => void;
  Underline_Links: boolean;
  Set_Underline_Links: (Value: boolean) => void;
  Screen_Reader_Hints: boolean;
  Set_Screen_Reader_Hints: (Value: boolean) => void;
  UI_Text_Scale: number; // 0.85 - 1.5
  Set_UI_Text_Scale: (Value: number) => void;

  // Page transition
  Page_Transition_Enabled: boolean;
  Set_Page_Transition_Enabled: (Value: boolean) => void;
  Page_Transition_Type: Page_Transition_Type;
  Set_Page_Transition_Type: (Value: Page_Transition_Type) => void;
  Page_Transition_Customization: Page_Transition_Configuration_Map;
  Update_Page_Transition_Property: <
    T extends Page_Transition_Type,
    K extends keyof Page_Transition_Configuration_Map[Theme_Mode][T]
  >(
    Theme: Theme_Mode,
    Type: T,
    Key: K,
    Value: Page_Transition_Configuration_Map[Theme_Mode][T][K]
  ) => void;
  // Kopieert alle instellingen van het opgegeven thema naar het andere thema.
  Copy_Page_Transition_Theme: (From: Theme_Mode) => void;
  Reset_Page_Transition: () => void;

  Button_Customization: Button_Configuration_Map;

  Container_Customization: Container_Configuration_Map;

  Update_Button_Single_Property: <
    S extends Button_State,
    K extends keyof Button_Configuration_Map[Theme_Mode][Button_Variant][S]
  >(
    Theme: Theme_Mode,
    Variant: Button_Variant,
    State: S,
    Key: K,
    Value: Button_Configuration_Map[Theme_Mode][Button_Variant][S][K]
  ) => void;

  Set_Button_Full_Configuration: (
    New_Config: Button_Configuration_Map
  ) => void;

  Set_Container_Full_Configuration: (
    New_Config: Container_Configuration_Map
  ) => void;

  Reset_To_Defaults: () => void;
}

/* ---------------------------------------------------------- */
/* Context                                                    */
/* ---------------------------------------------------------- */

const UI_Context = createContext<UI_Context_Type | undefined>(
  undefined
);

/* ---------------------------------------------------------- */
/* Provider (state + context, GEEN Layout)                    */
/* Eén keer in App.tsx boven de Routes zetten.                */
/* ---------------------------------------------------------- */

export const UI_Provider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [Button_Customization, Set_Button_Customization] =
    useState<Button_Configuration_Map>(
      Default_Button_Configuration
    );

  const [Container_Customization, Set_Container_Customization] =
    useState<Container_Configuration_Map>(
      Default_Container_Configuration
    );

  /* -------------------------------------------------------- */
  /* Theme state                                              */
  /* -------------------------------------------------------- */

  const [theme, Set_Theme_State] =
    useState<Theme_Preference>(Load_Theme_Preference);

  const [System_Theme, Set_System_Theme] =
    useState<Theme_Mode>(Get_System_Theme);

  // Volg de themavoorkeur van het apparaat.
  useEffect(() => {
    const Media = window.matchMedia(DARK_QUERY);

    const On_Change = (Event: MediaQueryListEvent) => {
      Set_System_Theme(Event.matches ? "Dark" : "Light");
    };

    Set_System_Theme(Media.matches ? "Dark" : "Light");

    Media.addEventListener("change", On_Change);

    return () => Media.removeEventListener("change", On_Change);
  }, []);

  const Resolved_Theme: Theme_Mode = useMemo(() => {
    if (theme === "auto") return System_Theme;

    return theme === "dark" ? "Dark" : "Light";
  }, [theme, System_Theme]);

  // Zet de .dark en .light class en color-scheme op <html>, zodat ook de
  // Tailwind/shadcn tokens (text-foreground, bg-background, ...) meegaan.
  useEffect(() => {
    const Root = document.documentElement;
    const Is_Dark = Resolved_Theme === "Dark";

    Root.classList.toggle("dark", Is_Dark);
    Root.classList.toggle("light", !Is_Dark);
    Root.style.colorScheme = Is_Dark ? "dark" : "light";
  }, [Resolved_Theme]);

  const Set_Theme = useCallback((New_Theme: Theme_Preference) => {
    Set_Theme_State(New_Theme);

    try {
      localStorage.setItem(THEME_STORAGE_KEY, New_Theme);
    } catch (Fout) {
      console.error("Fout bij opslaan thema:", Fout);
    }
  }, []);

  /* -------------------------------------------------------- */
  /* General + Accessibility state                            */
  /* -------------------------------------------------------- */

  // De initializer draait tijdens het renderen, dus voordat App_Provider
  // zijn effecten uitvoert en de oude opslag herschrijft.
  const [General, Set_General] =
    useState<General_Settings>(Load_General_Settings);

  const Set_Text_Size = useCallback((Value: Text_Size) => {
    Set_General((Prev) => ({ ...Prev, textSize: Value }));
  }, []);

  const Set_High_Contrast = useCallback((Value: boolean) => {
    Set_General((Prev) => ({ ...Prev, High_Contrast: Value }));
  }, []);

  const Set_Reduce_Motion = useCallback((Value: boolean) => {
    Set_General((Prev) => ({ ...Prev, Reduce_Motion: Value }));
  }, []);

  const Set_Underline_Links = useCallback((Value: boolean) => {
    Set_General((Prev) => ({ ...Prev, Underline_Links: Value }));
  }, []);

  const Set_Screen_Reader_Hints = useCallback((Value: boolean) => {
    Set_General((Prev) => ({ ...Prev, Screen_Reader_Hints: Value }));
  }, []);

  const Set_UI_Text_Scale = useCallback((Value: number) => {
    Set_General((Prev) => ({ ...Prev, UI_Text_Scale: Clamp_Scale(Value) }));
  }, []);

  // Opslaan
  useEffect(() => {
    try {
      localStorage.setItem(GENERAL_STORAGE_KEY, JSON.stringify(General));
    } catch (Fout) {
      console.error("Fout bij opslaan algemene instellingen:", Fout);
    }
  }, [General]);

  // Toepassen op <html>
  useEffect(() => {
    const Root = document.documentElement;

    // General
    Root.classList.toggle("hc", General.High_Contrast);
    Root.classList.toggle("high-contrast", General.High_Contrast);
    Root.classList.remove("text-sm", "text-md", "text-lg");
    Root.classList.add(`text-${General.textSize}`);

    // Accessibility
    Root.classList.toggle("reduce-motion", General.Reduce_Motion);
    Root.classList.toggle("underline-links", General.Underline_Links);
    Root.classList.toggle("sr-hints", General.Screen_Reader_Hints);
    Root.style.setProperty("--ui-text-scale", String(General.UI_Text_Scale));
  }, [General]);

  /* -------------------------------------------------------- */
  /* Page transition state                                    */
  /* -------------------------------------------------------- */

  const [Page_Transition, Set_Page_Transition] =
    useState<Page_Transition_State>(Load_Page_Transition);

  useEffect(() => {
    try {
      localStorage.setItem(
        PAGE_TRANSITION_STORAGE_KEY,
        JSON.stringify(Page_Transition)
      );
    } catch (Fout) {
      console.error("Fout bij opslaan Page Transition instellingen:", Fout);
    }
  }, [Page_Transition]);

  const Set_Page_Transition_Enabled = useCallback((Value: boolean) => {
    Set_Page_Transition((Prev) => ({ ...Prev, Enabled: Value }));
  }, []);

  const Set_Page_Transition_Type = useCallback(
    (Value: Page_Transition_Type) => {
      Set_Page_Transition((Prev) => ({ ...Prev, Type: Value }));
    },
    []
  );

  const Update_Page_Transition_Property = useCallback(
    <
      T extends Page_Transition_Type,
      K extends keyof Page_Transition_Configuration_Map[Theme_Mode][T]
    >(
      Theme: Theme_Mode,
      Type: T,
      Key: K,
      Value: Page_Transition_Configuration_Map[Theme_Mode][T][K]
    ) => {
      Set_Page_Transition((Prev) => ({
        ...Prev,
        Configuration: {
          ...Prev.Configuration,
          [Theme]: {
            ...Prev.Configuration[Theme],
            [Type]: {
              ...Prev.Configuration[Theme][Type],
              [Key]: Value,
            },
          },
        },
      }));
    },
    []
  );

  const Copy_Page_Transition_Theme = useCallback((From: Theme_Mode) => {
    const To: Theme_Mode = From === "Light" ? "Dark" : "Light";

    Set_Page_Transition((Prev) => ({
      ...Prev,
      Configuration: {
        ...Prev.Configuration,
        [To]: JSON.parse(JSON.stringify(Prev.Configuration[From])),
      },
    }));
  }, []);

  // Reset alleen de configuratie, niet of de transitie aan staat of het type.
  const Reset_Page_Transition = useCallback(() => {
    Set_Page_Transition((Prev) => ({
      ...Prev,
      Configuration: JSON.parse(
        JSON.stringify(Default_Page_Transition_Configuration)
      ),
    }));
  }, []);

  /* -------------------------------------------------------- */
  /* Load LocalStorage                                        */
  /* -------------------------------------------------------- */

  useEffect(() => {
    try {
      // Oude, niet meer geldige configuraties opruimen.
      LEGACY_STORAGE_KEYS.forEach((Key) =>
        localStorage.removeItem(Key)
      );
    } catch (Fout) {
      console.error("Fout bij opruimen van oude UI instellingen:", Fout);
    }

    const Saved_Button_Config = Load_Saved(
      BUTTON_STORAGE_KEY,
      Default_Button_Configuration
    );

    if (Saved_Button_Config) {
      Set_Button_Customization(Saved_Button_Config);
    }

    const Saved_Container_Config = Load_Saved(
      CONTAINER_STORAGE_KEY,
      Default_Container_Configuration
    );

    if (Saved_Container_Config) {
      Set_Container_Customization(Saved_Container_Config);
    }
  }, []);

  /* -------------------------------------------------------- */
  /* Update Button Property                                   */
  /* -------------------------------------------------------- */

  const Update_Button_Single_Property = useCallback(
    <
      S extends Button_State,
      K extends keyof Button_Configuration_Map[Theme_Mode][Button_Variant][S]
    >(
      Theme: Theme_Mode,
      Variant: Button_Variant,
      State: S,
      Key: K,
      Value: Button_Configuration_Map[Theme_Mode][Button_Variant][S][K]
    ) => {
      Set_Button_Customization((Prev) => {
        const Updated: Button_Configuration_Map = {
          ...Prev,
          [Theme]: {
            ...Prev[Theme],
            [Variant]: {
              ...Prev[Theme]?.[Variant],
              [State]: {
                ...Prev[Theme]?.[Variant]?.[State],
                [Key]: Value,
              },
            },
          },
        };

        try {
          localStorage.setItem(
            BUTTON_STORAGE_KEY,
            JSON.stringify(Updated)
          );
        } catch (Fout) {
          console.error("Fout bij opslaan Button instellingen:", Fout);
        }

        return Updated;
      });
    },
    []
  );

  /* -------------------------------------------------------- */
  /* Set Full Button Configuration                            */
  /* -------------------------------------------------------- */

  const Set_Button_Full_Configuration = useCallback(
    (New_Config: Button_Configuration_Map) => {
      Set_Button_Customization(New_Config);

      try {
        localStorage.setItem(
          BUTTON_STORAGE_KEY,
          JSON.stringify(New_Config)
        );
      } catch (Fout) {
        console.error("Fout bij opslaan Button configuratie:", Fout);
      }
    },
    []
  );

  /* -------------------------------------------------------- */
  /* Set Full Container Configuration                         */
  /* -------------------------------------------------------- */

  const Set_Container_Full_Configuration = useCallback(
    (New_Config: Container_Configuration_Map) => {
      Set_Container_Customization(New_Config);

      try {
        localStorage.setItem(
          CONTAINER_STORAGE_KEY,
          JSON.stringify(New_Config)
        );
      } catch (Fout) {
        console.error("Fout bij opslaan Container configuratie:", Fout);
      }
    },
    []
  );

  /* -------------------------------------------------------- */
  /* Reset Defaults                                           */
  /* -------------------------------------------------------- */

  // Reset alleen de Button/Container-configuratie, niet het gekozen thema,
  // niet de General/Accessibility-instellingen en niet de Page Transition.
  const Reset_To_Defaults = useCallback(() => {
    Set_Button_Customization(
      JSON.parse(
        JSON.stringify(Default_Button_Configuration)
      )
    );

    Set_Container_Customization(
      JSON.parse(
        JSON.stringify(Default_Container_Configuration)
      )
    );

    try {
      localStorage.removeItem(BUTTON_STORAGE_KEY);
      localStorage.removeItem(CONTAINER_STORAGE_KEY);
    } catch (Fout) {
      console.error("Fout bij resetten van UI instellingen:", Fout);
    }
  }, []);

  /* -------------------------------------------------------- */
  /* Context Value                                            */
  /* -------------------------------------------------------- */

  const contextValue = useMemo(
    () => ({
      theme,
      Resolved_Theme,
      Set_Theme,

      textSize: General.textSize,
      Set_Text_Size,
      High_Contrast: General.High_Contrast,
      Set_High_Contrast,

      Reduce_Motion: General.Reduce_Motion,
      Set_Reduce_Motion,
      Underline_Links: General.Underline_Links,
      Set_Underline_Links,
      Screen_Reader_Hints: General.Screen_Reader_Hints,
      Set_Screen_Reader_Hints,
      UI_Text_Scale: General.UI_Text_Scale,
      Set_UI_Text_Scale,

      Page_Transition_Enabled: Page_Transition.Enabled,
      Set_Page_Transition_Enabled,
      Page_Transition_Type: Page_Transition.Type,
      Set_Page_Transition_Type,
      Page_Transition_Customization: Page_Transition.Configuration,
      Update_Page_Transition_Property,
      Copy_Page_Transition_Theme,
      Reset_Page_Transition,

      Button_Customization,
      Container_Customization,

      Update_Button_Single_Property,

      Set_Button_Full_Configuration,
      Set_Container_Full_Configuration,

      Reset_To_Defaults,
    }),
    [
      theme,
      Resolved_Theme,
      Set_Theme,
      General,
      Set_Text_Size,
      Set_High_Contrast,
      Set_Reduce_Motion,
      Set_Underline_Links,
      Set_Screen_Reader_Hints,
      Set_UI_Text_Scale,
      Page_Transition,
      Set_Page_Transition_Enabled,
      Set_Page_Transition_Type,
      Update_Page_Transition_Property,
      Copy_Page_Transition_Theme,
      Reset_Page_Transition,
      Button_Customization,
      Container_Customization,
      Update_Button_Single_Property,
      Set_Button_Full_Configuration,
      Set_Container_Full_Configuration,
      Reset_To_Defaults,
    ]
  );

  return (
    <UI_Context.Provider value={contextValue}>
      {children}
    </UI_Context.Provider>
  );
};

/* ---------------------------------------------------------- */
/* UI: de pagina-wrapper die <Layout> rendert                 */
/* Gebruik zoals altijd: <UI>...pagina...</UI>                */
/* ---------------------------------------------------------- */

interface UI_Properties {
  children: React.ReactNode;
  Hide_Footer?: boolean;
}

export const UI: React.FC<UI_Properties> & {
  Provider: React.FC<{ children: React.ReactNode }>;
} = ({ children, Hide_Footer }) => {
  return <Layout Hide_Footer={Hide_Footer}>{children}</Layout>;
};

UI.Provider = UI_Provider;

/* ---------------------------------------------------------- */
/* Hook                                                       */
/* ---------------------------------------------------------- */

export const Use_UI = (): UI_Context_Type => {
  const Context = useContext(UI_Context);

  if (!Context) {
    throw new Error(
      "Use_UI moet binnen een UI_Provider worden gebruikt (zet <UI_Provider> in App.tsx boven de Routes)"
    );
  }

  return Context;
};

export default UI;