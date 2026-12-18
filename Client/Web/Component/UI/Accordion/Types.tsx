import type { Theme_Mode } from "@Web/Component/UI/Button/Types";

export type Accordion_Size = "default" | "small";

export type Accordion_Title_Align = "Left" | "Center" | "Right";

// Ruimte rondom of binnen de accordion, in px.
export interface Accordion_Spacing {
  Top: number;
  Right: number;
  Bottom: number;
  Left: number;
}

// De vloeibare achtergrond: één doorlopende blob die meegroeit met de
// accordion, met golfjes en druppels bij hover en klik. Alle velden zijn
// verplicht, zodat je Enabled in Settings aan kunt zetten bij elke preset.
export interface Accordion_Gooey_Configuration {
  Enabled: boolean;

  // Filter
  Blur: number;
  Contrast: number;
  Canvas_Padding: number;
  // Moet true zijn: de Button-Fluid tekent de body alleen als dit aan staat.
  Draw_Body: boolean;

  // Vorm
  Wave_Frequency: number;
  Wave_Amplitude: number;
  Rest_Outline_Amplitude: number;
  Scale_Breathe_Amplitude: number;

  // Veer (indrukken)
  Press_Scale_X: number;
  Press_Scale_Y: number;
  Spring_Stiffness: number;
  Spring_Damping: number;

  // Druppels
  Friction: number;
  Attraction: number;
  Attraction_Jitter: number;
  Droplet_Min_Radius: number;
  Droplet_Max_Radius: number;

  // Splash
  Hover_Splash_Min: number;
  Hover_Splash_Max: number;
  Hover_Splash_Intensity: number;
  Press_Splash_Min: number;
  Press_Splash_Max: number;
  Press_Splash_Intensity: number;
  Release_Splash_Min: number;
  Release_Splash_Max: number;
  Release_Splash_Intensity: number;
}

export interface Accordion_Configuration {
  BG_Color: string;
  Text_Color: string;
  Border_Radius: number;
  Has_Border: boolean;
  Border_Color: string;
  // Buitenschaduw. "none" voor geen schaduw.
  Shadow: string;

  // Alleen voor glas-presets. Zelfde velden als Button en Container.
  Glass_Inner_Shadow?: string;
  Glass_Backdrop_Filter?: string;

  // Kop-titel instellingen in de accordion-header.
  Title_In_Container?: boolean;
  Title_Align?: Accordion_Title_Align;

  // Kop
  Header_Height: number;
  Header_Font_Size: number;
  Header_Padding_X: number;

  // Inhoud
  Body_Padding: Accordion_Spacing;
  // Ruimte tussen de onderdelen in de inhoud (ook tussen geneste accordions).
  Body_Gap: number;
  // Optionele scheidingslijn (break line) bovenaan de inhoud.
  Has_Divider: boolean;

  // Alleen niet-nul waarden worden gezet, zodat space-y en gap van de
  // omringende pagina blijven werken.
  Margin: Accordion_Spacing;

  Gooey: Accordion_Gooey_Configuration;
}

// Per thema en per grootte één configuratie. Een accordion heeft geen
// states en geen varianten. Deze map wordt per Design / Theme opgeslagen.
export type Accordion_Configuration_Map = {
  [Theme in Theme_Mode]: {
    [Size in Accordion_Size]: Accordion_Configuration;
  };
};
/** Configuration for one Light/Dark branch of an Accordion Design. */
export type Accordion_Theme_Configuration = Accordion_Configuration_Map["Light"];
