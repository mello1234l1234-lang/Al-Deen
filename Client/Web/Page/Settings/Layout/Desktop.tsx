import {
  useCallback,
  useEffect,
  useRef,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Scroll_Area } from "@Web/Component/UI/Scroll-Area";
import { Button } from "@Web/Component/UI/Button/Index";
import {
  Use_Page_Transition_Optional,
  Use_Transition_Navigate,
} from "@Web/Component/UI/Page_Transition/Provider";
import type { Page_Transition_Origin } from "@Web/Component/UI/Page_Transition/Types";
import { Get_Subcategories, Settings_Categories } from "../Constants";
import type { Settings_Category } from "../Types";

interface Desktop_Properties {
  Active_Category: Settings_Category;
  Active_Subcategory: string | null;
  On_Category_Change: (Category: Settings_Category) => void;
  On_Subcategory_Change: (Subcategory: string | null) => void;
  children: ReactNode;
}

// Alles in VIEWPORT-coördinaten, net als de overlay (position: fixed).
const To_Rect = (Element: HTMLElement | null): Page_Transition_Origin | null => {
  if (!Element) return null;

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

const Get_Rects = (
  Container: HTMLElement | null,
  Content_Viewport: HTMLElement | null
) => {
  const Content = To_Rect(Content_Viewport);
  if (!Content) return null;

  return {
    // Doelgebied: exact het zichtbare contentvlak. De ruimte eromheen komt
    // alleen uit de layout (gap-4 hier, padding van <main> in Layout).
    Target_Position: Content,
    // Alles buiten de settings-container wordt afgeknipt.
    Clip_Rect: To_Rect(Container),
  };
};

const Get_Default_Settings_Destination = () => {
  const First_Category = Settings_Categories[0];
  if (!First_Category) {
    return {
      Category: "Language" as Settings_Category,
      Subcategory: null as string | null,
      Label: "Language",
      Path: "/Settings/Language",
    };
  }

  const Subcategories = First_Category.has_subcategories
    ? Get_Subcategories(First_Category.id)
    : [];
  const First_Sub = Subcategories[0] ?? null;

  if (First_Sub) {
    return {
      Category: First_Category.id,
      Subcategory: First_Sub.id,
      Label: First_Sub.label,
      Path: `/Settings/${First_Category.id}/${First_Sub.id}`,
    };
  }

  return {
    Category: First_Category.id,
    Subcategory: null,
    Label: First_Category.label,
    Path: `/Settings/${First_Category.id}`,
  };
};

export function Desktop({
  Active_Category,
  Active_Subcategory,
  On_Category_Change,
  On_Subcategory_Change,
  children,
}: Desktop_Properties) {
  const Transition_Navigate = Use_Transition_Navigate();
  const Panel = Use_Page_Transition_Optional()?.Panel;
  const Settings_Container_Ref = useRef<HTMLDivElement>(null);
  const Content_Viewport_Ref = useRef<HTMLDivElement>(null);
  const Hidden_Button_Ref = useRef<HTMLElement | null>(null);
  const Did_Initial_Transition = useRef(false);

  const Restore_Hidden_Button = useCallback(() => {
    if (Hidden_Button_Ref.current) {
      Hidden_Button_Ref.current.style.visibility = "";
      Hidden_Button_Ref.current.style.opacity = "";
      Hidden_Button_Ref.current = null;
    }
  }, []);

  useEffect(() => {
    Restore_Hidden_Button();
  }, [Active_Category, Active_Subcategory, Restore_Hidden_Button]);

  useEffect(() => Restore_Hidden_Button, [Restore_Hidden_Button]);

  const Hide_Clicked_Button = (Element: HTMLElement | null) => {
    Restore_Hidden_Button();
    if (!Element) return;
    Element.style.visibility = "hidden";
    Element.style.opacity = "0";
    Hidden_Button_Ref.current = Element;
  };

  const Trigger_Transition = useCallback(
    (
      Path: string,
      Label: string,
      Button_Element: HTMLElement | null,
      Fallback: () => void
    ) => {
      const Rects = Get_Rects(
        Settings_Container_Ref.current,
        Content_Viewport_Ref.current
      );

      Hide_Clicked_Button(Button_Element);

      if (!Button_Element) {
        Fallback();
        return;
      }

      Transition_Navigate(Path, Button_Element, Label, {
        Variant: "Primary",
        Opposite_Theme: true,
        Target_Position: Rects?.Target_Position ?? null,
        Clip_Rect: Rects?.Clip_Rect ?? null,
      });
    },
    [Transition_Navigate]
  );

  // Start bij het openen van /Settings of /Settings/Language de transitie
  // voor de actieve/eerste categorie of subcategorie.
  useEffect(() => {
    if (Did_Initial_Transition.current) return;

    const Normalized_Path =
      typeof window !== "undefined"
        ? window.location.pathname.replace(/\/+$/, "").toLowerCase()
        : "";
    const Is_Base_Settings = Normalized_Path === "/settings";
    const Default_Target = Get_Default_Settings_Destination();

    if (Is_Base_Settings) {
      On_Category_Change(Default_Target.Category);
      On_Subcategory_Change(Default_Target.Subcategory);
    }

    let Cancelled = false;
    let Attempts = 0;

    const Try_Start_Initial = () => {
      if (Cancelled) return;
      Attempts += 1;

      const Active_Btn = document.querySelector(
        '[data-settings-active="true"] [role="button"], [data-settings-active="true"] button, [data-settings-active="true"]'
      ) as HTMLElement | null;
      const Rects = Get_Rects(
        Settings_Container_Ref.current,
        Content_Viewport_Ref.current
      );

      if ((!Active_Btn || !Rects) && Attempts < 15) {
        requestAnimationFrame(Try_Start_Initial);
        return;
      }

      Did_Initial_Transition.current = true;

      if (Active_Btn && Rects) {
        const Target_Path = Is_Base_Settings
          ? Default_Target.Path
          : typeof window !== "undefined"
            ? window.location.pathname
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

        const Target_Label = Is_Base_Settings
          ? Default_Target.Label
          : Matched_Sub?.label || Matched_Category?.label || Active_Category;

        Hide_Clicked_Button(Active_Btn);

        Transition_Navigate(Target_Path, Active_Btn, Target_Label, {
          Variant: "Primary",
          Opposite_Theme: true,
          Target_Position: Rects.Target_Position,
          Clip_Rect: Rects.Clip_Rect,
        });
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
    On_Category_Change,
    On_Subcategory_Change,
    Transition_Navigate,
  ]);

  const Navigate_With_Target = useCallback(
    (
      Path: string,
      Label: string,
      Event: MouseEvent<HTMLElement> | undefined,
      Fallback: () => void
    ) => {
      const Button_Element =
        (Event?.currentTarget as HTMLElement | null) ?? null;
      Trigger_Transition(Path, Label, Button_Element, Fallback);
    },
    [Trigger_Transition]
  );

  const Handle_Category_Click = (
    Category: Settings_Category,
    Label: string,
    Has_Subcategories: boolean,
    First_Subcategory: string | null,
    Event?: MouseEvent<HTMLElement>
  ) => {
    const Path = Has_Subcategories
      ? `/Settings/${Category}/${First_Subcategory ?? ""}`.replace(/\/+$/, "")
      : `/Settings/${Category}`;

    Navigate_With_Target(Path, Label, Event, () => {
      On_Category_Change(Category);
      if (Has_Subcategories && First_Subcategory) {
        On_Subcategory_Change(First_Subcategory);
      }
    });
  };

  const Handle_Subcategory_Click = (
    Subcategory: string,
    Label: string,
    Event?: MouseEvent<HTMLElement>
  ) => {
    const Path = `/Settings/${Active_Category}/${Subcategory}`;

    Navigate_With_Target(Path, Label, Event, () => {
      On_Subcategory_Change(Subcategory);
    });
  };

  return (
    <div
      ref={Settings_Container_Ref}
      // Vaste hoogte = viewport min header min de verticale padding van <main>
      // (--main-pad-y komt uit Layout: 4rem met cover = pt-8 + pb-8, anders
      // 2rem). Het document scrolt dan niet; alleen de twee Scroll_Areas.
      className="relative w-full h-[calc(100dvh-var(--header-h,72px)-var(--main-pad-y,2rem))] min-h-0 flex items-stretch gap-4 overflow-hidden"
    >
      <aside className="shrink-0 w-64 h-full min-h-0 flex flex-col">
        <Scroll_Area className="flex-1 min-h-0 h-full !rounded-none">
          {/* p-3: ruimte voor schaduw en gooey-canvas, anders afgesneden. */}
          <div className="space-y-2">
            {Settings_Categories.map((cat) => {
              const Is_Active =
                Active_Category.toLowerCase() === cat.id.toLowerCase();
              const Subcategories = cat.has_subcategories
                ? Get_Subcategories(cat.id)
                : [];
              const Has_Subcategories = Subcategories.length > 0;
              const First_Sub = Has_Subcategories ? Subcategories[0].id : null;
              const Has_Active_Sub =
                Has_Subcategories &&
                Subcategories.some(
                  (sub) =>
                    (Active_Subcategory ?? "").toLowerCase() ===
                    sub.id.toLowerCase()
                );

              return (
                <div key={cat.id} className="space-y-2">
                  <div
                    data-settings-active={
                      Is_Active && !Has_Active_Sub ? "true" : "false"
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
                          First_Sub,
                          Event
                        )
                      }
                    />
                  </div>

                  {Has_Subcategories && Is_Active && (
                    <div className="space-y-2 px-4">
                      {Subcategories.map((sub) => {
                        const Is_Sub_Active =
                          (Active_Subcategory ?? "").toLowerCase() ===
                          sub.id.toLowerCase();

                        return (
                          <div
                            key={sub.id}
                            data-settings-active={
                              Is_Sub_Active ? "true" : "false"
                            }
                          >
                            <Button
                              Label={sub.label}
                              Variant="Primary"
                              Active={Is_Sub_Active}
                              Height={36}
                              On_Click={(Event) =>
                                Handle_Subcategory_Click(
                                  sub.id,
                                  sub.label,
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
        </Scroll_Area>
      </aside>

      {/* Dit zichtbare vlak (niet de scrollinhoud) is het doel van de overlay.
          Het krijgt het thema van het categorievlak dat eronder ligt. */}
      <div
        ref={Content_Viewport_Ref}
        className={`flex-1 min-w-0 min-h-0 h-full ${
          Panel ? (Panel.Is_Dark ? "dark" : "light") : ""
        }`}
        style={{ color: Panel?.Text_Color }}
      >
        <Scroll_Area className="h-full w-full !rounded-none">
          <div className="w-full text-left px-2">{children}</div>
        </Scroll_Area>
      </div>
    </div>
  );
}