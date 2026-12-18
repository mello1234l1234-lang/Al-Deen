import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { motion } from "framer-motion";
import { Class_Names } from "@/Library/Utility";
import { Use_UI } from "@Web/Context/UI";
import {
  Use_Page_Transition_Optional,
  Use_Transition_Navigate,
} from "@Web/Component/UI/Page_Transition/Provider";
import type {
  Button_Variant,
  Button_State,
  Theme_Mode,
} from "./Types";
import { Use_Cover_Surface } from "@Web/Component/UI/Page_Transition/Cover_Surface";
import { Default_Button_Configuration } from "./Preset/Default";
import { Fluid, type Gooey_Configuration } from "./Fluid";

export interface Button_Properties {
  Label?: string | React.ReactNode;
  Icon?: React.ReactNode;
  On_Click?: (Event?: React.MouseEvent<HTMLButtonElement>) => void;

  Navigate_To?: string;
  Path?: string;
  Transition_Border_Radius?: number;

  Height?: number;
  Width?: number;
  Variant?: Button_Variant;
  Theme?: Theme_Mode;
  Active?: boolean;
  Disabled?: boolean;

  /** Explicit visual overrides are only honored by Default / Custom designs. */
  Color?: string;
  Text_Color?: string;
  Size?: "default" | "icon" | "sm" | "lg";
  Class_Name_String?: string;
  Style_Properties?: React.CSSProperties;
  "aria-label"?: string;
  "aria-pressed"?: boolean;
  Type?: "button" | "submit" | "reset";
}

const Default_Fluid: Gooey_Configuration =
  Default_Button_Configuration.Light.Primary.Hover.Gooey;

const GOOEY_MAX_BLUR_FOR_ICON = 5;

function Apply_Transparency(color: string, transparency?: number): string {
  if (transparency === undefined || transparency === null) return color;
  const clamped = Math.max(0, Math.min(1, transparency));

  const hexMatch = color.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (hexMatch) {
    let hex = hexMatch[1];
    if (hex.length === 3) hex = hex.split("").map((ch) => ch + ch).join("");
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${clamped})`;
  }

  const rgbMatch = color.trim().match(
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*[\d.]+)?\s*\)$/i
  );
  if (rgbMatch) {
    return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, ${clamped})`;
  }
  return color;
}

function Format_Font_Size(size?: string | number): string {
  if (typeof size === "number") return `${size}px`;
  if (typeof size === "string" && size.trim().length > 0) return size;
  return "14px";
}

function Spacing_To_CSS(
  Spacing?: { Top: number; Right: number; Bottom: number; Left: number }
): React.CSSProperties | undefined {
  if (!Spacing) return undefined;
  return {
    paddingTop: `${Spacing.Top}px`,
    paddingRight: `${Spacing.Right}px`,
    paddingBottom: `${Spacing.Bottom}px`,
    paddingLeft: `${Spacing.Left}px`,
  };
}

function Margin_To_CSS(
  Spacing?: { Top: number; Right: number; Bottom: number; Left: number }
): React.CSSProperties | undefined {
  if (!Spacing) return undefined;
  return {
    marginTop: `${Spacing.Top}px`,
    marginRight: `${Spacing.Right}px`,
    marginBottom: `${Spacing.Bottom}px`,
    marginLeft: `${Spacing.Left}px`,
  };
}

/**
 * System buttons must remain browser-native. Only allow layout properties from
 * Style_Properties so callers cannot accidentally restyle the native control.
 */
function Pick_System_Layout_Style(
  Style?: React.CSSProperties
): React.CSSProperties {
  if (!Style) return {};
  const Allowed_Keys: Array<keyof React.CSSProperties> = [
    "width",
    "minWidth",
    "maxWidth",
    "height",
    "minHeight",
    "maxHeight",
    "margin",
    "marginTop",
    "marginRight",
    "marginBottom",
    "marginLeft",
    "padding",
    "paddingTop",
    "paddingRight",
    "paddingBottom",
    "paddingLeft",
    "alignSelf",
    "flex",
    "flexGrow",
    "flexShrink",
  ];
  const Result: React.CSSProperties = {};
  for (const Key of Allowed_Keys) {
    const Value = Style[Key];
    if (Value !== undefined) (Result as Record<string, unknown>)[Key as string] = Value;
  }
  return Result;
}

export const Button: React.FC<Button_Properties> = ({
  Label,
  Icon,
  On_Click,
  Navigate_To,
  Path,
  Transition_Border_Radius,
  Height,
  Width,
  Variant = "Primary",
  Theme,
  Active = false,
  Disabled = false,
  Color,
  Text_Color,
  Size = "default",
  Class_Name_String,
  Style_Properties,
  "aria-label": Aria_Label,
  "aria-pressed": Aria_Pressed,
  Type = "button",
}) => {
  const UI = Use_UI();
  const Transition = Use_Page_Transition_Optional();
  const Surface = Use_Cover_Surface();
  const Transition_Navigate = Use_Transition_Navigate();
  const Destination = Navigate_To ?? Path;

  const [Is_Hovered, Set_Is_Hovered] = useState(false);
  const [Is_Pressed, Set_Is_Pressed] = useState(false);
  const [Is_Fluid_Active, Set_Is_Fluid_Active] = useState(false);
  const [Measured_Width, Set_Measured_Width] = useState<number>(Width || 180);
  const [Measured_Height, Set_Measured_Height] = useState<number>(0);
  const Button_Reference = useRef<HTMLButtonElement>(null);
  // Page Transition historically receives a div. Keep a stable wrapper ref
  // while the actual control is now a semantic HTML button.
  const Transition_Element_Reference = useRef<HTMLDivElement>(null);
  const Is_Hovered_Reference = useRef(false);
  const Last_Fluid_Configuration_Reference = useRef<Gooey_Configuration | null>(null);
  const Filter_Identifier = useId().replace(/:/g, "");

  const Resolved_Theme: Theme_Mode = UI.Button_Resolved_Theme;
  const Website_Theme: Theme_Mode = UI.Resolved_Theme;
  const Page_Transition_Enabled = UI.Page_Transition_Enabled;
  const On_Cover = Page_Transition_Enabled && Boolean(Transition?.Is_Covered);

  // Match Use_Container_Theme: the transition cover is based on the website
  // surface, not on Button's local palette selection.
  const Cover_Is_Dark = Transition?.Cover_Is_Dark ?? Website_Theme === "Light";
  const Surface_Is_Dark =
    Page_Transition_Enabled || Surface?.Is_Container
      ? Surface?.Is_Dark
      : undefined;

  // A Button on a Container/Cover uses the opposite mode of that exact surface.
  // While Page Transition is enabled, the page itself is also treated as a
  // surface: fall back to the cover when covered, otherwise to General's mode.
  const Surface_Behind_Is_Dark =
    Surface_Is_Dark !== undefined
      ? Surface_Is_Dark
      : On_Cover
        ? Cover_Is_Dark
        : Website_Theme === "Dark";
  const Uses_Surface_Contrast = Page_Transition_Enabled || Boolean(Surface?.Is_Container);
  const Active_Theme_Key: Theme_Mode =
    Theme ??
    (Uses_Surface_Contrast
      ? Surface_Behind_Is_Dark
  ? "Dark"
  : "Light"
      : Resolved_Theme);

  // Browser-native controls follow the real background color scheme, not the
  // opposite contrast palette used to configure custom React buttons.
  const Native_Color_Mode: Theme_Mode =
    Theme ??
    (Surface_Is_Dark !== undefined
      ? Surface_Is_Dark
        ? "Dark"
        : "Light"
      : On_Cover
        ? Cover_Is_Dark
          ? "Dark"
          : "Light"
        : Website_Theme);

  const Is_System_Renderer = UI.Button_Selection.Design === "System";
  const Current_State_Key: Button_State = Is_Pressed
    ? "Active"
    : Active || Is_Hovered
      ? "Hover"
      : "Default";

  const Configuration = UI.Resolved_Button_Customization?.[Active_Theme_Key]?.[Variant]?.[Current_State_Key];
  const Raw_Background = Color || Configuration?.BG_Color || "#ffffff";
  const Resolved_Background_Color = Color
    ? Color
    : Apply_Transparency(Raw_Background, Configuration?.Transparency);
  const Resolved_Text_Color = Text_Color || Configuration?.Text_Color || "#0f172a";
  const Resolved_Border_Radius = Configuration?.Border_Radius ?? 12;
  const Resolved_Has_Border = Configuration?.Has_Border ?? false;
  const Resolved_Border_Color = Configuration?.Border_Color || "transparent";
  const Resolved_Has_Shadow = Configuration?.Has_Shadow ?? true;
  const Resolved_Shadow = Resolved_Has_Shadow
    ? Configuration?.Shadow || "none"
    : "none";

  const Resolved_Aria_Label =
    Aria_Label || (typeof Label === "string" ? Label : undefined);

  const Handle_Click = useCallback(
    (Event: React.MouseEvent<HTMLButtonElement>) => {
      if (Disabled) {
        Event.preventDefault();
        return;
      }

      if (!Destination) {
        On_Click?.(Event);
        return;
      }

      // Avoid navigating while a page transition is already running.
      if (Transition?.Is_Transitioning) return;

      if (!Destination.startsWith("/")) {
        console.warn("Ongeldige bestemming voor knop:", Destination);
        return;
      }

      On_Click?.(Event);
      Transition_Navigate(
        Destination,
        Button_Reference.current,
        typeof Label === "string" ? Label : "",
        {
          Variant,
          Theme: Active_Theme_Key,
          State: Current_State_Key,
          Color: Is_System_Renderer ? undefined : Color,
          Text_Color: Is_System_Renderer ? undefined : Text_Color,
          Border_Radius: Is_System_Renderer ? undefined : Transition_Border_Radius,
          Icon,
        }
      );
    },
    [
      Disabled,
      Destination,
      On_Click,
      Transition,
      Transition_Navigate,
      Label,
      Variant,
      Active_Theme_Key,
      Current_State_Key,
      Is_System_Renderer,
      Color,
      Text_Color,
      Transition_Border_Radius,
      Icon,
    ]
  );

  const Padding = Configuration?.Padding ?? {
    Top: 12,
    Right: 16,
    Bottom: 12,
    Left: 16,
  };
  const Margin = Configuration?.Margin ?? {
    Top: 0,
    Right: 0,
    Bottom: 0,
    Left: 0,
  };
  const Is_Icon_Only = Size === "icon" || (!Label && !!Icon);
  const Fallback_Min_Height =
    Size === "sm" ? 32 : Size === "lg" ? 56 : Size === "icon" ? 48 : 48;
  const Actual_Height = Measured_Height > 0 ? Measured_Height : Height ?? Fallback_Min_Height;
  const Actual_Width = Is_Icon_Only ? Width ?? Actual_Height : Width;

  const Fluid_Wanted =
    !Is_System_Renderer && !!Configuration?.Gooey?.Enabled;
  if (Fluid_Wanted && Configuration?.Gooey) {
    Last_Fluid_Configuration_Reference.current = Configuration.Gooey;
  }

  useEffect(() => {
    if (Fluid_Wanted && (Active || Is_Hovered) && !Is_Fluid_Active) {
      Set_Is_Fluid_Active(true);
    } else if (Is_Fluid_Active && Active && !Fluid_Wanted) {
      Set_Is_Fluid_Active(false);
    }
  }, [Fluid_Wanted, Active, Is_Hovered, Is_Fluid_Active]);

  const Show_Fluid = !Is_System_Renderer && (Fluid_Wanted || Is_Fluid_Active);
  const Fluid_Configuration_Data: Gooey_Configuration =
    (Fluid_Wanted
      ? Configuration?.Gooey
      : Last_Fluid_Configuration_Reference.current) ?? Default_Fluid;

  Is_Hovered_Reference.current = Active || Is_Hovered;
  const Handle_Fluid_Settled = useCallback(() => {
    if (Is_Hovered_Reference.current) return;
    Set_Is_Fluid_Active(false);
  }, []);

  const Body_Is_Drawn = Is_Fluid_Active && Fluid_Configuration_Data.Draw_Body;
  const Filter_Blur = Is_Icon_Only
    ? Math.min(Fluid_Configuration_Data.Blur, GOOEY_MAX_BLUR_FOR_ICON)
    : Fluid_Configuration_Data.Blur;
  const Combined_Backdrop_Filter = [
    Configuration?.Glass_Backdrop_Filter || "",
    Configuration?.Backdrop_Filter_Url || "",
  ].filter(Boolean).join(" ");
  const Glass_Inner_Shadow = Configuration?.Glass_Inner_Shadow || "";
  const Typography = Configuration?.Typography;
  const Resolved_Font_Size = Format_Font_Size(Typography?.Font_Size);
  const Resolved_Transform = Configuration?.Transform || "none";
  const Resolved_Transition =
    Configuration?.Transition ||
    "width 150ms ease, height 150ms ease, border-radius 150ms ease, box-shadow 200ms ease, transform 200ms cubic-bezier(0.34, 1.56, 0.64, 1)";
  const Icon_Scale = Size === "sm" ? "1.1em" : Size === "lg" ? "1.5em" : "1.35em";

  useLayoutEffect(() => {
    const Element = Button_Reference.current;
    if (!Element || Is_System_Renderer) return;

    const Update_Measurements = () => {
      const Rectangle = Element.getBoundingClientRect();
      if (Rectangle.width <= 0 || Rectangle.height <= 0) return;
      Set_Measured_Width((Previous) =>
        Math.abs(Previous - Rectangle.width) < 0.5 ? Previous : Rectangle.width
      );
      Set_Measured_Height((Previous) =>
        Math.abs(Previous - Rectangle.height) < 0.5 ? Previous : Rectangle.height
      );
    };

    Update_Measurements();
    if (typeof ResizeObserver === "undefined") return;
    const Observer = new ResizeObserver(Update_Measurements);
    Observer.observe(Element);
    return () => Observer.disconnect();
  }, [Label, Icon, Size, Padding.Top, Padding.Right, Padding.Bottom, Padding.Left, Width, Height, Is_System_Renderer]);

  const Handle_Pointer_Enter = () => {
    const Rectangle = Button_Reference.current?.getBoundingClientRect();
    if (Rectangle && Rectangle.width > 0 && Rectangle.height > 0) {
      Set_Measured_Width(Rectangle.width);
      Set_Measured_Height(Rectangle.height);
    }
    Set_Is_Hovered(true);
  };

  if (Is_System_Renderer) {
    // System still uses a real browser-native button, but its layout must be
    // driven by the website's Button props rather than falling back to an
    // arbitrary intrinsic browser size.
    const System_Overrides = UI.Storage?.Element?.Button?.System?.Overrides;
    const System_Min_Height = Fallback_Min_Height;
    const System_Icon_Size = Height ?? System_Min_Height;
    const Has_Explicit_Height =
      Height !== undefined ||
      Style_Properties?.height !== undefined ||
      Style_Properties?.minHeight !== undefined;
    const Has_Explicit_Width =
      Width !== undefined ||
      Style_Properties?.width !== undefined ||
      Style_Properties?.minWidth !== undefined;

    const Native_Style: React.CSSProperties = {
      all: "revert",
      appearance: "auto",
      WebkitAppearance: "auto",
      boxSizing: "border-box",
      colorScheme: Native_Color_Mode.toLowerCase() as "light" | "dark",
      // Size is selected by the website through the Button API. Keep the same
      // size contract as the custom renderer instead of letting the browser's
      // intrinsic content size decide the control height.
      ...(Height !== undefined
        ? { height: `${Height}px` }
        : !Has_Explicit_Height
          ? { minHeight: `${System_Min_Height}px` }
          : {}),
      ...(Width !== undefined
        ? { width: `${Width}px` }
        : Is_Icon_Only && !Has_Explicit_Width
          ? { width: `${System_Icon_Size}px`, minWidth: `${System_Icon_Size}px` }
          : !Has_Explicit_Width
            ? { width: "100%" }
            : {}),
      // The website's explicit props/styles have the final say. System spacing
      // is only a fallback when the caller has not supplied its own layout.
      ...Spacing_To_CSS(System_Overrides?.Padding),
      ...Margin_To_CSS(System_Overrides?.Margin),
      ...Pick_System_Layout_Style(Style_Properties),
    };

    return (
      <div
        ref={Transition_Element_Reference}
        className={Class_Name_String}
        style={{
          display: "inline-block",
          width: Width !== undefined ? `${Width}px` : Is_Icon_Only ? undefined : "100%",
          height: Height !== undefined ? `${Height}px` : undefined,
        }}
      >
        <button
          ref={Button_Reference}
          type={Type}
          disabled={Disabled}
          aria-label={Resolved_Aria_Label}
          aria-pressed={Aria_Pressed}
          onClick={Handle_Click}
          style={Native_Style}
        >
          {Icon}
          {Label}
        </button>
      </div>
    );
  }

  return (
    <div
      ref={Transition_Element_Reference}
      style={{
        position: "relative",
        display: "inline-block",
        width: Width !== undefined
          ? `${Width}px`
          : Is_Icon_Only
            ? `${Actual_Width ?? Actual_Height}px`
            : "100%",
      }}
    >
      {(Show_Fluid || Configuration?.Backdrop_Filter_Url) && (
        <svg className="hidden absolute w-0 h-0" aria-hidden="true">
          <defs>
            {Show_Fluid && (
              <filter
                id={`gooey-filter-${Filter_Identifier}`}
                x="-50%"
                y="-50%"
                width="200%"
                height="200%"
              >
                <feGaussianBlur
                  in="SourceGraphic"
                  stdDeviation={Filter_Blur}
                  result="blur"
                />
                <feColorMatrix
                  in="blur"
                  mode="matrix"
                  values={`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${Fluid_Configuration_Data.Contrast} -9`}
                  result="gooey"
                />
                <feComposite in="SourceGraphic" in2="gooey" operator="atop" />
              </filter>
            )}
            {Configuration?.Backdrop_Filter_Url && (
              <filter id="switcher" primitiveUnits="objectBoundingBox">
                <feGaussianBlur in="SourceGraphic" stdDeviation="0.04" result="blur" />
                <feDisplacementMap
                  in="blur"
                  in2="SourceGraphic"
                  scale="0.35"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
            )}
          </defs>
        </svg>
      )}

      {Show_Fluid && (
        <div
          style={{
            position: "absolute",
            top: -Fluid_Configuration_Data.Canvas_Padding,
            left: -Fluid_Configuration_Data.Canvas_Padding,
            filter: `url(#gooey-filter-${Filter_Identifier})`,
            pointerEvents: "none",
            zIndex: 0,
          }}
        >
          <Fluid
            Is_Hovered={Active || Is_Hovered}
            Is_Pressed={Is_Pressed}
            Width={Is_Icon_Only ? Actual_Width ?? Measured_Width : Measured_Width}
            Height={Actual_Height}
            Color={Resolved_Background_Color}
            Configuration={Fluid_Configuration_Data}
            Corner_Radius={Resolved_Border_Radius}
            On_Settled={Handle_Fluid_Settled}
          />
        </div>
      )}

      <motion.button
        ref={Button_Reference}
        type={Type}
        disabled={Disabled}
        aria-label={Resolved_Aria_Label}
        aria-pressed={Aria_Pressed}
        className={Class_Names(
          "flex items-center justify-center shrink-0 relative select-none cursor-pointer overflow-hidden",
          Class_Name_String
        )}
        style={{
          width: Actual_Width ? `${Actual_Width}px` : "100%",
          height: Height ? `${Height}px` : "auto",
          minHeight: `${Fallback_Min_Height}px`,
          borderRadius: `${Resolved_Border_Radius}px`,
          backgroundColor: Body_Is_Drawn ? "transparent" : Resolved_Background_Color,
          border: Resolved_Has_Border ? `2px solid ${Resolved_Border_Color}` : "none",
          boxShadow: Resolved_Shadow,
          paddingTop: `${Padding.Top}px`,
          paddingRight: `${Padding.Right}px`,
          paddingBottom: `${Padding.Bottom}px`,
          paddingLeft: `${Padding.Left}px`,
          marginTop: `${Margin.Top}px`,
          marginRight: `${Margin.Right}px`,
          marginBottom: `${Margin.Bottom}px`,
          marginLeft: `${Margin.Left}px`,
          transform: Resolved_Transform,
          filter:
            Fluid_Configuration_Data.Enabled && !Show_Fluid
              ? `url(#gooey-filter-${Filter_Identifier})`
              : "none",
          transition: Resolved_Transition,
          ...Style_Properties,
        }}
        onMouseEnter={Handle_Pointer_Enter}
        onMouseLeave={() => {
          Set_Is_Hovered(false);
          Set_Is_Pressed(false);
        }}
        onMouseDown={() => Set_Is_Pressed(true)}
        onMouseUp={() => Set_Is_Pressed(false)}
        onTouchStart={() => {
          Set_Is_Hovered(true);
          Set_Is_Pressed(true);
        }}
        onTouchEnd={() => {
          Set_Is_Hovered(false);
          Set_Is_Pressed(false);
        }}
        onClick={Handle_Click}
      >
        {Combined_Backdrop_Filter && (
          <span
            aria-hidden="true"
            data-layer="before"
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 0,
              borderRadius: "inherit",
              backgroundColor: "transparent",
              backdropFilter: Combined_Backdrop_Filter,
              WebkitBackdropFilter: Configuration?.Glass_Backdrop_Filter || undefined,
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
              zIndex: 1,
              borderRadius: "inherit",
              boxShadow: Glass_Inner_Shadow,
              pointerEvents: "none",
            }}
          />
        )}

        <span
          style={{
            position: "relative",
            zIndex: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            color: Resolved_Text_Color,
            fontWeight: Typography?.Font_Weight ?? 700,
            fontSize: Resolved_Font_Size,
            lineHeight: Typography?.Line_Height ?? 1.2,
            letterSpacing: Typography?.Letter_Spacing ?? "0.05em",
            textTransform: Typography?.Text_Transform ?? "uppercase",
            textAlign: "center",
            transform: Is_Pressed ? "scale(0.94)" : "scale(1)",
            transition: "transform 0.15s ease",
            pointerEvents: "none",
          }}
        >
          {Icon && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: Icon_Scale,
                width: "1.2em",
                height: "1.2em",
                flexShrink: 0,
              }}
            >
              {Icon}
            </span>
          )}
          {Label && <span>{Label}</span>}
        </span>
      </motion.button>
    </div>
  ); 
};

export default Button;