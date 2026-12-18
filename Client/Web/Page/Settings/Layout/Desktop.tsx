import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Scroll_Area } from "@Web/Component/UI/Scroll-Area";
import { Button } from "@Web/Component/UI/Button/Index";
import {
  Use_Page_Transition_Optional,
  Use_Transition_Navigate,
} from "@Web/Component/UI/Page_Transition/Provider";
import type {
  Page_Transition_Origin,
  Page_Transition_Padding,
} from "@Web/Component/UI/Page_Transition/Types";
import {
  Get_Target_Rect,
  type Expand_From_Element_Configuration,
} from "@Web/Component/UI/Page_Transition/Type/Expand_From_Element";
import { Cover_Surface_Provider } from "@Web/Component/UI/Page_Transition/Cover_Surface";
import { Use_UI } from "@Web/Context/UI";
import {
  Get_Child_Subcategories,
  Get_Subcategories,
  Settings_Categories,
} from "../Constants";
import type { Settings_Category } from "../Types";

interface Desktop_Properties {
  Active_Category: Settings_Category;
  Active_Subcategory: string | null;
  Active_Child: string | null;
  On_Category_Change: (Category: Settings_Category) => void;
  On_Subcategory_Change: (Category: Settings_Category, Subcategory: string) => void;
  On_Child_Change: (Child: string | null) => void;
  children: ReactNode;
}

const Get_Expanded_Subcategory_Key = (
  Category: Settings_Category,
  Subcategory: string
) => `${Category}::${Subcategory}`;

type Cover_Spacing = Expand_From_Element_Configuration &
  Page_Transition_Padding;

const To_Rect = (Element: HTMLElement | null): Page_Transition_Origin | null => {
  if (!Element) return null;

  const Rect = Element.getBoundingClientRect();
  if (Rect.width <= 0 || Rect.height <= 0) return null;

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

  return {
    X: Rect.left,
    Y: Rect.top,
    Width: Rect.width,
    Height: Rect.height,
    Border_Radius: Math.max(
      0,
      Math.min(Radius_X, Radius_Y, Rect.width / 2, Rect.height / 2)
    ),
  };
};

// Vlak naast de sidebar, zonder spacing. De overlay telt de spacing er zelf
// bij op, zodat een gewijzigde instelling direct zichtbaar is.
// De Viewport schuift de pagina pas op zodra de cover er is. Bij het openen
// van Settings staat de inhoud dus nog op de oude plek. Daarom meten we alleen
// de breedte van de sidebar en rekenen met de plek waar alles uiteindelijk
// staat, zodat de eerste cover dezelfde padding krijgt als elke volgende.
const Get_Base_Rect = (
  Content_Viewport: HTMLElement,
  Spacing: Cover_Spacing
): Page_Transition_Origin => {
  const Content = Content_Viewport.getBoundingClientRect();
  const Container = (
    Content_Viewport.parentElement ?? Content_Viewport
  ).getBoundingClientRect();
  const Space = Spacing.Padding_Horizontal;
  const Is_RTL = getComputedStyle(Content_Viewport).direction === "rtl";
  // Use the radius of the actual rendered content viewport instead of
  // forcing the transition target to have square corners.
  const Target_Border_Radius = To_Rect(Content_Viewport)?.Border_Radius ?? 0;

  const Final_Left =
    Spacing.Padding_Horizontal + (Spacing.Content_Padding_Left ?? 0);
  const Final_Right =
    window.innerWidth -
    (Spacing.Padding_Horizontal + (Spacing.Content_Padding_Right ?? 0));

  if (Is_RTL) {
    const Offset = Math.max(0, Container.right - Content.right);
    const Right = Final_Right - Offset + Space;

    return {
      X: 0,
      Y: Content.top,
      Width: Math.max(0, Right),
      Height: Content.height,
      Border_Radius: Target_Border_Radius,
    };
  }

  const Offset = Math.max(0, Content.left - Container.left);
  const Left = Final_Left + Offset - Space;

  return {
    X: Left,
    Y: Content.top,
    Width: Math.max(0, window.innerWidth - Left),
    Height: Content.height,
    Border_Radius: Target_Border_Radius,
  };
};

const Get_Rects = (
  Content_Viewport: HTMLElement | null,
  Spacing: Cover_Spacing
) => {
  if (!Content_Viewport || !To_Rect(Content_Viewport)) return null;

  return {
    Target_Position: Get_Base_Rect(Content_Viewport, Spacing),
    // Niet knippen: de cover mag buiten de settings-container vallen.
    Clip_Rect: null,
  };
};

const Get_Default_Settings_Destination = () => {
  const First_Category = Settings_Categories[0];
  if (!First_Category) {
    return {
      Category: "Language" as Settings_Category,
      Label: "Language",
      Path: "/Settings/Language",
    };
  }

  // Open nooit automatisch het eerste kind van een categorie. De standaard
  // bestemming blijft op het niveau van de categorie zelf.
  return {
    Category: First_Category.id,
    Label: First_Category.label,
    Path: `/Settings/${First_Category.id}`,
  };
};

export function Desktop({
  Active_Category,
  Active_Subcategory,
  Active_Child,
  On_Category_Change,
  On_Subcategory_Change,
  On_Child_Change,
  children,
}: Desktop_Properties) {
  const Transition_Navigate = Use_Transition_Navigate();
  const Transition_State = Use_Page_Transition_Optional();
  const Panel = Transition_State?.Panel;
  const Settings_Container_Ref = useRef<HTMLDivElement>(null);
  const Sidebar_Root_Ref = useRef<HTMLDivElement>(null);
  const Content_Viewport_Ref = useRef<HTMLDivElement>(null);
  const Did_Initial_Transition = useRef(false);
  // Ancestors van de vorige pagina kunnen tijdelijk zichtbaar moeten blijven
  // zolang de oude cover terugklapt. Deze tijdelijke uitbreiding wordt na de
  // transitie teruggedraaid zonder handmatige wijzigingen van de gebruiker te overschrijven.
  const Temporary_Expansion_Ref = useRef<{
    Categories: Set<Settings_Category>;
    Subcategories: Set<string>;
    Saw_Transition: boolean;
  } | null>(null);
  const Manually_Toggled_Expansion_Ref = useRef<Set<string>>(new Set());
  // Elke groep heeft een eigen open-status. Een andere categorie openen sluit
  // nooit een eerder geopende categorie of subcategorie.
  const [Expanded_Categories, Set_Expanded_Categories] = useState<
    Set<Settings_Category>
  >(() =>
    Get_Subcategories(Active_Category).length > 0
      ? new Set([Active_Category])
      : new Set()
  );
  const [Expanded_Subcategories, Set_Expanded_Subcategories] = useState<
    Set<string>
  >(() => {
    if (
      Active_Subcategory &&
      Get_Child_Subcategories(Active_Category, Active_Subcategory).length > 0
    ) {
      return new Set([
        Get_Expanded_Subcategory_Key(Active_Category, Active_Subcategory),
      ]);
    }
    return new Set();
  });

  const {
    Resolved_Theme,
    Page_Transition_Enabled,
    Page_Transition_Type,
    Page_Transition_Customization,
  } = Use_UI();

  const Spacing =
    Page_Transition_Customization[
      Transition_State?.Cover_Theme ?? Resolved_Theme
    ][Page_Transition_Type];

  const Spacing_Ref = useRef(Spacing);
  Spacing_Ref.current = Spacing;

  // Houdt de inhoud binnen de cover.
  const [Inset, Set_Inset] = useState({ Top: 0, Right: 0, Bottom: 0, Left: 0 });

  // Open de bovenliggende groepen van een rechtstreeks bezochte of actieve
  // instellingenpagina. Voeg ze toe zonder andere geopende groepen te sluiten.
  // Bij gewone expand/collapse-navigatie verandert de URL niet.
  useLayoutEffect(() => {
    if (Get_Subcategories(Active_Category).length > 0) {
      Set_Expanded_Categories((Current) => {
        if (Current.has(Active_Category)) return Current;
        const Next = new Set(Current);
        Next.add(Active_Category);
        return Next;
      });
    }

    if (
      Active_Subcategory &&
      Get_Child_Subcategories(Active_Category, Active_Subcategory).length > 0
    ) {
      const Key = Get_Expanded_Subcategory_Key(
        Active_Category,
        Active_Subcategory
      );
      Set_Expanded_Subcategories((Current) => {
        if (Current.has(Key)) return Current;
        const Next = new Set(Current);
        Next.add(Key);
        return Next;
      });
    }
  }, [Active_Category, Active_Subcategory]);

  useLayoutEffect(() => {
    const Viewport = Content_Viewport_Ref.current;
    if (!Viewport) return;

    const Measure = () => {
      if (!Page_Transition_Enabled) {
        Set_Inset({ Top: 0, Right: 0, Bottom: 0, Left: 0 });
        return;
      }

      const Content = Viewport.getBoundingClientRect();
      if (Content.width <= 0 || Content.height <= 0) return;

      const Cover = Get_Target_Rect(
        Spacing_Ref.current,
        Get_Base_Rect(Viewport, Spacing_Ref.current)
      );

      Set_Inset({
        Top: Math.max(0, Cover.Y - Content.top),
        Right: Math.max(0, Content.right - (Cover.X + Cover.Width)),
        Bottom: Math.max(0, Content.bottom - (Cover.Y + Cover.Height)),
        Left: Math.max(0, Cover.X - Content.left),
      });
    };

    Measure();
    const Observer = new ResizeObserver(Measure);
    Observer.observe(Viewport);
    window.addEventListener("resize", Measure);

    return () => {
      Observer.disconnect();
      window.removeEventListener("resize", Measure);
    };
  }, [
    Page_Transition_Enabled,
    Spacing.Padding_Top,
    Spacing.Padding_Bottom,
    Spacing.Padding_Horizontal,
    Spacing.Content_Padding_Left,
    Spacing.Content_Padding_Right,
  ]);

  const Is_Transition_Done = Boolean(
    Transition_State &&
      !Transition_State.Is_Transitioning &&
      Transition_State.Overlay_Mode !== "open" &&
      Transition_State.Overlay_Mode !== "close" &&
      Transition_State.Is_Settled
  );

  const Is_Content_Visible = !Page_Transition_Enabled || Is_Transition_Done;
  const Active_Panel = Page_Transition_Enabled ? Panel : undefined;

  // Sluit de uitsluitend voor de oude bron geopende ancestors direct nadat
  // de oude cover is teruggevlogen, dus vóór de nieuwe cover wordt gestart.
  const Restore_Temporary_Expansion = useCallback(() => {
    const Temporary = Temporary_Expansion_Ref.current;
    if (!Temporary) return;

    Set_Expanded_Categories((Current) => {
      const Next = new Set(Current);
      for (const Category of Temporary.Categories) {
        if (!Manually_Toggled_Expansion_Ref.current.has(`cat:${Category}`)) {
          Next.delete(Category);
        }
      }
      return Next;
    });
    Set_Expanded_Subcategories((Current) => {
      const Next = new Set(Current);
      for (const Key of Temporary.Subcategories) {
        if (!Manually_Toggled_Expansion_Ref.current.has(`sub:${Key}`)) {
          Next.delete(Key);
        }
      }
      return Next;
    });

    Temporary_Expansion_Ref.current = null;
    Manually_Toggled_Expansion_Ref.current.clear();
  }, []);

  // Houd de vorige pagina zichtbaar tijdens het sluiten van een bestaande
  // cover. Zodra de nieuwe transitie volledig klaar is, herstel alleen de
  // groepen die uitsluitend voor deze transitie tijdelijk zijn geopend.
  useEffect(() => {
    const Temporary = Temporary_Expansion_Ref.current;
    if (!Temporary) return;

    if (Transition_State?.Is_Transitioning) {
      Temporary.Saw_Transition = true;
      return;
    }

    if (!Temporary.Saw_Transition || !Is_Transition_Done) return;

    Restore_Temporary_Expansion();
  }, [
    Transition_State?.Is_Transitioning,
    Is_Transition_Done,
    Restore_Temporary_Expansion,
  ]);

  const Content_Surface = useMemo(
    () =>
      Active_Panel
        ? {
            Is_Dark: Active_Panel.Is_Dark,
            Text_Color: Active_Panel.Text_Color,
          }
        : null,
    [Active_Panel]
  );

  const Start_Overlay_From_Element = useCallback(
    (
      Key: string,
      Clicked_Element: HTMLElement | null,
      Path: string,
      Label: string,
      Fallback: () => void
    ) => {
      const Wrapper = Sidebar_Root_Ref.current?.querySelector<HTMLElement>(
        `[data-settings-key="${Key}"]`
      );
      const Target_El: HTMLElement | null =
        Clicked_Element ??
        (Wrapper?.querySelector(
          'button, [role="button"], a'
        ) as HTMLElement | null) ??
        Wrapper ??
        null;

      const Rects = Get_Rects(
        Content_Viewport_Ref.current,
        Spacing_Ref.current
      );
      const Origin_At_Click = To_Rect(Target_El);

      if (
        !Page_Transition_Enabled ||
        !Target_El ||
        !Origin_At_Click ||
        !Rects
      ) {
        Fallback();
        return;
      }

      // De huidige pagina kan in een ingeklapte groep zitten. Open alleen de
      // ancestors van die oude pagina tijdelijk, zodat de bestaande cover
      // terugklapt naar de echte rij in plaats van naar een rij die nu op
      // dezelfde schermcoördinaten staat.
      const Categories_To_Open = new Set<Settings_Category>();
      const Subcategories_To_Open = new Set<string>();

      if (
        Get_Subcategories(Active_Category).length > 0 &&
        !Expanded_Categories.has(Active_Category)
      ) {
        Categories_To_Open.add(Active_Category);
      }

      if (
        Active_Subcategory &&
        Get_Child_Subcategories(Active_Category, Active_Subcategory).length > 0
      ) {
        const Active_Subcategory_Key = Get_Expanded_Subcategory_Key(
          Active_Category,
          Active_Subcategory
        );
        if (!Expanded_Subcategories.has(Active_Subcategory_Key)) {
          Subcategories_To_Open.add(Active_Subcategory_Key);
        }
      }

      // Als er al een tijdelijke uitbreiding loopt, voeg de nieuwe ancestors
      // eraan toe. Zo blijft de volledige vorige route beschikbaar.
      const Existing_Temporary = Temporary_Expansion_Ref.current;
      const Temporary = Existing_Temporary ?? {
        Categories: new Set<Settings_Category>(),
        Subcategories: new Set<string>(),
        Saw_Transition: false,
      };
      for (const Category of Categories_To_Open) {
        Temporary.Categories.add(Category);
      }
      for (const Subcategory of Subcategories_To_Open) {
        Temporary.Subcategories.add(Subcategory);
      }
      Temporary_Expansion_Ref.current = Temporary;

      if (Categories_To_Open.size > 0) {
        Set_Expanded_Categories((Current) => {
          const Next = new Set(Current);
          for (const Category of Categories_To_Open) Next.add(Category);
          return Next;
        });
      }
      if (Subcategories_To_Open.size > 0) {
        Set_Expanded_Subcategories((Current) => {
          const Next = new Set(Current);
          for (const Subcategory of Subcategories_To_Open) Next.add(Subcategory);
          return Next;
        });
      }

      // De vorige actieve leaf moet na het openklappen ook echt opnieuw in de
      // DOM staan. Alleen twee frames wachten is niet voldoende wanneer React de
      // update uitstelt; controleer daarom de stabiele key van die vorige rij.
      const Previous_Origin_Key = Active_Child
        ? `child:${Active_Category}:${Active_Subcategory}:${Active_Child}`
        : Active_Subcategory
          ? `sub:${Active_Category}:${Active_Subcategory}`
          : `cat:${Active_Category}`;

      const Wait_For_Expanded_Origin = (Attempt = 0) => {
        if (!Target_El.isConnected) {
          Fallback();
          return;
        }

        const Sidebar_Root = Sidebar_Root_Ref.current;
        let Previous_Origin_Exists = false;
        if (Sidebar_Root) {
          const Origin_Elements = Sidebar_Root.querySelectorAll(
            "[data-settings-key]"
          );
          for (let Index = 0; Index < Origin_Elements.length; Index += 1) {
            const Element = Origin_Elements.item(Index) as HTMLElement;
            if (
              Element.getAttribute("data-settings-key") === Previous_Origin_Key
            ) {
              Previous_Origin_Exists = true;
              break;
            }
          }
        }

        if (!Previous_Origin_Exists) {
          if (Attempt < 12) {
            requestAnimationFrame(() => Wait_For_Expanded_Origin(Attempt + 1));
          } else {
            Fallback();
          }
          return;
        }

        // De oude bronrij is nu opnieuw zichtbaar. Meet de nieuwe aangeklikte
        // knop pas hierna, want het openklappen kan de sidebar-layout wijzigen.
        const Current_Origin = To_Rect(Target_El);
        const Current_Rects = Get_Rects(
          Content_Viewport_Ref.current,
          Spacing_Ref.current
        );
        if (!Current_Origin || !Current_Rects) {
          Fallback();
          return;
        }

        const Sidebar_Scroll_Container =
          Sidebar_Root_Ref.current?.querySelector<HTMLElement>(
            "[data-radix-scroll-area-viewport]"
          ) ?? null;

        Transition_Navigate(
          Path,
          Target_El,
          Label,
          {
            Variant: "Primary",
            Opposite_Theme: true,
            Target_Position: Current_Rects.Target_Position,
            Clip_Rect: Current_Rects.Clip_Rect,
          },
          Sidebar_Scroll_Container,
          Restore_Temporary_Expansion
        );
      };

      requestAnimationFrame(() => {
        requestAnimationFrame(() => Wait_For_Expanded_Origin());
      });
    },
    [
      Active_Category,
      Active_Subcategory,
      Active_Child,
      Expanded_Categories,
      Expanded_Subcategories,
      Transition_Navigate,
      Page_Transition_Enabled,
      Restore_Temporary_Expansion,
    ]
  );

  useEffect(() => {
    if (Did_Initial_Transition.current) return;

    const Normalized_Path =
      typeof window !== "undefined"
        ? window.location.pathname.replace(/\/+$/, "").toLowerCase()
        : "";
    const Is_Base_Settings = Normalized_Path === "/settings";
    const Default_Target = Get_Default_Settings_Destination();

    if (Is_Base_Settings) {
      // /Settings is the entry point, not a sidebar navigation action.
      // Select the default category once, but do not launch a second
      // element-origin transition from the sidebar. That transition was
      // competing with the category's own expand animation and produced
      // the visible expand -> collapse -> expand sequence.
      Did_Initial_Transition.current = true;
      On_Category_Change(Default_Target.Category);
      return;
    }

    let Cancelled = false;
    let Attempts = 0;

    const Try_Start_Initial = () => {
      if (Cancelled) return;
      Attempts += 1;

      const Active_Wrapper = Sidebar_Root_Ref.current?.querySelector<HTMLElement>(
        '[data-settings-active="true"]'
      );
      const Active_Btn = Active_Wrapper
        ? ((Active_Wrapper.querySelector(
            'button, [role="button"], a'
          ) as HTMLElement | null) ?? Active_Wrapper)
        : null;
      const Rects = Get_Rects(
        Content_Viewport_Ref.current,
        Spacing_Ref.current
      );

      if ((!Active_Btn || !Rects) && Attempts < 15) {
        requestAnimationFrame(Try_Start_Initial);
        return;
      }

      Did_Initial_Transition.current = true;

      if (Active_Btn && Rects && Page_Transition_Enabled) {
        const Target_Path = Is_Base_Settings
          ? Default_Target.Path
          : typeof window !== "undefined"
            ? `${window.location.pathname}${window.location.search}`
            : Default_Target.Path;

        const Matched_Category = Settings_Categories.find(
          (Cat) => Cat.id.toLowerCase() === Active_Category.toLowerCase()
        );
        const Matched_Sub = Matched_Category?.has_subcategories
          ? Get_Subcategories(Matched_Category.id).find(
              (Sub) =>
                Sub.id.toLowerCase() === (Active_Subcategory ?? "").toLowerCase()
            )
          : null;

        const Matched_Child =
          Active_Category === "Appearance" && Active_Subcategory
            ? Get_Child_Subcategories(Active_Category, Active_Subcategory).find(
                (Child) => Child.id === Active_Child
              )
            : null;

        const Target_Label = Is_Base_Settings
          ? Default_Target.Label
          : Matched_Child?.label ||
            Matched_Sub?.label ||
            Matched_Category?.label ||
            Active_Category;

        const Sidebar_Scroll_Container =
          Sidebar_Root_Ref.current?.querySelector<HTMLElement>(
            "[data-radix-scroll-area-viewport]"
          ) ?? null;

        Transition_Navigate(
          Target_Path,
          Active_Btn,
          Target_Label,
          {
            Variant: "Primary",
            Opposite_Theme: true,
            Target_Position: Rects.Target_Position,
            Clip_Rect: Rects.Clip_Rect,
          },
          Sidebar_Scroll_Container
        );
      }
    };

    const Frame_Id = requestAnimationFrame(Try_Start_Initial);
    return () => {
      Cancelled = true;
      cancelAnimationFrame(Frame_Id);
    };
  }, [
    Active_Category,
    Active_Subcategory,
    Active_Child,
    On_Category_Change,
    Transition_Navigate,
    Page_Transition_Enabled,
  ]);

  const Handle_Category_Click = useCallback(
    (
      Category: Settings_Category,
      Label: string,
      Has_Subcategories: boolean,
      Event?: MouseEvent<HTMLElement>
    ) => {
      const Key = `cat:${Category}`;
      const Path = `/Settings/${Category}`;

      if (Has_Subcategories) {
        if (Temporary_Expansion_Ref.current) {
          Manually_Toggled_Expansion_Ref.current.add(`cat:${Category}`);
        }
        Set_Expanded_Categories((Current) => {
          const Next = new Set(Current);
          if (Next.has(Category)) Next.delete(Category);
          else Next.add(Category);
          return Next;
        });
        return;
      }

      Start_Overlay_From_Element(
        Key,
        Event?.currentTarget ?? null,
        Path,
        Label,
        () => On_Category_Change(Category)
      );
    },
    [On_Category_Change, Start_Overlay_From_Element]
  );

  const Handle_Subcategory_Click = useCallback(
    (
      Category: Settings_Category,
      Subcategory: string,
      Label: string,
      Has_Children: boolean,
      Event?: MouseEvent<HTMLElement>
    ) => {
      const Key = `sub:${Category}:${Subcategory}`;
      const Path = `/Settings/${Category}/${Subcategory}`;

      if (Has_Children) {
        const Expanded_Key = Get_Expanded_Subcategory_Key(
          Category,
          Subcategory
        );
        if (Temporary_Expansion_Ref.current) {
          Manually_Toggled_Expansion_Ref.current.add(`sub:${Expanded_Key}`);
        }
        Set_Expanded_Categories((Current) => {
          if (Current.has(Category)) return Current;
          const Next = new Set(Current);
          Next.add(Category);
          return Next;
        });
        Set_Expanded_Subcategories((Current) => {
          const Next = new Set(Current);
          if (Next.has(Expanded_Key)) Next.delete(Expanded_Key);
          else Next.add(Expanded_Key);
          return Next;
        });
        return;
      }

      Start_Overlay_From_Element(
        Key,
        Event?.currentTarget ?? null,
        Path,
        Label,
        () => On_Subcategory_Change(Category, Subcategory)
      );
    },
    [On_Subcategory_Change, Start_Overlay_From_Element]
  );

  const Handle_Child_Click = useCallback(
    (
      Category: Settings_Category,
      Subcategory: string,
      Child: string,
      Label: string,
      Event?: MouseEvent<HTMLElement>
    ) => {
      const Key = `child:${Category}:${Subcategory}:${Child}`;
      const Path = `/Settings/${Category}/${Subcategory}/${encodeURIComponent(Child)}`;
      Start_Overlay_From_Element(
        Key,
        Event?.currentTarget ?? null,
        Path,
        Label,
        () => On_Child_Change(Child)
      );
    },
    [On_Child_Change, Start_Overlay_From_Element]
  );

  const Theme_Class = Active_Panel
    ? Active_Panel.Is_Dark
      ? "dark"
      : "light"
    : "";

  return (
    <>
      <style>{`
        .settings-scrollbar-hidden [data-radix-scroll-area-viewport] {
          scrollbar-width: none;
          -ms-overflow-style: none;
          overflow-anchor: none;
        }
        .settings-scrollbar-hidden [data-radix-scroll-area-viewport]::-webkit-scrollbar {
          display: none;
        }
        .settings-scrollbar-hidden [data-radix-scroll-area-scrollbar] {
          display: none !important;
        }
      `}</style>
      <div
        ref={Settings_Container_Ref}
        className="relative w-full h-[calc(100dvh-var(--header-h,64px)-var(--main-pad-y,2rem)-var(--page-pad-y,0px))] min-h-0 flex items-stretch gap-4 overflow-hidden"
      >
        <aside className="shrink-0 w-64 h-full min-h-0 flex flex-col">
          <div
            ref={Sidebar_Root_Ref}
            className="settings-scrollbar-hidden flex-1 min-h-0 h-full"
          >
            <Scroll_Area className="flex-1 min-h-0 h-full !rounded-none">
              <div className="flex flex-col gap-3 pt-4 pb-4 pl-4 pr-2">
                {Settings_Categories.map((cat) => {
                  const Is_Active =
                    Active_Category.toLowerCase() === cat.id.toLowerCase();
                  const Subcategories = cat.has_subcategories
                    ? Get_Subcategories(cat.id)
                    : [];
                  const Has_Subcategories = Subcategories.length > 0;

                  return (
                    <div key={cat.id} className="flex flex-col gap-2">
                      <div
                        data-settings-key={`cat:${cat.id}`}
                        data-settings-active={
                          Is_Active && !Has_Subcategories ? "true" : "false"
                        }
                      >
                        <Button
                          Label={cat.label}
                          Variant="Primary"
                          Active={Is_Active}
                          Height={44}
                          On_Click={(Event) =>
                            Handle_Category_Click(
                              cat.id,
                              cat.label,
                              Has_Subcategories,
                              Event
                            )
                          }
                        />
                      </div>

                      {Has_Subcategories &&
                        Expanded_Categories.has(cat.id) && (
                          <div className="flex flex-col gap-2 px-4 pt-1">
                            {Subcategories.map((sub) => {
                              const Is_Sub_Active =
                                (Active_Subcategory ?? "").toLowerCase() ===
                                sub.id.toLowerCase();
                              const Child_Subcategories =
                                Get_Child_Subcategories(cat.id, sub.id);

                              return (
                                <div
                                  key={sub.id}
                                  className="flex flex-col gap-2"
                                >
                                  <div
                                    data-settings-key={`sub:${cat.id}:${sub.id}`}
                                    data-settings-active={
                                      Is_Sub_Active &&
                                      Child_Subcategories.length === 0
                                        ? "true"
                                        : "false"
                                    }
                                  >
                                    <Button
                                      Label={sub.label}
                                      Variant="Primary"
                                      Active={Is_Sub_Active}
                                      Height={36}
                                      On_Click={(Event) =>
                                        Handle_Subcategory_Click(
                                          cat.id,
                                          sub.id,
                                          sub.label,
                                          Child_Subcategories.length > 0,
                                          Event
                                        )
                                      }
                                    />
                                  </div>

                                  {Expanded_Subcategories.has(
                                    Get_Expanded_Subcategory_Key(cat.id, sub.id)
                                  ) &&
                                    Child_Subcategories.length > 0 && (
                                      <div className="flex flex-col gap-2 pl-4">
                                        {Child_Subcategories.map((child) => {
                                          const Is_Child_Active =
                                            Active_Child === child.id;

                                          return (
                                            <div
                                              key={child.id}
                                              data-settings-key={`child:${cat.id}:${sub.id}:${child.id}`}
                                              data-settings-active={
                                                Is_Child_Active ? "true" : "false"
                                              }
                                            >
                                              <Button
                                                Label={child.label}
                                                Variant="Primary"
                                                Active={Is_Child_Active}
                                                Height={32}
                                                On_Click={(Event) =>
                                                  Handle_Child_Click(
                                                    cat.id,
                                                    sub.id,
                                                    child.id,
                                                    child.label,
                                                    Event
                                                  )
                                                }
                                              />
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                    </div>
                  );
                })}
              </div>
            </Scroll_Area>
          </div>
        </aside>

        <div
          ref={Content_Viewport_Ref}
          className={`flex-1 min-w-0 min-h-0 h-full ${Theme_Class}`}
          style={{ color: Active_Panel?.Text_Color }}
        >
          <div
            className="h-full w-full"
            style={{
              boxSizing: "border-box",
              paddingTop: Page_Transition_Enabled ? Inset.Top : 0,
              paddingRight: Page_Transition_Enabled ? Inset.Right : 0,
              paddingBottom: Page_Transition_Enabled ? Inset.Bottom : 0,
              paddingLeft: Page_Transition_Enabled ? Inset.Left : 0,
            }}
          >
            <Scroll_Area className="settings-scrollbar-hidden h-full w-full !rounded-none">
              <div
                className="w-full overflow-x-hidden text-left px-4 pt-4 pb-4 transition-opacity duration-150"
                style={{
                  opacity: Is_Content_Visible ? 1 : 0,
                  visibility: Is_Content_Visible ? "visible" : "hidden",
                  pointerEvents: Is_Content_Visible ? "auto" : "none",
                }}
              >
                {Content_Surface ? (
                  <Cover_Surface_Provider value={Content_Surface}>
                    {children}
                  </Cover_Surface_Provider>
                ) : (
                  children
                )}
              </div>
            </Scroll_Area>
          </div>
        </div>
      </div>
    </>
  );
}