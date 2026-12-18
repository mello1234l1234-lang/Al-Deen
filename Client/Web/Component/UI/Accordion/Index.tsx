import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Class_Names } from "@/Library/Utility";
import { Use_UI } from "@Web/Context/UI";
import {
  Cover_Surface_Provider,
  type Cover_Surface,
} from "../Page_Transition/Cover_Surface";
import { Container } from "../Container/Index";
import { Use_Container_Theme } from "../Container/Use_Container_Theme";
import type { Theme_Mode } from "../Button/Types";
import type {
  Accordion_Configuration,
  Accordion_Configuration_Map,
  Accordion_Size,
  Accordion_Title_Align,
} from "./Types";
import { Default_Accordion_Configuration } from "./Preset/Default";
import { Fluid } from "../Button/Fluid";

export interface Accordion_Properties {
  Title: React.ReactNode;

  IsOpen?: boolean;
  Default_Open?: boolean;
  On_Toggle?: () => void;

  Size?: Accordion_Size;
  Theme?: Theme_Mode;

  Color?: string;
  Text_Color?: string;
  Class_Name_String?: string;
  Style_Properties?: React.CSSProperties;
  children?: React.ReactNode;
}

const Title_Align_Class: Record<Accordion_Title_Align, string> = {
  Left: "justify-start text-left",
  Center: "justify-center text-center",
  Right: "justify-end text-right",
};

export const Accordion_Item: React.FC<Accordion_Properties> = ({
  Title,
  IsOpen,
  Default_Open = false,
  On_Toggle,
  Size = "default",
  Theme,
  Color,
  Text_Color,
  Class_Name_String,
  Style_Properties,
  children,
}) => {
  const [Internal_Open, Set_Internal_Open] = useState(Default_Open);
  const Is_Open = IsOpen ?? Internal_Open;

  const [Is_Hovered, Set_Is_Hovered] = useState(false);
  const [Is_Pressed, Set_Is_Pressed] = useState(false);
  const [Is_Fluid_Active, Set_Is_Fluid_Active] = useState(false);
  const [Measured, Set_Measured] = useState({ Width: 0, Height: 0 });

  const Root_Reference = useRef<HTMLDivElement>(null);
  const System_Details_Reference = useRef<HTMLDetailsElement>(null);

  const Is_Hovered_Reference = useRef(false);
  Is_Hovered_Reference.current = Is_Hovered;

  const Identifier = useId().replace(/:/g, "");
  const Filter_Identifier = `gooey-filter-${Identifier}`;
  const Header_Identifier = `accordion-header-${Identifier}`;
  const Panel_Identifier = `accordion-panel-${Identifier}`;

  let Accordion_Customization: Accordion_Configuration_Map | null = null;
  let Reduce_Motion = false;
  let Is_System_Design = false;
  try {
    const UI = Use_UI();
    Accordion_Customization = UI?.Resolved_Accordion_Customization ?? null;
    Reduce_Motion = UI?.Reduce_Motion ?? false;
    Is_System_Design = UI?.Accordion_Selection?.Design === "System";
  } catch {}

  const Active_Theme_Key: Theme_Mode = Use_Container_Theme(Theme);
  const Opposite_Theme_Key: Theme_Mode =
    Active_Theme_Key === "Dark" ? "Light" : "Dark";

  const Configuration: Accordion_Configuration =
    Accordion_Customization?.[Active_Theme_Key]?.[Size] ??
    Default_Accordion_Configuration[Active_Theme_Key][Size];

  const Title_In_Container = Configuration.Title_In_Container ?? false;
  const Title_Align = Configuration.Title_Align ?? "Left";
  const Has_Divider = Configuration.Has_Divider ?? false;

  const Gooey = Configuration.Gooey;
  const Fluid_Wanted = Gooey.Enabled && !Reduce_Motion;

  const Surface = useMemo<Cover_Surface>(
    () => ({ Is_Dark: Active_Theme_Key === "Dark", Is_Container: true }),
    [Active_Theme_Key]
  );

  const Show_Fluid = Fluid_Wanted && Is_Fluid_Active && Measured.Width > 0;

  useEffect(() => {
    if (Is_Fluid_Active && !Fluid_Wanted) {
      Set_Is_Fluid_Active(false);
    }
  }, [Is_Fluid_Active, Fluid_Wanted]);

  useEffect(() => {
    const Root = Root_Reference.current;
    if (!Is_Fluid_Active || !Root || typeof ResizeObserver === "undefined") {
      return;
    }

    const Observer = new ResizeObserver((Entries) => {
      const Rectangle = Entries[0]?.contentRect;
      if (!Rectangle) return;

      Set_Measured((Previous) =>
        Previous.Width === Rectangle.width &&
        Previous.Height === Rectangle.height
          ? Previous
          : { Width: Rectangle.width, Height: Rectangle.height }
      );
    });

    Observer.observe(Root);

    return () => Observer.disconnect();
  }, [Is_Fluid_Active]);

  useEffect(() => {
    if (!Is_Pressed) return;

    const On_Release = () => Set_Is_Pressed(false);
    window.addEventListener("pointerup", On_Release);
    window.addEventListener("pointercancel", On_Release);

    return () => {
      window.removeEventListener("pointerup", On_Release);
      window.removeEventListener("pointercancel", On_Release);
    };
  }, [Is_Pressed]);

  const Handle_Fluid_Settled = useCallback(() => {
    if (Is_Hovered_Reference.current) return;
    Set_Is_Fluid_Active(false);
  }, []);

  const Handle_Pointer_Enter = () => {
    if (Fluid_Wanted) {
      const Rectangle = Root_Reference.current?.getBoundingClientRect();

      if (Rectangle) {
        Set_Measured({ Width: Rectangle.width, Height: Rectangle.height });
      }

      Set_Is_Fluid_Active(true);
    }

    Set_Is_Hovered(true);
  };

  const Handle_Pointer_Leave = () => {
    Set_Is_Hovered(false);
    Set_Is_Pressed(false);
  };

  const Handle_Click = () => {
    if (IsOpen === undefined) {
      Set_Internal_Open((Previous) => !Previous);
    }

    On_Toggle?.();
  };

  const Resolved_Background_Color = Color || Configuration.BG_Color;
  const Resolved_Text_Color = Text_Color || Configuration.Text_Color;

  const Glass_Backdrop_Filter = Configuration.Glass_Backdrop_Filter || "";
  const Glass_Inner_Shadow = Configuration.Glass_Inner_Shadow || "";

  const Margin = Configuration.Margin;
  const Margin_Style: React.CSSProperties = {
    ...(Margin.Top ? { marginTop: `${Margin.Top}px` } : null),
    ...(Margin.Right ? { marginRight: `${Margin.Right}px` } : null),
    ...(Margin.Bottom ? { marginBottom: `${Margin.Bottom}px` } : null),
    ...(Margin.Left ? { marginLeft: `${Margin.Left}px` } : null),
  };

  const Body_Padding = Configuration.Body_Padding;

  const Collapse_Transition = Reduce_Motion
    ? "none"
    : "grid-template-rows 0.35s cubic-bezier(0.22, 1, 0.36, 1)";

  const Header_Title_Content = Title_In_Container ? (
    <Container
      Theme={Opposite_Theme_Key}
      Class_Name_String="w-fit"
      Style_Properties={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: "max-content",
        maxWidth: "100%",
        flexShrink: 0,
        paddingTop: 5,
        paddingBottom: 5,
        paddingLeft: 12,
        paddingRight: 12,
        marginTop: 0,
        marginBottom: 0,
        marginLeft:
          Title_Align === "Right" || Title_Align === "Center" ? "auto" : 0,
        marginRight:
          Title_Align === "Left" || Title_Align === "Center" ? "auto" : 0,
      }}
    >
      <span className="block leading-none text-foreground whitespace-nowrap">
        {Title}
      </span>
    </Container>
  ) : (
    <span
      className={Class_Names("block w-full leading-none", Title_Align_Class[Title_Align])}
      style={{
        lineHeight: 1,
        textAlign:
          Title_Align === "Left"
            ? "left"
            : Title_Align === "Right"
            ? "right"
            : "center",
      }}
    >
      {Title}
    </span>
  );

  // Keep the native <details> state uncontrolled when IsOpen is omitted.
  // Re-applying `open={Is_Open}` on every React render can fight the browser's
  // native summary toggle and cause repeated open/close flickering.
  useEffect(() => {
    if (!Is_System_Design || IsOpen === undefined) return;

    const Details = System_Details_Reference.current;
    if (Details && Details.open !== IsOpen) {
      Details.open = IsOpen;
    }
  }, [Is_System_Design, IsOpen]);

  if (Is_System_Design) {
    return (
      <details
        ref={(Node) => {
          if (Node && System_Details_Reference.current !== Node) {
            Node.open = Is_Open;
          }
          System_Details_Reference.current = Node;
        }}
        className={Class_Name_String}
        style={Style_Properties}
        onToggle={(Event) => {
          // Controlled accordions are toggled by the parent through IsOpen.
          // Their summary click is handled below, so native toggle events must
          // not feed back into the parent callback.
          if (IsOpen !== undefined) return;

          Set_Internal_Open(Event.currentTarget.open);
          On_Toggle?.();
        }}
      >
        <summary
          onClick={(Event) => {
            if (IsOpen === undefined) return;

            // Prevent the browser and React from both owning the open state.
            Event.preventDefault();
            On_Toggle?.();
          }}
        >
          {Title}
        </summary>
        <div>{children}</div>
      </details>
    );
  }

  return (
    <Cover_Surface_Provider value={Surface}>
      <div
        ref={Root_Reference}
        className={Class_Name_String}
        onPointerEnter={Handle_Pointer_Enter}
        onPointerLeave={Handle_Pointer_Leave}
        style={{
          position: "relative",
          isolation: "isolate",
          color: Resolved_Text_Color,
          borderRadius: `${Configuration.Border_Radius}px`,
          backgroundColor: Show_Fluid ? "transparent" : Resolved_Background_Color,
          border: Configuration.Has_Border
            ? `1px solid ${Configuration.Border_Color}`
            : "none",
          boxShadow:
            Configuration.Shadow && Configuration.Shadow !== "none"
              ? Configuration.Shadow
              : "none",
          transition: Reduce_Motion
            ? "none"
            : "border-color 150ms ease, box-shadow 0.2s ease",
          ...Margin_Style,
          ...Style_Properties,
        }}
      >
        {Show_Fluid && (
          <>
            <svg
              aria-hidden="true"
              style={{ position: "absolute", width: 0, height: 0 }}
            >
              <defs>
                <filter
                  id={Filter_Identifier}
                  x="-50%"
                  y="-50%"
                  width="200%"
                  height="200%"
                >
                  <feGaussianBlur
                    in="SourceGraphic"
                    stdDeviation={Gooey.Blur}
                    result="blur"
                  />
                  <feColorMatrix
                    in="blur"
                    mode="matrix"
                    values={`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${Gooey.Contrast} -9`}
                    result="gooey"
                  />
                  <feComposite
                    in="SourceGraphic"
                    in2="gooey"
                    operator="atop"
                  />
                </filter>
              </defs>
            </svg>

            <div
              style={{
                position: "absolute",
                top: -Gooey.Canvas_Padding,
                left: -Gooey.Canvas_Padding,
                filter: `url(#${Filter_Identifier})`,
                pointerEvents: "none",
                zIndex: -1,
              }}
            >
              <Fluid
                Is_Hovered={Is_Hovered}
                Is_Pressed={Is_Pressed}
                Width={Measured.Width}
                Height={Measured.Height}
                Color={Resolved_Background_Color}
                Configuration={Gooey}
                Corner_Radius={Configuration.Border_Radius}
                Splash_Height={Configuration.Header_Height}
                On_Settled={Handle_Fluid_Settled}
              />
            </div>
          </>
        )}

        {Glass_Backdrop_Filter && (
          <span
            aria-hidden="true"
            data-layer="before"
            style={{
              position: "absolute",
              inset: 0,
              zIndex: -2,
              borderRadius: "inherit",
              backdropFilter: Glass_Backdrop_Filter,
              WebkitBackdropFilter: Glass_Backdrop_Filter,
              pointerEvents: "none",
            }}
          />
        )}

        {Glass_Inner_Shadow && (
          <span
            aria-hidden="true"
            data-layer="after"
            style={{
              position: "absolute",
              inset: 0,
              zIndex: -1,
              borderRadius: "inherit",
              boxShadow: Glass_Inner_Shadow,
              pointerEvents: "none",
            }}
          />
        )}

        <button
          id={Header_Identifier}
          type="button"
          aria-expanded={Is_Open}
          aria-controls={Panel_Identifier}
          onClick={Handle_Click}
          onPointerDown={() => Set_Is_Pressed(true)}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            width: "100%",
            height: `${Configuration.Header_Height}px`,
            padding: `0 ${Configuration.Header_Padding_X}px`,
            background: "transparent",
            border: "none",
            borderRadius: "inherit",
            color: "inherit",
            fontFamily: "inherit",
            fontSize: `${Configuration.Header_Font_Size}px`,
            fontWeight: 700,
            textAlign: "left",
            cursor: "pointer",
            userSelect: "none",
          }}
        >
          <div
            className={Class_Names("flex flex-1 min-w-0 items-center", Title_Align_Class[Title_Align])}
            style={{
              display: "flex",
              flex: 1,
              minWidth: 0,
              alignItems: "center",
              justifyContent:
                Title_Align === "Left"
                  ? "flex-start"
                  : Title_Align === "Right"
                  ? "flex-end"
                  : "center",
            }}
          >
            {Header_Title_Content}
          </div>
          <span
            aria-hidden="true"
            style={{
              display: "inline-block",
              flexShrink: 0,
              fontSize: "11px",
              transform: Is_Open ? "rotate(180deg)" : "rotate(0deg)",
              transition: Reduce_Motion
                ? "none"
                : "transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)",
            }}
          >
            ▼
          </span>
        </button>

        <div
          id={Panel_Identifier}
          role="region"
          aria-labelledby={Header_Identifier}
          style={{
            display: "grid",
            gridTemplateRows: Is_Open ? "1fr" : "0fr",
            transition: Collapse_Transition,
          }}
        >
          <div
            style={{
              overflow: "hidden",
              minHeight: 0,
              visibility: Is_Open ? "visible" : "hidden",
              transition: Reduce_Motion
                ? "none"
                : `visibility 0s linear ${Is_Open ? "0s" : "0.35s"}`,
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: `${Configuration.Body_Gap}px`,
                paddingTop: `${Body_Padding.Top}px`,
                paddingRight: `${Body_Padding.Right}px`,
                paddingBottom: `${Body_Padding.Bottom}px`,
                paddingLeft: `${Body_Padding.Left}px`,
                opacity: Is_Open ? 1 : 0,
                transform: Is_Open ? "translateY(0)" : "translateY(-6px)",
                transition: Reduce_Motion
                  ? "none"
                  : "opacity 0.25s ease, transform 0.3s ease",
                transitionDelay: Is_Open && !Reduce_Motion ? "0.08s" : "0s",
              }}
            >
              {Has_Divider && (
                <div
                  aria-hidden="true"
                  style={{
                    height: "1px",
                    flexShrink: 0,
                    background: "currentColor",
                    opacity: 0.12,
                  }}
                />
              )}
              {children}
            </div>
          </div>
        </div>
      </div>
    </Cover_Surface_Provider>
  );
};

export const Accordion = Accordion_Item;

export default Accordion_Item;