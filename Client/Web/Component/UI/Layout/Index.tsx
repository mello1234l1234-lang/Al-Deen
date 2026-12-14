import {
  ReactNode,
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { useLocation } from "react-router-dom";

import { Header } from "./Header/Index.tsx";
import { Page_Transition_Viewport } from "@Web/Component/UI/Page_Transition/Viewport";
import { Use_Page_Transition_Optional } from "@Web/Component/UI/Page_Transition/Index";
import { Use_UI } from "@Web/Context/UI";
import { Class_Names } from "@/Library/Utility";

import { Settings_Sidebar } from "@Web/Component/Settings/Index";
import Spotlight_Search from "@Web/Component/UI/Layout/Button/Search/Index";

interface Layout_Properties {
  children: ReactNode;
  Hide_Footer?: boolean;
}

// Onthoudt de laatst gemeten headerhoogte buiten de component, zodat een
// nieuwe pagina meteen op de juiste hoogte begint. 72 = pt-4 + knop 48 + pb-2.
let Last_Header_Height = 72;

// Is er al een Layout boven deze? Dan renderen we geen tweede header/spacer.
const Layout_Nesting_Context = createContext(false);

function Layout_Root({ children }: Layout_Properties) {
  const [Show_Header, Set_Show_Header] = useState(true);
  const [Header_Height, Set_Header_Height] = useState(Last_Header_Height);
  const [Animate_Spacer, Set_Animate_Spacer] = useState(false);

  const { Page_Transition_Enabled } = Use_UI();
  const Transition = Use_Page_Transition_Optional();
  const { pathname } = useLocation();

  // Is er een cover (of komt die eraan)? Dan geven we de pagina automatisch
  // een binnenmarge, zodat de inhoud niet tegen de rand van de cover zit.
  // /settings telt altijd mee: die meet zijn overlay direct na het laden,
  // en de padding mag daarna niet meer veranderen.
  const Is_Settings_Path = pathname.toLowerCase().startsWith("/settings");
  const Has_Cover =
  Boolean(Page_Transition_Enabled) &&
  (Is_Settings_Path || Boolean(Transition?.Is_Covered));

  const Handle_Header_Height = useCallback((Height: number) => {
    Last_Header_Height = Height;

    Set_Header_Height((Previous) =>
      Math.abs(Previous - Height) > 0.5 ? Height : Previous
    );
  }, []);

  useEffect(() => {
    const Handle_Hide = () => {
      Set_Animate_Spacer(true);
      Set_Show_Header(false);
    };

    const Handle_Show = () => {
      Set_Animate_Spacer(true);
      Set_Show_Header(true);
    };

    window.addEventListener("hide-header", Handle_Hide);
    window.addEventListener("show-header", Handle_Show);

    return () => {
      window.removeEventListener("hide-header", Handle_Hide);
      window.removeEventListener("show-header", Handle_Show);
    };
  }, []);

  return (
    <div
      className="min-h-screen flex flex-col"
      style={
        {
          // Door Desktop (Settings) gebruikt voor een vaste hoogte.
          "--header-h": `${Show_Header ? Header_Height : 0}px`,
          // Totale verticale padding van <main>: pt-8 + pb-8 of pt-4 + pb-4.
          "--main-pad-y": Has_Cover ? "4rem" : "2rem",
        } as React.CSSProperties
      }
    >
      {/* Fixed Header */}
      {Show_Header && <Header On_Height_Change={Handle_Header_Height} />}

      {/* Dynamic Header Spacer */}
      <div
        aria-hidden="true"
        style={{
          height: Show_Header ? `${Header_Height}px` : "0px",
          flexShrink: 0,
          transition: Animate_Spacer ? "height 150ms ease" : "none",
        }}
      />

      {/* Main Content */}
      <Page_Transition_Viewport className="flex-1">
        <main
          className={Class_Names(
            "flex-1",
            // Cover: de cover zit 16px (px-4) en 8px (pt-2) / 16px (pb-4) van
            // de rand. Hier komt px-2 en py-4 binnen de cover bovenop.
            Has_Cover ? "px-8 pt-8 pb-8" : "px-4 pt-4 pb-4"
          )}
        >
          {children}
        </main>
      </Page_Transition_Viewport>

      <Settings_Sidebar />
      <Spotlight_Search />
    </div>
  );
}

export function Layout({ children, Hide_Footer = false }: Layout_Properties) {
  const Is_Nested = useContext(Layout_Nesting_Context);

  // Genest: alleen de inhoud, geen tweede header, spacer, main of sidebar.
  if (Is_Nested) {
    return <>{children}</>;
  }

  return (
    <Layout_Nesting_Context.Provider value={true}>
      <Layout_Root Hide_Footer={Hide_Footer}>{children}</Layout_Root>
    </Layout_Nesting_Context.Provider>
  );
}