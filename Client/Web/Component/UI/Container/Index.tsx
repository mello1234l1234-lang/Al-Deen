import React, { forwardRef, useMemo } from "react";
import { Class_Names } from "@/Library/Utility";
import { Use_UI } from "@Web/Context/UI";
import {
  Cover_Surface_Provider,
  type Cover_Surface,
} from "../Page_Transition/Cover_Surface";
import type { Theme_Mode } from "../Button/Types";
import type { Container_Title_Align } from "./Types";
import { Default_Container_Configuration } from "./Preset/Default";
import { Use_Container_Theme } from "./Use_Container_Theme";

export interface Container_Properties {
  children?: React.ReactNode;

  /** Optional title. In System Design it is rendered as unstyled HTML text. */
  Title?: string;

  /**
   * Force the Light/Dark surface for Default and Custom designs.
   * Ignored by the transparent System renderer.
   */
  Theme?: Theme_Mode;

  /** Background override for Default and Custom designs. Ignored in System. */
  Color?: string;

  Class_Name_String?: string;
  Style_Properties?: React.CSSProperties;
  "aria-label"?: string;
  role?: string;
}

const Title_Align_Class: Record<Container_Title_Align, string> = {
  Left: "justify-start text-left",
  Center: "justify-center text-center",
  Right: "justify-end text-right",
};

const INSIDE_TITLE_VERTICAL_PADDING = 18;

/**
 * Container renderer for the Web application.
 *
 * System:
 * - Uses a plain HTML div with no Container design (no background, border,
 *   radius, shadow, glass effect, or styled title).
 * - Only the Container System layout overrides (Padding and Margin) are read
 *   from the central UI configuration.
 * - The current surface is propagated to descendants without creating a new
 *   contrasting surface of its own.
 *
 * Default / Custom:
 * - Uses the project's configured Container design and preserves the existing
 *   opposite-surface, title, glass, nested Container, and Page Transition logic.
 */
export const Container = forwardRef<HTMLDivElement, Container_Properties>(
  (
    {
      children,
      Title,
      Theme,
      Color,
      Class_Name_String,
      Style_Properties,
      "aria-label": Aria_Label,
      role,
    },
    Reference
  ) => {
    // Keep the component usable outside UI_Provider, matching the old fallback.
    let UI_Context: ReturnType<typeof Use_UI> | null = null;
    try {
      UI_Context = Use_UI();
    } catch {
      UI_Context = null;
    }

    const Is_System_Renderer =
      UI_Context?.Resolved_Renderer === "Browser_Native";

    // Use the central resolved configuration so Default, Custom Designs and
    // Custom Themes all reach the same renderer through the UI Context.
    const Container_Customization =
      UI_Context?.Resolved_Container_Customization ??
      Default_Container_Configuration;

    // Default/Custom Containers retain the existing opposite-surface behavior.
    const Active_Theme_Key: Theme_Mode = Use_Container_Theme(Theme);
    const Opposite_Theme_Key: Theme_Mode =
      Active_Theme_Key === "Dark" ? "Light" : "Dark";

    // System is transparent, so its surface is the surface behind it. The
    // helper returns the opposite theme needed by a styled Container; invert
    // that answer to propagate the actual underlying surface to descendants.
    // Do not pass the explicit Theme prop here: it has no visual meaning in
    // System Design because System does not paint a Light/Dark surface.
    const Underlying_Surface_Theme = Use_Container_Theme();
    const System_Surface_Is_Dark = Underlying_Surface_Theme === "Light";

    const Configuration =
      Container_Customization?.[Active_Theme_Key] ??
      Default_Container_Configuration[Active_Theme_Key];

    const Padding = Configuration.Padding;
    const Margin = Configuration.Margin;

    const Is_Dark = Is_System_Renderer
      ? System_Surface_Is_Dark
      : Active_Theme_Key === "Dark";

    const Surface = useMemo<Cover_Surface>(
      () => ({ Is_Dark, Is_Container: true }),
      [Is_Dark]
    );

    // System renderer: deliberately do not apply the visual configuration.
    // Style_Properties and Class_Name_String remain supported as explicit
    // caller-level layout hooks for backwards compatibility.
    if (Is_System_Renderer) {
      return (
        <Cover_Surface_Provider value={Surface}>
          <div className="w-full">
            <div
              ref={Reference}
              role={role}
              aria-label={Aria_Label}
              className={Class_Name_String}
              style={{
                paddingTop: `${Padding.Top}px`,
                paddingRight: `${Padding.Right}px`,
                paddingBottom: `${Padding.Bottom}px`,
                paddingLeft: `${Padding.Left}px`,
                marginTop: `${Margin.Top}px`,
                marginRight: `${Margin.Right}px`,
                marginBottom: `${Margin.Bottom}px`,
                marginLeft: `${Margin.Left}px`,
                ...Style_Properties,
              }}
            >
              {Title ? <div>{Title}</div> : null}
              {children}
            </div>
          </div>
        </Cover_Surface_Provider>
      );
    }

    // Default / Custom renderer: retain the existing design configuration.
    const Resolved_Background_Color = Color || Configuration.BG_Color;
    const Resolved_Border_Radius = Configuration.Border_Radius;
    const Resolved_Has_Border = Configuration.Has_Border;
    const Resolved_Border_Color = Configuration.Border_Color || "transparent";

    const Title_In_Container = Configuration.Title_In_Container ?? false;
    const Title_Position = Configuration.Title_Position ?? "Inside";
    const Title_Align = Configuration.Title_Align ?? "Center";

    const Has_Inside_Title = Boolean(Title) && Title_Position === "Inside";
    const Glass_Backdrop_Filter = Configuration.Glass_Backdrop_Filter || "";
    const Glass_Inner_Shadow = Configuration.Glass_Inner_Shadow || "";

    const Title_Element = Title ? (
      <div
        className={Class_Names(
          "flex w-full items-center",
          Title_Align_Class[Title_Align],
          Title_Position === "Outside" && "mb-3"
        )}
        style={{
          display: "flex",
          alignItems: "center",
          width: "100%",
          paddingTop: Has_Inside_Title ? INSIDE_TITLE_VERTICAL_PADDING : 0,
          paddingBottom: Has_Inside_Title ? INSIDE_TITLE_VERTICAL_PADDING : 0,
          justifyContent:
            Title_Align === "Left"
              ? "flex-start"
              : Title_Align === "Right"
                ? "flex-end"
                : "center",
        }}
      >
        {Title_In_Container ? (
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
              paddingTop: 6,
              paddingBottom: 6,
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
            <span className="block text-xs font-semibold leading-none text-foreground whitespace-nowrap">
              {Title}
            </span>
          </Container>
        ) : (
          <span
            className={Class_Names(
              "block w-full text-sm font-semibold leading-none text-foreground",
              Title_Align_Class[Title_Align]
            )}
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
        )}
      </div>
    ) : null;

    return (
      <Cover_Surface_Provider value={Surface}>
        <div className="w-full">
          {Title_Position === "Outside" && Title_Element}

          <div
            ref={Reference}
            role={role}
            aria-label={Aria_Label}
            className={Class_Names("relative text-foreground", Class_Name_String)}
            style={{
              boxSizing: "border-box",
              // Glass layers need their own stacking context.
              isolation: "isolate",
              borderRadius: `${Resolved_Border_Radius}px`,
              backgroundColor: Resolved_Background_Color,
              border: Resolved_Has_Border
                ? `1px solid ${Resolved_Border_Color}`
                : "none",
              boxShadow:
                Configuration.Shadow && Configuration.Shadow !== "none"
                  ? Configuration.Shadow
                  : "none",
              paddingTop: Has_Inside_Title ? 0 : `${Padding.Top}px`,
              paddingRight: `${Padding.Right}px`,
              paddingBottom: `${Padding.Bottom}px`,
              paddingLeft: `${Padding.Left}px`,
              marginTop: `${Margin.Top}px`,
              marginRight: `${Margin.Right}px`,
              marginBottom: `${Margin.Bottom}px`,
              marginLeft: `${Margin.Left}px`,
              transition:
                "background-color 150ms ease, border-color 150ms ease, box-shadow 0.2s ease",
              ...Style_Properties,
            }}
          >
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

            {Title_Position === "Inside" && Title_Element}
            {children}
          </div>
        </div>
      </Cover_Surface_Provider>
    );
  }
);

Container.displayName = "Container";

export default Container;
