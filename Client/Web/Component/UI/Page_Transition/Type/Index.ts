import {
  Expand_Overlay,
  Expand_Cover_Layer,
  Is_Cover_Dark,
  Resolve_Text_Color,
} from "./Expand_From_Element";
import {
  Move_Overlay,
  Is_Move_Cover_Dark,
  Resolve_Move_Text_Color,
} from "./Move";
import type {
  Page_Transition_Type,
  Page_Transition_Type_Module,
} from "../Types";

/* Registry: typenaam -> module. Een nieuw type voeg je hier toe. */
export const Page_Transition_Types: Record<
  Page_Transition_Type,
  Page_Transition_Type_Module
> = {
  Expand_From_Element: {
    Label: "Expand From Element",
    Description: "The clicked element grows into the full page.",
    Hides_Origin: true,
    Persists_Cover: true,
    Overlay: Expand_Overlay,
    Cover_Layer: Expand_Cover_Layer,
    Is_Cover_Dark,
    Get_Text_Color: Resolve_Text_Color,
  },
  Move: {
    Label: "Move",
    Description: "The next page moves into view from a selected direction.",
    Hides_Origin: false,
    Persists_Cover: false,
    Overlay: Move_Overlay,
    // Move is alleen een tijdelijke overgang; het heeft geen Cover_Layer.
    Is_Cover_Dark: Is_Move_Cover_Dark,
    Get_Text_Color: Resolve_Move_Text_Color,
  },
};
