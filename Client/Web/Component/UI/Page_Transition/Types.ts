import type {
  Button_State,
  Button_Variant,
  Theme_Mode,
} from "@Web/Component/UI/Button/Types";
import type { Expand_From_Element_Configuration } from "./Type/Expand_From_Element";

/* Alle bekende transitietypes. Een nieuw type: hier toevoegen, een bestand in
   Type/ maken, registreren in Type/Index.ts en velden maken in Appearance. */
export type Page_Transition_Type = "Expand_From_Element";

export const Page_Transition_Type_List: Page_Transition_Type[] = [
  "Expand_From_Element",
];

export interface Page_Transition_Type_Configuration_Map {
  Expand_From_Element: Expand_From_Element_Configuration;
}

export type Page_Transition_Configuration_Map = {
  [Theme in Theme_Mode]: Page_Transition_Type_Configuration_Map;
};

/* Gedeelde types voor de typemodules. */

// Alle waarden zijn VIEWPORT-coördinaten (getBoundingClientRect).
export interface Page_Transition_Origin {
  X: number;
  Y: number;
  Width: number;
  Height: number;
  Border_Radius: number;
}

// Wat de knop meegeeft bij het klikken. Alles is optioneel: wat ontbreekt
// wordt uit de huidige knop-configuratie gehaald.
export interface Transition_Look {
  Variant?: Button_Variant;
  Theme?: Theme_Mode;
  State?: Button_State;
  Color?: string;
  Text_Color?: string;
  Border_Radius?: number;
  Target_Position?: Page_Transition_Origin | null;
  // Viewport-rect waarop de overlay geklipt wordt (bijv. de settings-container).
  Clip_Rect?: Page_Transition_Origin | null;
  Opposite_Theme?: boolean;
}

// Uiterlijk van de knop dat de overlay aan het begin moet hebben.
export interface Overlay_Extra_Style {
  Border_Width: number;
  Border_Color: string;
  Box_Shadow: string;
  Backdrop_Filter: string;
}

export type Overlay_Mode = "open" | "hold" | "close";

export interface Transition_Overlay_Properties<Configuration> {
  Origin: Page_Transition_Origin;
  Target_Position?: Page_Transition_Origin | null;
  Clip_Rect?: Page_Transition_Origin | null;
  // true = route is geladen; de overlay zakt onder de content en blokkeert niets meer.
  Settled?: boolean;
  Label: string;
  Start_Color: string;
  Start_Text_Color: string;
  Start_Extra: Overlay_Extra_Style;
  Mode: Overlay_Mode;
  Configuration: Configuration;
  On_Open_Done: () => void;
  On_Close_Done: () => void;
}

export interface Cover_Layer_Properties<Configuration> {
  Configuration: Configuration;
}