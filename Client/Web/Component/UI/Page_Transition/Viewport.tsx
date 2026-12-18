import type { CSSProperties, ReactNode } from "react";
import { Use_Page_Transition } from "@Web/Component/UI/Page_Transition/Provider";
import { Page_Transition_Types } from "@Web/Component/UI/Page_Transition/Type/Index";
import { Use_UI } from "@Web/Context/UI";
import { Cover_Surface_Provider } from "@Web/Component/UI/Page_Transition/Cover_Surface";

// Tekent de blijvende laag onder de paginainhoud, via het gekozen type.
// Op een covered pagina krijgt de wrapper de class `dark` of `light` en
// publiceert hij dezelfde zichtbare cover als Cover_Surface-context voor alle
// onderliggende componenten, waaronder Buttons in een sidebar.
export const Page_Transition_Viewport = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => {
  const { Is_Covered: Provider_Covered, Cover_Is_Dark, Cover_Theme } =
    Use_Page_Transition();
  const {
    Resolved_Theme,
    Page_Transition_Enabled,
    Page_Transition_Type,
    Page_Transition_Customization,
  } = Use_UI();

  const Type_Module = Page_Transition_Types[Page_Transition_Type];
  const Cover_Layer = Type_Module.Cover_Layer;

  // Alleen types met Persists_Cover mogen de bestemming blijvend bedekken.
  // Move is een tijdelijke overlay en heeft geen coverlaag op de volgende pagina.
  const Is_Covered =
    Provider_Covered &&
    Page_Transition_Enabled &&
    Type_Module.Persists_Cover &&
    Boolean(Cover_Layer);
  // Zelfde thema als de provider gebruikt, zodat cover, overlay en tekst
  // altijd dezelfde configuratie delen en meebewegen met het gekozen thema.
  const Configuration =
    Page_Transition_Customization[Cover_Theme ?? Resolved_Theme][
      Page_Transition_Type
    ];
  const Theme_Class = Is_Covered ? (Cover_Is_Dark ? "dark" : "light") : "";

  // Dezelfde kleurmodus als de zichtbare page-cover. De Button gebruikt deze
  // context om de tegenovergestelde Button-configuratie te kiezen.
  const Surface = Is_Covered
    ? {
        Is_Dark: Cover_Is_Dark,
        Text_Color: Type_Module.Get_Text_Color(Configuration) ?? undefined,
      }
    : null;

  // Padding geldt alleen op een "covered" pagina: eerst de ruimte rond de
  // laag, daarbinnen de eigen padding van de inhoud.
  const Top =
    (Configuration.Padding_Top ?? 0) + (Configuration.Content_Padding_Top ?? 0);
  const Bottom =
    (Configuration.Padding_Bottom ?? 0) +
    (Configuration.Content_Padding_Bottom ?? 0);
  const Left =
    (Configuration.Padding_Horizontal ?? 0) +
    (Configuration.Content_Padding_Left ?? 0);
  const Right =
    (Configuration.Padding_Horizontal ?? 0) +
    (Configuration.Content_Padding_Right ?? 0);

  // --page-pad-y: voor kinderen met een vaste hoogte (zoals Settings).
  const Padding_Style = Is_Covered
    ? ({
        paddingTop: Top,
        paddingRight: Right,
        paddingBottom: Bottom,
        paddingLeft: Left,
        "--page-pad-y": `${Top + Bottom}px`,
      } as CSSProperties)
    : undefined;

  const Viewport = (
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
      {Is_Covered && Cover_Layer && (
        <Cover_Layer Configuration={Configuration} />
      )}

      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          flex: 1,
          boxSizing: "border-box",
          ...Padding_Style,
        }}
      >
        {children}
      </div>
    </div>
  );

  // Belangrijk: bij null géén provider mounten. Anders zou deze viewport een
  // bovenliggende Container/Cover_Surface-context leegmaken.
  return Is_Covered && Surface ? (
    <Cover_Surface_Provider value={Surface}>{Viewport}</Cover_Surface_Provider>
  ) : (
    Viewport
  );
};

export default Page_Transition_Viewport;
