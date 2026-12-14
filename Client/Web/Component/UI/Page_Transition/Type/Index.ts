import {
  Expand_Overlay,
  Expand_Cover_Layer,
  Is_Cover_Dark,
  Resolve_Text_Color,
} from "./Expand_From_Element";

/* Register: typenaam -> module. Een nieuw type voeg je hier toe.
   Hides_Origin: de aangeklikte knop wordt verborgen tijdens de transitie
   en komt terug zodra we terug zijn en de animatie klaar is. */
export const Page_Transition_Types = {
  Expand_From_Element: {
    Label: "Expand From Element",
    Description: "The clicked element grows into the full page.",
    Hides_Origin: true,
    Overlay: Expand_Overlay,
    Cover_Layer: Expand_Cover_Layer,
    Is_Cover_Dark,
    Get_Text_Color: Resolve_Text_Color,
  },
} as const;