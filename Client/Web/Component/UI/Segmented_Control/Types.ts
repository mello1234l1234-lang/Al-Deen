import type {
  Gooey_Default_Configuration,
  Gooey_Hover_Configuration,
  Gooey_Active_Configuration,
  Theme_Mode,
} from "../Button/Types";

export interface Segmented_Control_Default_Configuration {
  BG_Color: string;
  Text_Color: string;
  Muted_Text_Color: string;
  Border_Radius: number;
  Height: number;
  Item_Padding_X: number;
  Item_Gap: number;
  Gap_Size: number;
  Font_Size: number;
  Font_Weight: number;
  Active_Font_Weight: number;
  Shadow: string;
  Transition: string;
  Gooey: Gooey_Default_Configuration;
}

export interface Segmented_Control_Hover_Configuration
  extends Omit<Segmented_Control_Default_Configuration, "Gooey"> {
  Gooey: Gooey_Hover_Configuration;
}

export interface Segmented_Control_Active_Configuration
  extends Omit<Segmented_Control_Default_Configuration, "Gooey"> {
  Gooey: Gooey_Active_Configuration;
}

export type Segmented_Control_Configuration_Map = {
  [Theme in Theme_Mode]: {
    Default: Segmented_Control_Default_Configuration;
    Hover: Segmented_Control_Hover_Configuration;
    Active: Segmented_Control_Active_Configuration;
  };
};