import type {
  Button_State,
  Button_Variant,
  Theme_Mode,
} from "@Web/Component/UI/Button/Types";
import type { ComponentType, ReactNode } from "react";
import type { Expand_From_Element_Configuration } from "./Type/Expand_From_Element";
import type { Move_Configuration } from "./Type/Move";

/* Alle bekende transitietypes. Een nieuw type krijgt een eigen module in Type/. */
export type Page_Transition_Type = "Expand_From_Element" | "Move";

export const Page_Transition_Type_List: Page_Transition_Type[] = [
  "Expand_From_Element",
  "Move",
];

// Padding (in px) rond de paginainhoud. Ontbreekt een waarde, dan is het 0.
export interface Page_Transition_Padding {
  Content_Padding_Top?: number;
  Content_Padding_Right?: number;
  Content_Padding_Bottom?: number;
  Content_Padding_Left?: number;
}

export interface Page_Transition_Type_Configuration_Map {
  Expand_From_Element: Expand_From_Element_Configuration &
    Page_Transition_Padding;
  Move: Move_Configuration;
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
  Settled?: boolean;
  Label: string;
  Icon?: ReactNode;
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

export interface Page_Transition_Type_Module<Configuration = any> {
  Label: string;
  Description: string;
  Hides_Origin: boolean;
  Overlay: ComponentType<Transition_Overlay_Properties<Configuration>>;
  Cover_Layer: ComponentType<Cover_Layer_Properties<Configuration>>;
  Is_Cover_Dark: (Configuration: Configuration) => boolean;
  Get_Text_Color: (Configuration: Configuration) => string;
}
