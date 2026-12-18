import { Default_Expand_From_Element_Configuration } from "../Type/Expand_From_Element";
import { Default_Move_Configuration } from "../Type/Move";
import type {
  Page_Transition_Configuration_Map,
  Page_Transition_Type,
} from "../Types";

export const Default_Page_Transition_Type: Page_Transition_Type =
  "Expand_From_Element";

export const Default_Page_Transition_Configuration: Page_Transition_Configuration_Map =
  {
    Light: {
      Expand_From_Element: Default_Expand_From_Element_Configuration.Light,
      Move: Default_Move_Configuration.Light,
    },
    Dark: {
      Expand_From_Element: Default_Expand_From_Element_Configuration.Dark,
      Move: Default_Move_Configuration.Dark,
    },
  };
