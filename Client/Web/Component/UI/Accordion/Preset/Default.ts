import type {
  Accordion_Configuration,
  Accordion_Configuration_Map,
  Accordion_Gooey_Configuration,
} from "../Types";

// De vloeibare instellingen van het prototype. Flat en Glassmorphism gebruiken
// dezelfde waarden, met Enabled op false.
export const Default_Gooey_Configuration: Accordion_Gooey_Configuration = {
  Enabled: true,

  Blur: 5,
  Contrast: 19,
  Canvas_Padding: 28,
  Draw_Body: true,

  Wave_Frequency: 0.05,
  Wave_Amplitude: 1.8,
  Rest_Outline_Amplitude: 0.3,
  Scale_Breathe_Amplitude: 0.008,

  Press_Scale_X: 1.02,
  Press_Scale_Y: 0.94,
  Spring_Stiffness: 0.16,
  Spring_Damping: 0.74,

  Friction: 0.88,
  Attraction: 0.03,
  Attraction_Jitter: 0.02,
  Droplet_Min_Radius: 4,
  Droplet_Max_Radius: 10,

  Hover_Splash_Min: 3,
  Hover_Splash_Max: 3,
  Hover_Splash_Intensity: 0.7,
  Press_Splash_Min: 5,
  Press_Splash_Max: 5,
  Press_Splash_Intensity: 1.5,
  Release_Splash_Min: 2,
  Release_Splash_Max: 2,
  Release_Splash_Intensity: 0.6,
};

const No_Spacing = { Top: 0, Right: 0, Bottom: 0, Left: 0 };

// Een accordion kiest het tegenovergestelde thema van het vlak waarop hij
// staat. Op een donkere pagina is de hoofd-accordion dus wit (Light) en een
// accordion daarbinnen donker (Dark), zoals in het prototype.

const Light_Default: Accordion_Configuration = {
  BG_Color: "#ffffff",
  Text_Color: "#09090b",
  Border_Radius: 27,
  Has_Border: false,
  Border_Color: "transparent",
  Shadow: "none",

  Title_In_Container: false,
  Title_Align: "Left",

  Header_Height: 54,
  Header_Font_Size: 15,
  Header_Padding_X: 24,

  Body_Padding: { Top: 4, Right: 24, Bottom: 22, Left: 24 },
  Body_Gap: 12,
  Has_Divider: true,

  Margin: No_Spacing,

  Gooey: Default_Gooey_Configuration,
};

const Light_Small: Accordion_Configuration = {
  ...Light_Default,
  Border_Radius: 21,
  Header_Height: 42,
  Header_Font_Size: 13,
  Header_Padding_X: 18,
  Body_Padding: { Top: 4, Right: 18, Bottom: 16, Left: 18 },
  Body_Gap: 10,
};

const Dark_Default: Accordion_Configuration = {
  ...Light_Default,
  BG_Color: "#18181b",
  Text_Color: "#f8fafc",
};

const Dark_Small: Accordion_Configuration = {
  ...Light_Small,
  BG_Color: "#18181b",
  Text_Color: "#f8fafc",
};

export const Default_Accordion_Configuration: Accordion_Configuration_Map = {
  Light: { default: Light_Default, small: Light_Small },
  Dark: { default: Dark_Default, small: Dark_Small },
};