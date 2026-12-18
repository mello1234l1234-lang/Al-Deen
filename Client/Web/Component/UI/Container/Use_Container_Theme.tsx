import { Use_UI } from "@Web/Context/UI";
import { Use_Page_Transition_Optional } from "../Page_Transition/Index";
import { Use_Cover_Surface } from "../Page_Transition/Cover_Surface";
import type { Theme_Mode } from "../Button/Types";

// Welke configuratie (Light of Dark) een Container gebruikt.
//
// Een Container krijgt altijd het TEGENOVERGESTELDE van het vlak waarop hij staat:
//   1. Staat hij in een ander vlak (tweede cover in Settings, of een andere
//      Container)? Dan het tegenovergestelde van dat vlak.
//   2. Anders, is er een page transition cover? Dan het tegenovergestelde van
//      de coverkleur: lichte cover -> Dark, donkere cover -> Light.
//   3. Anders het tegenovergestelde van het thema van de website:
//      Light -> Dark (zwart), Dark -> Light.
//
// Geef Theme mee om dit te forceren.
export const Use_Container_Theme = (Theme?: Theme_Mode): Theme_Mode => {
  const Transition = Use_Page_Transition_Optional();
  const Surface = Use_Cover_Surface();

  let Resolved_Theme: Theme_Mode = "Light";
  let Page_Transition_Enabled = true;
  try {
    const UI = Use_UI();
    Resolved_Theme = UI?.Resolved_Theme ?? "Light";
    Page_Transition_Enabled = UI?.Page_Transition_Enabled ?? true;
  } catch {}

  if (Theme) return Theme;

  const On_Cover = Page_Transition_Enabled && Boolean(Transition?.Is_Covered);
  const Cover_Is_Dark = Transition?.Cover_Is_Dark ?? Resolved_Theme === "Light";

  // Een Container-vlak telt altijd. Een cover-vlak alleen met page transitions.
  const Surface_Is_Dark =
    Page_Transition_Enabled || Surface?.Is_Container
      ? Surface?.Is_Dark
      : undefined;

  const Surface_Behind_Is_Dark =
    Surface_Is_Dark !== undefined
      ? Surface_Is_Dark
      : On_Cover
        ? Cover_Is_Dark
        : Resolved_Theme === "Dark";

  return Surface_Behind_Is_Dark ? "Light" : "Dark";
};

export default Use_Container_Theme;