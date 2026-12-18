import type { Theme_Mode } from "@Web/Component/UI/Button/Types";

// Ruimte rondom of binnen de container, in px.
export interface Container_Spacing {
  Top: number;
  Right: number;
  Bottom: number;
  Left: number;
}

export type Container_Title_Align = "Left" | "Center" | "Right";
export type Container_Title_Position = "Inside" | "Outside";

// Een container heeft geen states en geen varianten: per thema één configuratie.
export interface Container_Configuration {
  BG_Color: string;
  Border_Radius: number;
  Has_Border: boolean;
  Border_Color: string;
  // Buitenschaduw. "none" voor geen schaduw.
  Shadow: string;

  // Alleen voor glas-presets. Zelfde velden als Button.
  Glass_Inner_Shadow?: string;
  Glass_Backdrop_Filter?: string;

  // Titel-instellingen vanuit de preset/configuratie.
  Title_In_Container?: boolean;
  Title_Position?: Container_Title_Position;
  Title_Align?: Container_Title_Align;

  Padding: Container_Spacing;
  Margin: Container_Spacing;
}

export type Container_Configuration_Map = {
  [Theme in Theme_Mode]: Container_Configuration;
};