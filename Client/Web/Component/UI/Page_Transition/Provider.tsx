import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { Use_UI } from "@Web/Context/UI";
import { Page_Transition_Types } from "./Type/Index";
import type {
  Overlay_Extra_Style,
  Overlay_Mode,
  Page_Transition_Origin,
  Transition_Look,
} from "./Types";

import type {
  Button_State,
  Button_Variant,
  Theme_Mode,
} from "@Web/Component/UI/Button/Types";
import { Default_Button_Configuration } from "@Web/Component/UI/Button/Preset/Default";

export type { Transition_Look };

const Preview_Hold_Ms = 600;
const Sticky_Transition_Prefixes = ["/settings"];

/* ------------------------------ Types ------------------------------ */

interface Page_Transition_Entry {
  From_Path: string;
  To_Path: string;
  Origin: Page_Transition_Origin;
  Target_Position?: Page_Transition_Origin | null;
  Clip_Rect?: Page_Transition_Origin | null;
  Label: string;
  Look: Transition_Look;
}

interface Overlay_State {
  // Uniek per transitie: als key zorgt dit dat elke overlay opnieuw mount.
  Id: number;
  Origin: Page_Transition_Origin;
  Target_Position?: Page_Transition_Origin | null;
  Clip_Rect?: Page_Transition_Origin | null;
  Label: string;
  Start_Color: string;
  Start_Text_Color: string;
  Start_Extra: Overlay_Extra_Style;
  Theme: Theme_Mode;
  // true = de cover heeft het tegenovergestelde van het app-thema.
  Opposite?: boolean;
  Mode: Overlay_Mode;
  Persist_In_Section?: boolean;
  Settled?: boolean;
}

interface Queued_Transition_Item {
  Path: string;
  Origin: Page_Transition_Origin;
  Label: string;
  Navigate: () => void;
  Look_Request: Transition_Look;
}

interface Actions_Type {
  Navigate_With_Transition: (
    Path: string,
    Origin: Page_Transition_Origin,
    Label: string,
    Navigate: () => void,
    Look: Transition_Look
  ) => void;
  Preview_Transition: (
    Origin: Page_Transition_Origin,
    Label: string,
    Look: Transition_Look
  ) => void;
}

interface State_Type {
  Is_Transitioning: boolean;
  Is_Covered: boolean;
  Cover_Is_Dark: boolean;
  // Thema waarvan de cover-configuratie wordt gebruikt (volgt live het gekozen thema).
  Cover_Theme: Theme_Mode;
  Active_Transition_Theme: Theme_Mode | null;
  // Uiterlijk van het contentvlak binnen een sectie (null = geen vlak).
  Panel: { Is_Dark: boolean; Text_Color: string } | null;
}

/* ----------------------------- Contexten ---------------------------- */

const Actions_Context = createContext<Actions_Type | undefined>(undefined);
const State_Context = createContext<State_Type | undefined>(undefined);

export const Use_Page_Transition = () => {
  const Context = useContext(State_Context);
  if (!Context) {
    throw new Error("Use_Page_Transition moet binnen Page_Transition_Provider.");
  }
  return Context;
};

export const Use_Page_Transition_Optional = () => useContext(State_Context);

const To_Origin = (Element: HTMLElement): Page_Transition_Origin | null => {
  const Rect = Element.getBoundingClientRect();

  if (Rect.width <= 0 || Rect.height <= 0) return null;

  return {
    X: Rect.left,
    Y: Rect.top,
    Width: Rect.width,
    Height: Rect.height,
    Border_Radius: 0,
  };
};

export const Use_Transition_Navigate = () => {
  const Navigate = useNavigate();
  const Actions = useContext(Actions_Context);

  return useCallback(
    (
      Path: string,
      Element: HTMLElement | null,
      Label = "",
      Look: Transition_Look = {}
    ) => {
      const Go = () => Navigate(Path);
      const Origin = Element ? To_Origin(Element) : null;

      if (!Actions || !Origin) {
        Go();
        return;
      }

      Actions.Navigate_With_Transition(Path, Origin, Label, Go, Look);
    },
    [Actions, Navigate]
  );
};

export const Use_Transition_Preview = () => {
  const Actions = useContext(Actions_Context);

  return useCallback(
    (Element: HTMLElement | null, Label = "Test", Look: Transition_Look = {}) => {
      const Origin = Element ? To_Origin(Element) : null;

      if (!Actions || !Origin) return;

      Actions.Preview_Transition(Origin, Label, Look);
    },
    [Actions]
  );
};

/* ----------------------------- Helpers ------------------------------ */

const Normalize_Path = (Path: string) =>
  Path.split("?")[0].replace(/\/+$/, "") || "/";

const Get_Sticky_Prefix = (Path: string): string | null => {
  const Normalized = Normalize_Path(Path).toLowerCase();
  return (
    Sticky_Transition_Prefixes.find(
      (Prefix) => Normalized === Prefix || Normalized.startsWith(Prefix + "/")
    ) ?? null
  );
};

const Flip_Theme = (Theme: Theme_Mode): Theme_Mode =>
  Theme === "Dark" ? "Light" : "Dark";

const Frames = (Count: number) =>
  new Promise<void>((Resolve) => {
    const Step = (Remaining: number) =>
      requestAnimationFrame(() =>
        Remaining <= 1 ? Resolve() : Step(Remaining - 1)
      );
    Step(Count);
  });

const Find_Origin_Element = (
  Origin: Page_Transition_Origin
): HTMLElement | null => {
  if (typeof document === "undefined") return null;

  const Hit = document.elementFromPoint(
    Origin.X + Origin.Width / 2,
    Origin.Y + Origin.Height / 2
  );

  if (!(Hit instanceof HTMLElement)) return null;

  return (
    (Hit.closest("button, a, [role='button']") as HTMLElement | null) ?? Hit
  );
};

/* ----------------------------- Provider ----------------------------- */

export const Page_Transition_Provider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const { pathname } = useLocation();

  const UI_State = Use_UI();
  const Latest_UI = useRef(UI_State);
  Latest_UI.current = UI_State;

  const History_Ref = useRef<Page_Transition_Entry[]>([]);
  const Last_Pathname = useRef(Normalize_Path(pathname));
  const Pending_Navigation = useRef<(() => void) | null>(null);
  const Pending_Path = useRef<string | null>(null);
  const Queued_Transition_Ref = useRef<Queued_Transition_Item | null>(null);
  const Waiting_Route = useRef(false);
  const Is_Transitioning_Ref = useRef(false);
  const Is_Preview_Ref = useRef(false);
  const Covered_Ref = useRef(false);
  const Hidden_Element_Ref = useRef<HTMLElement | null>(null);
  const Overlay_Id = useRef(0);
  // Laatste cover die onder de content ligt; blijft staan tijdens de volgende.
  const Last_Settled_Ref = useRef<Overlay_State | null>(null);

  const [Overlay, Set_Overlay] = useState<Overlay_State | null>(null);
  const [Is_Transitioning, Set_Is_Transitioning] = useState(false);
  const [Is_Covered, Set_Is_Covered] = useState(false);

  const Should_Hide_Origin = useCallback(
    () =>
      Page_Transition_Types[Latest_UI.current.Page_Transition_Type]
        ?.Hides_Origin === true,
    []
  );

  const Show_Origin = useCallback(() => {
    const Element = Hidden_Element_Ref.current;
    Hidden_Element_Ref.current = null;

    if (Element) {
      Element.style.visibility = "";
      Element.style.opacity = "";
    }
  }, []);

  const Hide_Origin = useCallback(
    (Origin: Page_Transition_Origin) => {
      if (!Should_Hide_Origin()) return;

      Show_Origin();

      const Element = Find_Origin_Element(Origin);
      if (!Element) return;

      Element.style.visibility = "hidden";
      Element.style.opacity = "0";
      Hidden_Element_Ref.current = Element;
    },
    [Should_Hide_Origin, Show_Origin]
  );

  useEffect(() => Show_Origin, [Show_Origin]);

  const Resolve_Effective_Theme = useCallback(
    (Request: Transition_Look | undefined): Theme_Mode => {
      const UI = Latest_UI.current;
      const Base_Theme: Theme_Mode =
        Request?.Theme === "Dark" || Request?.Theme === "Light"
          ? Request.Theme
          : UI.Resolved_Theme;

      if (Request?.Opposite_Theme) {
        return Flip_Theme(Base_Theme);
      }

      return Base_Theme;
    },
    []
  );

  const Get_Button_Look = useCallback(
    (Request: Transition_Look | undefined) => {
      const UI = Latest_UI.current;

      const Variant: Button_Variant =
        Request?.Variant === "Secondary" ? "Secondary" : "Primary";

      const Theme: Theme_Mode = Resolve_Effective_Theme(Request);
      const State: Button_State = Request?.State ?? "Default";

      const Config: any =
        UI.Button_Customization?.[Theme]?.[Variant]?.[State] ??
        Default_Button_Configuration[Theme][Variant][State];

      const Outer_Shadow: string = Config.Shadow || "";
      const Inner_Shadow: string = Config.Glass_Inner_Shadow || "";

      const Extra: Overlay_Extra_Style = {
        Border_Width: Config.Has_Border === true ? 2 : 0,
        Border_Color: Config.Border_Color || "transparent",
        Box_Shadow: [Outer_Shadow, Inner_Shadow]
          .filter((Part) => Part && Part !== "none")
          .join(", "),
        Backdrop_Filter: Config.Glass_Backdrop_Filter || "",
      };

      return {
        Theme,
        Color: Request?.Color || (Config.BG_Color as string),
        Text_Color: Request?.Text_Color || (Config.Text_Color as string),
        Radius: Request?.Border_Radius ?? (Config.Border_Radius as number),
        Extra,
      };
    },
    [Resolve_Effective_Theme]
  );

  const Set_Transitioning = useCallback((Value: boolean) => {
    Is_Transitioning_Ref.current = Value;
    Set_Is_Transitioning(Value);
  }, []);

  const Set_Covered = useCallback((Value: boolean) => {
    Covered_Ref.current = Value;
    Set_Is_Covered(Value);
  }, []);

  const Is_Destination_Path = useCallback(
    (Path: string) =>
      History_Ref.current.some(
        (Entry) =>
          Path === Entry.To_Path || Path.startsWith(Entry.To_Path + "/")
      ),
    []
  );

  const Start_Transition_Now = useCallback(
    (
      Path: string,
      Origin: Page_Transition_Origin,
      Label: string,
      Navigate: () => void,
      Look_Request: Transition_Look
    ) => {
      const Target = Normalize_Path(Path);
      const Look = Get_Button_Look(Look_Request);
      const Is_Sticky_Target = Get_Sticky_Prefix(Target) !== null;
      const Has_Section_Target =
        Is_Sticky_Target &&
        (Boolean(Look_Request?.Target_Position) ||
          Boolean(Look_Request?.Opposite_Theme));

      History_Ref.current.push({
        From_Path: Last_Pathname.current,
        To_Path: Target,
        Origin,
        Target_Position: Look_Request?.Target_Position ?? null,
        Clip_Rect: Look_Request?.Clip_Rect ?? null,
        Label,
        Look: Look_Request,
      });

      Is_Preview_Ref.current = false;
      Set_Transitioning(true);
      Pending_Navigation.current = Navigate;
      Pending_Path.current = Target;

      Hide_Origin(Origin);

      Set_Overlay({
        Id: ++Overlay_Id.current,
        Origin: { ...Origin, Border_Radius: Look.Radius },
        Target_Position: Look_Request?.Target_Position ?? null,
        Clip_Rect: Look_Request?.Clip_Rect ?? null,
        Label,
        Start_Color: Look.Color,
        Start_Text_Color: Look.Text_Color,
        Start_Extra: Look.Extra,
        Theme: Look.Theme,
        Opposite: Boolean(Look_Request?.Opposite_Theme),
        Mode: "open",
        Persist_In_Section: Has_Section_Target,
        Settled: false,
      });
    },
    [Get_Button_Look, Hide_Origin, Set_Transitioning]
  );

  const Finish_Open = useCallback(async () => {
    Waiting_Route.current = false;
    Pending_Path.current = null;

    await Frames(2);

    Set_Covered(true);
    Set_Transitioning(false);

    await Frames(2);

    if (!Is_Transitioning_Ref.current) {
      Set_Overlay((Current_Overlay) => {
        if (!Current_Overlay) return null;
        if (Current_Overlay.Persist_In_Section) {
          // Route is geladen: overlay zakt onder de content en blokkeert niets.
          const Settled_Overlay: Overlay_State = {
            ...Current_Overlay,
            Mode: "hold",
            Settled: true,
          };
          Last_Settled_Ref.current = Settled_Overlay;
          return Settled_Overlay;
        }
        return null;
      });

      const Queued = Queued_Transition_Ref.current;
      Queued_Transition_Ref.current = null;
      if (Queued) {
        Start_Transition_Now(
          Queued.Path,
          Queued.Origin,
          Queued.Label,
          Queued.Navigate,
          Queued.Look_Request
        );
      }
    }
  }, [Set_Covered, Set_Transitioning, Start_Transition_Now]);

  useEffect(() => {
    if (!Waiting_Route.current || Pending_Path.current === null) return;
    if (Normalize_Path(pathname) !== Pending_Path.current) return;

    void Finish_Open();
  }, [pathname, Finish_Open]);

  const Handle_Open_Done = useCallback(() => {
    if (Is_Preview_Ref.current) {
      Set_Overlay((Previous) => Previous && { ...Previous, Mode: "hold" });

      window.setTimeout(() => {
        Set_Overlay((Previous) => Previous && { ...Previous, Mode: "close" });
      }, Preview_Hold_Ms);

      return;
    }

    const Navigate = Pending_Navigation.current;
    Pending_Navigation.current = null;

    if (!Navigate) {
      Show_Origin();
      Set_Overlay(null);
      Set_Transitioning(false);
      return;
    }

    Set_Overlay((Previous) => Previous && { ...Previous, Mode: "hold" });

    Waiting_Route.current = true;
    Navigate();

    if (Last_Pathname.current === Pending_Path.current) {
      void Finish_Open();
    }
  }, [Finish_Open, Set_Transitioning, Show_Origin]);

  const Navigate_With_Transition = useCallback(
    (
      Path: string,
      Origin: Page_Transition_Origin,
      Label: string,
      Navigate: () => void,
      Look_Request: Transition_Look
    ) => {
      if (!Latest_UI.current.Page_Transition_Enabled) {
        Navigate();
        return;
      }

      const Target = Normalize_Path(Path);
      const Is_Sticky_Target = Get_Sticky_Prefix(Target) !== null;
      const Has_Section_Target =
        Is_Sticky_Target &&
        (Boolean(Look_Request?.Target_Position) ||
          Boolean(Look_Request?.Opposite_Theme));

      if (Is_Transitioning_Ref.current) {
        if (Has_Section_Target) {
          Queued_Transition_Ref.current = {
            Path,
            Origin,
            Label,
            Navigate,
            Look_Request,
          };
        }
        return;
      }

      Start_Transition_Now(Path, Origin, Label, Navigate, Look_Request);
    },
    [Start_Transition_Now]
  );

  const Preview_Transition = useCallback(
    (
      Origin: Page_Transition_Origin,
      Label: string,
      Look_Request: Transition_Look
    ) => {
      if (Is_Transitioning_Ref.current) return;

      const Look = Get_Button_Look(Look_Request);

      Is_Preview_Ref.current = true;
      Pending_Navigation.current = null;
      Set_Transitioning(true);

      Hide_Origin(Origin);

      Set_Overlay({
        Id: ++Overlay_Id.current,
        Origin: { ...Origin, Border_Radius: Look.Radius },
        Target_Position: Look_Request?.Target_Position ?? null,
        Clip_Rect: Look_Request?.Clip_Rect ?? null,
        Label,
        Start_Color: Look.Color,
        Start_Text_Color: Look.Text_Color,
        Start_Extra: Look.Extra,
        Theme: Look.Theme,
        Opposite: Boolean(Look_Request?.Opposite_Theme),
        Mode: "open",
        Settled: false,
      });
    },
    [Get_Button_Look, Hide_Origin, Set_Transitioning]
  );

  const Finish_Back = useCallback(() => {
    // Na een preview binnen een sectie komt het categorievlak terug.
    const Restored =
      Is_Preview_Ref.current && Get_Sticky_Prefix(Last_Pathname.current)
        ? Last_Settled_Ref.current
        : null;

    Is_Preview_Ref.current = false;
    Queued_Transition_Ref.current = null;
    Show_Origin();
    Set_Overlay(Restored);
    Set_Transitioning(false);
    Set_Covered(Is_Destination_Path(Last_Pathname.current));
  }, [Is_Destination_Path, Set_Covered, Set_Transitioning, Show_Origin]);

  useLayoutEffect(() => {
    const Previous = Last_Pathname.current;
    const Current = Normalize_Path(pathname);
    Last_Pathname.current = Current;

    if (Previous === Current) return;

    if (Is_Transitioning_Ref.current) return;
    if (!Latest_UI.current.Page_Transition_Enabled) return;

    // Binnen Settings geen terug-animatie: die zou het categorievlak weghalen.
    const Previous_Prefix = Get_Sticky_Prefix(Previous);
    if (Previous_Prefix && Previous_Prefix === Get_Sticky_Prefix(Current)) {
      Set_Covered(true);
      return;
    }

    const History = History_Ref.current;

    let Found_Index = -1;

    for (let Index = History.length - 1; Index >= 0; Index--) {
      const Entry = History[Index];

      const Came_From_Destination =
        Previous === Entry.To_Path ||
        Previous.startsWith(Entry.To_Path + "/");

      if (Entry.From_Path === Current && Came_From_Destination) {
        Found_Index = Index;
        break;
      }
    }

    if (Found_Index === -1) {
      if (Covered_Ref.current) {
        Show_Origin();
        Set_Covered(false);
        Set_Overlay(null);
      }
      return;
    }

    const Entry = History[Found_Index];
    History_Ref.current = History.slice(0, Found_Index);

    const Look = Get_Button_Look({ ...Entry.Look, State: "Default" });
    const Still_Covered = Is_Destination_Path(Current);

    Is_Preview_Ref.current = false;
    Set_Transitioning(true);

    Hide_Origin(Entry.Origin);

    Set_Overlay({
      Id: ++Overlay_Id.current,
      Origin: { ...Entry.Origin, Border_Radius: Look.Radius },
      Target_Position: Entry.Target_Position ?? null,
      Clip_Rect: Entry.Clip_Rect ?? null,
      Label: Entry.Label,
      Start_Color: Look.Color,
      Start_Text_Color: Look.Text_Color,
      Start_Extra: Look.Extra,
      Theme: Look.Theme,
      Opposite: Boolean(Entry.Look.Opposite_Theme),
      Mode: "hold",
      Settled: false,
    });

    void (async () => {
      await Frames(2);
      Set_Covered(Still_Covered);

      await Frames(3);
      Set_Overlay((Previous_State) =>
        Previous_State && { ...Previous_State, Mode: "close" }
      );
    })();
  }, [
    pathname,
    Is_Destination_Path,
    Get_Button_Look,
    Hide_Origin,
    Show_Origin,
    Set_Covered,
    Set_Transitioning,
  ]);

  const Type_Module = Page_Transition_Types[UI_State.Page_Transition_Type];
  const Overlay_Component = Type_Module.Overlay;

  // Een geladen vlak volgt live het app-thema, anders geldt het thema van bij de klik.
  const Get_Layer_Theme = (Layer: Overlay_State): Theme_Mode => {
    if (!Layer.Settled) return Layer.Theme;
    return Layer.Opposite
      ? Flip_Theme(UI_State.Resolved_Theme)
      : UI_State.Resolved_Theme;
  };

  const Get_Configuration = (Theme: Theme_Mode) =>
    UI_State.Page_Transition_Customization[Theme][UI_State.Page_Transition_Type];

  // Basislaag (Settings): een categorie-overlay of preview verandert hier niets aan.
  const Cover_Theme: Theme_Mode =
    Overlay && !Overlay.Persist_In_Section && !Is_Preview_Ref.current
      ? Overlay.Theme
      : UI_State.Resolved_Theme;

  const Cover_Is_Dark = Type_Module.Is_Cover_Dark(
    Get_Configuration(Cover_Theme)
  );

  if (!Overlay) Last_Settled_Ref.current = null;
  else if (Overlay.Settled) Last_Settled_Ref.current = Overlay;

  const Underlay =
    Overlay &&
    !Overlay.Settled &&
    (Overlay.Persist_In_Section || Is_Preview_Ref.current)
      ? Last_Settled_Ref.current
      : null;
  const Layers = [Underlay, Overlay].filter(
    (Layer): Layer is Overlay_State => Layer !== null
  );

  // Het contentvlak dat nu onder de inhoud ligt.
  const Panel_Layer = Overlay?.Settled ? Overlay : Underlay;
  const Panel_Configuration = Panel_Layer
    ? Get_Configuration(Get_Layer_Theme(Panel_Layer))
    : null;
  const Panel_Is_Dark = Panel_Configuration
    ? Type_Module.Is_Cover_Dark(Panel_Configuration)
    : false;
  const Panel_Text_Color = Panel_Configuration
    ? Type_Module.Get_Text_Color(Panel_Configuration)
    : null;

  const Actions_Value = useMemo(
    () => ({ Navigate_With_Transition, Preview_Transition }),
    [Navigate_With_Transition, Preview_Transition]
  );

  const State_Value = useMemo(
    () => ({
      Is_Transitioning,
      Is_Covered,
      Cover_Is_Dark,
      Cover_Theme,
      Active_Transition_Theme: Overlay?.Theme ?? null,
      Panel:
        Panel_Text_Color === null
          ? null
          : { Is_Dark: Panel_Is_Dark, Text_Color: Panel_Text_Color },
    }),
    [
      Is_Transitioning,
      Is_Covered,
      Cover_Is_Dark,
      Cover_Theme,
      Overlay?.Theme,
      Panel_Is_Dark,
      Panel_Text_Color,
    ]
  );

  return (
    <Actions_Context.Provider value={Actions_Value}>
      <State_Context.Provider value={State_Value}>
        {children}

        {Layers.map((Layer) => (
          <Overlay_Component
            key={Layer.Id}
            Origin={Layer.Origin}
            Target_Position={Layer.Target_Position}
            Clip_Rect={Layer.Clip_Rect}
            Settled={Layer.Settled}
            Label={Layer.Label}
            Start_Color={Layer.Start_Color}
            Start_Text_Color={Layer.Start_Text_Color}
            Start_Extra={Layer.Start_Extra}
            Mode={Layer.Mode}
            Configuration={Get_Configuration(Get_Layer_Theme(Layer))}
            // Alleen de nieuwste overlay mag de transitie afronden.
            On_Open_Done={Layer === Overlay ? Handle_Open_Done : () => {}}
            On_Close_Done={Layer === Overlay ? Finish_Back : () => {}}
          />
        ))}
      </State_Context.Provider>
    </Actions_Context.Provider>
  );
};

export default Page_Transition_Provider;