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
import { Default_Page_Transition_Configuration } from "./Preset/Default";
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
  Origin_Element?: HTMLElement | null;
  Origin_Key?: string | null;
  Sidebar_Scroll_Container?: HTMLElement | null;
  Sidebar_Scroll_Top?: number | null;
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
  // De originele knop en scrollpositie waarop deze cover is gestart.
  Origin_Element?: HTMLElement | null;
  // Stabiele sidebar-key: de originele subcategorie kan bij inklappen
  // unmounten en na tijdelijk openklappen als nieuw DOM-element terugkomen.
  Origin_Key?: string | null;
  Sidebar_Scroll_Container?: HTMLElement | null;
  Sidebar_Scroll_Top?: number | null;
}

interface Queued_Transition_Item {
  Path: string;
  Origin: Page_Transition_Origin;
  Origin_Element?: HTMLElement | null;
  Sidebar_Scroll_Container?: HTMLElement | null;
  // Scrollpositie op het moment dat de volgende knop wordt aangeklikt.
  Click_Scroll_Top?: number | null;
  Label: string;
  Navigate: () => void;
  Look_Request: Transition_Look;
  On_Previous_Close_Done?: () => void;
}

interface Actions_Type {
  Navigate_With_Transition: (
    Path: string,
    Origin: Page_Transition_Origin,
    Label: string,
    Navigate: () => void,
    Look: Transition_Look,
    Origin_Element?: HTMLElement | null,
    Sidebar_Scroll_Container?: HTMLElement | null,
    On_Previous_Close_Done?: () => void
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
  Overlay_Mode: Overlay_Mode | null;
  Is_Settled: boolean;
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

  // Read the radius from the actual rendered origin (the clicked button).
  const Radius_Value = window.getComputedStyle(Element).borderTopLeftRadius;
  const Radius_Parts = Radius_Value.trim().split(/\s+/);
  const To_Pixels = (Value: string, Size: number) => {
    const Parsed = Number.parseFloat(Value);
    if (!Number.isFinite(Parsed)) return 0;
    return Value.endsWith("%") ? (Parsed / 100) * Size : Parsed;
  };
  const Radius_X = To_Pixels(Radius_Parts[0] || "0", Rect.width);
  const Radius_Y = To_Pixels(
    Radius_Parts[1] || Radius_Parts[0] || "0",
    Rect.height
  );
  const Border_Radius = Math.max(
    0,
    Math.min(Radius_X, Radius_Y, Rect.width / 2, Rect.height / 2)
  );

  return {
    X: Rect.left,
    Y: Rect.top,
    Width: Rect.width,
    Height: Rect.height,
    Border_Radius,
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
      Look: Transition_Look = {},
      Sidebar_Scroll_Container: HTMLElement | null = null,
      On_Previous_Close_Done?: () => void
    ) => {
      const Go = () => Navigate(Path);
      const Origin = Element ? To_Origin(Element) : null;

      if (!Actions || !Origin) {
        Go();
        return;
      }

      Actions.Navigate_With_Transition(
        Path,
        Origin,
        Label,
        Go,
        Look,
        Element,
        Sidebar_Scroll_Container,
        On_Previous_Close_Done
      );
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

const Restore_Sidebar_Scroll = (
  Container?: HTMLElement | null,
  Scroll_Top?: number | null,
  Anchor_Element?: HTMLElement | null,
  Anchor_Position?: Page_Transition_Origin | null
) => {
  if (!Container || Scroll_Top === null || Scroll_Top === undefined) return;
  if (!Container.isConnected) return;

  const Set_Instantly = (Next_Top: number) => {
    // Voorkom dat een eventuele CSS scroll-behavior:smooth de twee fasen laat
    // overlappen. Het scrollen moet vóór de volgende meting direct klaar zijn.
    const Previous_Behavior = Container.style.scrollBehavior;
    Container.style.scrollBehavior = "auto";
    Container.scrollTop = Math.max(
      0,
      Math.min(Next_Top, Container.scrollHeight - Container.clientHeight)
    );
    Container.style.scrollBehavior = Previous_Behavior;
  };

  Set_Instantly(Scroll_Top);

  // Als de hoogte van de sidebar sinds de momentopname veranderde, kan dezelfde
  // scrollTop niet exact dezelfde schermpositie opleveren. Gebruik daarom de
  // oorspronkelijke knop als anker en corrigeer alleen het resterende verschil.
  if (Anchor_Element?.isConnected && Anchor_Position) {
    const Current_Rect = Anchor_Element.getBoundingClientRect();
    const Delta_Y = Current_Rect.top - Anchor_Position.Y;
    if (Math.abs(Delta_Y) > 0.5) {
      Set_Instantly(Container.scrollTop + Delta_Y);
    }
  }
};

const Get_Settings_Origin_Key = (
  Origin_Element?: HTMLElement | null
): string | null => {
  const Wrapper = Origin_Element?.closest(
    "[data-settings-key]"
  ) as HTMLElement | null;
  return Wrapper?.getAttribute("data-settings-key") ?? null;
};

// Zoek een opnieuw gemounte sidebar-knop op basis van zijn stabiele key.
// Een ingeklapte oudercategorie kan de oorspronkelijke DOM-node verwijderen;
// de tijdelijke uitbreiding maakt dezelfde rij opnieuw aan, maar met een
// andere HTMLElement-referentie.
const Resolve_Settings_Origin_Element = (
  Origin_Element?: HTMLElement | null,
  Origin_Key?: string | null
): HTMLElement | null => {
  if (Origin_Element?.isConnected) return Origin_Element;
  if (!Origin_Key || typeof document === "undefined") return null;

  const Wrapper = Array.from(
    document.querySelectorAll<HTMLElement>("[data-settings-key]")
  ).find((Element) => Element.getAttribute("data-settings-key") === Origin_Key);

  if (!Wrapper) return null;

  return (
    (Wrapper.querySelector(
      "button, [role='button'], a"
    ) as HTMLElement | null) ?? Wrapper
  );
};

const Find_Origin_Container = (
  Origin: Page_Transition_Origin,
  Origin_Element?: HTMLElement | null
): HTMLElement | null => {
  // Wanneer een exacte bronreferentie is meegegeven, gebruik die dan uitsluitend.
  // Een losgekoppelde bron mag niet worden vervangen door een andere knop op
  // dezelfde viewportcoördinaten.
  if (Origin_Element) {
    if (!Origin_Element.isConnected) return null;
    const Settings_Wrapper = Origin_Element.closest(
      "[data-settings-key]"
    ) as HTMLElement | null;
    if (Settings_Wrapper) return Settings_Wrapper;

    const Interactive = Origin_Element.closest(
      "button, a, [role='button']"
    ) as HTMLElement | null;
    return (
      (Interactive?.parentElement as HTMLElement | null) ??
      Interactive ??
      Origin_Element
    );
  }

  if (typeof document === "undefined") return null;

  const Center_X = Origin.X + Origin.Width / 2;
  const Center_Y = Origin.Y + Origin.Height / 2;
  const Elements = document.elementsFromPoint(Center_X, Center_Y);

  for (const El of Elements) {
    if (!(El instanceof HTMLElement)) continue;
    const Wrapper = El.closest("[data-settings-key]") as HTMLElement | null;
    if (Wrapper) return Wrapper;
  }

  for (const El of Elements) {
    if (!(El instanceof HTMLElement)) continue;
    const Interactive = El.closest(
      "button, a, [role='button']"
    ) as HTMLElement | null;
    if (Interactive) {
      return (Interactive.parentElement as HTMLElement | null) ?? Interactive;
    }
  }

  return null;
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
  const Last_Settled_Ref = useRef<Overlay_State | null>(null);
  const Current_Overlay_Ref = useRef<Overlay_State | null>(null);

  const [Overlay, Set_Overlay_State] = useState<Overlay_State | null>(null);
  const [Is_Transitioning, Set_Is_Transitioning] = useState(false);
  const [Is_Covered, Set_Is_Covered] = useState(false);

  const Set_Overlay = useCallback(
    (
      Updater:
        | Overlay_State
        | null
        | ((Previous: Overlay_State | null) => Overlay_State | null)
    ) => {
      Set_Overlay_State((Previous) => {
        const Next =
          typeof Updater === "function" ? Updater(Previous) : Updater;
        Current_Overlay_Ref.current = Next;
        return Next;
      });
    },
    []
  );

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
      Element.style.pointerEvents = "";
    }
  }, []);

  const Hide_Origin = useCallback(
    (Origin: Page_Transition_Origin, Origin_Element?: HTMLElement | null) => {
      if (!Should_Hide_Origin()) return;

      Show_Origin();

      const Element = Find_Origin_Container(Origin, Origin_Element);
      if (!Element) return;

      Element.style.visibility = "hidden";
      Element.style.opacity = "0";
      Element.style.pointerEvents = "none";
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
      Look_Request: Transition_Look,
      Origin_Element?: HTMLElement | null,
      Sidebar_Scroll_Container?: HTMLElement | null,
      On_Previous_Close_Done?: () => void
    ) => {
      const Target = Normalize_Path(Path);
      const Sidebar_Scroll_Top = Sidebar_Scroll_Container?.scrollTop ?? null;
      const Look = Get_Button_Look(Look_Request);
      const Type_Module =
        Page_Transition_Types[Latest_UI.current.Page_Transition_Type];
      const Is_Sticky_Target = Get_Sticky_Prefix(Target) !== null;
      const Has_Section_Target =
        Type_Module.Persists_Cover &&
        Is_Sticky_Target &&
        (Boolean(Look_Request?.Target_Position) ||
          Boolean(Look_Request?.Opposite_Theme));

      History_Ref.current.push({
        From_Path: Last_Pathname.current,
        To_Path: Target,
        Origin,
        Origin_Element,
        Origin_Key: Get_Settings_Origin_Key(Origin_Element),
        Sidebar_Scroll_Container,
        Sidebar_Scroll_Top,
        Target_Position: Look_Request?.Target_Position ?? null,
        Clip_Rect: Look_Request?.Clip_Rect ?? null,
        Label,
        Look: Look_Request,
      });

      Is_Preview_Ref.current = false;
      Set_Transitioning(true);
      Pending_Navigation.current = Navigate;
      Pending_Path.current = Target;

      Hide_Origin(Origin, Origin_Element);

      Set_Overlay({
        Id: ++Overlay_Id.current,
        Origin: {
          ...Origin,
          Border_Radius: Look_Request?.Border_Radius ?? Origin.Border_Radius,
        },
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
        Origin_Element,
        Origin_Key: Get_Settings_Origin_Key(Origin_Element),
        Sidebar_Scroll_Container,
        Sidebar_Scroll_Top,
      });
    },
    [Get_Button_Look, Hide_Origin, Set_Transitioning, Set_Overlay]
  );

  const Begin_Queued_Close = useCallback(
    (Current: Overlay_State, Queued: Queued_Transition_Item) => {
      // De vorige leaf kan inmiddels unmount zijn doordat zijn oudergroep
      // dichtgeklapt werd. Desktop opent vóór deze stap tijdelijk de ancestors;
      // resolve daarom de nieuwe DOM-node via de stabiele data-settings-key.
      const Restored_Origin_Element = Resolve_Settings_Origin_Element(
        Current.Origin_Element,
        Current.Origin_Key
      );
      // Herstel met de oorspronkelijke klik-coördinaten als anker. De huidige
      // scrollpositie kan intussen sterk verschillen en mag de oude cover niet
      // naar een nieuwe, willekeurige schermpositie verplaatsen.
      Restore_Sidebar_Scroll(
        Current.Sidebar_Scroll_Container,
        Current.Sidebar_Scroll_Top,
        Restored_Origin_Element,
        Current.Origin
      );

      // Na het herstellen van scroll meten we de opnieuw gemounte rij opnieuw.
      const Measured_Origin = Restored_Origin_Element
        ? To_Origin(Restored_Origin_Element) ?? Current.Origin
        : Current.Origin;

      Last_Settled_Ref.current = null;
      Hide_Origin(Measured_Origin, Restored_Origin_Element);
      Set_Transitioning(true);
      Set_Overlay({
        ...Current,
        Origin: Measured_Origin,
        Origin_Element: Restored_Origin_Element,
        Mode: "close",
        Settled: false,
      });
      Queued_Transition_Ref.current = Queued;
    },
    [Hide_Origin, Set_Overlay, Set_Transitioning]
  );

  const Finish_Open = useCallback(async () => {
    Waiting_Route.current = false;
    Pending_Path.current = null;

    await Frames(2);

    const Type_Module =
      Page_Transition_Types[Latest_UI.current.Page_Transition_Type];
    Set_Covered(Type_Module.Persists_Cover);
    Set_Transitioning(false);

    await Frames(2);

    if (!Is_Transitioning_Ref.current) {
      const Queued = Queued_Transition_Ref.current;

      Set_Overlay((Current_Overlay) => {
        if (!Current_Overlay) return null;
        if (Current_Overlay.Persist_In_Section) {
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

      if (Queued && Current_Overlay_Ref.current?.Persist_In_Section) {
        const Current = Current_Overlay_Ref.current;
        Begin_Queued_Close(Current, Queued);
        return;
      }

      Queued_Transition_Ref.current = null;
      if (Queued) {
        Restore_Sidebar_Scroll(
          Queued.Sidebar_Scroll_Container,
          Queued.Click_Scroll_Top,
          Queued.Origin_Element,
          Queued.Origin
        );
        await Frames(2);
        const Refreshed_Origin =
          Queued.Origin_Element?.isConnected
            ? To_Origin(Queued.Origin_Element)
            : null;
        Start_Transition_Now(
          Queued.Path,
          Refreshed_Origin ?? Queued.Origin,
          Queued.Label,
          Queued.Navigate,
          Queued.Look_Request,
          Queued.Origin_Element,
          Queued.Sidebar_Scroll_Container
        );
      }
    }
  }, [
    Begin_Queued_Close,
    Set_Covered,
    Set_Transitioning,
    Set_Overlay,
    Start_Transition_Now,
  ]);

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
  }, [Finish_Open, Set_Overlay, Set_Transitioning, Show_Origin]);

  const Navigate_With_Transition = useCallback(
    (
      Path: string,
      Origin: Page_Transition_Origin,
      Label: string,
      Navigate: () => void,
      Look_Request: Transition_Look,
      Origin_Element?: HTMLElement | null,
      Sidebar_Scroll_Container?: HTMLElement | null,
      On_Previous_Close_Done?: () => void
    ) => {
      if (!Latest_UI.current.Page_Transition_Enabled) {
        Navigate();
        return;
      }

      const Target = Normalize_Path(Path);
      const Type_Module =
        Page_Transition_Types[Latest_UI.current.Page_Transition_Type];
      const Is_Sticky_Target = Get_Sticky_Prefix(Target) !== null;
      const Has_Section_Target =
        Type_Module.Persists_Cover &&
        Is_Sticky_Target &&
        (Boolean(Look_Request?.Target_Position) ||
          Boolean(Look_Request?.Opposite_Theme));

      const Active_Overlay = Current_Overlay_Ref.current;
      const Queued_Item: Queued_Transition_Item = {
        Path,
        Origin,
        Origin_Element,
        Sidebar_Scroll_Container,
        Click_Scroll_Top: Sidebar_Scroll_Container?.scrollTop ?? null,
        Label,
        Navigate,
        Look_Request,
        On_Previous_Close_Done,
      };

      if (
        Has_Section_Target &&
        Active_Overlay &&
        Active_Overlay.Persist_In_Section &&
        Active_Overlay.Settled &&
        !Is_Transitioning_Ref.current
      ) {
        if (
          Normalize_Path(Last_Pathname.current) === Target &&
          Math.abs(Active_Overlay.Origin.X - Origin.X) < 2 &&
          Math.abs(Active_Overlay.Origin.Y - Origin.Y) < 2
        ) {
          return;
        }

        Last_Settled_Ref.current = null;
        Is_Preview_Ref.current = false;
        Begin_Queued_Close(Active_Overlay, Queued_Item);
        return;
      }

      if (Is_Transitioning_Ref.current) {
        if (Has_Section_Target) {
          Queued_Transition_Ref.current = Queued_Item;
        }
        return;
      }

      Start_Transition_Now(
        Path,
        Origin,
        Label,
        Navigate,
        Look_Request,
        Origin_Element,
        Sidebar_Scroll_Container
      );
    },
    [Begin_Queued_Close, Start_Transition_Now]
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
        Origin: {
          ...Origin,
          Border_Radius: Look_Request?.Border_Radius ?? Origin.Border_Radius,
        },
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
    [Get_Button_Look, Hide_Origin, Set_Overlay, Set_Transitioning]
  );

  const Finish_Back = useCallback(async () => {
    const Queued = Queued_Transition_Ref.current;

    if (Queued && !Is_Preview_Ref.current) {
      Last_Settled_Ref.current = null;
      Show_Origin();
      Set_Overlay(null);

      // Dit punt wordt pas bereikt nadat de oude cover volledig is teruggevlogen.
      // Laat de sidebar nu de tijdelijk geopende ancestors sluiten, vóórdat de
      // nieuwe bestemming wordt gemeten of de nieuwe cover start.
      const Latest_Queued = Queued_Transition_Ref.current ?? Queued;
      Latest_Queued.On_Previous_Close_Done?.();

      // Nadat de oude cover volledig is ingeklapt, terug naar de positie waar
      // de gebruiker de volgende knop aanklikte. Meet daarna de knop opnieuw:
      // de oude viewport-coördinaten worden nooit blind hergebruikt.
      Queued_Transition_Ref.current = null;

      Restore_Sidebar_Scroll(
        Latest_Queued.Sidebar_Scroll_Container,
        Latest_Queued.Click_Scroll_Top,
        Latest_Queued.Origin_Element,
        Latest_Queued.Origin
      );
      await Frames(2);

      // Een tweede meting na de layout-frame vangt eventuele Radix viewport-
      // correcties op. De nieuwe origin wordt hierna opnieuw uit de DOM gelezen.
      Restore_Sidebar_Scroll(
        Latest_Queued.Sidebar_Scroll_Container,
        Latest_Queued.Click_Scroll_Top,
        Latest_Queued.Origin_Element,
        Latest_Queued.Origin
      );
      await Frames(1);

      const Refreshed_Origin =
        Latest_Queued.Origin_Element?.isConnected
          ? To_Origin(Latest_Queued.Origin_Element)
          : null;

      Start_Transition_Now(
        Latest_Queued.Path,
        Refreshed_Origin ?? Latest_Queued.Origin,
        Latest_Queued.Label,
        Latest_Queued.Navigate,
        Latest_Queued.Look_Request,
        Latest_Queued.Origin_Element,
        Latest_Queued.Sidebar_Scroll_Container
      );
      return;
    }

    const Restored =
      Is_Preview_Ref.current && Get_Sticky_Prefix(Last_Pathname.current)
        ? Last_Settled_Ref.current
        : null;

    Is_Preview_Ref.current = false;
    Queued_Transition_Ref.current = null;
    Show_Origin();
    Set_Overlay(Restored);
    Set_Transitioning(false);
    const Type_Module =
      Page_Transition_Types[Latest_UI.current.Page_Transition_Type];
    Set_Covered(
      Type_Module.Persists_Cover &&
        Is_Destination_Path(Last_Pathname.current)
    );
  }, [
    Is_Destination_Path,
    Set_Covered,
    Set_Overlay,
    Set_Transitioning,
    Show_Origin,
    Start_Transition_Now,
  ]);

  useLayoutEffect(() => {
    const Previous = Last_Pathname.current;
    const Current = Normalize_Path(pathname);
    Last_Pathname.current = Current;

    if (Previous === Current) return;

    if (Is_Transitioning_Ref.current) return;
    if (!Latest_UI.current.Page_Transition_Enabled) return;

    const Previous_Prefix = Get_Sticky_Prefix(Previous);
    const Type_Module =
      Page_Transition_Types[Latest_UI.current.Page_Transition_Type];
    if (
      Type_Module.Persists_Cover &&
      Previous_Prefix &&
      Previous_Prefix === Get_Sticky_Prefix(Current)
    ) {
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
    const Still_Covered =
      Type_Module.Persists_Cover && Is_Destination_Path(Current);

    Is_Preview_Ref.current = false;
    Set_Transitioning(true);

    const Back_Origin_Element = Resolve_Settings_Origin_Element(
      Entry.Origin_Element,
      Entry.Origin_Key
    );
    Restore_Sidebar_Scroll(
      Entry.Sidebar_Scroll_Container,
      Entry.Sidebar_Scroll_Top,
      Back_Origin_Element,
      Entry.Origin
    );
    const Back_Origin = Back_Origin_Element
      ? To_Origin(Back_Origin_Element) ?? Entry.Origin
      : Entry.Origin;
    Hide_Origin(Back_Origin, Back_Origin_Element);

    Set_Overlay({
      Id: ++Overlay_Id.current,
      Origin: {
        ...Back_Origin,
        Border_Radius:
          Entry.Look?.Border_Radius ?? Back_Origin.Border_Radius,
      },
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
      Origin_Element: Back_Origin_Element,
      Origin_Key: Entry.Origin_Key,
      Sidebar_Scroll_Container: Entry.Sidebar_Scroll_Container,
      Sidebar_Scroll_Top: Entry.Sidebar_Scroll_Top,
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
    Set_Overlay,
    Set_Transitioning,
  ]);

  const Type_Module = Page_Transition_Types[UI_State.Page_Transition_Type];
  const Overlay_Component = Type_Module.Overlay;

  // An element-level Selection owns its Theme, including Automatic (system).
  // With no local Selection, Page Transition follows General and preserves the
  // existing per-layer Light/Dark behavior during opposite-theme transitions.
  const Has_Local_Page_Transition_Selection = Boolean(
    UI_State.Storage.Page_Transition.Selection
  );

  const Get_Layer_Theme = (Layer: Overlay_State): Theme_Mode => {
    const Base_Theme = Has_Local_Page_Transition_Selection
      ? UI_State.Page_Transition_Resolved_Theme
      : UI_State.Resolved_Theme;

    if (!Layer.Settled) {
      return Has_Local_Page_Transition_Selection ? Base_Theme : Layer.Theme;
    }

    return Layer.Opposite ? Flip_Theme(Base_Theme) : Base_Theme;
  };

  const Get_Configuration = (Theme: Theme_Mode) =>
    UI_State.Page_Transition_Customization[Theme]?.[
      UI_State.Page_Transition_Type
    ] ??
    Default_Page_Transition_Configuration[Theme][
      UI_State.Page_Transition_Type
    ];

  const Default_Page_Transition_Theme = Has_Local_Page_Transition_Selection
    ? UI_State.Page_Transition_Resolved_Theme
    : UI_State.Resolved_Theme;

  const Cover_Theme: Theme_Mode =
    Overlay && !Overlay.Persist_In_Section && !Is_Preview_Ref.current
      ? Has_Local_Page_Transition_Selection
        ? UI_State.Page_Transition_Resolved_Theme
        : Overlay.Theme
      : Default_Page_Transition_Theme;

  const Cover_Is_Dark = Type_Module.Is_Cover_Dark(
    Get_Configuration(Cover_Theme)
  );

  if (!Overlay) Last_Settled_Ref.current = null;
  else if (Overlay.Settled) Last_Settled_Ref.current = Overlay;

  const Underlay =
    Overlay && !Overlay.Settled && Is_Preview_Ref.current
      ? Last_Settled_Ref.current
      : null;
  const Layers = [Underlay, Overlay].filter(
    (Layer): Layer is Overlay_State => Layer !== null
  );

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
      Is_Covered: Is_Covered && Type_Module.Persists_Cover,
      Cover_Is_Dark,
      Cover_Theme,
      Active_Transition_Theme: Overlay?.Theme ?? null,
      Overlay_Mode: Overlay?.Mode ?? null,
      Is_Settled: Boolean(Overlay?.Settled),
      Panel:
        Panel_Text_Color === null
          ? null
          : { Is_Dark: Panel_Is_Dark, Text_Color: Panel_Text_Color },
    }),
    [
      Is_Transitioning,
      Is_Covered,
      Type_Module.Persists_Cover,
      Cover_Is_Dark,
      Cover_Theme,
      Overlay?.Theme,
      Overlay?.Mode,
      Overlay?.Settled,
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
            On_Open_Done={Layer === Overlay ? Handle_Open_Done : () => {}}
            On_Close_Done={Layer === Overlay ? Finish_Back : () => {}}
          />
        ))}
      </State_Context.Provider>
    </Actions_Context.Provider>
  );
};

export default Page_Transition_Provider;