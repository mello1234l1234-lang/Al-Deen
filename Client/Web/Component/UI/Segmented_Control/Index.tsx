import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { Use_UI } from "@Web/Context/UI";
import { Fluid } from "../Button/Fluid";

import type { Segmented_Control_Properties } from "./Types";

import type {
  Gooey_Active_Configuration,
  Gooey_Default_Configuration,
  Gooey_Hover_Configuration,
} from "../Button/Types";

import { Default_Segmented_Control_Configuration } from "./Preset/Default";

type Gooey_Configuration =
  | Gooey_Default_Configuration
  | Gooey_Hover_Configuration
  | Gooey_Active_Configuration;

interface Segment_Layout {
  Width: number;
  Shift: number;
  Left_Radius: number;
  Right_Radius: number;
}

const Bounce = "350ms cubic-bezier(0.34, 1.56, 0.64, 1)";

export function Segmented_Control({
  Options,
  Value,
  Default_Value,
  On_Change,
  Variant = "Primary",
  Height: Height_Override,
  Gap_Size: Gap_Size_Override,
  Border_Radius: Border_Radius_Override,
  Disabled = false,
  Class_Name = "",
  Aria_Label = "Choose an option",
}: Segmented_Control_Properties) {
  const {
    Segmented_Control_Resolved_Theme,
    Segmented_Control_Selection,
    Resolved_Segmented_Control_Customization,
    Reduce_Motion,
  } = Use_UI();
  const Theme = Segmented_Control_Resolved_Theme;
  const Is_System_Design = Segmented_Control_Selection.Design === "System";

  // Uniek filter-id, zodat meerdere controls elkaar niet in de weg zitten.
  const Filter_Id = `goo-${useId().replace(/:/g, "")}`;

  const [Internal_Value, Set_Internal_Value] = useState(
    Default_Value ?? Options[0]?.Value ?? "",
  );
  const [Hovered_Index, Set_Hovered_Index] = useState<number | null>(null);
  const [Pressed_Index, Set_Pressed_Index] = useState<number | null>(null);
  const [Widths, Set_Widths] = useState<number[]>([]);

  const Is_Controlled = Value !== undefined;
  const Selected_Value = Is_Controlled ? Value : Internal_Value;

  const Wrapper_Ref = useRef<HTMLDivElement>(null);
  const Item_Refs = useRef<Array<HTMLButtonElement | null>>([]);

  const Selected_Index = Options.findIndex(
    (Option) => Option.Value === Selected_Value,
  );

  const Configuration =
    Resolved_Segmented_Control_Customization?.[Theme] ??
    Default_Segmented_Control_Configuration[Theme];
  const Default_Style = Configuration.Default;
  const Hover_Style = Configuration.Hover;
  const Active_Style = Configuration.Active;
  const Height = Height_Override ?? Default_Style.Height;
  const Gap_Size = Gap_Size_Override ?? Default_Style.Gap_Size;
  const Border_Radius = Border_Radius_Override ?? Default_Style.Border_Radius;
  const Motion_Transition = Reduce_Motion
    ? "none"
    : Default_Style.Transition || Bounce;

  const Measure_Items = useCallback(() => {
    // offsetWidth negeert transforms (bijv. een openende accordion).
    const Next_Widths = Options.map(
      (_, Index) => Item_Refs.current[Index]?.offsetWidth ?? 0,
    );

    Set_Widths((Current) =>
      Current.length === Next_Widths.length &&
      Current.every((Width, Index) => Width === Next_Widths[Index])
        ? Current
        : Next_Widths,
    );
  }, [Options]);

  useEffect(() => {
    Measure_Items();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", Measure_Items);
      return () => window.removeEventListener("resize", Measure_Items);
    }

    const Observer = new ResizeObserver(Measure_Items);
    if (Wrapper_Ref.current) Observer.observe(Wrapper_Ref.current);
    Item_Refs.current.forEach((Item) => {
      if (Item) Observer.observe(Item);
    });

    return () => Observer.disconnect();
  }, [Measure_Items]);

  const Layout = useMemo<Segment_Layout[]>(() => {
    const Gap_Breaks = new Set<number>();

    for (const Index of [Selected_Index, Hovered_Index]) {
      if (Index === null || Index < 0) continue;
      Gap_Breaks.add(Index);
      Gap_Breaks.add(Index + 1);
    }

    let Current_Shift = 0;
    const Shifts = Options.map((_, Index) => {
      if (Index > 0 && Gap_Breaks.has(Index)) Current_Shift += Gap_Size;
      return Current_Shift;
    });

    return Options.map((_, Index) => {
      const Shift = Shifts[Index];
      const Has_Gap_Left = Index > 0 && Shift > Shifts[Index - 1];
      const Has_Gap_Right =
        Index + 1 < Options.length && Shifts[Index + 1] > Shift;

      return {
        Width: Widths[Index] ?? 0,
        Shift,
        Left_Radius: Has_Gap_Left || Index === 0 ? Border_Radius : 0,
        Right_Radius:
          Has_Gap_Right || Index === Options.length - 1 ? Border_Radius : 0,
      };
    });
  }, [Options, Selected_Index, Hovered_Index, Gap_Size, Border_Radius, Widths]);

  const Handle_Select = useCallback(
    (Index: number) => {
      const Option = Options[Index];
      if (!Option || Disabled || Option.Disabled) return;
      if (!Is_Controlled) Set_Internal_Value(Option.Value);
      On_Change?.(Option.Value);
    },
    [Options, Disabled, Is_Controlled, On_Change],
  );

  const Get_Style = (Index: number) => {
    if (Pressed_Index === Index) return Active_Style;
    if (Hovered_Index === Index) return Hover_Style;
    return Default_Style;
  };

  if (Options.length === 0) return null;

  // System Design deliberately delegates the visual controls to the browser.
  if (Is_System_Design) {
    return (
      <fieldset
        className={`segmented-control segmented-control--system ${Class_Name}`}
        aria-label={Aria_Label}
        disabled={Disabled}
        style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}
      >
        {Options.map((Option, Index) => (
          <label key={Option.Value} style={{ display: "inline-flex", alignItems: "center", gap: 6, opacity: Option.Disabled ? 0.55 : 1 }}>
            <input
              type="radio"
              name={`segmented-system-${Filter_Id}`}
              value={Option.Value}
              checked={Option.Value === Selected_Value}
              disabled={Disabled || Option.Disabled}
              onChange={() => Handle_Select(Index)}
            />
            {Option.Icon && <span>{Option.Icon}</span>}
            <span>{Option.Label}</span>
          </label>
        ))}
      </fieldset>
    );
  }

  return (
    <div
      ref={Wrapper_Ref}
      className={`segmented-control ${Class_Name}`}
      data-theme={Theme.toLowerCase()}
      data-variant={Variant}
      data-reduce-motion={Reduce_Motion}
      style={{
        position: "relative",
        display: "inline-flex",
        width: "100%",
        height: Height,
        isolation: "isolate",
        userSelect: "none",
        opacity: Disabled ? 0.55 : 1,
        pointerEvents: Disabled ? "none" : "auto",
        boxShadow: Default_Style.Shadow === "none" ? "none" : Default_Style.Shadow,
      }}
    >
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        style={{ position: "absolute" }}
      >
        <filter id={Filter_Id} x="-20%" y="-100%" width="140%" height="300%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
          <feColorMatrix
            in="blur"
            result="goo"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -8"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </svg>

      {/* Schaduw op een aparte laag, na het goo-filter */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          filter: "none",
        }}
      >
        {/* Vloeibare achtergronden, naast elkaar zoals in segmented.html */}
        <div
          className="segmented-control__liquid-stage"
          style={{
            display: "flex",
            height: "100%",
            filter: `url(#${Filter_Id})`,
          }}
        >
          {Options.map((Option, Index) => {
            const Segment = Layout[Index];
            const Style = Get_Style(Index);
            const Padding = Style.Gooey.Canvas_Padding;
            // 1px overlap voorkomt een naad tussen aangesloten segmenten.
            const Overlap = Index < Options.length - 1 ? 1 : 0;
            const Width = Segment.Width + Overlap;

            return (
              <div
                key={Option.Value}
                className="segmented-control__liquid"
                style={{
                  position: "relative",
                  flex: "0 0 auto",
                  width: Width,
                  height: Height,
                  marginRight: -Overlap,
                  transform: `translateX(${Segment.Shift}px)`,
                  transition: Motion_Transition === "none" ? "none" : `transform ${Motion_Transition}`,
                }}
              >
                <div
                  style={{ position: "absolute", left: -Padding, top: -Padding }}
                >
                  <Fluid
                    Width={Width}
                    Height={Height}
                    Color={Style.BG_Color}
                    Configuration={Style.Gooey}
                    Is_Hovered={Hovered_Index === Index}
                    Is_Pressed={Pressed_Index === Index}
                    Side_Radius={[Segment.Left_Radius, Segment.Right_Radius]}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Klikbare labels */}
      <div
        className="segmented-control__items"
        role="radiogroup"
        aria-label={Aria_Label}
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          height: "100%",
        }}
      >
        {Options.map((Option, Index) => {
          const Is_Selected = Option.Value === Selected_Value;
          const Is_Hovered = Hovered_Index === Index;

          const Text_Color = Is_Selected
            ? Active_Style.Text_Color
            : Is_Hovered
              ? Hover_Style.Text_Color
              : Default_Style.Muted_Text_Color;

          return (
            <button
              key={Option.Value}
              ref={(Element) => {
                Item_Refs.current[Index] = Element;
              }}
              type="button"
              role="radio"
              aria-checked={Is_Selected}
              disabled={Disabled || Option.Disabled}
              className={[
                "segmented-control__item",
                Is_Selected ? "is-selected" : "",
                Is_Hovered ? "is-hovered" : "",
                "focus-visible:underline underline-offset-4",
              ]
                .filter(Boolean)
                .join(" ")}
              style={{
                flex: "0 0 auto",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: Default_Style.Item_Gap,
                height: Height,
                padding: `0 ${Default_Style.Item_Padding_X}px`,
                border: 0,
                outline: 0,
                background: "transparent",
                color: Text_Color,
                fontSize: Default_Style.Font_Size,
                fontWeight: Is_Selected
                  ? Default_Style.Active_Font_Weight
                  : Default_Style.Font_Weight,
                whiteSpace: "nowrap",
                cursor: Option.Disabled ? "not-allowed" : "pointer",
                transform: `translateX(${Layout[Index].Shift}px)`,
                transition: Motion_Transition === "none"
                  ? "none"
                  : `transform ${Motion_Transition}, color ${Motion_Transition}`,
              }}
              onMouseEnter={() => Set_Hovered_Index(Index)}
              onMouseLeave={() => {
                Set_Hovered_Index(null);
                Set_Pressed_Index(null);
              }}
              onFocus={(Event) => {
                // Alleen bij toetsenbordfocus, niet na een muisklik.
                if (Event.currentTarget.matches(":focus-visible")) {
                  Set_Hovered_Index(Index);
                }
              }}
              onBlur={() => Set_Hovered_Index(null)}
              onPointerDown={() => Set_Pressed_Index(Index)}
              onPointerUp={() => Set_Pressed_Index(null)}
              onPointerCancel={() => Set_Pressed_Index(null)}
              onClick={() => Handle_Select(Index)}
            >
              {Option.Icon && (
                <span className="segmented-control__icon">{Option.Icon}</span>
              )}
              <span>{Option.Label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default Segmented_Control;