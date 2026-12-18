import type {
  Container_Configuration,
  Container_Spacing,
} from "@Web/Component/UI/Container/Types";
import type {
  Button_Configuration_Map,
  Spacing_Configuration,
} from "@Web/Component/UI/Button/Types";
import { Default_Button_Configuration } from "@Web/Component/UI/Button/Preset/Default";
import { Default_Container_Configuration } from "@Web/Component/UI/Container/Preset/Default";
import type { Accordion_Theme_Configuration } from "@Web/Component/UI/Accordion/Types";
import { Default_Accordion_Configuration } from "@Web/Component/UI/Accordion/Preset/Default";
import type { Segmented_Control_Configuration_Map } from "@Web/Component/UI/Segmented_Control/Types";
import { Default_Segmented_Control_Configuration } from "@Web/Component/UI/Segmented_Control/Preset/Default";
import {
  Page_Transition_Type_List,
  type Page_Transition_Type,
  type Page_Transition_Type_Configuration_Map,
  type Page_Transition_Configuration_Map,
} from "@Web/Component/UI/Page_Transition/Types";
import {
  Default_Page_Transition_Configuration,
  Default_Page_Transition_Type,
} from "@Web/Component/UI/Page_Transition/Preset/Default";

/* -------------------------------------------------------------------------- */
/* Central UI storage                                                         */
/* -------------------------------------------------------------------------- */

/**
 * The single Web persistence key for the UI preference/configuration contract.
 * The JSON data records choices and settings, not HTML, React, SwiftUI, or
 * device-vendor implementations. The Web renderer interprets Design="System"
 * as browser-native HTML; native app renderers will interpret it independently.
 */
export const UI_STORAGE_KEY = "UI";
export const UI_STORAGE_VERSION = 8;

declare const UI_Custom_Design_ID_Brand: unique symbol;
declare const UI_Custom_Theme_ID_Brand: unique symbol;

export type UI_Custom_Design_ID = string & {
  readonly [UI_Custom_Design_ID_Brand]: true;
};
export type UI_Custom_Theme_ID = string & {
  readonly [UI_Custom_Theme_ID_Brand]: true;
};

/**
 * Choice 1: which visual implementation the app should use.
 * On the Web, "System" means browser-native HTML controls; it does NOT mean
 * detecting or imitating iOS, Android, Samsung One UI, or another device skin.
 * Native iOS / Android renderers will interpret this same preference in their
 * own platform projects later.
 */
export type UI_Design_Selection = "System" | "Default" | UI_Custom_Design_ID;

/** Choice 2: the color mode inside the selected design. */
export type UI_Theme_Selection =
  | "Automatic"
  | "Light"
  | "Dark"
  | UI_Custom_Theme_ID;

export type UI_Color_Mode = "Light" | "Dark";

/**
 * Theme is independent from Design. System supports explicit Light and Dark
 * as well as Automatic; Automatic follows the browser preference for every
 * Design. The renderer decides which of those choices it can represent.
 */
export const Normalize_UI_Theme_For_Design = (
  _Design: UI_Design_Selection,
  Theme: UI_Theme_Selection
): UI_Theme_Selection => Theme;

/** Resolve Automatic and custom themes to the Light/Dark base used by CSS. */
export const Resolve_UI_Color_Mode = (
  Theme: UI_Theme_Selection,
  System_Color_Mode: UI_Color_Mode,
  Custom_Theme_Base_Mode?: UI_Color_Mode
): UI_Color_Mode => {
  if (Theme === "Light" || Theme === "Dark") return Theme as UI_Color_Mode;
  if (Theme === "Automatic") return System_Color_Mode;
  return Custom_Theme_Base_Mode ?? System_Color_Mode;
};

/* -------------------------------------------------------------------------- */
/* General                                                                    */
/* -------------------------------------------------------------------------- */

export type UI_Text_Size = "sm" | "md" | "lg";

export interface UI_General_Settings {
  textSize: UI_Text_Size;
  High_Contrast: boolean;
  Reduce_Motion: boolean;
  Underline_Links: boolean;
  Screen_Reader_Hints: boolean;
  UI_Text_Scale: number;
}

export const UI_TEXT_SCALE_MIN = 0.85;
export const UI_TEXT_SCALE_MAX = 1.5;

export const DEFAULT_UI_GENERAL_SETTINGS: UI_General_Settings = {
  textSize: "md",
  High_Contrast: false,
  Reduce_Motion: false,
  Underline_Links: false,
  Screen_Reader_Hints: false,
  UI_Text_Scale: 1,
};

/* -------------------------------------------------------------------------- */
/* Page Transition                                                            */
/* -------------------------------------------------------------------------- */

export interface UI_Page_Transition_State {
  Enabled: boolean;
  Type: Page_Transition_Type;
  /** Page Transition keeps its own Light and Dark settings, without Design/Theme selection. */
  Configuration: Page_Transition_Configuration_Map;
}

export const DEFAULT_UI_PAGE_TRANSITION: UI_Page_Transition_State = {
  Enabled: true,
  Type: Default_Page_Transition_Type,
  Configuration: {
    Light: Default_Page_Transition_Configuration.Light,
    Dark: Default_Page_Transition_Configuration.Dark,
  },
};

/* -------------------------------------------------------------------------- */
/* Reusable Design / Theme storage for individual UI elements                 */
/* -------------------------------------------------------------------------- */

export interface UI_Custom_Theme_Configuration<TConfiguration> {
  /** Stable ID is the object key; Name is only the user-visible label. */
  Name: string;
  /** Determines the base foreground / CSS color scheme for this custom theme. */
  Base_Mode: UI_Color_Mode;
  Configuration: TConfiguration;
}

export interface UI_Design_Configuration<TConfiguration> {
  Light: TConfiguration;
  Dark: TConfiguration;

  /** A custom color theme, such as Sepia or AMOLED, within this design. */
  Custom_Themes: Record<
    string,
    UI_Custom_Theme_Configuration<TConfiguration>
  >;
}

export interface UI_Custom_Design<TConfiguration>
  extends UI_Design_Configuration<TConfiguration> {
  /** Stable design ID is the object key; Name is the user-visible label. */
  Name: string;
}

export interface UI_Container_System_Overrides {
  /** System is intentionally restricted to layout-only overrides. */
  Padding?: Container_Spacing;
  Margin?: Container_Spacing;
}

export interface UI_Container_Element_Storage {
  System: {
    Overrides: UI_Container_System_Overrides;
  };
  Default: UI_Design_Configuration<Container_Configuration>;
  Custom: Record<string, UI_Custom_Design<Container_Configuration>>;
}

/* Button stores one complete variant/state map for each color mode. */
export type UI_Button_Theme_Configuration = Button_Configuration_Map["Light"];

export interface UI_Button_System_Overrides {
  /** Keep native button appearance; only layout spacing is configurable. */
  Padding?: Spacing_Configuration;
  Margin?: Spacing_Configuration;
}

export interface UI_Element_Selection {
  Design: UI_Design_Selection;
  Theme: UI_Theme_Selection;
}

export interface UI_Button_Element_Storage {
  /** Local Button choice. Missing = follow General. */
  Selection?: UI_Element_Selection;
  System: {
    Overrides: UI_Button_System_Overrides;
  };
  Default: UI_Design_Configuration<UI_Button_Theme_Configuration>;
  Custom: Record<string, UI_Custom_Design<UI_Button_Theme_Configuration>>;
}

/** Accordion stores one size-map per Light/Dark mode, with named custom themes. */
export interface UI_Accordion_Element_Storage {
  /** Local Accordion choice. Missing = follow General. */
  Selection?: UI_Element_Selection;
  Default: UI_Design_Configuration<Accordion_Theme_Configuration>;
  Custom: Record<string, UI_Custom_Design<Accordion_Theme_Configuration>>;
}

/** Each color mode contains Default, Hover and Active appearance states. */
export type UI_Segmented_Control_Theme_Configuration = Segmented_Control_Configuration_Map["Light"];
export interface UI_Segmented_Control_Element_Storage {
  /** Local Segmented Control choice. Missing = follow General. */
  Selection?: UI_Element_Selection;
  Default: UI_Design_Configuration<UI_Segmented_Control_Theme_Configuration>;
  Custom: Record<string, UI_Custom_Design<UI_Segmented_Control_Theme_Configuration>>;
}

/* -------------------------------------------------------------------------- */
/* Root storage                                                               */
/* -------------------------------------------------------------------------- */

export interface UI_Storage {
  Version: number;

  /** Choice 1: System, Default, or a Custom Design ID. */
  Design: UI_Design_Selection;

  /** Choice 2: Automatic, Light, Dark, or a Custom Theme ID. */
  Theme: UI_Theme_Selection;

  /**
   * Shared names and IDs. An entry can exist here while only one element has
   * implemented it; General only exposes entries supported by every element.
   */
  Catalog: {
    Designs: Record<string, { Name: string }>;
    Themes: Record<
      string,
      Record<string, { Name: string; Base_Mode: UI_Color_Mode }>
    >;
  };

  General: UI_General_Settings;
  Page_Transition: UI_Page_Transition_State;

  Element: {
    Container: UI_Container_Element_Storage;
    Button: UI_Button_Element_Storage;
    Accordion: UI_Accordion_Element_Storage;
    Segmented_Control: UI_Segmented_Control_Element_Storage;
    /** Other elements are added here as they are migrated, one at a time. */
    [Element_Name: string]: unknown;
  };
}

/* -------------------------------------------------------------------------- */
/* Safe parsing / normalization                                               */
/* -------------------------------------------------------------------------- */

type Unknown_Record = Record<string, unknown>;

const Is_Record = (Value: unknown): Value is Unknown_Record =>
  typeof Value === "object" && Value !== null && !Array.isArray(Value);

const Read_Raw_String = (Key: string): string | null => {
  if (typeof window === "undefined") return null;

  try {
    return window.localStorage.getItem(Key);
  } catch (Error) {
    console.error(`Could not read LocalStorage key "${Key}":`, Error);
    return null;
  }
};

const Read_JSON = (Key: string): unknown => {
  const Raw = Read_Raw_String(Key);
  if (!Raw) return null;

  try {
    return JSON.parse(Raw);
  } catch (Error) {
    console.error(`Could not parse LocalStorage key "${Key}":`, Error);
    return null;
  }
};

const Clamp_Text_Scale = (Value: number): number =>
  Math.max(
    UI_TEXT_SCALE_MIN,
    Math.min(UI_TEXT_SCALE_MAX, Math.round(Value * 100) / 100)
  );

const Sanitize_General = (Value: unknown): UI_General_Settings => {
  const Source = Is_Record(Value) ? Value : {};

  return {
    textSize:
      Source.textSize === "sm" ||
      Source.textSize === "md" ||
      Source.textSize === "lg"
        ? Source.textSize
        : DEFAULT_UI_GENERAL_SETTINGS.textSize,
    High_Contrast:
      typeof Source.High_Contrast === "boolean"
        ? Source.High_Contrast
        : DEFAULT_UI_GENERAL_SETTINGS.High_Contrast,
    Reduce_Motion:
      typeof Source.Reduce_Motion === "boolean"
        ? Source.Reduce_Motion
        : DEFAULT_UI_GENERAL_SETTINGS.Reduce_Motion,
    Underline_Links:
      typeof Source.Underline_Links === "boolean"
        ? Source.Underline_Links
        : DEFAULT_UI_GENERAL_SETTINGS.Underline_Links,
    Screen_Reader_Hints:
      typeof Source.Screen_Reader_Hints === "boolean"
        ? Source.Screen_Reader_Hints
        : DEFAULT_UI_GENERAL_SETTINGS.Screen_Reader_Hints,
    UI_Text_Scale:
      typeof Source.UI_Text_Scale === "number" &&
      Number.isFinite(Source.UI_Text_Scale)
        ? Clamp_Text_Scale(Source.UI_Text_Scale)
        : DEFAULT_UI_GENERAL_SETTINGS.UI_Text_Scale,
  };
};

const Sanitize_Spacing = (
  Value: unknown,
  Fallback: Container_Spacing
): Container_Spacing => {
  const Source = Is_Record(Value) ? Value : {};
  const Sides = ["Top", "Right", "Bottom", "Left"] as const;

  return Sides.reduce((Result, Side) => {
    const Candidate = Source[Side];
    Result[Side] =
      typeof Candidate === "number" && Number.isFinite(Candidate)
        ? Candidate
        : Fallback[Side];
    return Result;
  }, {} as Container_Spacing);
};

const Sanitize_Container_Configuration = (
  Value: unknown,
  Fallback: Container_Configuration
): Container_Configuration => {
  const Source = Is_Record(Value) ? Value : {};
  const Result: Container_Configuration = { ...Fallback };

  const String_Keys = [
    "BG_Color",
    "Border_Color",
    "Shadow",
    "Glass_Inner_Shadow",
    "Glass_Backdrop_Filter",
  ] as const;

  for (const Key of String_Keys) {
    const Candidate = Source[Key];
    if (typeof Candidate === "string") {
      Result[Key] = Candidate;
    }
  }

  if (
    typeof Source.Border_Radius === "number" &&
    Number.isFinite(Source.Border_Radius)
  ) {
    Result.Border_Radius = Source.Border_Radius;
  }

  if (typeof Source.Has_Border === "boolean") {
    Result.Has_Border = Source.Has_Border;
  }

  if (typeof Source.Title_In_Container === "boolean") {
    Result.Title_In_Container = Source.Title_In_Container;
  }

  if (Source.Title_Position === "Inside" || Source.Title_Position === "Outside") {
    Result.Title_Position = Source.Title_Position;
  }

  if (
    Source.Title_Align === "Left" ||
    Source.Title_Align === "Center" ||
    Source.Title_Align === "Right"
  ) {
    Result.Title_Align = Source.Title_Align;
  }

  Result.Padding = Sanitize_Spacing(Source.Padding, Fallback.Padding);
  Result.Margin = Sanitize_Spacing(Source.Margin, Fallback.Margin);

  return Result;
};

const Sanitize_Custom_Themes = (
  Value: unknown,
  Light_Fallback: Container_Configuration,
  Dark_Fallback: Container_Configuration
): Record<
  string,
  UI_Custom_Theme_Configuration<Container_Configuration>
> => {
  if (!Is_Record(Value)) return {};

  const Result: Record<
    string,
    UI_Custom_Theme_Configuration<Container_Configuration>
  > = {};

  for (const [ID, Raw_Theme] of Object.entries(Value)) {
    if (!Is_Record(Raw_Theme)) continue;

    const Name = typeof Raw_Theme.Name === "string" ? Raw_Theme.Name.trim() : "";
    if (!Name) continue;

    const Base_Mode: UI_Color_Mode =
      Raw_Theme.Base_Mode === "Dark" ? "Dark" : "Light";

    Result[ID] = {
      Name,
      Base_Mode,
      Configuration: Sanitize_Container_Configuration(
        Raw_Theme.Configuration,
        Base_Mode === "Dark" ? Dark_Fallback : Light_Fallback
      ),
    };
  }

  return Result;
};

const Sanitize_Design_Configuration = (
  Value: unknown,
  Fallback: UI_Design_Configuration<Container_Configuration>
): UI_Design_Configuration<Container_Configuration> => {
  const Source = Is_Record(Value) ? Value : {};

  const Light = Sanitize_Container_Configuration(
    Source.Light,
    Fallback.Light
  );
  const Dark = Sanitize_Container_Configuration(Source.Dark, Fallback.Dark);

  return {
    Light,
    Dark,
    Custom_Themes: Sanitize_Custom_Themes(Source.Custom_Themes, Light, Dark),
  };
};

const Sanitize_Container_Storage = (
  Value: unknown
): UI_Container_Element_Storage => {
  const Defaults = Create_Default_Container_Storage();
  const Source = Is_Record(Value) ? Value : {};
  const Raw_System = Is_Record(Source.System) ? Source.System : {};
  const Raw_System_Overrides = Is_Record(Raw_System.Overrides)
    ? Raw_System.Overrides
    : {};

  const Overrides: UI_Container_System_Overrides = {};

  // Deliberate whitelist: System only allows Padding and Margin overrides.
  if (Raw_System_Overrides.Padding !== undefined) {
    Overrides.Padding = Sanitize_Spacing(
      Raw_System_Overrides.Padding,
      Default_Container_Configuration.Light.Padding
    );
  }
  if (Raw_System_Overrides.Margin !== undefined) {
    Overrides.Margin = Sanitize_Spacing(
      Raw_System_Overrides.Margin,
      Default_Container_Configuration.Light.Margin
    );
  }

  const Raw_Custom = Is_Record(Source.Custom) ? Source.Custom : {};
  const Custom: Record<string, UI_Custom_Design<Container_Configuration>> = {};

  for (const [Design_ID, Raw_Design] of Object.entries(Raw_Custom)) {
    if (!Is_Record(Raw_Design)) continue;
    const Name = typeof Raw_Design.Name === "string" ? Raw_Design.Name.trim() : "";
    if (!Name) continue;

    const Design_Configuration = Sanitize_Design_Configuration(
      Raw_Design,
      Defaults.Default
    );

    Custom[Design_ID] = {
      Name,
      ...Design_Configuration,
    };
  }

  return {
    System: { Overrides },
    Default: Sanitize_Design_Configuration(Source.Default, Defaults.Default),
    Custom,
  };
};

const Merge_With_Defaults = <T,>(Base: T, Override: unknown): T => {
  if (Array.isArray(Base)) {
    return (Array.isArray(Override) ? Override : Base) as T;
  }

  if (Is_Record(Base)) {
    const Source = Is_Record(Override) ? Override : {};
    const Result: Unknown_Record = { ...Base };

    for (const Key of Object.keys(Base)) {
      Result[Key] = Merge_With_Defaults(
        (Base as Unknown_Record)[Key],
        Source[Key]
      );
    }

    // Keep optional/future configuration properties rather than dropping them.
    for (const [Key, Item] of Object.entries(Source)) {
      if (!(Key in Result) && Item !== undefined) Result[Key] = Item;
    }

    return Result as T;
  }

  return Override !== undefined && typeof Override === typeof Base
    ? (Override as T)
    : Base;
};

const Copy_Button_Theme_Configuration = (
  Configuration: UI_Button_Theme_Configuration
): UI_Button_Theme_Configuration =>
  JSON.parse(JSON.stringify(Configuration)) as UI_Button_Theme_Configuration;

const Sanitize_Button_Theme_Configuration = (
  Value: unknown,
  Fallback: UI_Button_Theme_Configuration
): UI_Button_Theme_Configuration =>
  Merge_With_Defaults(Fallback, Value) as UI_Button_Theme_Configuration;

const Sanitize_Button_Custom_Themes = (
  Value: unknown,
  Light_Fallback: UI_Button_Theme_Configuration,
  Dark_Fallback: UI_Button_Theme_Configuration
): UI_Button_Element_Storage["Default"]["Custom_Themes"] => {
  if (!Is_Record(Value)) return {};

  const Result: UI_Button_Element_Storage["Default"]["Custom_Themes"] = {};
  for (const [ID, Raw_Theme] of Object.entries(Value)) {
    if (!Is_Record(Raw_Theme)) continue;
    const Name = typeof Raw_Theme.Name === "string" ? Raw_Theme.Name.trim() : "";
    if (!Name) continue;

    const Base_Mode: UI_Color_Mode = Raw_Theme.Base_Mode === "Dark" ? "Dark" : "Light";
    Result[ID] = {
      Name,
      Base_Mode,
      Configuration: Sanitize_Button_Theme_Configuration(
        Raw_Theme.Configuration,
        Base_Mode === "Dark" ? Dark_Fallback : Light_Fallback
      ),
    };
  }
  return Result;
};

const Sanitize_Button_Design_Configuration = (
  Value: unknown,
  Fallback: UI_Button_Element_Storage["Default"]
): UI_Button_Element_Storage["Default"] => {
  const Source = Is_Record(Value) ? Value : {};
  const Light = Sanitize_Button_Theme_Configuration(Source.Light, Fallback.Light);
  const Dark = Sanitize_Button_Theme_Configuration(Source.Dark, Fallback.Dark);

  return {
    Light,
    Dark,
    Custom_Themes: Sanitize_Button_Custom_Themes(
      Source.Custom_Themes,
      Light,
      Dark
    ),
  };
};

const Sanitize_Button_Storage = (Value: unknown): UI_Button_Element_Storage => {
  const Defaults = Create_Default_Button_Storage();
  const Source = Is_Record(Value) ? Value : {};
  const System = Is_Record(Source.System) ? Source.System : {};
  const Raw_Overrides = Is_Record(System.Overrides) ? System.Overrides : {};
  const Overrides: UI_Button_System_Overrides = {};

  const Sanitize_Button_Spacing = (Candidate: unknown): Spacing_Configuration => {
    const Base = Default_Button_Configuration.Light.Primary.Default.Padding;
    const Raw = Is_Record(Candidate) ? Candidate : {};
    return {
      Top: typeof Raw.Top === "number" && Number.isFinite(Raw.Top) ? Raw.Top : Base.Top,
      Right: typeof Raw.Right === "number" && Number.isFinite(Raw.Right) ? Raw.Right : Base.Right,
      Bottom: typeof Raw.Bottom === "number" && Number.isFinite(Raw.Bottom) ? Raw.Bottom : Base.Bottom,
      Left: typeof Raw.Left === "number" && Number.isFinite(Raw.Left) ? Raw.Left : Base.Left,
    };
  };

  if (Raw_Overrides.Padding !== undefined) Overrides.Padding = Sanitize_Button_Spacing(Raw_Overrides.Padding);
  if (Raw_Overrides.Margin !== undefined) Overrides.Margin = Sanitize_Button_Spacing(Raw_Overrides.Margin);

  const Raw_Custom = Is_Record(Source.Custom) ? Source.Custom : {};
  const Custom: UI_Button_Element_Storage["Custom"] = {};
  for (const [Design_ID, Raw_Design] of Object.entries(Raw_Custom)) {
    if (!Is_Record(Raw_Design)) continue;
    const Name = typeof Raw_Design.Name === "string" ? Raw_Design.Name.trim() : "";
    if (!Name) continue;
    Custom[Design_ID] = {
      Name,
      ...Sanitize_Button_Design_Configuration(Raw_Design, Defaults.Default),
    };
  }

  const Default = Sanitize_Button_Design_Configuration(Source.Default, Defaults.Default);
  const Raw_Selection = Is_Record(Source.Selection) ? Source.Selection : null;
  let Selection: UI_Element_Selection | undefined;

  if (
    Raw_Selection &&
    typeof Raw_Selection.Design === "string" &&
    typeof Raw_Selection.Theme === "string"
  ) {
    const Requested_Design = Raw_Selection.Design as UI_Design_Selection;
    const Requested_Theme = Raw_Selection.Theme as UI_Theme_Selection;
    const Design_Exists =
      Requested_Design === "System" ||
      Requested_Design === "Default" ||
      Boolean(Custom[Requested_Design]);
    const Safe_Design: UI_Design_Selection = Design_Exists
      ? Requested_Design
      : "Default";
    const Design_Configuration =
      Safe_Design === "System" || Safe_Design === "Default"
        ? Default
        : Custom[Safe_Design] ?? Default;
    const Is_Built_In_Theme =
      Requested_Theme === "Automatic" ||
      Requested_Theme === "Light" ||
      Requested_Theme === "Dark";
    const Custom_Theme_Exists =
      Safe_Design !== "System" &&
      Boolean(Design_Configuration.Custom_Themes[Requested_Theme]);

    Selection = {
      Design: Safe_Design,
      Theme:
        Is_Built_In_Theme || Custom_Theme_Exists
          ? Requested_Theme
          : "Automatic",
    };
  }

  return {
    Selection,
    System: { Overrides },
    Default,
    Custom,
  };
};

const Sanitize_Page_Transition_Mode_Configuration = (
  Value: unknown,
  Fallback: Page_Transition_Type_Configuration_Map
): Page_Transition_Type_Configuration_Map =>
  Merge_With_Defaults(Fallback, Value) as Page_Transition_Type_Configuration_Map;

/**
 * Convert the previous Page Transition-only Design/Theme structure into the
 * simpler independent Light/Dark configuration. The active saved design and
 * custom theme are folded into those two configurations before old fields are
 * discarded. General UI Design/Theme storage is not changed.
 */
const Sanitize_Page_Transition = (
  Value: unknown,
  General_Design?: UI_Design_Selection,
  General_Theme?: UI_Theme_Selection
): UI_Page_Transition_State => {
  const Source = Is_Record(Value) ? Value : {};
  const Defaults = Create_Default_Page_Transition_Storage();
  const Raw_Selection = Is_Record(Source.Selection) ? Source.Selection : {};
  const Requested_Design =
    typeof Raw_Selection.Design === "string"
      ? Raw_Selection.Design
      : General_Design ?? "Default";
  const Raw_Default = Is_Record(Source.Default)
    ? Source.Default
    : Is_Record(Source.Configuration)
      ? Source.Configuration
      : {};
  const Raw_Custom = Is_Record(Source.Custom) ? Source.Custom : {};
  const Selected_Design =
    Requested_Design !== "System" &&
    Requested_Design !== "Default" &&
    Is_Record(Raw_Custom[Requested_Design])
      ? (Raw_Custom[Requested_Design] as Record<string, unknown>)
      : Raw_Default;

  const Light = Sanitize_Page_Transition_Mode_Configuration(
    Selected_Design.Light,
    Defaults.Configuration.Light
  );
  const Dark = Sanitize_Page_Transition_Mode_Configuration(
    Selected_Design.Dark,
    Defaults.Configuration.Dark
  );

  const Requested_Theme =
    typeof Raw_Selection.Theme === "string"
      ? Raw_Selection.Theme
      : General_Theme ?? "Automatic";
  const Raw_Custom_Themes = Is_Record(Selected_Design.Custom_Themes)
    ? Selected_Design.Custom_Themes
    : {};
  const Selected_Custom_Theme =
    Requested_Theme !== "Automatic" &&
    Requested_Theme !== "Light" &&
    Requested_Theme !== "Dark" &&
    Is_Record(Raw_Custom_Themes[Requested_Theme])
      ? (Raw_Custom_Themes[Requested_Theme] as Record<string, unknown>)
      : null;

  const Type = Page_Transition_Type_List.includes(Source.Type as Page_Transition_Type)
    ? (Source.Type as Page_Transition_Type)
    : Default_Page_Transition_Type;
  const Enabled = typeof Source.Enabled === "boolean" ? Source.Enabled : true;

  if (Selected_Custom_Theme) {
    const Base_Mode = Selected_Custom_Theme.Base_Mode === "Dark" ? "Dark" : "Light";
    const Custom_Configuration = Sanitize_Page_Transition_Mode_Configuration(
      Selected_Custom_Theme.Configuration,
      Base_Mode === "Dark" ? Dark : Light
    );
    return {
      Enabled,
      Type,
      Configuration:
        Base_Mode === "Dark"
          ? { Light, Dark: Custom_Configuration }
          : { Light: Custom_Configuration, Dark },
    };
  }

  return { Enabled, Type, Configuration: { Light, Dark } };
};

const Sanitize_Catalog = (Value: unknown): UI_Storage["Catalog"] => {
  const Source = Is_Record(Value) ? Value : {};
  const Raw_Designs = Is_Record(Source.Designs) ? Source.Designs : {};
  const Raw_Themes = Is_Record(Source.Themes) ? Source.Themes : {};

  const Designs: UI_Storage["Catalog"]["Designs"] = {};
  for (const [ID, Raw_Design] of Object.entries(Raw_Designs)) {
    if (!Is_Record(Raw_Design)) continue;
    const Name = typeof Raw_Design.Name === "string" ? Raw_Design.Name.trim() : "";
    if (Name) Designs[ID] = { Name };
  }

  const Themes: UI_Storage["Catalog"]["Themes"] = {};
  for (const [Design_ID, Raw_Design_Themes] of Object.entries(Raw_Themes)) {
    if (!Is_Record(Raw_Design_Themes)) continue;

    const Design_Themes: Record<
      string,
      { Name: string; Base_Mode: UI_Color_Mode }
    > = {};

    for (const [Theme_ID, Raw_Theme] of Object.entries(Raw_Design_Themes)) {
      if (!Is_Record(Raw_Theme)) continue;
      const Name = typeof Raw_Theme.Name === "string" ? Raw_Theme.Name.trim() : "";
      if (!Name) continue;

      Design_Themes[Theme_ID] = {
        Name,
        Base_Mode: Raw_Theme.Base_Mode === "Dark" ? "Dark" : "Light",
      };
    }

    if (Object.keys(Design_Themes).length > 0) {
      Themes[Design_ID] = Design_Themes;
    }
  }

  return { Designs, Themes };
};

const Complete_Catalog_From_Elements = (
  Catalog: UI_Storage["Catalog"],
  Container: UI_Container_Element_Storage,
  Button: UI_Button_Element_Storage,
  Accordion: UI_Accordion_Element_Storage,
  Segmented_Control: UI_Segmented_Control_Element_Storage
): UI_Storage["Catalog"] => {
  const Designs = { ...Catalog.Designs };
  const Themes = { ...Catalog.Themes };

  const Add_Element_Designs = <TConfiguration,>(
    Element_Custom: Record<string, UI_Custom_Design<TConfiguration>>,
    Get_Themes: (Design: UI_Design_Configuration<TConfiguration>) => Record<
      string,
      UI_Custom_Theme_Configuration<TConfiguration>
    >
  ) => {
    for (const [Design_ID, Design] of Object.entries(Element_Custom)) {
      if (!Designs[Design_ID]) Designs[Design_ID] = { Name: Design.Name };
      const Existing = { ...(Themes[Design_ID] ?? {}) };
      for (const [Theme_ID, Theme] of Object.entries(Get_Themes(Design))) {
        if (!Existing[Theme_ID]) {
          Existing[Theme_ID] = { Name: Theme.Name, Base_Mode: Theme.Base_Mode };
        }
      }
      if (Object.keys(Existing).length > 0) Themes[Design_ID] = Existing;
    }
  };

  const Add_Default_Themes = <TConfiguration,>(
    Design_ID: string,
    Design: UI_Design_Configuration<TConfiguration>
  ) => {
    const Existing = { ...(Themes[Design_ID] ?? {}) };
    for (const [Theme_ID, Theme] of Object.entries(Design.Custom_Themes)) {
      if (!Existing[Theme_ID]) {
        Existing[Theme_ID] = { Name: Theme.Name, Base_Mode: Theme.Base_Mode };
      }
    }
    if (Object.keys(Existing).length > 0) Themes[Design_ID] = Existing;
  };

  Add_Element_Designs(Container.Custom, (Design) => Design.Custom_Themes);
  Add_Element_Designs(Button.Custom, (Design) => Design.Custom_Themes);
  Add_Element_Designs(Accordion.Custom, (Design) => Design.Custom_Themes);
  Add_Element_Designs(Segmented_Control.Custom, (Design) => Design.Custom_Themes);
  Add_Default_Themes("Default", Container.Default);
  Add_Default_Themes("Default", Button.Default);
  Add_Default_Themes("Default", Accordion.Default);
  Add_Default_Themes("Default", Segmented_Control.Default);

  return { Designs, Themes };
};

/* Defaults                                                                   */
/* -------------------------------------------------------------------------- */

const Copy_Container_Configuration = (
  Configuration: Container_Configuration
): Container_Configuration => ({
  ...Configuration,
  Padding: { ...Configuration.Padding },
  Margin: { ...Configuration.Margin },
});

export const Create_Default_Container_Storage = (): UI_Container_Element_Storage => ({
  System: { Overrides: {} },
  Default: {
    Light: Copy_Container_Configuration(Default_Container_Configuration.Light),
    Dark: Copy_Container_Configuration(Default_Container_Configuration.Dark),
    Custom_Themes: {},
  },
  Custom: {},
});

export const Create_Default_Button_Storage = (): UI_Button_Element_Storage => ({
  System: { Overrides: {} },
  Default: {
    Light: Copy_Button_Theme_Configuration(Default_Button_Configuration.Light),
    Dark: Copy_Button_Theme_Configuration(Default_Button_Configuration.Dark),
    Custom_Themes: {},
  },
  Custom: {},
});

const Copy_Page_Transition_Configuration = (
  Configuration: Page_Transition_Configuration_Map
): Page_Transition_Configuration_Map =>
  JSON.parse(JSON.stringify(Configuration)) as Page_Transition_Configuration_Map;

export const Create_Default_Page_Transition_Storage = (): UI_Page_Transition_State => ({
  Enabled: true,
  Type: Default_Page_Transition_Type,
  Configuration: Copy_Page_Transition_Configuration({
    Light: Default_Page_Transition_Configuration.Light,
    Dark: Default_Page_Transition_Configuration.Dark,
  }),
});

const Copy_Accordion_Theme_Configuration = (
  Configuration: Accordion_Theme_Configuration
): Accordion_Theme_Configuration =>
  JSON.parse(JSON.stringify(Configuration)) as Accordion_Theme_Configuration;

const Sanitize_Accordion_Theme_Configuration = (
  Value: unknown,
  Fallback: Accordion_Theme_Configuration
): Accordion_Theme_Configuration =>
  Merge_With_Defaults(Fallback, Value) as Accordion_Theme_Configuration;

const Sanitize_Accordion_Design_Configuration = (
  Value: unknown,
  Fallback: UI_Accordion_Element_Storage["Default"]
): UI_Accordion_Element_Storage["Default"] => {
  const Source = Is_Record(Value) ? Value : {};
  const Light = Sanitize_Accordion_Theme_Configuration(Source.Light, Fallback.Light);
  const Dark = Sanitize_Accordion_Theme_Configuration(Source.Dark, Fallback.Dark);
  const Raw_Themes = Is_Record(Source.Custom_Themes) ? Source.Custom_Themes : {};
  const Custom_Themes: UI_Accordion_Element_Storage["Default"]["Custom_Themes"] = {};
  for (const [ID, Raw] of Object.entries(Raw_Themes)) {
    if (!Is_Record(Raw)) continue;
    const Name = typeof Raw.Name === "string" ? Raw.Name.trim() : "";
    if (!Name) continue;
    const Base_Mode: UI_Color_Mode = Raw.Base_Mode === "Dark" ? "Dark" : "Light";
    Custom_Themes[ID] = {
      Name,
      Base_Mode,
      Configuration: Sanitize_Accordion_Theme_Configuration(
        Raw.Configuration,
        Base_Mode === "Dark" ? Dark : Light
      ),
    };
  }
  return { Light, Dark, Custom_Themes };
};

const Sanitize_Accordion_Storage = (Value: unknown): UI_Accordion_Element_Storage => {
  const Defaults = Create_Default_Accordion_Storage();
  const Source = Is_Record(Value) ? Value : {};
  const Default = Sanitize_Accordion_Design_Configuration(Source.Default, Defaults.Default);
  const Raw_Custom = Is_Record(Source.Custom) ? Source.Custom : {};
  const Custom: UI_Accordion_Element_Storage["Custom"] = {};
  for (const [ID, Raw] of Object.entries(Raw_Custom)) {
    if (!Is_Record(Raw)) continue;
    const Name = typeof Raw.Name === "string" ? Raw.Name.trim() : "";
    if (!Name) continue;
    Custom[ID] = { Name, ...Sanitize_Accordion_Design_Configuration(Raw, Defaults.Default) };
  }
  const Raw_Selection = Is_Record(Source.Selection) ? Source.Selection : null;
  let Selection: UI_Element_Selection | undefined;
  if (Raw_Selection && typeof Raw_Selection.Design === "string" && typeof Raw_Selection.Theme === "string") {
    const Requested_Design = Raw_Selection.Design as UI_Design_Selection;
    const Design: UI_Design_Selection = Requested_Design === "System" || Requested_Design === "Default" || Boolean(Custom[Requested_Design]) ? Requested_Design : "Default";
    const Design_Config = Design === "System" || Design === "Default" ? Default : Custom[Design] ?? Default;
    const Requested_Theme = Raw_Selection.Theme as UI_Theme_Selection;
    const Built_In = Requested_Theme === "Automatic" || Requested_Theme === "Light" || Requested_Theme === "Dark";
    Selection = { Design, Theme: Built_In || (Design !== "System" && Boolean(Design_Config.Custom_Themes[Requested_Theme])) ? Requested_Theme : "Automatic" };
  }
  return { Selection, Default, Custom };
};

export const Create_Default_Accordion_Storage = (): UI_Accordion_Element_Storage => ({
  Default: {
    Light: Copy_Accordion_Theme_Configuration(Default_Accordion_Configuration.Light),
    Dark: Copy_Accordion_Theme_Configuration(Default_Accordion_Configuration.Dark),
    Custom_Themes: {},
  },
  Custom: {},
});

const Copy_Segmented_Control_Theme_Configuration = (
  Configuration: UI_Segmented_Control_Theme_Configuration
): UI_Segmented_Control_Theme_Configuration =>
  JSON.parse(JSON.stringify(Configuration)) as UI_Segmented_Control_Theme_Configuration;

const Sanitize_Segmented_Control_Theme_Configuration = (
  Value: unknown,
  Fallback: UI_Segmented_Control_Theme_Configuration
): UI_Segmented_Control_Theme_Configuration =>
  Merge_With_Defaults(Fallback, Value) as UI_Segmented_Control_Theme_Configuration;

const Sanitize_Segmented_Control_Design_Configuration = (
  Value: unknown,
  Fallback: UI_Segmented_Control_Element_Storage["Default"]
): UI_Segmented_Control_Element_Storage["Default"] => {
  const Source = Is_Record(Value) ? Value : {};
  const Light = Sanitize_Segmented_Control_Theme_Configuration(Source.Light, Fallback.Light);
  const Dark = Sanitize_Segmented_Control_Theme_Configuration(Source.Dark, Fallback.Dark);
  const Raw_Themes = Is_Record(Source.Custom_Themes) ? Source.Custom_Themes : {};
  const Custom_Themes: UI_Segmented_Control_Element_Storage["Default"]["Custom_Themes"] = {};
  for (const [ID, Raw] of Object.entries(Raw_Themes)) {
    if (!Is_Record(Raw)) continue;
    const Name = typeof Raw.Name === "string" ? Raw.Name.trim() : "";
    if (!Name) continue;
    const Base_Mode: UI_Color_Mode = Raw.Base_Mode === "Dark" ? "Dark" : "Light";
    Custom_Themes[ID] = {
      Name,
      Base_Mode,
      Configuration: Sanitize_Segmented_Control_Theme_Configuration(
        Raw.Configuration,
        Base_Mode === "Dark" ? Dark : Light
      ),
    };
  }
  return { Light, Dark, Custom_Themes };
};

const Sanitize_Segmented_Control_Storage = (Value: unknown): UI_Segmented_Control_Element_Storage => {
  const Defaults = Create_Default_Segmented_Control_Storage();
  const Source = Is_Record(Value) ? Value : {};
  const Default = Sanitize_Segmented_Control_Design_Configuration(Source.Default, Defaults.Default);
  const Raw_Custom = Is_Record(Source.Custom) ? Source.Custom : {};
  const Custom: UI_Segmented_Control_Element_Storage["Custom"] = {};
  for (const [ID, Raw] of Object.entries(Raw_Custom)) {
    if (!Is_Record(Raw)) continue;
    const Name = typeof Raw.Name === "string" ? Raw.Name.trim() : "";
    if (!Name) continue;
    Custom[ID] = { Name, ...Sanitize_Segmented_Control_Design_Configuration(Raw, Defaults.Default) };
  }
  const Raw_Selection = Is_Record(Source.Selection) ? Source.Selection : null;
  let Selection: UI_Element_Selection | undefined;
  if (Raw_Selection && typeof Raw_Selection.Design === "string" && typeof Raw_Selection.Theme === "string") {
    const Requested_Design = Raw_Selection.Design as UI_Design_Selection;
    const Design: UI_Design_Selection = Requested_Design === "System" || Requested_Design === "Default" || Boolean(Custom[Requested_Design]) ? Requested_Design : "Default";
    const Design_Config = Design === "System" || Design === "Default" ? Default : Custom[Design] ?? Default;
    const Requested_Theme = Raw_Selection.Theme as UI_Theme_Selection;
    const Built_In = Requested_Theme === "Automatic" || Requested_Theme === "Light" || Requested_Theme === "Dark";
    Selection = { Design, Theme: Built_In || (Design !== "System" && Boolean(Design_Config.Custom_Themes[Requested_Theme])) ? Requested_Theme : "Automatic" };
  }
  return { Selection, Default, Custom };
};

export const Create_Default_Segmented_Control_Storage = (): UI_Segmented_Control_Element_Storage => ({
  Default: {
    Light: Copy_Segmented_Control_Theme_Configuration(Default_Segmented_Control_Configuration.Light),
    Dark: Copy_Segmented_Control_Theme_Configuration(Default_Segmented_Control_Configuration.Dark),
    Custom_Themes: {},
  },
  Custom: {},
});

export const Create_Default_UI_Storage = (): UI_Storage => ({
  Version: UI_STORAGE_VERSION,
  // Preserve the app's existing custom React appearance for new installs.
  // Users can explicitly choose System to opt into browser-native controls.
  Design: "Default",
  Theme: "Automatic",
  Catalog: {
    Designs: {},
    Themes: {},
  },
  General: { ...DEFAULT_UI_GENERAL_SETTINGS },
  Page_Transition: Create_Default_Page_Transition_Storage(),
  Element: {
    Container: Create_Default_Container_Storage(),
    Button: Create_Default_Button_Storage(),
    Accordion: Create_Default_Accordion_Storage(),
    Segmented_Control: Create_Default_Segmented_Control_Storage(),
  },
});

/* -------------------------------------------------------------------------- */
/* Legacy migration                                                           */
/* -------------------------------------------------------------------------- */

const LEGACY_CONTAINER_KEYS = [
  "ui_container_customization_v6",
  "ui_container_customization_v5",
  "ui_container_customization_v2",
  "ui_container_customization",
  "ui_container_customization_v1",
] as const;

const Load_Legacy_General = (): UI_General_Settings => {
  const Current = Read_JSON("ui_general_v1");
  if (Is_Record(Current)) return Sanitize_General(Current);

  const Legacy_App = Read_JSON("appState");
  const Legacy_Quran = Read_JSON("app-Settings");
  const App = Is_Record(Legacy_App) ? Legacy_App : {};
  const Quran = Is_Record(Legacy_Quran) ? Legacy_Quran : {};

  return Sanitize_General({
    textSize: App.textSize,
    High_Contrast:
      typeof App.High_Contrast === "boolean"
        ? App.High_Contrast
        : Quran.High_Contrast,
    Reduce_Motion: Quran.Reduce_Motion,
    Underline_Links: Quran.Underline_Links,
    Screen_Reader_Hints: Quran.Screen_Reader_Hints,
    UI_Text_Scale: Quran.UI_Text_Scale,
  });
};

const Load_Legacy_Page_Transition = (): UI_Page_Transition_State =>
  Sanitize_Page_Transition(Read_JSON("ui_page_transition_v1"));

const Load_Legacy_Container = (): UI_Container_Element_Storage => {
  let Saved: unknown = null;

  for (const Key of LEGACY_CONTAINER_KEYS) {
    Saved = Read_JSON(Key);
    if (Is_Record(Saved)) break;
  }

  const Source = Is_Record(Saved) ? Saved : {};
  const Defaults = Create_Default_Container_Storage();

  // Existing customizations become the Default design. Existing values are
  // retained; old named presets are intentionally not recreated as presets.
  return {
    System: { Overrides: {} },
    Default: {
      Light: Sanitize_Container_Configuration(
        Source.Light,
        Defaults.Default.Light
      ),
      Dark: Sanitize_Container_Configuration(
        Source.Dark,
        Defaults.Default.Dark
      ),
      Custom_Themes: {},
    },
    Custom: {},
  };
};

const LEGACY_BUTTON_KEYS = [
  "ui_button_customization_v6",
  "ui_button_customization_v5",
  "ui_button_customization_v2",
  "ui_button_customization",
] as const;

const Load_Legacy_Button = (): UI_Button_Element_Storage => {
  let Saved: unknown = null;
  for (const Key of LEGACY_BUTTON_KEYS) {
    Saved = Read_JSON(Key);
    if (Is_Record(Saved)) break;
  }

  const Defaults = Create_Default_Button_Storage();
  const Legacy_Map = Is_Record(Saved) ? Saved : {};
  return {
    System: { Overrides: {} },
    Default: {
      Light: Sanitize_Button_Theme_Configuration(Legacy_Map.Light, Defaults.Default.Light),
      Dark: Sanitize_Button_Theme_Configuration(Legacy_Map.Dark, Defaults.Default.Dark),
      Custom_Themes: {},
    },
    Custom: {},
  };
};

const LEGACY_ACCORDION_KEYS = ["ui_accordion_customization_v1", "ui_accordion_customization_v6", "ui_accordion_customization_v5", "ui_accordion_customization"] as const;
const Load_Legacy_Accordion = (): UI_Accordion_Element_Storage => {
  let Saved: unknown = null;
  for (const Key of LEGACY_ACCORDION_KEYS) { Saved = Read_JSON(Key); if (Is_Record(Saved)) break; }
  const Defaults = Create_Default_Accordion_Storage();
  const Source = Is_Record(Saved) ? Saved : {};
  return {
    Default: {
      Light: Sanitize_Accordion_Theme_Configuration(Source.Light, Defaults.Default.Light),
      Dark: Sanitize_Accordion_Theme_Configuration(Source.Dark, Defaults.Default.Dark),
      Custom_Themes: {},
    },
    Custom: {},
  };
};



/**
 * Restores the app-wide Design/Theme preference saved by older UI versions.
 * This migration is separate from Page Transition: other UI elements still
 * use the shared Design/Theme selection.
 */
const Migrate_Legacy_Design_And_Theme = (): {
  Design: UI_Design_Selection;
  Theme: UI_Theme_Selection;
} => {
  // The old Context/UI saved this preference as a raw string, not JSON.
  const Legacy_Theme = Read_Raw_String("ui_theme");

  if (Legacy_Theme === "light") {
    return { Design: "Default", Theme: "Light" };
  }
  if (Legacy_Theme === "dark") {
    return { Design: "Default", Theme: "Dark" };
  }

  // Preserve the previous automatic system-color-mode behavior.
  return { Design: "Default", Theme: "Automatic" };
};

/* -------------------------------------------------------------------------- */
/* Public API                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Loads the new central UI object. When it does not exist yet, the function
 * migrates General, Page Transition, Theme, Container, Button, Accordion, and Segmented Control
 * settings from their previous LocalStorage keys. Compatible older central versions are
 * re-sanitized into the current schema. Legacy keys are deliberately NOT
 * deleted here; they remain as a rollback source.
 */
export const Load_UI_Storage = (): UI_Storage => {
  const Stored = Read_JSON(UI_STORAGE_KEY);

  if (Is_Record(Stored)) {
    const Defaults = Create_Default_UI_Storage();
    const Raw_Element = Is_Record(Stored.Element) ? Stored.Element : {};

    // Re-sanitize older central-storage versions instead of discarding them.
    // This lets us evolve the schema without silently losing existing settings.
    const Container = Sanitize_Container_Storage(Raw_Element.Container);
    let Button = Sanitize_Button_Storage(
      Raw_Element.Button ?? Load_Legacy_Button()
    );
    const Accordion = Sanitize_Accordion_Storage(
      Raw_Element.Accordion ?? Load_Legacy_Accordion()
    );
    const Segmented_Control = Sanitize_Segmented_Control_Storage(Raw_Element.Segmented_Control);
    const Stored_Version =
      typeof Stored.Version === "number" ? Stored.Version : 0;
    const Page_Transition = Sanitize_Page_Transition(
      Stored.Page_Transition,
      Stored.Design as UI_Design_Selection | undefined,
      Stored.Theme as UI_Theme_Selection | undefined
    );
    const Catalog = Complete_Catalog_From_Elements(
      Sanitize_Catalog(Stored.Catalog),
      Container,
      Button,
      Accordion,
      Segmented_Control
    );

    const Requested_Design =
      Stored_Version === 1 && Stored.Design === "System"
        ? "Default"
        : Stored.Design;
    // General selections must be backed by a real Container configuration.
    // Catalog entries alone may belong to a single migrated element (for
    // example Button) and must not silently become General preferences.
    const Design: UI_Design_Selection =
      Requested_Design === "System" || Requested_Design === "Default"
        ? Requested_Design
        : typeof Requested_Design === "string" &&
            Boolean(Container.Custom[Requested_Design])
          ? (Requested_Design as UI_Custom_Design_ID)
          : Defaults.Design;

    const Requested_Theme = Stored.Theme;
    const Candidate_Theme: UI_Theme_Selection =
      Requested_Theme === "Automatic" ||
      Requested_Theme === "Light" ||
      Requested_Theme === "Dark"
        ? Requested_Theme
        : typeof Requested_Theme === "string"
          ? (Requested_Theme as UI_Custom_Theme_ID)
          : Defaults.Theme;

    const General_Design_Configuration =
      Design === "System" || Design === "Default"
        ? Container.Default
        : Container.Custom[Design] ?? Container.Default;
    const General_Has_Custom_Theme =
      Design !== "System" &&
      Candidate_Theme !== "Automatic" &&
      Candidate_Theme !== "Light" &&
      Candidate_Theme !== "Dark" &&
      Boolean(General_Design_Configuration.Custom_Themes[Candidate_Theme]);

    const Safe_Theme: UI_Theme_Selection =
      Candidate_Theme === "Automatic" ||
      Candidate_Theme === "Light" ||
      Candidate_Theme === "Dark"
        ? Candidate_Theme
        : General_Has_Custom_Theme
          ? Candidate_Theme
          : Defaults.Theme;

    const Theme = Normalize_UI_Theme_For_Design(Design, Safe_Theme);

    // Backward compatibility: older Button editor builds wrote Button-only
    // Design/Theme choices into the General fields. Move those preferences into
    // Button.Selection before restoring General to a valid Container selection.
    if (!Button.Selection) {
      const Raw_Design_ID =
        typeof Requested_Design === "string" &&
        Requested_Design !== "System" &&
        Requested_Design !== "Default"
          ? Requested_Design
          : null;
      const Button_Design_ID =
        Raw_Design_ID && Button.Custom[Raw_Design_ID]
          ? (Raw_Design_ID as UI_Custom_Design_ID)
          : Design;
      const Button_Design_Configuration =
        Button_Design_ID === "System" || Button_Design_ID === "Default"
          ? Button.Default
          : Button.Custom[Button_Design_ID] ?? Button.Default;
      const Raw_Theme_ID =
        typeof Requested_Theme === "string" &&
        Requested_Theme !== "Automatic" &&
        Requested_Theme !== "Light" &&
        Requested_Theme !== "Dark"
          ? Requested_Theme
          : null;
      const Button_Has_Raw_Custom_Theme =
        Boolean(Raw_Theme_ID) &&
        Button_Design_ID !== "System" &&
        Boolean(Button_Design_Configuration.Custom_Themes[Raw_Theme_ID as string]);
      const General_Has_Raw_Custom_Theme =
        Design !== "System" &&
        Boolean(Raw_Theme_ID) &&
        Boolean(General_Design_Configuration.Custom_Themes[Raw_Theme_ID as string]);
      const General_Design_Was_Button_Only =
        Boolean(Raw_Design_ID) &&
        Boolean(Button.Custom[Raw_Design_ID as string]) &&
        !Container.Custom[Raw_Design_ID as string];
      const General_Theme_Was_Button_Only =
        Button_Has_Raw_Custom_Theme && !General_Has_Raw_Custom_Theme;

      if (General_Design_Was_Button_Only || General_Theme_Was_Button_Only) {
        const Is_Built_In_Button_Theme =
          Requested_Theme === "Automatic" ||
          Requested_Theme === "Light" ||
          Requested_Theme === "Dark";
        Button = {
          ...Button,
          Selection: {
            Design: Button_Design_ID,
            Theme:
              Is_Built_In_Button_Theme
                ? Requested_Theme
                : Button_Has_Raw_Custom_Theme
                  ? (Raw_Theme_ID as UI_Custom_Theme_ID)
                  : "Automatic",
          },
        };
      }
    }

    return {
      ...Defaults,
      ...Stored,
      Version: UI_STORAGE_VERSION,
      Design,
      Theme,
      Catalog,
      General: Sanitize_General(Stored.General),
      Page_Transition,
      Element: {
        ...Raw_Element,
        Container,
        Button,
        Accordion,
        Segmented_Control,
      },
    } as UI_Storage;
  }

  const Defaults = Create_Default_UI_Storage();
  const Legacy_Selection = Migrate_Legacy_Design_And_Theme();
  const Container = Load_Legacy_Container();
  const Button = Load_Legacy_Button();
  const Accordion = Load_Legacy_Accordion();
  const Segmented_Control = Create_Default_Segmented_Control_Storage();
  const Page_Transition = Load_Legacy_Page_Transition();
  const Catalog = Complete_Catalog_From_Elements(
    Defaults.Catalog,
    Container,
    Button,
    Accordion,
    Segmented_Control
  );

  return {
    ...Defaults,
    ...Legacy_Selection,
    Catalog,
    General: Load_Legacy_General(),
    Page_Transition,
    Element: {
      ...Defaults.Element,
      Container,
      Button,
      Accordion,
      Segmented_Control,
    },
  };
};

/** Persist the complete UI object under the single key "UI". */
export const Save_UI_Storage = (Storage: UI_Storage): boolean => {
  if (typeof window === "undefined") return false;

  try {
    window.localStorage.setItem(
      UI_STORAGE_KEY,
      JSON.stringify({ ...Storage, Version: UI_STORAGE_VERSION })
    );
    return true;
  } catch (Error) {
    console.error("Could not save central UI storage:", Error);
    return false;
  }
};

/** Apply the only settings that are editable while Design = System. */
export const Apply_Container_System_Overrides = (
  Base: Container_Configuration,
  Overrides: UI_Container_System_Overrides
): Container_Configuration => ({
  ...Base,
  ...(Overrides.Padding ? { Padding: { ...Base.Padding, ...Overrides.Padding } } : {}),
  ...(Overrides.Margin ? { Margin: { ...Base.Margin, ...Overrides.Margin } } : {}),
});