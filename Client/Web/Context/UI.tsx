import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";

import type {
  Button_Configuration_Map,
  Theme_Mode,
  Button_Variant,
  Button_State,
  Spacing_Configuration,
} from "@Web/Component/UI/Button/Types";
import { Default_Button_Configuration } from "@Web/Component/UI/Button/Preset/Default";

import type {
  Container_Configuration,
  Container_Configuration_Map,
} from "@Web/Component/UI/Container/Types";
import { Default_Container_Configuration } from "@Web/Component/UI/Container/Preset/Default";

import type {
  Accordion_Configuration,
  Accordion_Configuration_Map,
  Accordion_Size,
  Accordion_Theme_Configuration,
} from "@Web/Component/UI/Accordion/Types";
import { Default_Accordion_Configuration } from "@Web/Component/UI/Accordion/Preset/Default";
import type { Segmented_Control_Configuration_Map } from "@Web/Component/UI/Segmented_Control/Types";

import {
  type Page_Transition_Type,
  type Page_Transition_Type_Configuration_Map,
  type Page_Transition_Configuration_Map,
} from "@Web/Component/UI/Page_Transition/Types";
import {
  Default_Page_Transition_Configuration,
} from "@Web/Component/UI/Page_Transition/Preset/Default";

import { Layout } from "@Web/Component/UI/Layout/Index";

import {
  Apply_Container_System_Overrides,
  Create_Default_UI_Storage,
  Load_UI_Storage,
  Resolve_UI_Color_Mode,
  Save_UI_Storage,
  type UI_Color_Mode,
  type UI_Container_Element_Storage,
  type UI_Container_System_Overrides,
  type UI_Button_Element_Storage,
  type UI_Button_System_Overrides,
  type UI_Button_Theme_Configuration,
  type UI_Accordion_Element_Storage,
  type UI_Segmented_Control_Element_Storage,
  type UI_Segmented_Control_Theme_Configuration,
  type UI_Custom_Design_ID,
  type UI_Custom_Theme_ID,
  type UI_Design_Configuration,
  type UI_Design_Selection,
  type UI_Element_Selection,
  type UI_General_Settings,
  type UI_Storage,
  type UI_Theme_Selection,
} from "@Web/Context/UI_Storage";

/* -------------------------------------------------------------------------- */
/* Compatibility types                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Temporary compatibility type for existing settings screens/components.
 * New code should use Design + Theme_Selection instead.
 */
export type Theme_Preference = "light" | "dark" | "auto";
export type Text_Size = UI_General_Settings["textSize"];

/**
 * Renderer choice for this Web project only.
 * System = unstyled/browser-native HTML controls; Default/Custom = our React UI.
 * Native iOS and Android renderers will be implemented in their own projects.
 */
export type UI_Web_Renderer = "Browser_Native" | "Custom_React";

export const UI_Text_Scale_Min = 0.85;
export const UI_Text_Scale_Max = 1.5;

/* -------------------------------------------------------------------------- */
/* Existing Button and Accordion storage                                      */
/* -------------------------------------------------------------------------- */

const OPTIONAL_KEYS = [
  "Has_Shadow",
  "Shadow",
  "Transparency",
  "Cursor",
  "Transform",
  "Transition",
  "Typography",
  "Glass_Inner_Shadow",
  "Glass_Backdrop_Filter",
  "Backdrop_Filter_Url",
  "Title_In_Container",
  "Title_Position",
  "Title_Align",
];

const Is_Plain_Object = (
  Value: unknown
): Value is Record<string, unknown> =>
  typeof Value === "object" && Value !== null && !Array.isArray(Value);

/**
 * Merge legacy component settings with their preset defaults. This remains
 * for Accordion until that element moves into UI/Element.
 */
export function Deep_Merge<T>(Base: T, Override: unknown): T {
  if (Is_Plain_Object(Base)) {
    if (!Is_Plain_Object(Override)) return Base;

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
      } else if (Is_Plain_Object(Value)) {
        Result[Key] = {
          ...(Is_Plain_Object(Result[Key])
            ? (Result[Key] as Record<string, unknown>)
            : {}),
          ...Value,
        };
      }
    }

    return Result as T;
  }

  return Override !== undefined && typeof Override === typeof Base
    ? (Override as T)
    : Base;
}

const Load_Legacy_Saved = <T,>(Key: string, Base: T): T | null => {
  try {
    const Raw = window.localStorage.getItem(Key);
    if (!Raw) return null;
    return Deep_Merge(Base, JSON.parse(Raw));
  } catch (Error) {
    console.error(`Could not load legacy UI settings from "${Key}":`, Error);
    return null;
  }
};

const Save_Legacy_Saved = (Key: string, Value: unknown) => {
  try {
    window.localStorage.setItem(Key, JSON.stringify(Value));
  } catch (Error) {
    console.error(`Could not save legacy UI settings to "${Key}":`, Error);
  }
};

const Clone = <T,>(Value: T): T =>
  JSON.parse(JSON.stringify(Value)) as T;

/* -------------------------------------------------------------------------- */
/* System preference detection                                                */
/* -------------------------------------------------------------------------- */

const DARK_QUERY = "(prefers-color-scheme: dark)";

const Get_System_Theme = (): UI_Color_Mode => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "Light";
  }

  try {
    return window.matchMedia(DARK_QUERY).matches ? "Dark" : "Light";
  } catch {
    return "Light";
  }
};

// Deliberately no user-agent / device-vendor detection here. This is the Web
// renderer: System means browser-native HTML regardless of whether the page is
// opened in Safari, Chrome, Samsung Internet, or another browser.

const Create_ID = (Prefix: string): string => {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return `${Prefix}_${crypto.randomUUID()}`;
    }
  } catch {
    // Use the local fallback below when crypto is unavailable.
  }

  return `${Prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 12)}`;
};

/* -------------------------------------------------------------------------- */
/* Container helpers                                                          */
/* -------------------------------------------------------------------------- */

const Copy_Container_Configuration = (
  Configuration: Container_Configuration
): Container_Configuration => ({
  ...Configuration,
  Padding: { ...Configuration.Padding },
  Margin: { ...Configuration.Margin },
});

const Get_Container_Design_Configuration = (
  Container: UI_Container_Element_Storage,
  Design: UI_Design_Selection
): UI_Design_Configuration<Container_Configuration> => {
  if (Design === "System" || Design === "Default") return Container.Default;
  return Container.Custom[Design] ?? Container.Default;
};

const Get_Custom_Theme_Base_Mode = (
  Storage: UI_Storage
): UI_Color_Mode | undefined => {
  const Theme = Storage.Theme;
  if (Theme === "Automatic" || Theme === "Light" || Theme === "Dark") {
    return undefined;
  }

  const Design = Get_Container_Design_Configuration(
    Storage.Element.Container,
    Storage.Design
  );
  return Design.Custom_Themes[Theme]?.Base_Mode ??
    Storage.Catalog.Themes[
      Storage.Design === "System" ? "Default" : Storage.Design
    ]?.[Theme]?.Base_Mode;
};

const Get_Resolved_Container_Configuration = (
  Storage: UI_Storage
): Container_Configuration_Map => {
  const Container = Storage.Element.Container;
  const Design = Get_Container_Design_Configuration(Container, Storage.Design);

  let Light = Copy_Container_Configuration(Design.Light);
  let Dark = Copy_Container_Configuration(Design.Dark);

  // System currently uses the Default visual configuration as its fallback.
  // Platform-specific System styling will be added when Container is migrated.
  if (Storage.Design === "System") {
    Light = Apply_Container_System_Overrides(Light, Container.System.Overrides);
    Dark = Apply_Container_System_Overrides(Dark, Container.System.Overrides);
  }

  // A custom Theme is a named color mode inside the selected Design. Its
  // Base_Mode tells the resolver which Light/Dark branch it replaces.
  if (
    Storage.Theme !== "Automatic" &&
    Storage.Theme !== "Light" &&
    Storage.Theme !== "Dark"
  ) {
    const Custom_Theme = Design.Custom_Themes[Storage.Theme];
    if (Custom_Theme) {
      if (Custom_Theme.Base_Mode === "Light") {
        Light = Copy_Container_Configuration(Custom_Theme.Configuration);
      } else {
        Dark = Copy_Container_Configuration(Custom_Theme.Configuration);
      }
    }
  }

  return { Light, Dark };
};

const Copy_Button_Theme_Configuration = (
  Configuration: UI_Button_Theme_Configuration
): UI_Button_Theme_Configuration =>
  JSON.parse(JSON.stringify(Configuration)) as UI_Button_Theme_Configuration;

const Get_Button_Design_Configuration = (
  Button: UI_Button_Element_Storage | null | undefined,
  Design: UI_Design_Selection
): UI_Design_Configuration<UI_Button_Theme_Configuration> => {
  // Older central UI records may not contain Element.Button yet. Always
  // resolve against a complete default shape instead of crashing the provider.
  const Default_Button = Create_Default_UI_Storage().Element.Button;
  const Safe_Button = Button ?? Default_Button;
  const Default_Design = Safe_Button.Default ?? Default_Button.Default;

  if (Design === "System" || Design === "Default") return Default_Design;
  return Safe_Button.Custom?.[Design] ?? Default_Design;
};

const Get_Resolved_Button_Customization = (
  Storage: UI_Storage
): Button_Configuration_Map => {
  const Default_Design = Create_Default_UI_Storage().Element.Button.Default;
  const Design = Get_Button_Design_Configuration(
    Storage.Element?.Button,
    Storage.Design
  );
  const Result: Button_Configuration_Map = {
    Light: Copy_Button_Theme_Configuration(Design.Light ?? Default_Design.Light),
    Dark: Copy_Button_Theme_Configuration(Design.Dark ?? Default_Design.Dark),
  };

  if (
    Storage.Theme !== "Automatic" &&
    Storage.Theme !== "Light" &&
    Storage.Theme !== "Dark"
  ) {
    const Custom_Theme = Design.Custom_Themes?.[Storage.Theme];
    if (Custom_Theme?.Configuration) {
      Result[Custom_Theme.Base_Mode] = Copy_Button_Theme_Configuration(
        Custom_Theme.Configuration
      );
    }
  }

  return Result;
};

const Get_Accordion_Design_Configuration = (
  Accordion: UI_Accordion_Element_Storage | null | undefined,
  Design: UI_Design_Selection
): UI_Design_Configuration<Accordion_Theme_Configuration> => {
  const Defaults = Create_Default_UI_Storage().Element.Accordion;
  const Safe = Accordion ?? Defaults;
  if (Design === "System" || Design === "Default") return Safe.Default ?? Defaults.Default;
  return Safe.Custom?.[Design] ?? Safe.Default ?? Defaults.Default;
};

const Get_Accordion_Selection = (Storage: UI_Storage): UI_Element_Selection => {
  const Accordion = Storage.Element.Accordion;
  const Saved = Accordion.Selection ?? { Design: Storage.Design, Theme: Storage.Theme };
  const Design = Saved.Design === "System" || Saved.Design === "Default" || Boolean(Accordion.Custom[Saved.Design]) ? Saved.Design : "Default";
  const Design_Config = Get_Accordion_Design_Configuration(Accordion, Design);
  const Built_In = Saved.Theme === "Automatic" || Saved.Theme === "Light" || Saved.Theme === "Dark";
  const Has_Custom = Design !== "System" && Boolean(Design_Config.Custom_Themes[Saved.Theme]);
  return { Design, Theme: Built_In || Has_Custom ? Saved.Theme : "Automatic" };
};

const Get_Resolved_Accordion_Customization = (Storage: UI_Storage): Accordion_Configuration_Map => {
  const Defaults = Create_Default_UI_Storage().Element.Accordion.Default;
  const Selection = Get_Accordion_Selection(Storage);
  const Design = Get_Accordion_Design_Configuration(Storage.Element.Accordion, Selection.Design);
  const Result: Accordion_Configuration_Map = {
    Light: Clone(Design.Light ?? Defaults.Light),
    Dark: Clone(Design.Dark ?? Defaults.Dark),
  };
  if (Selection.Theme !== "Automatic" && Selection.Theme !== "Light" && Selection.Theme !== "Dark") {
    const Custom = Design.Custom_Themes[Selection.Theme];
    if (Custom) Result[Custom.Base_Mode] = Clone(Custom.Configuration);
  }
  return Result;
};

const Get_Segmented_Control_Design_Configuration = (
  Element: UI_Segmented_Control_Element_Storage | null | undefined,
  Design: UI_Design_Selection
): UI_Design_Configuration<UI_Segmented_Control_Theme_Configuration> => {
  const Defaults = Create_Default_UI_Storage().Element.Segmented_Control;
  const Safe = Element ?? Defaults;
  if (Design === "System" || Design === "Default") return Safe.Default ?? Defaults.Default;
  return Safe.Custom?.[Design] ?? Safe.Default ?? Defaults.Default;
};

const Get_Segmented_Control_Selection = (Storage: UI_Storage): UI_Element_Selection => {
  const Element = Storage.Element.Segmented_Control;
  const Saved = Element.Selection ?? { Design: Storage.Design, Theme: Storage.Theme };
  const Design = Saved.Design === "System" || Saved.Design === "Default" || Boolean(Element.Custom[Saved.Design]) ? Saved.Design : "Default";
  const Design_Config = Get_Segmented_Control_Design_Configuration(Element, Design);
  const Built_In = Saved.Theme === "Automatic" || Saved.Theme === "Light" || Saved.Theme === "Dark";
  const Has_Custom = Design !== "System" && Boolean(Design_Config.Custom_Themes[Saved.Theme]);
  return { Design, Theme: Built_In || Has_Custom ? Saved.Theme : "Automatic" };
};

const Get_Resolved_Segmented_Control_Customization = (Storage: UI_Storage): Segmented_Control_Configuration_Map => {
  const Defaults = Create_Default_UI_Storage().Element.Segmented_Control.Default;
  const Selection = Get_Segmented_Control_Selection(Storage);
  const Design = Get_Segmented_Control_Design_Configuration(Storage.Element.Segmented_Control, Selection.Design);
  const Result: Segmented_Control_Configuration_Map = {
    Light: Clone(Design.Light ?? Defaults.Light),
    Dark: Clone(Design.Dark ?? Defaults.Dark),
  };
  if (Selection.Theme !== "Automatic" && Selection.Theme !== "Light" && Selection.Theme !== "Dark") {
    const Custom = Design.Custom_Themes[Selection.Theme];
    if (Custom) Result[Custom.Base_Mode] = Clone(Custom.Configuration);
  }
  return Result;
};

const Update_Segmented_Control_Custom_Theme_Name = (
  Element: UI_Segmented_Control_Element_Storage,
  Design_ID: "Default" | UI_Custom_Design_ID,
  Theme_ID: UI_Custom_Theme_ID,
  Name: string
): UI_Segmented_Control_Element_Storage => {
  const Design = Design_ID === "Default" ? Element.Default : Element.Custom[Design_ID];
  const Existing = Design?.Custom_Themes[Theme_ID];
  if (!Design || !Existing) return Element;
  const Updated = { ...Design, Custom_Themes: { ...Design.Custom_Themes, [Theme_ID]: { ...Existing, Name } } };
  return Design_ID === "Default" ? { ...Element, Default: Updated } : { ...Element, Custom: { ...Element.Custom, [Design_ID]: Updated } };
};

const Remove_Segmented_Control_Custom_Theme = (
  Element: UI_Segmented_Control_Element_Storage,
  Design_ID: "Default" | UI_Custom_Design_ID,
  Theme_ID: UI_Custom_Theme_ID
): UI_Segmented_Control_Element_Storage => {
  const Design = Design_ID === "Default" ? Element.Default : Element.Custom[Design_ID];
  if (!Design?.Custom_Themes[Theme_ID]) return Element;
  const Custom_Themes = { ...Design.Custom_Themes }; delete Custom_Themes[Theme_ID];
  const Updated = { ...Design, Custom_Themes };
  return Design_ID === "Default" ? { ...Element, Default: Updated } : { ...Element, Custom: { ...Element.Custom, [Design_ID]: Updated } };
};

const Update_Accordion_Custom_Theme_Name = (
  Accordion: UI_Accordion_Element_Storage,
  Design_ID: "Default" | UI_Custom_Design_ID,
  Theme_ID: UI_Custom_Theme_ID,
  Name: string
): UI_Accordion_Element_Storage => {
  const Design = Design_ID === "Default" ? Accordion.Default : Accordion.Custom[Design_ID];
  const Existing = Design?.Custom_Themes[Theme_ID];
  if (!Design || !Existing) return Accordion;
  const Updated = { ...Design, Custom_Themes: { ...Design.Custom_Themes, [Theme_ID]: { ...Existing, Name } } };
  return Design_ID === "Default" ? { ...Accordion, Default: Updated } : { ...Accordion, Custom: { ...Accordion.Custom, [Design_ID]: Updated } };
};

const Remove_Accordion_Custom_Theme = (
  Accordion: UI_Accordion_Element_Storage,
  Design_ID: "Default" | UI_Custom_Design_ID,
  Theme_ID: UI_Custom_Theme_ID
): UI_Accordion_Element_Storage => {
  const Design = Design_ID === "Default" ? Accordion.Default : Accordion.Custom[Design_ID];
  if (!Design?.Custom_Themes[Theme_ID]) return Accordion;
  const Remaining = { ...Design.Custom_Themes }; delete Remaining[Theme_ID];
  const Updated = { ...Design, Custom_Themes: Remaining };
  return Design_ID === "Default" ? { ...Accordion, Default: Updated } : { ...Accordion, Custom: { ...Accordion.Custom, [Design_ID]: Updated } };
};

const Update_Button_Custom_Theme_Name = (
  Button: UI_Button_Element_Storage,
  Design_ID: "Default" | UI_Custom_Design_ID,
  Theme_ID: UI_Custom_Theme_ID,
  Name: string
): UI_Button_Element_Storage => {
  const Design = Design_ID === "Default" ? Button.Default : Button.Custom[Design_ID];
  const Existing = Design?.Custom_Themes[Theme_ID];
  if (!Design || !Existing) return Button;
  const Updated_Design = {
    ...Design,
    Custom_Themes: {
      ...Design.Custom_Themes,
      [Theme_ID]: { ...Existing, Name },
    },
  };
  return Design_ID === "Default"
    ? { ...Button, Default: Updated_Design }
    : { ...Button, Custom: { ...Button.Custom, [Design_ID]: Updated_Design } };
};

const Remove_Button_Custom_Theme_From_Storage = (
  Button: UI_Button_Element_Storage,
  Design_ID: "Default" | UI_Custom_Design_ID,
  Theme_ID: UI_Custom_Theme_ID
): UI_Button_Element_Storage => {
  const Design = Design_ID === "Default" ? Button.Default : Button.Custom[Design_ID];
  if (!Design?.Custom_Themes[Theme_ID]) return Button;
  const Remaining = { ...Design.Custom_Themes };
  delete Remaining[Theme_ID];
  const Updated_Design = { ...Design, Custom_Themes: Remaining };
  return Design_ID === "Default"
    ? { ...Button, Default: Updated_Design }
    : { ...Button, Custom: { ...Button.Custom, [Design_ID]: Updated_Design } };
};

const Update_Container_Custom_Theme_Name = (
  Container: UI_Container_Element_Storage,
  Design_ID: "Default" | UI_Custom_Design_ID,
  Theme_ID: UI_Custom_Theme_ID,
  Name: string
): UI_Container_Element_Storage => {
  const Design = Design_ID === "Default" ? Container.Default : Container.Custom[Design_ID];
  const Existing = Design?.Custom_Themes[Theme_ID];
  if (!Design || !Existing) return Container;
  const Updated_Design = {
    ...Design,
    Custom_Themes: {
      ...Design.Custom_Themes,
      [Theme_ID]: { ...Existing, Name },
    },
  };
  return Design_ID === "Default"
    ? { ...Container, Default: Updated_Design }
    : { ...Container, Custom: { ...Container.Custom, [Design_ID]: Updated_Design } };
};

const Delete_Container_Custom_Theme = (
  Container: UI_Container_Element_Storage,
  Design_ID: "Default" | UI_Custom_Design_ID,
  Theme_ID: UI_Custom_Theme_ID
): UI_Container_Element_Storage => {
  const Design = Design_ID === "Default" ? Container.Default : Container.Custom[Design_ID];
  if (!Design?.Custom_Themes[Theme_ID]) return Container;
  const Remaining = { ...Design.Custom_Themes };
  delete Remaining[Theme_ID];
  const Updated_Design = { ...Design, Custom_Themes: Remaining };
  return Design_ID === "Default"
    ? { ...Container, Default: Updated_Design }
    : { ...Container, Custom: { ...Container.Custom, [Design_ID]: Updated_Design } };
};

const Has_Container_Custom_Theme = (
  Container: UI_Container_Element_Storage,
  Design_ID: "Default" | UI_Custom_Design_ID,
  Theme_ID: UI_Custom_Theme_ID
): boolean => {
  const Design = Design_ID === "Default" ? Container.Default : Container.Custom[Design_ID];
  return Boolean(Design?.Custom_Themes[Theme_ID]);
};

const Has_Button_Custom_Theme = (
  Button: UI_Button_Element_Storage,
  Design_ID: "Default" | UI_Custom_Design_ID,
  Theme_ID: UI_Custom_Theme_ID
): boolean => {
  const Design = Design_ID === "Default" ? Button.Default : Button.Custom[Design_ID];
  return Boolean(Design?.Custom_Themes[Theme_ID]);
};

const Follow_General = (Storage: UI_Storage): UI_Storage => ({
  ...Storage,
  Element: {
    ...Storage.Element,
    Button: { ...Storage.Element.Button, Selection: undefined },
  },
});

/**
 * Resolve Button's own selection. An unset selection follows General, while an
 * explicit selection remains independent from later General preference changes.
 */
const Get_Button_Selection = (Storage: UI_Storage): UI_Element_Selection => {
  const Button = Storage.Element.Button;
  const Saved = Button.Selection ?? { Design: Storage.Design, Theme: Storage.Theme };
  const Design =
    Saved.Design === "System" ||
    Saved.Design === "Default" ||
    Boolean(Button.Custom[Saved.Design])
      ? Saved.Design
      : "Default";

  const Is_Built_In_Theme =
    Saved.Theme === "Automatic" || Saved.Theme === "Light" || Saved.Theme === "Dark";
  const Has_Custom_Theme =
    Design !== "System" &&
    Boolean(Get_Button_Design_Configuration(Button, Design).Custom_Themes[Saved.Theme]);

  return {
    Design,
    Theme: Is_Built_In_Theme || Has_Custom_Theme ? Saved.Theme : "Automatic",
  };
};

/* -------------------------------------------------------------------------- */
/* Context type                                                               */
/* -------------------------------------------------------------------------- */

export interface UI_Context_Type {
  /** Full central storage object, including migrated Button and Accordion. */
  Storage: UI_Storage;

  /** New global Design + Theme choices. */
  Design: UI_Design_Selection;
  Theme_Selection: UI_Theme_Selection;
  /** Selected design remains a preference; Web-specific rendering is separate. */
  Resolved_Design: UI_Design_Selection;
  Resolved_Renderer: UI_Web_Renderer;
  Resolved_Theme: Theme_Mode;
  Set_Design: (Value: UI_Design_Selection) => void;
  Set_Theme_Selection: (Value: UI_Theme_Selection) => void;

  /** Legacy aliases kept for existing settings screens/components. */
  theme: Theme_Preference;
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
  UI_Text_Scale: number;
  Set_UI_Text_Scale: (Value: number) => void;

  // Page Transition
  Page_Transition_Enabled: boolean;
  Set_Page_Transition_Enabled: (Value: boolean) => void;
  Page_Transition_Type: Page_Transition_Type;
  Set_Page_Transition_Type: (Value: Page_Transition_Type) => void;
  Page_Transition_Customization: Page_Transition_Configuration_Map;
  Resolved_Page_Transition_Customization: Page_Transition_Configuration_Map;
  Update_Page_Transition_Property: <
    T extends Page_Transition_Type,
    K extends keyof Page_Transition_Type_Configuration_Map[T]
  >(
    Theme: Theme_Mode,
    Type: T,
    Key: K,
    Value: Page_Transition_Type_Configuration_Map[T][K]
  ) => void;
  Reset_Page_Transition: () => void;

  // Container: compatibility view retained for older consumers.
  Container_Customization: Container_Configuration_Map;
  /** Resolved Design/Theme configuration used by the Web Container renderer. */
  Resolved_Container_Customization: Container_Configuration_Map;
  Update_Container_Single_Property: <
    K extends keyof Container_Configuration
  >(
    Theme: Theme_Mode,
    Key: K,
    Value: Container_Configuration[K]
  ) => void;
  Update_Container_Design_Property: <
    K extends keyof Container_Configuration
  >(
    Design_ID: "Default" | UI_Custom_Design_ID,
    Theme: Theme_Mode,
    Key: K,
    Value: Container_Configuration[K]
  ) => void;
  Update_Container_Custom_Theme_Property: <
    K extends keyof Container_Configuration
  >(
    Design_ID: "Default" | UI_Custom_Design_ID,
    Theme_ID: UI_Custom_Theme_ID,
    Key: K,
    Value: Container_Configuration[K]
  ) => void;
  Update_Container_System_Override: (
    Key: keyof UI_Container_System_Overrides,
    Value: Container_Configuration["Padding"] | Container_Configuration["Margin"]
  ) => void;
  Set_Container_Full_Configuration: (
    New_Config: Container_Configuration_Map
  ) => void;
  Reset_Container_To_Defaults: () => void;

  // Button has an optional element-level Design / Theme selection.
  Button_Customization: Button_Configuration_Map;
  Resolved_Button_Customization: Button_Configuration_Map;
  Button_Selection: UI_Element_Selection;
  Button_Resolved_Theme: Theme_Mode;
  Set_Button_Selection: (Change: Partial<UI_Element_Selection>) => void;
  Reset_Button_Selection_To_General: () => void;
  Create_Button_Custom_Design: (Name: string) => void;
  Delete_Button_Custom_Design: (ID: UI_Custom_Design_ID) => void;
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
  Update_Button_Design_Property: <
    S extends Button_State,
    K extends keyof Button_Configuration_Map[Theme_Mode][Button_Variant][S]
  >(
    Design_ID: "Default" | UI_Custom_Design_ID,
    Theme: Theme_Mode,
    Variant: Button_Variant,
    State: S,
    Key: K,
    Value: Button_Configuration_Map[Theme_Mode][Button_Variant][S][K]
  ) => void;
  Update_Button_Custom_Theme_Property: <
    S extends Button_State,
    K extends keyof Button_Configuration_Map[Theme_Mode][Button_Variant][S]
  >(
    Design_ID: "Default" | UI_Custom_Design_ID,
    Theme_ID: UI_Custom_Theme_ID,
    Variant: Button_Variant,
    State: S,
    Key: K,
    Value: Button_Configuration_Map[Theme_Mode][Button_Variant][S][K]
  ) => void;
  Update_Button_System_Override: (
    Key: keyof UI_Button_System_Overrides,
    Value: Spacing_Configuration
  ) => void;
  Reset_Button_System_Overrides: () => void;
  Set_Button_Full_Configuration: (New_Config: Button_Configuration_Map) => void;
  Reset_Button_To_Defaults: () => void;
  Accordion_Customization: Accordion_Configuration_Map;
  Resolved_Accordion_Customization: Accordion_Configuration_Map;
  Accordion_Selection: UI_Element_Selection;
  Accordion_Resolved_Theme: Theme_Mode;
  Set_Accordion_Selection: (Change: Partial<UI_Element_Selection>) => void;
  Reset_Accordion_Selection_To_General: () => void;
  Create_Accordion_Custom_Design: (Name: string) => void;
  Rename_Accordion_Custom_Design: (ID: UI_Custom_Design_ID, Name: string) => void;
  Delete_Accordion_Custom_Design: (ID: UI_Custom_Design_ID) => void;
  Update_Accordion_Design_Property: <K extends keyof Accordion_Configuration>(Design_ID: "Default" | UI_Custom_Design_ID, Theme: Theme_Mode, Size: Accordion_Size, Key: K, Value: Accordion_Configuration[K]) => void;
  Update_Accordion_Custom_Theme_Property: <K extends keyof Accordion_Configuration>(Design_ID: "Default" | UI_Custom_Design_ID, Theme_ID: UI_Custom_Theme_ID, Size: Accordion_Size, Key: K, Value: Accordion_Configuration[K]) => void;
  Create_Accordion_Custom_Theme: (Design_ID: "Default" | UI_Custom_Design_ID, Name: string, Base_Mode: UI_Color_Mode) => UI_Custom_Theme_ID;
  Rename_Accordion_Custom_Theme: (Design_ID: "Default" | UI_Custom_Design_ID, ID: UI_Custom_Theme_ID, Name: string) => void;
  Delete_Accordion_Custom_Theme: (Design_ID: "Default" | UI_Custom_Design_ID, ID: UI_Custom_Theme_ID) => void;
  Update_Accordion_Single_Property: <K extends keyof Accordion_Configuration>(Theme: Theme_Mode, Size: Accordion_Size, Key: K, Value: Accordion_Configuration[K]) => void;
  Set_Accordion_Full_Configuration: (New_Config: Accordion_Configuration_Map) => void;
  Reset_Accordion_To_Defaults: () => void;

  Segmented_Control_Selection: UI_Element_Selection;
  Segmented_Control_Resolved_Theme: Theme_Mode;
  Resolved_Segmented_Control_Customization: Segmented_Control_Configuration_Map;
  Set_Segmented_Control_Selection: (Change: Partial<UI_Element_Selection>) => void;
  Create_Segmented_Control_Custom_Design: (Name: string) => void;
  Rename_Segmented_Control_Custom_Design: (ID: UI_Custom_Design_ID, Name: string) => void;
  Delete_Segmented_Control_Custom_Design: (ID: UI_Custom_Design_ID) => void;
  Update_Segmented_Control_Design_Property: <S extends keyof Segmented_Control_Configuration_Map[Theme_Mode], K extends keyof Segmented_Control_Configuration_Map[Theme_Mode][S]>(Design_ID: "Default" | UI_Custom_Design_ID, Theme: Theme_Mode, State: S, Key: K, Value: Segmented_Control_Configuration_Map[Theme_Mode][S][K]) => void;
  Update_Segmented_Control_Custom_Theme_Property: <S extends keyof Segmented_Control_Configuration_Map[Theme_Mode], K extends keyof Segmented_Control_Configuration_Map[Theme_Mode][S]>(Design_ID: "Default" | UI_Custom_Design_ID, Theme_ID: UI_Custom_Theme_ID, State: S, Key: K, Value: Segmented_Control_Configuration_Map[Theme_Mode][S][K]) => void;
  Create_Segmented_Control_Custom_Theme: (Design_ID: "Default" | UI_Custom_Design_ID, Name: string, Base_Mode: UI_Color_Mode, Source_Configuration?: UI_Segmented_Control_Theme_Configuration) => UI_Custom_Theme_ID;
  Rename_Segmented_Control_Custom_Theme: (Design_ID: "Default" | UI_Custom_Design_ID, ID: UI_Custom_Theme_ID, Name: string) => void;
  Delete_Segmented_Control_Custom_Theme: (Design_ID: "Default" | UI_Custom_Design_ID, ID: UI_Custom_Theme_ID) => void;
  Reset_Segmented_Control_To_Defaults: () => void;

  // Custom Design / Theme catalog operations (Container is the first element).
  Create_Custom_Design: (Name: string) => UI_Custom_Design_ID;
  Rename_Custom_Design: (ID: UI_Custom_Design_ID, Name: string) => void;
  Delete_Custom_Design: (ID: UI_Custom_Design_ID) => void;
  Create_Custom_Theme: (
    Design_ID: "Default" | UI_Custom_Design_ID,
    Name: string,
    Base_Mode: UI_Color_Mode
  ) => UI_Custom_Theme_ID;
  Rename_Custom_Theme: (
    Design_ID: "Default" | UI_Custom_Design_ID,
    ID: UI_Custom_Theme_ID,
    Name: string
  ) => void;
  Delete_Custom_Theme: (
    Design_ID: "Default" | UI_Custom_Design_ID,
    ID: UI_Custom_Theme_ID
  ) => void;
  Create_Button_Custom_Theme: (
    Design_ID: "Default" | UI_Custom_Design_ID,
    Name: string,
    Base_Mode: UI_Color_Mode,
    Source_Configuration?: UI_Button_Theme_Configuration
  ) => UI_Custom_Theme_ID;
  Rename_Button_Custom_Theme: (
    Design_ID: "Default" | UI_Custom_Design_ID,
    ID: UI_Custom_Theme_ID,
    Name: string
  ) => void;
  Delete_Button_Custom_Theme: (
    Design_ID: "Default" | UI_Custom_Design_ID,
    ID: UI_Custom_Theme_ID
  ) => void;

  Reset_To_Defaults: () => void;
}

/* -------------------------------------------------------------------------- */
/* Context and Provider                                                       */
/* -------------------------------------------------------------------------- */

const UI_Context = createContext<UI_Context_Type | undefined>(undefined);

export const UI_Provider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  // The central UI object loads/migrates General, Container, Button,
  // Accordion, Page Transition and Theme settings without deleting old keys.
  const [Storage, Set_Storage] = useState<UI_Storage>(() => {
    const Loaded = Load_UI_Storage();
    const Defaults = Create_Default_UI_Storage();

    // Defensive shape completion for an older/incomplete saved UI object.
    // Load_UI_Storage normally performs this migration; this final guard keeps
    // the provider safe if a partially-written record is encountered.
    return {
      ...Loaded,
      Page_Transition: Loaded.Page_Transition ?? Defaults.Page_Transition,
      Element: {
        ...Loaded.Element,
        Container: Loaded.Element?.Container ?? Defaults.Element.Container,
        Button: Loaded.Element?.Button ?? Defaults.Element.Button,
        Accordion: Loaded.Element?.Accordion ?? Defaults.Element.Accordion,
        Segmented_Control: Loaded.Element?.Segmented_Control ?? Defaults.Element.Segmented_Control,
      },
    };
  });

  // All migrated UI settings are now persisted through one LocalStorage key.
  useEffect(() => {
    Save_UI_Storage(Storage);
  }, [Storage]);

  /* ---------------------------------------------------------------------- */
  /* System Design + Theme resolution                                        */
  /* ---------------------------------------------------------------------- */

  // In the Web app, Automatic follows the browser's system color preference.
  // It does not attempt to identify or imitate the device manufacturer's UI.
  const [System_Theme, Set_System_Theme] =
    useState<UI_Color_Mode>(Get_System_Theme);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const Media = window.matchMedia(DARK_QUERY);
    const On_Change = (Event: MediaQueryListEvent) => {
      Set_System_Theme(Event.matches ? "Dark" : "Light");
    };

    Set_System_Theme(Media.matches ? "Dark" : "Light");

    // Modern browsers use addEventListener; older Safari/WebViews expose the
    // legacy addListener API. Supporting both keeps Automatic reliable.
    if (typeof Media.addEventListener === "function") {
      Media.addEventListener("change", On_Change);
      return () => Media.removeEventListener("change", On_Change);
    }

    Media.addListener(On_Change);
    return () => Media.removeListener(On_Change);
  }, []);

  const Custom_Theme_Base_Mode = useMemo(
    () => Get_Custom_Theme_Base_Mode(Storage),
    [Storage]
  );

  const Resolved_Theme: Theme_Mode = useMemo(
    () =>
      Resolve_UI_Color_Mode(
        Storage.Theme,
        System_Theme,
        Custom_Theme_Base_Mode
      ),
    [Storage.Theme, System_Theme, Custom_Theme_Base_Mode]
  );

  // Do not resolve System to a vendor skin. In this Web project System is
  // always the browser-native renderer, while Default/Custom use our React UI.
  const Resolved_Design: UI_Design_Selection = Storage.Design;
  const Resolved_Renderer: UI_Web_Renderer =
    Storage.Design === "System" ? "Browser_Native" : "Custom_React";

  // Keep Tailwind/shadcn tokens in sync and expose renderer state to CSS.
  // The actual System component implementations will use native HTML controls
  // rather than these custom visual configurations.
  useEffect(() => {
    const Root = document.documentElement;
    const Is_Dark = Resolved_Theme === "Dark";

    Root.classList.toggle("dark", Is_Dark);
    Root.classList.toggle("light", !Is_Dark);
    Root.style.colorScheme = Is_Dark ? "dark" : "light";
    Root.dataset.uiDesign =
      Storage.Design === "System"
        ? "system"
        : Storage.Design === "Default"
          ? "default"
          : "custom";
    Root.dataset.uiRenderer =
      Resolved_Renderer === "Browser_Native" ? "browser-native" : "custom-react";
  }, [Resolved_Theme, Storage.Design, Resolved_Renderer]);

  const Set_Design = useCallback((Value: UI_Design_Selection) => {
    Set_Storage((Previous) => {
      if (Value === "System") {
        // General changes do not clear explicit element-level selections.
        const Is_Custom_Theme =
          Previous.Theme !== "Automatic" &&
          Previous.Theme !== "Light" &&
          Previous.Theme !== "Dark";
        return {
          ...Previous,
          Design: Value,
          Theme: Is_Custom_Theme ? "Automatic" : Previous.Theme,
        };
      }

      // General may only select designs implemented by its current renderer
      // (Container). A catalog entry alone may belong to Button only.
      if (Value !== "Default" && !Previous.Element.Container.Custom[Value]) {
        return Previous;
      }

      const Target_Design = Get_Container_Design_Configuration(
        Previous.Element.Container,
        Value
      );
      const Current_Theme = Previous.Theme;
      const Is_Built_In_Theme =
        Current_Theme === "Automatic" ||
        Current_Theme === "Light" ||
        Current_Theme === "Dark";
      const Theme_Still_Exists =
        Is_Built_In_Theme || Boolean(Target_Design.Custom_Themes[Current_Theme]);

      return {
        ...Previous,
        Design: Value,
        Theme: Theme_Still_Exists ? Current_Theme : "Automatic",
      };
    });
  }, []);

  const Set_Theme_Selection = useCallback((Value: UI_Theme_Selection) => {
    Set_Storage((Previous) => {
      if (Value === "Automatic" || Value === "Light" || Value === "Dark") {
        return { ...Previous, Theme: Value };
      }

      // General custom themes must have an actual Container configuration.
      // A shared catalog entry may have been created by Button only.
      if (Previous.Design === "System") return Previous;

      const Current_Design = Get_Container_Design_Configuration(
        Previous.Element.Container,
        Previous.Design
      );
      const Theme_Exists = Boolean(Current_Design.Custom_Themes[Value]);

      return Theme_Exists ? { ...Previous, Theme: Value } : Previous;
    });
  }, []);

  const theme: Theme_Preference =
    Storage.Theme === "Light"
      ? "light"
      : Storage.Theme === "Dark"
        ? "dark"
        : Storage.Theme === "Automatic"
          ? "auto"
          : Resolved_Theme.toLowerCase() as Theme_Preference;

  const Set_Theme = useCallback((New_Theme: Theme_Preference) => {
    const Theme_Value: UI_Theme_Selection =
      New_Theme === "light"
        ? "Light"
        : New_Theme === "dark"
          ? "Dark"
          : "Automatic";

    Set_Storage((Previous) => ({
      ...Previous,
      Theme: Theme_Value,
    }));
  }, []);

  /* ---------------------------------------------------------------------- */
  /* General + Accessibility                                                 */
  /* ---------------------------------------------------------------------- */

  const Set_General_Property = useCallback(
    <K extends keyof UI_General_Settings>(Key: K, Value: UI_General_Settings[K]) => {
      Set_Storage((Previous) => ({
        ...Previous,
        General: { ...Previous.General, [Key]: Value },
      }));
    },
    []
  );

  const Set_Text_Size = useCallback(
    (Value: Text_Size) => Set_General_Property("textSize", Value),
    [Set_General_Property]
  );
  const Set_High_Contrast = useCallback(
    (Value: boolean) => Set_General_Property("High_Contrast", Value),
    [Set_General_Property]
  );
  const Set_Reduce_Motion = useCallback(
    (Value: boolean) => Set_General_Property("Reduce_Motion", Value),
    [Set_General_Property]
  );
  const Set_Underline_Links = useCallback(
    (Value: boolean) => Set_General_Property("Underline_Links", Value),
    [Set_General_Property]
  );
  const Set_Screen_Reader_Hints = useCallback(
    (Value: boolean) => Set_General_Property("Screen_Reader_Hints", Value),
    [Set_General_Property]
  );
  const Set_UI_Text_Scale = useCallback(
    (Value: number) =>
      Set_General_Property(
        "UI_Text_Scale",
        Math.max(
          UI_Text_Scale_Min,
          Math.min(UI_Text_Scale_Max, Math.round(Value * 100) / 100)
        )
      ),
    [Set_General_Property]
  );

  useEffect(() => {
    const Root = document.documentElement;
    const General = Storage.General;

    Root.classList.toggle("hc", General.High_Contrast);
    Root.classList.toggle("high-contrast", General.High_Contrast);
    Root.classList.remove("text-sm", "text-md", "text-lg");
    Root.classList.add(`text-${General.textSize}`);
    Root.classList.toggle("reduce-motion", General.Reduce_Motion);
    Root.classList.toggle("underline-links", General.Underline_Links);
    Root.classList.toggle("sr-hints", General.Screen_Reader_Hints);
    Root.style.setProperty("--ui-text-scale", String(General.UI_Text_Scale));
  }, [Storage.General]);

  /* ---------------------------------------------------------------------- */
  /* Page Transition: independent Light / Dark configuration               */
  /* ---------------------------------------------------------------------- */

  const Page_Transition = Storage.Page_Transition;
  const Page_Transition_Customization = Page_Transition.Configuration;

  const Set_Page_Transition_Enabled = useCallback((Value: boolean) => {
    Set_Storage((Previous) => ({
      ...Previous,
      Page_Transition: { ...Previous.Page_Transition, Enabled: Value },
    }));
  }, []);

  const Set_Page_Transition_Type = useCallback((Value: Page_Transition_Type) => {
    Set_Storage((Previous) => ({
      ...Previous,
      Page_Transition: { ...Previous.Page_Transition, Type: Value },
    }));
  }, []);

  const Update_Page_Transition_Property = useCallback(
    <
      T extends Page_Transition_Type,
      K extends keyof Page_Transition_Type_Configuration_Map[T]
    >(
      Theme: Theme_Mode,
      Type: T,
      Key: K,
      Value: Page_Transition_Type_Configuration_Map[T][K]
    ) => {
      Set_Storage((Previous) => {
        const Current = Previous.Page_Transition;
        const Mode = Current.Configuration[Theme];
        const Updated_Mode = {
          ...Mode,
          [Type]: { ...Mode[Type], [Key]: Value },
        } as Page_Transition_Type_Configuration_Map;

        return {
          ...Previous,
          Page_Transition: {
            ...Current,
            Configuration: {
              ...Current.Configuration,
              [Theme]: Updated_Mode,
            },
          },
        };
      });
    },
    []
  );

  const Reset_Page_Transition = useCallback(() => {
    Set_Storage((Previous) => ({
      ...Previous,
      Page_Transition: {
        ...Previous.Page_Transition,
        Configuration: {
          Light: Clone(Default_Page_Transition_Configuration.Light),
          Dark: Clone(Default_Page_Transition_Configuration.Dark),
        },
      },
    }));
  }, []);

  /* ---------------------------------------------------------------------- */
  /* Container: central Design / Theme configuration                         */
  /* ---------------------------------------------------------------------- */

  // Keep the legacy configuration view available to older consumers while
  // the Container Appearance screen uses the Design / Theme-specific APIs.
  const Container_Customization = useMemo<Container_Configuration_Map>(
    () => ({
      Light: Storage.Element.Container.Default.Light,
      Dark: Storage.Element.Container.Default.Dark,
    }),
    [Storage.Element.Container.Default.Light, Storage.Element.Container.Default.Dark]
  );

  const Resolved_Container_Customization = useMemo(
    () => Get_Resolved_Container_Configuration(Storage),
    [Storage]
  );

  const Update_Container_Single_Property = useCallback(
    <K extends keyof Container_Configuration>(
      Theme: Theme_Mode,
      Key: K,
      Value: Container_Configuration[K]
    ) => {
      Set_Storage((Previous) => {
        const Current = Previous.Element.Container;
        return {
          ...Previous,
          Element: {
            ...Previous.Element,
            Container: {
              ...Current,
              Default: {
                ...Current.Default,
                [Theme]: {
                  ...Current.Default[Theme],
                  [Key]: Value,
                },
              },
            },
          },
        };
      });
    },
    []
  );

  const Update_Container_Design_Property = useCallback(
    <K extends keyof Container_Configuration>(
      Design_ID: "Default" | UI_Custom_Design_ID,
      Theme: Theme_Mode,
      Key: K,
      Value: Container_Configuration[K]
    ) => {
      Set_Storage((Previous) => {
        const Current = Previous.Element.Container;

        if (Design_ID === "Default") {
          return {
            ...Previous,
            Element: {
              ...Previous.Element,
              Container: {
                ...Current,
                Default: {
                  ...Current.Default,
                  [Theme]: {
                    ...Current.Default[Theme],
                    [Key]: Value,
                  },
                },
              },
            },
          };
        }

        const Existing_Design = Current.Custom[Design_ID];
        if (!Existing_Design) return Previous;

        return {
          ...Previous,
          Element: {
            ...Previous.Element,
            Container: {
              ...Current,
              Custom: {
                ...Current.Custom,
                [Design_ID]: {
                  ...Existing_Design,
                  [Theme]: {
                    ...Existing_Design[Theme],
                    [Key]: Value,
                  },
                },
              },
            },
          },
        };
      });
    },
    []
  );

  const Update_Container_Custom_Theme_Property = useCallback(
    <K extends keyof Container_Configuration>(
      Design_ID: "Default" | UI_Custom_Design_ID,
      Theme_ID: UI_Custom_Theme_ID,
      Key: K,
      Value: Container_Configuration[K]
    ) => {
      Set_Storage((Previous) => {
        const Container = Previous.Element.Container;

        if (Design_ID === "Default") {
          const Design = Container.Default;
          const Existing = Design.Custom_Themes[Theme_ID];
          if (!Existing) return Previous;

          return {
            ...Previous,
            Element: {
              ...Previous.Element,
              Container: {
                ...Container,
                Default: {
                  ...Design,
                  Custom_Themes: {
                    ...Design.Custom_Themes,
                    [Theme_ID]: {
                      ...Existing,
                      Configuration: {
                        ...Existing.Configuration,
                        [Key]: Value,
                      },
                    },
                  },
                },
              },
            },
          };
        }

        const Design = Container.Custom[Design_ID];
        if (!Design) return Previous;
        const Existing = Design.Custom_Themes[Theme_ID];
        if (!Existing) return Previous;

        return {
          ...Previous,
          Element: {
            ...Previous.Element,
            Container: {
              ...Container,
              Custom: {
                ...Container.Custom,
                [Design_ID]: {
                  ...Design,
                  Custom_Themes: {
                    ...Design.Custom_Themes,
                    [Theme_ID]: {
                      ...Existing,
                      Configuration: {
                        ...Existing.Configuration,
                        [Key]: Value,
                      },
                    },
                  },
                },
              },
            },
          },
        };
      });
    },
    []
  );

  const Update_Container_System_Override = useCallback(
    (
      Key: keyof UI_Container_System_Overrides,
      Value: Container_Configuration["Padding"] | Container_Configuration["Margin"]
    ) => {
      Set_Storage((Previous) => ({
        ...Previous,
        Element: {
          ...Previous.Element,
          Container: {
            ...Previous.Element.Container,
            System: {
              ...Previous.Element.Container.System,
              Overrides: {
                ...Previous.Element.Container.System.Overrides,
                [Key]: Value,
              },
            },
          },
        },
      }));
    },
    []
  );

  const Set_Container_Full_Configuration = useCallback(
    (New_Config: Container_Configuration_Map) => {
      Set_Storage((Previous) => ({
        ...Previous,
        Element: {
          ...Previous.Element,
          Container: {
            ...Previous.Element.Container,
            Default: {
              ...Previous.Element.Container.Default,
              Light: Copy_Container_Configuration(New_Config.Light),
              Dark: Copy_Container_Configuration(New_Config.Dark),
            },
          },
        },
      }));
    },
    []
  );

  const Reset_Container_To_Defaults = useCallback(() => {
    const Defaults = Create_Default_UI_Storage().Element.Container.Default;
    Set_Storage((Previous) => ({
      ...Previous,
      Element: {
        ...Previous.Element,
        Container: {
          ...Previous.Element.Container,
          Default: {
            ...Defaults,
            // Do not discard custom color themes attached to the Default design.
            Custom_Themes: Previous.Element.Container.Default.Custom_Themes,
          },
        },
      },
    }));
  }, []);

  /* ---------------------------------------------------------------------- */
  /* Button: central Design / Theme configuration                            */
  /* ---------------------------------------------------------------------- */

  const Button_Selection = useMemo(() => Get_Button_Selection(Storage), [Storage]);

  const Button_Resolved_Theme: Theme_Mode = Resolve_UI_Color_Mode(
    Button_Selection.Theme,
    System_Theme,
    Get_Button_Design_Configuration(Storage.Element.Button, Button_Selection.Design)
      .Custom_Themes[Button_Selection.Theme]?.Base_Mode
  );

  const Resolved_Button_Customization = useMemo(
    () => Get_Resolved_Button_Customization({ ...Storage, ...Button_Selection }),
    [Storage, Button_Selection]
  );

  const Set_Button_Selection = useCallback((Change: Partial<UI_Element_Selection>) => {
    Set_Storage((Previous) => {
      const Button = Previous.Element.Button;
      const Requested_Selection = {
        ...Get_Button_Selection(Previous),
        ...Change,
      };
      const Candidate_Storage: UI_Storage = {
        ...Previous,
        Element: {
          ...Previous.Element,
          Button: { ...Button, Selection: Requested_Selection },
        },
      };
      const Normalized_Selection = Get_Button_Selection(Candidate_Storage);

      return {
        ...Previous,
        Element: {
          ...Previous.Element,
          Button: { ...Button, Selection: Normalized_Selection },
        },
      };
    });
  }, []);

  const Reset_Button_Selection_To_General = useCallback(() => {
    Set_Storage((Previous) => Follow_General(Previous));
  }, []);

  // A Button-only design. The same name reuses the ID of other elements.
  const Create_Button_Custom_Design = useCallback(
    (Name: string) => {
      const Clean_Name = Name.trim();
      if (!Clean_Name) return;
      const Found = Object.entries(Storage.Catalog.Designs).find(
        ([, Entry]) => Entry.Name.toLowerCase() === Clean_Name.toLowerCase()
      );
      const ID = (Found?.[0] ?? Create_ID("design")) as UI_Custom_Design_ID;

      Set_Storage((Previous) => {
        const Button = Previous.Element.Button;
        const Source = Get_Button_Design_Configuration(
          Button,
          Get_Button_Selection(Previous).Design
        );
        return {
          ...Previous,
          Catalog: {
            ...Previous.Catalog,
            Designs: {
              ...Previous.Catalog.Designs,
              [ID]: Previous.Catalog.Designs[ID] ?? { Name: Clean_Name },
            },
          },
          Element: {
            ...Previous.Element,
            Button: {
              ...Button,
              Custom: {
                ...Button.Custom,
                [ID]: Button.Custom[ID] ?? {
                  Name: Clean_Name,
                  Light: Clone(Source.Light),
                  Dark: Clone(Source.Dark),
                  Custom_Themes: {},
                },
              },
              Selection: { Design: ID, Theme: "Automatic" },
            },
          },
        };
      });
    },
    [Storage.Catalog.Designs]
  );
  const Delete_Button_Custom_Design = useCallback((ID: UI_Custom_Design_ID) => {
    Set_Storage((Previous) => {
      const Button = Previous.Element.Button;
      if (!Button.Custom[ID]) return Previous;

      const Remaining_Button_Designs = { ...Button.Custom };
      delete Remaining_Button_Designs[ID];

      const Container_Still_Has_Design = Boolean(Previous.Element.Container.Custom[ID]);
      const Catalog_Designs = { ...Previous.Catalog.Designs };
      const Catalog_Themes = { ...Previous.Catalog.Themes };
      if (!Container_Still_Has_Design) {
        delete Catalog_Designs[ID];
        delete Catalog_Themes[ID];
      } else {
        // Remove catalog theme entries no longer implemented by either element.
        const Remaining_Themes = { ...(Catalog_Themes[ID] ?? {}) };
        const Container_Design = Previous.Element.Container.Custom[ID];
        for (const Theme_ID of Object.keys(Remaining_Themes)) {
          if (!Container_Design.Custom_Themes[Theme_ID]) {
            delete Remaining_Themes[Theme_ID];
          }
        }
        if (Object.keys(Remaining_Themes).length > 0) {
          Catalog_Themes[ID] = Remaining_Themes;
        } else {
          delete Catalog_Themes[ID];
        }
      }

      const Updated_Button: UI_Button_Element_Storage = {
        ...Button,
        Custom: Remaining_Button_Designs,
        Selection: Button.Selection?.Design === ID ? undefined : Button.Selection,
      };

      const Should_Reset_General_Design =
        Previous.Design === ID && !Container_Still_Has_Design;
      const Next_Storage: UI_Storage = {
        ...Previous,
        Design: Should_Reset_General_Design ? "Default" : Previous.Design,
        Theme: Should_Reset_General_Design ? "Automatic" : Previous.Theme,
        Catalog: { Designs: Catalog_Designs, Themes: Catalog_Themes },
        Element: {
          ...Previous.Element,
          Button: Updated_Button,
        },
      };

      return Next_Storage;
    });
  }, []);

  const Button_Customization = Resolved_Button_Customization;

  const Update_Button_Design_Property = useCallback(
    <
      S extends Button_State,
      K extends keyof Button_Configuration_Map[Theme_Mode][Button_Variant][S]
    >(
      Design_ID: "Default" | UI_Custom_Design_ID,
      Theme: Theme_Mode,
      Variant: Button_Variant,
      State: S,
      Key: K,
      Value: Button_Configuration_Map[Theme_Mode][Button_Variant][S][K]
    ) => {
      Set_Storage((Previous) => {
        const Button = Previous.Element.Button;
        const Design = Design_ID === "Default" ? Button.Default : Button.Custom[Design_ID];
        if (!Design) return Previous;

        const Updated_Theme = {
          ...Design[Theme],
          [Variant]: {
            ...Design[Theme][Variant],
            [State]: { ...Design[Theme][Variant][State], [Key]: Value },
          },
        } as UI_Button_Theme_Configuration;

        const Updated_Button: UI_Button_Element_Storage = Design_ID === "Default"
          ? { ...Button, Default: { ...Button.Default, [Theme]: Updated_Theme } }
          : {
              ...Button,
              Custom: { ...Button.Custom, [Design_ID]: { ...Design, [Theme]: Updated_Theme } },
            };

        return { ...Previous, Element: { ...Previous.Element, Button: Updated_Button } };
      });
    },
    []
  );

  const Update_Button_Custom_Theme_Property = useCallback(
    <
      S extends Button_State,
      K extends keyof Button_Configuration_Map[Theme_Mode][Button_Variant][S]
    >(
      Design_ID: "Default" | UI_Custom_Design_ID,
      Theme_ID: UI_Custom_Theme_ID,
      Variant: Button_Variant,
      State: S,
      Key: K,
      Value: Button_Configuration_Map[Theme_Mode][Button_Variant][S][K]
    ) => {
      Set_Storage((Previous) => {
        const Button = Previous.Element.Button;
        const Design = Design_ID === "Default" ? Button.Default : Button.Custom[Design_ID];
        const Existing = Design?.Custom_Themes[Theme_ID];
        if (!Design || !Existing) return Previous;

        const Updated_Configuration = {
          ...Existing.Configuration,
          [Variant]: {
            ...Existing.Configuration[Variant],
            [State]: { ...Existing.Configuration[Variant][State], [Key]: Value },
          },
        } as UI_Button_Theme_Configuration;
        const Updated_Design = {
          ...Design,
          Custom_Themes: {
            ...Design.Custom_Themes,
            [Theme_ID]: { ...Existing, Configuration: Updated_Configuration },
          },
        };
        const Updated_Button: UI_Button_Element_Storage = Design_ID === "Default"
          ? { ...Button, Default: Updated_Design }
          : { ...Button, Custom: { ...Button.Custom, [Design_ID]: Updated_Design } };

        return { ...Previous, Element: { ...Previous.Element, Button: Updated_Button } };
      });
    },
    []
  );

  const Update_Button_System_Override = useCallback(
    (Key: keyof UI_Button_System_Overrides, Value: Spacing_Configuration) => {
      Set_Storage((Previous) => ({
        ...Previous,
        Element: {
          ...Previous.Element,
          Button: {
            ...Previous.Element.Button,
            System: {
              ...Previous.Element.Button.System,
              Overrides: {
                ...Previous.Element.Button.System.Overrides,
                [Key]: { ...Value },
              },
            },
          },
        },
      }));
    },
    []
  );

  const Reset_Button_System_Overrides = useCallback(() => {
    Set_Storage((Previous) => ({
      ...Previous,
      Element: {
        ...Previous.Element,
        Button: {
          ...Previous.Element.Button,
          System: { Overrides: {} },
        },
      },
    }));
  }, []);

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
    ) => Update_Button_Design_Property("Default", Theme, Variant, State, Key, Value),
    [Update_Button_Design_Property]
  );

  const Set_Button_Full_Configuration = useCallback(
    (New_Config: Button_Configuration_Map) => {
      Set_Storage((Previous) => ({
        ...Previous,
        Element: {
          ...Previous.Element,
          Button: {
            ...Previous.Element.Button,
            Default: {
              ...Previous.Element.Button.Default,
              Light: Clone(New_Config.Light),
              Dark: Clone(New_Config.Dark),
            },
          },
        },
      }));
    },
    []
  );

  const Reset_Button_To_Defaults = useCallback(() => {
    const Defaults = Create_Default_UI_Storage().Element.Button.Default;
    Set_Storage((Previous) => ({
      ...Previous,
      Element: {
        ...Previous.Element,
        Button: {
          ...Previous.Element.Button,
          System: { Overrides: {} },
          Default: {
            ...Defaults,
            Custom_Themes: Previous.Element.Button.Default.Custom_Themes,
          },
        },
      },
    }));
  }, []);

  /* ---------------------------------------------------------------------- */
  /* Accordion: central Design / Theme configuration                         */
  /* ---------------------------------------------------------------------- */

  const Accordion_Selection = useMemo(() => Get_Accordion_Selection(Storage), [Storage]);
  const Accordion_Resolved_Theme: Theme_Mode = Resolve_UI_Color_Mode(
    Accordion_Selection.Theme,
    System_Theme,
    Get_Accordion_Design_Configuration(Storage.Element.Accordion, Accordion_Selection.Design).Custom_Themes[Accordion_Selection.Theme]?.Base_Mode
  );
  const Resolved_Accordion_Customization = useMemo(
    () => Get_Resolved_Accordion_Customization({ ...Storage, Element: { ...Storage.Element, Accordion: { ...Storage.Element.Accordion, Selection: Accordion_Selection } } }),
    [Storage, Accordion_Selection]
  );
  const Accordion_Customization = useMemo<Accordion_Configuration_Map>(() => ({
    Light: Storage.Element.Accordion.Default.Light,
    Dark: Storage.Element.Accordion.Default.Dark,
  }), [Storage.Element.Accordion.Default.Light, Storage.Element.Accordion.Default.Dark]);

  const Set_Accordion_Selection = useCallback((Change: Partial<UI_Element_Selection>) => {
    Set_Storage((Previous) => {
      const Accordion = Previous.Element.Accordion;
      const Requested = { ...Get_Accordion_Selection(Previous), ...Change };
      const Candidate = { ...Previous, Element: { ...Previous.Element, Accordion: { ...Accordion, Selection: Requested } } };
      const Normalized = Get_Accordion_Selection(Candidate);
      return { ...Previous, Element: { ...Previous.Element, Accordion: { ...Accordion, Selection: Normalized } } };
    });
  }, []);

  const Reset_Accordion_Selection_To_General = useCallback(() => {
    Set_Storage((Previous) => ({ ...Previous, Element: { ...Previous.Element, Accordion: { ...Previous.Element.Accordion, Selection: undefined } } }));
  }, []);

  const Create_Accordion_Custom_Design = useCallback((Name: string) => {
    const Clean = Name.trim(); if (!Clean) return;
    const ID = Create_ID("design") as UI_Custom_Design_ID;
    Set_Storage((Previous) => {
      const Accordion = Previous.Element.Accordion;
      const Source = Get_Accordion_Design_Configuration(Accordion, Get_Accordion_Selection(Previous).Design);
      return {
        ...Previous,
        Catalog: { ...Previous.Catalog, Designs: { ...Previous.Catalog.Designs, [ID]: { Name: Clean } } },
        Element: { ...Previous.Element, Accordion: { ...Accordion, Custom: { ...Accordion.Custom, [ID]: { Name: Clean, Light: Clone(Source.Light), Dark: Clone(Source.Dark), Custom_Themes: {} } }, Selection: { Design: ID, Theme: "Automatic" } } },
      };
    });
  }, []);

  const Rename_Accordion_Custom_Design = useCallback((ID: UI_Custom_Design_ID, Name: string) => {
    const Clean = Name.trim(); if (!Clean) return;
    Set_Storage((Previous) => {
      const Existing = Previous.Element.Accordion.Custom[ID]; if (!Existing) return Previous;
      return { ...Previous, Catalog: { ...Previous.Catalog, Designs: { ...Previous.Catalog.Designs, [ID]: { Name: Clean } } }, Element: { ...Previous.Element, Accordion: { ...Previous.Element.Accordion, Custom: { ...Previous.Element.Accordion.Custom, [ID]: { ...Existing, Name: Clean } } } } };
    });
  }, []);

  const Delete_Accordion_Custom_Design = useCallback((ID: UI_Custom_Design_ID) => {
    Set_Storage((Previous) => {
      const Accordion = Previous.Element.Accordion; const Custom = { ...Accordion.Custom }; delete Custom[ID];
      const CatalogDesigns = { ...Previous.Catalog.Designs }; delete CatalogDesigns[ID];
      const CatalogThemes = { ...Previous.Catalog.Themes }; delete CatalogThemes[ID];
      const Current = Get_Accordion_Selection(Previous);
      return { ...Previous, Catalog: { ...Previous.Catalog, Designs: CatalogDesigns, Themes: CatalogThemes }, Element: { ...Previous.Element, Accordion: { ...Accordion, Custom, Selection: Current.Design === ID ? { Design: "Default", Theme: "Automatic" } : Accordion.Selection } } };
    });
  }, []);

  const Update_Accordion_Design_Property = useCallback(<K extends keyof Accordion_Configuration>(Design_ID: "Default" | UI_Custom_Design_ID, Theme: Theme_Mode, Size: Accordion_Size, Key: K, Value: Accordion_Configuration[K]) => {
    Set_Storage((Previous) => {
      const Accordion = Previous.Element.Accordion;
      if (Design_ID === "Default") return { ...Previous, Element: { ...Previous.Element, Accordion: { ...Accordion, Default: { ...Accordion.Default, [Theme]: { ...Accordion.Default[Theme], [Size]: { ...Accordion.Default[Theme][Size], [Key]: Value } } } } } };
      const Design = Accordion.Custom[Design_ID]; if (!Design) return Previous;
      return { ...Previous, Element: { ...Previous.Element, Accordion: { ...Accordion, Custom: { ...Accordion.Custom, [Design_ID]: { ...Design, [Theme]: { ...Design[Theme], [Size]: { ...Design[Theme][Size], [Key]: Value } } } } } } };
    });
  }, []);

  const Update_Accordion_Custom_Theme_Property = useCallback(<K extends keyof Accordion_Configuration>(Design_ID: "Default" | UI_Custom_Design_ID, Theme_ID: UI_Custom_Theme_ID, Size: Accordion_Size, Key: K, Value: Accordion_Configuration[K]) => {
    Set_Storage((Previous) => {
      const Accordion = Previous.Element.Accordion;
      const Design = Design_ID === "Default" ? Accordion.Default : Accordion.Custom[Design_ID];
      const Existing = Design?.Custom_Themes[Theme_ID]; if (!Design || !Existing) return Previous;
      const Updated = { ...Design, Custom_Themes: { ...Design.Custom_Themes, [Theme_ID]: { ...Existing, Configuration: { ...Existing.Configuration, [Size]: { ...Existing.Configuration[Size], [Key]: Value } } } } };
      return { ...Previous, Element: { ...Previous.Element, Accordion: Design_ID === "Default" ? { ...Accordion, Default: Updated } : { ...Accordion, Custom: { ...Accordion.Custom, [Design_ID]: Updated } } } };
    });
  }, []);

  const Create_Accordion_Custom_Theme = useCallback((Design_ID: "Default" | UI_Custom_Design_ID, Name: string, Base_Mode: UI_Color_Mode): UI_Custom_Theme_ID => {
    const Clean = Name.trim(); if (!Clean) throw new Error("A custom theme needs a name.");
    const ID = Create_ID("theme") as UI_Custom_Theme_ID;
    Set_Storage((Previous) => {
      const Accordion = Previous.Element.Accordion; const Design = Design_ID === "Default" ? Accordion.Default : Accordion.Custom[Design_ID]; if (!Design) return Previous;
      const Configuration = Clone(Design[Base_Mode]);
      const Updated = { ...Design, Custom_Themes: { ...Design.Custom_Themes, [ID]: { Name: Clean, Base_Mode, Configuration } } };
      return { ...Previous, Catalog: { ...Previous.Catalog, Themes: { ...Previous.Catalog.Themes, [Design_ID]: { ...(Previous.Catalog.Themes[Design_ID] ?? {}), [ID]: { Name: Clean, Base_Mode } } } }, Element: { ...Previous.Element, Accordion: Design_ID === "Default" ? { ...Accordion, Default: Updated } : { ...Accordion, Custom: { ...Accordion.Custom, [Design_ID]: Updated } } } };
    });
    return ID;
  }, []);

  const Rename_Accordion_Custom_Theme = useCallback((Design_ID: "Default" | UI_Custom_Design_ID, ID: UI_Custom_Theme_ID, Name: string) => {
    const Clean = Name.trim(); if (!Clean) return;
    Set_Storage((Previous) => {
      const Accordion = Previous.Element.Accordion; const Updated = Update_Accordion_Custom_Theme_Name(Accordion, Design_ID, ID, Clean);
      return { ...Previous, Catalog: { ...Previous.Catalog, Themes: { ...Previous.Catalog.Themes, [Design_ID]: { ...(Previous.Catalog.Themes[Design_ID] ?? {}), [ID]: { Name: Clean, Base_Mode: (Design_ID === "Default" ? Updated.Default : Updated.Custom[Design_ID])?.Custom_Themes[ID]?.Base_Mode ?? "Light" } } } }, Element: { ...Previous.Element, Accordion: Updated } };
    });
  }, []);

  const Delete_Accordion_Custom_Theme = useCallback((Design_ID: "Default" | UI_Custom_Design_ID, ID: UI_Custom_Theme_ID) => {
    Set_Storage((Previous) => {
      const Accordion = Remove_Accordion_Custom_Theme(Previous.Element.Accordion, Design_ID, ID);
      const Themes = { ...Previous.Catalog.Themes }; const DesignThemes = { ...(Themes[Design_ID] ?? {}) }; delete DesignThemes[ID]; Themes[Design_ID] = DesignThemes;
      const Selection = Get_Accordion_Selection(Previous);
      return { ...Previous, Catalog: { ...Previous.Catalog, Themes }, Element: { ...Previous.Element, Accordion: { ...Accordion, Selection: Selection.Theme === ID ? { ...Selection, Theme: "Automatic" } : Accordion.Selection } } };
    });
  }, []);

  // Compatibility methods now write to the central Default design.
  const Update_Accordion_Single_Property = useCallback(<K extends keyof Accordion_Configuration>(Theme: Theme_Mode, Size: Accordion_Size, Key: K, Value: Accordion_Configuration[K]) => {
    Update_Accordion_Design_Property("Default", Theme, Size, Key, Value);
  }, [Update_Accordion_Design_Property]);
  const Set_Accordion_Full_Configuration = useCallback((New_Config: Accordion_Configuration_Map) => {
    Set_Storage((Previous) => ({ ...Previous, Element: { ...Previous.Element, Accordion: { ...Previous.Element.Accordion, Default: { ...Previous.Element.Accordion.Default, Light: Clone(New_Config.Light), Dark: Clone(New_Config.Dark) } } } }));
  }, []);
  const Reset_Accordion_To_Defaults = useCallback(() => {
    const Defaults = Create_Default_UI_Storage().Element.Accordion.Default;
    Set_Storage((Previous) => ({ ...Previous, Element: { ...Previous.Element, Accordion: { ...Previous.Element.Accordion, Default: { ...Defaults, Custom_Themes: Previous.Element.Accordion.Default.Custom_Themes } } } }));
  }, []);

  /* ---------------------------------------------------------------------- */
  /* Segmented Control: central Design / Theme configuration                */
  /* ---------------------------------------------------------------------- */

  const Segmented_Control_Selection = useMemo(() => Get_Segmented_Control_Selection(Storage), [Storage]);
  const Segmented_Control_Resolved_Theme: Theme_Mode = Resolve_UI_Color_Mode(
    Segmented_Control_Selection.Theme,
    System_Theme,
    Get_Segmented_Control_Design_Configuration(Storage.Element.Segmented_Control, Segmented_Control_Selection.Design).Custom_Themes[Segmented_Control_Selection.Theme]?.Base_Mode
  );
  const Resolved_Segmented_Control_Customization = useMemo(
    () => Get_Resolved_Segmented_Control_Customization({ ...Storage, Element: { ...Storage.Element, Segmented_Control: { ...Storage.Element.Segmented_Control, Selection: Segmented_Control_Selection } } }),
    [Storage, Segmented_Control_Selection]
  );

  const Set_Segmented_Control_Selection = useCallback((Change: Partial<UI_Element_Selection>) => {
    Set_Storage((Previous) => {
      const Element = Previous.Element.Segmented_Control;
      const Requested = { ...Get_Segmented_Control_Selection(Previous), ...Change };
      const Candidate = { ...Previous, Element: { ...Previous.Element, Segmented_Control: { ...Element, Selection: Requested } } };
      const Normalized = Get_Segmented_Control_Selection(Candidate);
      return { ...Previous, Element: { ...Previous.Element, Segmented_Control: { ...Element, Selection: Normalized } } };
    });
  }, []);

  const Create_Segmented_Control_Custom_Design = useCallback((Name: string) => {
    const Clean = Name.trim(); if (!Clean) return;
    const ID = Create_ID("design") as UI_Custom_Design_ID;
    Set_Storage((Previous) => {
      const Element = Previous.Element.Segmented_Control;
      const Source = Get_Segmented_Control_Design_Configuration(Element, Get_Segmented_Control_Selection(Previous).Design);
      return {
        ...Previous,
        Catalog: { ...Previous.Catalog, Designs: { ...Previous.Catalog.Designs, [ID]: { Name: Clean } } },
        Element: { ...Previous.Element, Segmented_Control: { ...Element, Custom: { ...Element.Custom, [ID]: { Name: Clean, Light: Clone(Source.Light), Dark: Clone(Source.Dark), Custom_Themes: {} } }, Selection: { Design: ID, Theme: "Automatic" } } },
      };
    });
  }, []);

  const Rename_Segmented_Control_Custom_Design = useCallback((ID: UI_Custom_Design_ID, Name: string) => {
    const Clean = Name.trim(); if (!Clean) return;
    Set_Storage((Previous) => {
      const Element = Previous.Element.Segmented_Control; const Existing = Element.Custom[ID]; if (!Existing) return Previous;
      return { ...Previous, Catalog: { ...Previous.Catalog, Designs: { ...Previous.Catalog.Designs, [ID]: { Name: Clean } } }, Element: { ...Previous.Element, Segmented_Control: { ...Element, Custom: { ...Element.Custom, [ID]: { ...Existing, Name: Clean } } } } };
    });
  }, []);

  const Delete_Segmented_Control_Custom_Design = useCallback((ID: UI_Custom_Design_ID) => {
    Set_Storage((Previous) => {
      const Element = Previous.Element.Segmented_Control; const Custom = { ...Element.Custom }; delete Custom[ID];
      const CatalogDesigns = { ...Previous.Catalog.Designs }; delete CatalogDesigns[ID];
      const CatalogThemes = { ...Previous.Catalog.Themes }; delete CatalogThemes[ID];
      const Current = Get_Segmented_Control_Selection(Previous);
      return { ...Previous, Catalog: { ...Previous.Catalog, Designs: CatalogDesigns, Themes: CatalogThemes }, Element: { ...Previous.Element, Segmented_Control: { ...Element, Custom, Selection: Current.Design === ID ? { Design: "Default", Theme: "Automatic" } : Element.Selection } } };
    });
  }, []);

  const Update_Segmented_Control_Design_Property = useCallback(<S extends keyof Segmented_Control_Configuration_Map[Theme_Mode], K extends keyof Segmented_Control_Configuration_Map[Theme_Mode][S]>(Design_ID: "Default" | UI_Custom_Design_ID, Theme: Theme_Mode, State: S, Key: K, Value: Segmented_Control_Configuration_Map[Theme_Mode][S][K]) => {
    Set_Storage((Previous) => {
      const Element = Previous.Element.Segmented_Control;
      if (Design_ID === "Default") return { ...Previous, Element: { ...Previous.Element, Segmented_Control: { ...Element, Default: { ...Element.Default, [Theme]: { ...Element.Default[Theme], [State]: { ...Element.Default[Theme][State], [Key]: Value } } } } } };
      const Design = Element.Custom[Design_ID]; if (!Design) return Previous;
      return { ...Previous, Element: { ...Previous.Element, Segmented_Control: { ...Element, Custom: { ...Element.Custom, [Design_ID]: { ...Design, [Theme]: { ...Design[Theme], [State]: { ...Design[Theme][State], [Key]: Value } } } } } } };
    });
  }, []);

  const Update_Segmented_Control_Custom_Theme_Property = useCallback(<S extends keyof Segmented_Control_Configuration_Map[Theme_Mode], K extends keyof Segmented_Control_Configuration_Map[Theme_Mode][S]>(Design_ID: "Default" | UI_Custom_Design_ID, Theme_ID: UI_Custom_Theme_ID, State: S, Key: K, Value: Segmented_Control_Configuration_Map[Theme_Mode][S][K]) => {
    Set_Storage((Previous) => {
      const Element = Previous.Element.Segmented_Control;
      const Design = Design_ID === "Default" ? Element.Default : Element.Custom[Design_ID];
      const Existing = Design?.Custom_Themes[Theme_ID]; if (!Design || !Existing) return Previous;
      const Updated = { ...Design, Custom_Themes: { ...Design.Custom_Themes, [Theme_ID]: { ...Existing, Configuration: { ...Existing.Configuration, [State]: { ...Existing.Configuration[State], [Key]: Value } } } } };
      return { ...Previous, Element: { ...Previous.Element, Segmented_Control: Design_ID === "Default" ? { ...Element, Default: Updated } : { ...Element, Custom: { ...Element.Custom, [Design_ID]: Updated } } } };
    });
  }, []);

  const Create_Segmented_Control_Custom_Theme = useCallback((Design_ID: "Default" | UI_Custom_Design_ID, Name: string, Base_Mode: UI_Color_Mode, Source_Configuration?: UI_Segmented_Control_Theme_Configuration): UI_Custom_Theme_ID => {
    const Clean = Name.trim(); if (!Clean) throw new Error("A custom theme needs a name.");
    const ID = Create_ID("theme") as UI_Custom_Theme_ID;
    Set_Storage((Previous) => {
      const Element = Previous.Element.Segmented_Control; const Design = Design_ID === "Default" ? Element.Default : Element.Custom[Design_ID]; if (!Design) return Previous;
      const Configuration = Clone(Source_Configuration ?? Design[Base_Mode]);
      const Updated = { ...Design, Custom_Themes: { ...Design.Custom_Themes, [ID]: { Name: Clean, Base_Mode, Configuration } } };
      return { ...Previous, Catalog: { ...Previous.Catalog, Themes: { ...Previous.Catalog.Themes, [Design_ID]: { ...(Previous.Catalog.Themes[Design_ID] ?? {}), [ID]: { Name: Clean, Base_Mode } } } }, Element: { ...Previous.Element, Segmented_Control: Design_ID === "Default" ? { ...Element, Default: Updated } : { ...Element, Custom: { ...Element.Custom, [Design_ID]: Updated } } } };
    });
    return ID;
  }, []);

  const Rename_Segmented_Control_Custom_Theme = useCallback((Design_ID: "Default" | UI_Custom_Design_ID, ID: UI_Custom_Theme_ID, Name: string) => {
    const Clean = Name.trim(); if (!Clean) return;
    Set_Storage((Previous) => {
      const Element = Previous.Element.Segmented_Control; const Updated = Update_Segmented_Control_Custom_Theme_Name(Element, Design_ID, ID, Clean);
      const Design = Design_ID === "Default" ? Updated.Default : Updated.Custom[Design_ID];
      const Base_Mode = Design?.Custom_Themes[ID]?.Base_Mode ?? "Light";
      return { ...Previous, Catalog: { ...Previous.Catalog, Themes: { ...Previous.Catalog.Themes, [Design_ID]: { ...(Previous.Catalog.Themes[Design_ID] ?? {}), [ID]: { Name: Clean, Base_Mode } } } }, Element: { ...Previous.Element, Segmented_Control: Updated } };
    });
  }, []);

  const Delete_Segmented_Control_Custom_Theme = useCallback((Design_ID: "Default" | UI_Custom_Design_ID, ID: UI_Custom_Theme_ID) => {
    Set_Storage((Previous) => {
      const Element = Remove_Segmented_Control_Custom_Theme(Previous.Element.Segmented_Control, Design_ID, ID);
      const Themes = { ...Previous.Catalog.Themes }; const DesignThemes = { ...(Themes[Design_ID] ?? {}) }; delete DesignThemes[ID]; Themes[Design_ID] = DesignThemes;
      const Selection = Get_Segmented_Control_Selection(Previous);
      return { ...Previous, Catalog: { ...Previous.Catalog, Themes }, Element: { ...Previous.Element, Segmented_Control: { ...Element, Selection: Selection.Theme === ID ? { ...Selection, Theme: "Automatic" } : Element.Selection } } };
    });
  }, []);

  const Reset_Segmented_Control_To_Defaults = useCallback(() => {
    const Defaults = Create_Default_UI_Storage().Element.Segmented_Control.Default;
    Set_Storage((Previous) => ({
      ...Previous,
      Element: {
        ...Previous.Element,
        Segmented_Control: {
          ...Previous.Element.Segmented_Control,
          Default: { ...Defaults, Custom_Themes: Previous.Element.Segmented_Control.Default.Custom_Themes },
        },
      },
    }));
  }, []);

  /* ---------------------------------------------------------------------- */
  /* Custom Design / Theme catalog (Container is currently the first element) */
  /* ---------------------------------------------------------------------- */

  const Create_Custom_Design = useCallback((Name: string): UI_Custom_Design_ID => {
    const Clean_Name = Name.trim();
    if (!Clean_Name) throw new Error("A Custom Design needs a name.");
    const ID = Create_ID("design") as UI_Custom_Design_ID;

    Set_Storage((Previous) => {
      const Source = Get_Container_Design_Configuration(
        Previous.Element.Container,
        Previous.Design === "System" ? "Default" : Previous.Design
      );
      const Button_Source = Get_Button_Design_Configuration(
        Previous.Element.Button,
        Previous.Design
      );
      const New_Container_Design = {
        Name: Clean_Name,
        Light: Copy_Container_Configuration(Source.Light),
        Dark: Copy_Container_Configuration(Source.Dark),
        Custom_Themes: {},
      };
      const New_Button_Design = {
        Name: Clean_Name,
        Light: Copy_Button_Theme_Configuration(Button_Source.Light),
        Dark: Copy_Button_Theme_Configuration(Button_Source.Dark),
        Custom_Themes: {},
      };

      return {
        ...Previous,
        Catalog: {
          ...Previous.Catalog,
          Designs: { ...Previous.Catalog.Designs, [ID]: { Name: Clean_Name } },
        },
        Element: {
          ...Previous.Element,
          Container: {
            ...Previous.Element.Container,
            Custom: {
              ...Previous.Element.Container.Custom,
              [ID]: New_Container_Design,
            },
          },
          Button: {
            ...Previous.Element.Button,
            Custom: {
              ...Previous.Element.Button.Custom,
              [ID]: New_Button_Design,
            },
          },
        },
      };
    });
    return ID;
  }, []);

  const Rename_Custom_Design = useCallback(
    (ID: UI_Custom_Design_ID, Name: string) => {
      const Clean_Name = Name.trim();
      if (!Clean_Name) return;
      Set_Storage((Previous) => {
        const Container_Design = Previous.Element.Container.Custom[ID];
        const Button_Design = Previous.Element.Button.Custom[ID];
        if (!Container_Design && !Button_Design) return Previous;
        return {
          ...Previous,
          Catalog: {
            ...Previous.Catalog,
            Designs: { ...Previous.Catalog.Designs, [ID]: { Name: Clean_Name } },
          },
          Element: {
            ...Previous.Element,
            Container: {
              ...Previous.Element.Container,
              Custom: Container_Design
                ? { ...Previous.Element.Container.Custom, [ID]: { ...Container_Design, Name: Clean_Name } }
                : Previous.Element.Container.Custom,
            },
            Button: {
              ...Previous.Element.Button,
              Custom: Button_Design
                ? { ...Previous.Element.Button.Custom, [ID]: { ...Button_Design, Name: Clean_Name } }
                : Previous.Element.Button.Custom,
            },
          },
        };
      });
    },
    []
  );

  const Delete_Custom_Design = useCallback((ID: UI_Custom_Design_ID) => {
    Set_Storage((Previous) => {
      const Remaining_Container_Designs = { ...Previous.Element.Container.Custom };
      const Remaining_Button_Designs = { ...Previous.Element.Button.Custom };
      delete Remaining_Container_Designs[ID];
      delete Remaining_Button_Designs[ID];
      const Catalog_Designs = { ...Previous.Catalog.Designs };
      const Catalog_Themes = { ...Previous.Catalog.Themes };
      delete Catalog_Designs[ID];
      delete Catalog_Themes[ID];
      const Was_Active_General_Design = Previous.Design === ID;
      const Button = Previous.Element.Button;
      const Updated_Button: UI_Button_Element_Storage = {
        ...Button,
        Custom: Remaining_Button_Designs,
        Selection: Button.Selection?.Design === ID ? undefined : Button.Selection,
      };
      return {
        ...Previous,
        Design: Was_Active_General_Design ? "Default" : Previous.Design,
        Theme: Was_Active_General_Design ? "Automatic" : Previous.Theme,
        Catalog: { Designs: Catalog_Designs, Themes: Catalog_Themes },
        Element: {
          ...Previous.Element,
          Container: { ...Previous.Element.Container, Custom: Remaining_Container_Designs },
          Button: Updated_Button,
        },
      };
    });
  }, []);

  // Container creates its own Theme entry. The shared Theme ID is reused when
  // another element later creates a Theme with the same name for this Design.
  const Create_Custom_Theme = useCallback(
    (
      Design_ID: "Default" | UI_Custom_Design_ID,
      Name: string,
      Base_Mode: UI_Color_Mode
    ): UI_Custom_Theme_ID => {
      const Clean_Name = Name.trim();
      if (!Clean_Name) throw new Error("A Custom Theme needs a name.");

      const Existing_Entry = Object.entries(
        Storage.Catalog.Themes[Design_ID] ?? {}
      ).find(([, Entry]) => Entry.Name.trim().toLowerCase() === Clean_Name.toLowerCase());
      const ID = (Existing_Entry?.[0] ?? Create_ID("theme")) as UI_Custom_Theme_ID;
      const Effective_Base_Mode = Existing_Entry?.[1].Base_Mode ?? Base_Mode;

      Set_Storage((Previous) => {
        const Container = Previous.Element.Container;
        const Design = Design_ID === "Default" ? Container.Default : Container.Custom[Design_ID];
        if (!Design || Design.Custom_Themes[ID]) return Previous;

        const Theme = {
          Name: Existing_Entry?.[1].Name ?? Clean_Name,
          Base_Mode: Effective_Base_Mode,
          Configuration: Copy_Container_Configuration(Design[Effective_Base_Mode]),
        };
        const Updated_Container: UI_Container_Element_Storage = Design_ID === "Default"
          ? {
              ...Container,
              Default: {
                ...Container.Default,
                Custom_Themes: { ...Container.Default.Custom_Themes, [ID]: Theme },
              },
            }
          : {
              ...Container,
              Custom: {
                ...Container.Custom,
                [Design_ID]: {
                  ...Design,
                  Custom_Themes: { ...Design.Custom_Themes, [ID]: Theme },
                },
              },
            };

        return {
          ...Previous,
          Catalog: {
            ...Previous.Catalog,
            Themes: {
              ...Previous.Catalog.Themes,
              [Design_ID]: {
                ...(Previous.Catalog.Themes[Design_ID] ?? {}),
                [ID]: { Name: Theme.Name, Base_Mode: Effective_Base_Mode },
              },
            },
          },
          Element: { ...Previous.Element, Container: Updated_Container },
        };
      });
      return ID;
    },
    [Storage]
  );

  // Button Themes are created independently from Container Themes. If a
  // matching name already exists for this Design, reuse its ID so that the
  // Theme becomes shared only after each element has its own configuration.
  const Create_Button_Custom_Theme = useCallback(
    (
      Design_ID: "Default" | UI_Custom_Design_ID,
      Name: string,
      Base_Mode: UI_Color_Mode,
      Source_Configuration?: UI_Button_Theme_Configuration
    ): UI_Custom_Theme_ID => {
      const Clean_Name = Name.trim();
      if (!Clean_Name) throw new Error("A Custom Theme needs a name.");

      const Existing_Entry = Object.entries(
        Storage.Catalog.Themes[Design_ID] ?? {}
      ).find(([, Entry]) => Entry.Name.trim().toLowerCase() === Clean_Name.toLowerCase());
      const ID = (Existing_Entry?.[0] ?? Create_ID("theme")) as UI_Custom_Theme_ID;
      const Effective_Base_Mode = Existing_Entry?.[1].Base_Mode ?? Base_Mode;

      Set_Storage((Previous) => {
        const Button = Previous.Element.Button;
        const Design = Design_ID === "Default" ? Button.Default : Button.Custom[Design_ID];
        if (!Design || Design.Custom_Themes[ID]) return Previous;

        const Theme = {
          Name: Existing_Entry?.[1].Name ?? Clean_Name,
          Base_Mode: Effective_Base_Mode,
          Configuration: Copy_Button_Theme_Configuration(
            Source_Configuration ?? Design[Effective_Base_Mode]
          ),
        };
        const Updated_Button: UI_Button_Element_Storage = Design_ID === "Default"
          ? {
              ...Button,
              Default: {
                ...Button.Default,
                Custom_Themes: { ...Button.Default.Custom_Themes, [ID]: Theme },
              },
            }
          : {
              ...Button,
              Custom: {
                ...Button.Custom,
                [Design_ID]: {
                  ...Design,
                  Custom_Themes: { ...Design.Custom_Themes, [ID]: Theme },
                },
              },
            };

        return {
          ...Previous,
          Catalog: {
            ...Previous.Catalog,
            Themes: {
              ...Previous.Catalog.Themes,
              [Design_ID]: {
                ...(Previous.Catalog.Themes[Design_ID] ?? {}),
                [ID]: { Name: Theme.Name, Base_Mode: Effective_Base_Mode },
              },
            },
          },
          Element: { ...Previous.Element, Button: Updated_Button },
        };
      });
      return ID;
    },
    [Storage]
  );

  const Rename_Custom_Theme = useCallback(
    (
      Design_ID: "Default" | UI_Custom_Design_ID,
      ID: UI_Custom_Theme_ID,
      Name: string
    ) => {
      const Clean_Name = Name.trim();
      if (!Clean_Name) return;

      Set_Storage((Previous) => {
        const Container = Previous.Element.Container;
        const Existing_Container_Design = Design_ID === "Default"
          ? Container.Default
          : Container.Custom[Design_ID];
        const Existing_Container_Theme = Existing_Container_Design?.Custom_Themes[ID];
        if (!Existing_Container_Theme) return Previous;

        const Updated_Container = Update_Container_Custom_Theme_Name(
          Container,
          Design_ID,
          ID,
          Clean_Name
        );
        const Updated_Button = Update_Button_Custom_Theme_Name(
          Previous.Element.Button,
          Design_ID,
          ID,
          Clean_Name
        );

        return {
          ...Previous,
          Catalog: {
            ...Previous.Catalog,
            Themes: {
              ...Previous.Catalog.Themes,
              [Design_ID]: {
                ...(Previous.Catalog.Themes[Design_ID] ?? {}),
                [ID]: { Name: Clean_Name, Base_Mode: Existing_Container_Theme.Base_Mode },
              },
            },
          },
          Element: {
            ...Previous.Element,
            Container: Updated_Container,
            Button: Updated_Button,
          },
        };
      });
    },
    []
  );

  const Rename_Button_Custom_Theme = useCallback(
    (
      Design_ID: "Default" | UI_Custom_Design_ID,
      ID: UI_Custom_Theme_ID,
      Name: string
    ) => {
      const Clean_Name = Name.trim();
      if (!Clean_Name) return;

      Set_Storage((Previous) => {
        const Button = Previous.Element.Button;
        const Button_Design = Design_ID === "Default" ? Button.Default : Button.Custom[Design_ID];
        const Existing = Button_Design?.Custom_Themes[ID];
        if (!Existing) return Previous;

        return {
          ...Previous,
          Catalog: {
            ...Previous.Catalog,
            Themes: {
              ...Previous.Catalog.Themes,
              [Design_ID]: {
                ...(Previous.Catalog.Themes[Design_ID] ?? {}),
                [ID]: { Name: Clean_Name, Base_Mode: Existing.Base_Mode },
              },
            },
          },
          Element: {
            ...Previous.Element,
            Container: Update_Container_Custom_Theme_Name(
              Previous.Element.Container,
              Design_ID,
              ID,
              Clean_Name
            ),
            Button: Update_Button_Custom_Theme_Name(Button, Design_ID, ID, Clean_Name),
          },
        };
      });
    },
    []
  );

  const Delete_Custom_Theme = useCallback(
    (Design_ID: "Default" | UI_Custom_Design_ID, ID: UI_Custom_Theme_ID) => {
      Set_Storage((Previous) => {
        const Updated_Container = Delete_Container_Custom_Theme(
          Previous.Element.Container,
          Design_ID,
          ID
        );
        if (Updated_Container === Previous.Element.Container) return Previous;

        const Button_Still_Has_Theme = Has_Button_Custom_Theme(
          Previous.Element.Button,
          Design_ID,
          ID
        );
        const Catalog_Themes = { ...Previous.Catalog.Themes };
        const Per_Design_Themes = { ...(Catalog_Themes[Design_ID] ?? {}) };
        if (!Button_Still_Has_Theme) delete Per_Design_Themes[ID];
        if (Object.keys(Per_Design_Themes).length > 0) {
          Catalog_Themes[Design_ID] = Per_Design_Themes;
        } else {
          delete Catalog_Themes[Design_ID];
        }

        const Updated_Storage: UI_Storage = {
          ...Previous,
          Theme:
            Previous.Design === Design_ID && Previous.Theme === ID
              ? "Automatic"
              : Previous.Theme,
          Catalog: { ...Previous.Catalog, Themes: Catalog_Themes },
          Element: {
            ...Previous.Element,
            Container: Updated_Container,
          },
        };
        const Button = Updated_Storage.Element.Button;
        if (!Button.Selection) return Updated_Storage;
        return {
          ...Updated_Storage,
          Element: {
            ...Updated_Storage.Element,
            Button: {
              ...Button,
              Selection: Get_Button_Selection(Updated_Storage),
            },
          },
        };
      });
    },
    []
  );

  const Delete_Button_Custom_Theme = useCallback(
    (Design_ID: "Default" | UI_Custom_Design_ID, ID: UI_Custom_Theme_ID) => {
      Set_Storage((Previous) => {
        const Updated_Button = Remove_Button_Custom_Theme_From_Storage(
          Previous.Element.Button,
          Design_ID,
          ID
        );
        if (Updated_Button === Previous.Element.Button) return Previous;

        const Container_Still_Has_Theme = Has_Container_Custom_Theme(
          Previous.Element.Container,
          Design_ID,
          ID
        );
        const Catalog_Themes = { ...Previous.Catalog.Themes };
        const Per_Design_Themes = { ...(Catalog_Themes[Design_ID] ?? {}) };
        if (!Container_Still_Has_Theme) delete Per_Design_Themes[ID];
        if (Object.keys(Per_Design_Themes).length > 0) {
          Catalog_Themes[Design_ID] = Per_Design_Themes;
        } else {
          delete Catalog_Themes[Design_ID];
        }

        const Button_Selection = Updated_Button.Selection
          ? Get_Button_Selection({
              ...Previous,
              Element: { ...Previous.Element, Button: Updated_Button },
            })
          : undefined;
        const Normalized_Button: UI_Button_Element_Storage = {
          ...Updated_Button,
          Selection: Button_Selection,
        };

        return {
          ...Previous,
          Theme:
            Previous.Design === Design_ID && Previous.Theme === ID && !Container_Still_Has_Theme
              ? "Automatic"
              : Previous.Theme,
          Catalog: { ...Previous.Catalog, Themes: Catalog_Themes },
          Element: {
            ...Previous.Element,
            Button: Normalized_Button,
          },
        };
      });
    },
    []
  );

  /* ---------------------------------------------------------------------- */
  /* Resets                                                                   */
  /* ---------------------------------------------------------------------- */

  const Reset_To_Defaults = useCallback(() => {
    Reset_Button_To_Defaults();
    Reset_Container_To_Defaults();
    Reset_Page_Transition();
  }, [Reset_Button_To_Defaults, Reset_Container_To_Defaults, Reset_Page_Transition]);

  /* ---------------------------------------------------------------------- */
  /* Context value                                                            */
  /* ---------------------------------------------------------------------- */

  const contextValue = useMemo<UI_Context_Type>(
    () => ({
      Storage,
      Design: Storage.Design,
      Theme_Selection: Storage.Theme,
      Resolved_Design,
      Resolved_Renderer,
      Resolved_Theme,
      Set_Design,
      Set_Theme_Selection,

      theme,
      Set_Theme,

      textSize: Storage.General.textSize,
      Set_Text_Size,
      High_Contrast: Storage.General.High_Contrast,
      Set_High_Contrast,
      Reduce_Motion: Storage.General.Reduce_Motion,
      Set_Reduce_Motion,
      Underline_Links: Storage.General.Underline_Links,
      Set_Underline_Links,
      Screen_Reader_Hints: Storage.General.Screen_Reader_Hints,
      Set_Screen_Reader_Hints,
      UI_Text_Scale: Storage.General.UI_Text_Scale,
      Set_UI_Text_Scale,

      Page_Transition_Enabled: Page_Transition.Enabled,
      Set_Page_Transition_Enabled,
      Page_Transition_Type: Page_Transition.Type,
      Set_Page_Transition_Type,
      Page_Transition_Customization,
      Resolved_Page_Transition_Customization: Page_Transition_Customization,
      Update_Page_Transition_Property,
      Reset_Page_Transition,

      Container_Customization,
      Resolved_Container_Customization,
      Update_Container_Single_Property,
      Update_Container_Design_Property,
      Update_Container_Custom_Theme_Property,
      Update_Container_System_Override,
      Set_Container_Full_Configuration,
      Reset_Container_To_Defaults,

      Button_Customization,
      Resolved_Button_Customization,
      Button_Selection,
      Button_Resolved_Theme,
      Set_Button_Selection,
      Reset_Button_Selection_To_General,
      Create_Button_Custom_Design,
      Delete_Button_Custom_Design,
      Accordion_Customization,
      Resolved_Accordion_Customization,
      Accordion_Selection,
      Accordion_Resolved_Theme,
      Set_Accordion_Selection,
      Reset_Accordion_Selection_To_General,
      Create_Accordion_Custom_Design,
      Rename_Accordion_Custom_Design,
      Delete_Accordion_Custom_Design,
      Update_Accordion_Design_Property,
      Update_Accordion_Custom_Theme_Property,
      Create_Accordion_Custom_Theme,
      Rename_Accordion_Custom_Theme,
      Delete_Accordion_Custom_Theme,
      Update_Button_Single_Property,
      Update_Button_Design_Property,
      Update_Button_Custom_Theme_Property,
      Update_Button_System_Override,
      Reset_Button_System_Overrides,
      Set_Button_Full_Configuration,
      Reset_Button_To_Defaults,
      Update_Accordion_Single_Property,
      Set_Accordion_Full_Configuration,
      Reset_Accordion_To_Defaults,
      Segmented_Control_Selection,
      Segmented_Control_Resolved_Theme,
      Resolved_Segmented_Control_Customization,
      Set_Segmented_Control_Selection,
      Create_Segmented_Control_Custom_Design,
      Rename_Segmented_Control_Custom_Design,
      Delete_Segmented_Control_Custom_Design,
      Update_Segmented_Control_Design_Property,
      Update_Segmented_Control_Custom_Theme_Property,
      Create_Segmented_Control_Custom_Theme,
      Rename_Segmented_Control_Custom_Theme,
      Delete_Segmented_Control_Custom_Theme,
      Reset_Segmented_Control_To_Defaults,

      Create_Custom_Design,
      Rename_Custom_Design,
      Delete_Custom_Design,
      Create_Custom_Theme,
      Rename_Custom_Theme,
      Delete_Custom_Theme,
      Create_Button_Custom_Theme,
      Rename_Button_Custom_Theme,
      Delete_Button_Custom_Theme,

      Reset_To_Defaults,
    }),
    [
      Storage,
      Resolved_Design,
      Resolved_Renderer,
      Resolved_Theme,
      Set_Design,
      Set_Theme_Selection,
      theme,
      Set_Theme,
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
      Reset_Page_Transition,
      Container_Customization,
      Resolved_Container_Customization,
      Update_Container_Single_Property,
      Update_Container_Design_Property,
      Update_Container_Custom_Theme_Property,
      Update_Container_System_Override,
      Set_Container_Full_Configuration,
      Reset_Container_To_Defaults,
      Button_Customization,
      Resolved_Button_Customization,
      Button_Selection,
      Button_Resolved_Theme,
      Set_Button_Selection,
      Reset_Button_Selection_To_General,
      Create_Button_Custom_Design,
      Delete_Button_Custom_Design,
      Accordion_Customization,
      Resolved_Accordion_Customization,
      Accordion_Selection,
      Accordion_Resolved_Theme,
      Set_Accordion_Selection,
      Reset_Accordion_Selection_To_General,
      Create_Accordion_Custom_Design,
      Rename_Accordion_Custom_Design,
      Delete_Accordion_Custom_Design,
      Update_Accordion_Design_Property,
      Update_Accordion_Custom_Theme_Property,
      Create_Accordion_Custom_Theme,
      Rename_Accordion_Custom_Theme,
      Delete_Accordion_Custom_Theme,
      Update_Button_Single_Property,
      Update_Button_Design_Property,
      Update_Button_Custom_Theme_Property,
      Update_Button_System_Override,
      Reset_Button_System_Overrides,
      Set_Button_Full_Configuration,
      Reset_Button_To_Defaults,
      Update_Accordion_Single_Property,
      Set_Accordion_Full_Configuration,
      Reset_Accordion_To_Defaults,
      Segmented_Control_Selection,
      Segmented_Control_Resolved_Theme,
      Resolved_Segmented_Control_Customization,
      Set_Segmented_Control_Selection,
      Create_Segmented_Control_Custom_Design,
      Rename_Segmented_Control_Custom_Design,
      Delete_Segmented_Control_Custom_Design,
      Update_Segmented_Control_Design_Property,
      Update_Segmented_Control_Custom_Theme_Property,
      Create_Segmented_Control_Custom_Theme,
      Rename_Segmented_Control_Custom_Theme,
      Delete_Segmented_Control_Custom_Theme,
      Reset_Segmented_Control_To_Defaults,
      Create_Custom_Design,
      Rename_Custom_Design,
      Delete_Custom_Design,
      Create_Custom_Theme,
      Rename_Custom_Theme,
      Delete_Custom_Theme,
      Create_Button_Custom_Theme,
      Rename_Button_Custom_Theme,
      Delete_Button_Custom_Theme,
      Reset_To_Defaults,
    ]
  );

  return (
    <UI_Context.Provider value={contextValue}>{children}</UI_Context.Provider>
  );
};

/* -------------------------------------------------------------------------- */
/* UI page wrapper                                                            */
/* -------------------------------------------------------------------------- */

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

/* -------------------------------------------------------------------------- */
/* Hook                                                                       */
/* -------------------------------------------------------------------------- */

export const Use_UI = (): UI_Context_Type => {
  const Context = useContext(UI_Context);

  if (!Context) {
    throw new Error(
      "Use_UI must be used inside UI_Provider (place <UI_Provider> in App.tsx above the Routes)."
    );
  }

  return Context;
};

export default UI;