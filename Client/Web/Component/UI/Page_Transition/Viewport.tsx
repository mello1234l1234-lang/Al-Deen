import type { ReactNode } from "react";
import { Use_Page_Transition } from "./Provider";
import { Page_Transition_Types } from "./Type/Index";
import { Use_UI } from "@Web/Context/UI";

// Tekent de blijvende laag onder de paginainhoud, via het gekozen type.
// Op een "covered" pagina krijgt de wrapper de class `dark` of `light`
// (afhankelijk van de laagkleur) en de juiste tekstkleur.
export const Page_Transition_Viewport = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => {
  const { Is_Covered, Cover_Is_Dark, Cover_Theme } = Use_Page_Transition();
  const { Resolved_Theme, Page_Transition_Type, Page_Transition_Customization } =
    Use_UI();

  const Type_Module = Page_Transition_Types[Page_Transition_Type];
  // Zelfde thema als de provider gebruikt, zodat cover, overlay en tekst
  // altijd dezelfde configuratie delen en meebewegen met het gekozen thema.
  const Configuration =
    Page_Transition_Customization[Cover_Theme ?? Resolved_Theme][
      Page_Transition_Type
    ];
  const Cover_Layer = Type_Module.Cover_Layer;

  const Theme_Class = Is_Covered ? (Cover_Is_Dark ? "dark" : "light") : "";

  return (
    <div
      className={`${className ?? ""} ${Theme_Class}`.trim()}
      data-covered={Is_Covered ? "true" : "false"}
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        color: Is_Covered ? Type_Module.Get_Text_Color(Configuration) : undefined,
      }}
    >
      {Is_Covered && <Cover_Layer Configuration={Configuration} />}

      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          flex: 1,
        }}
      >
        {children}
      </div>
    </div>
  );
};

export default Page_Transition_Viewport;