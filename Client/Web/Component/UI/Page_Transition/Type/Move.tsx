import { useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Use_UI } from "@Web/Context/UI";
import type { Transition_Overlay_Properties } from "../Types";
import { Get_Contrast_Color } from "./Expand_From_Element";

/* ---------------------------------------------------------- */
/* Configuratie                                               */
/* ---------------------------------------------------------- */

export type Move_Direction =
  | "Move_To_Left_From_Right"
  | "Move_To_Right_From_Left"
  | "Move_To_Top_From_Bottom"
  | "Move_To_Bottom_From_Top";

export interface Move_Configuration {
  Duration: number;
  Easing: string;
  Direction: Move_Direction;
  BG_Color: string;
  Text_Color: string; // leeg = automatisch contrast
}

const Default_Easing = "cubic-bezier(0.65, 0, 0.35, 1)";

export const Default_Move_Configuration = {
  Light: {
    Duration: 800,
    Easing: Default_Easing,
    Direction: "Move_To_Left_From_Right",
    BG_Color: "#ffffff",
    Text_Color: "",
  },
  Dark: {
    Duration: 800,
    Easing: Default_Easing,
    Direction: "Move_To_Left_From_Right",
    BG_Color: "#09090b",
    Text_Color: "",
  },
} satisfies Record<"Light" | "Dark", Move_Configuration>;

/* ---------------------------------------------------------- */
/* Helpers                                                    */
/* ---------------------------------------------------------- */

export const Resolve_Move_Text_Color = (
  Configuration: Move_Configuration = Default_Move_Configuration.Light
) => Configuration.Text_Color || Get_Contrast_Color(Configuration.BG_Color);

export const Is_Move_Cover_Dark = (
  Configuration: Move_Configuration = Default_Move_Configuration.Light
) =>
  Get_Contrast_Color(Resolve_Move_Text_Color(Configuration)) === "#000000";

const Get_Entry_Transform = (Direction: Move_Direction) => {
  switch (Direction) {
    case "Move_To_Left_From_Right":
      return "translate3d(100%, 0, 0)";
    case "Move_To_Right_From_Left":
      return "translate3d(-100%, 0, 0)";
    case "Move_To_Top_From_Bottom":
      return "translate3d(0, 100%, 0)";
    case "Move_To_Bottom_From_Top":
      return "translate3d(0, -100%, 0)";
  }
};

/* ---------------------------------------------------------- */
/* Overlay                                                    */
/* ---------------------------------------------------------- */

export const Move_Overlay = ({
  Label,
  Mode,
  Configuration = Default_Move_Configuration.Light,
  On_Open_Done,
  On_Close_Done,
}: Transition_Overlay_Properties<Move_Configuration>) => {
  const { Page_Transition_Enabled } = Use_UI();
  const Panel_Ref = useRef<HTMLDivElement>(null);
  const Label_Ref = useRef<HTMLSpanElement>(null);
  const Latest = useRef({ On_Open_Done, On_Close_Done });
  Latest.current = { On_Open_Done, On_Close_Done };

  useEffect(() => {
    if (Page_Transition_Enabled) return;
    if (Mode === "open") Latest.current.On_Open_Done();
    else if (Mode === "close") Latest.current.On_Close_Done();
  }, [Page_Transition_Enabled, Mode]);

  useLayoutEffect(() => {
    const Panel = Panel_Ref.current;
    const Text = Label_Ref.current;
    if (!Panel || !Text) return;

    const Entry_Transform = Get_Entry_Transform(Configuration.Direction);
    const Start = {
      transform: Entry_Transform,
      backgroundColor: Configuration.BG_Color,
    };
    const End = {
      transform: "translate3d(0, 0, 0)",
      backgroundColor: Configuration.BG_Color,
    };

    Object.assign(Panel.style, Mode === "open" ? Start : End);
    Text.style.color = Resolve_Move_Text_Color(Configuration);
    Text.style.opacity = Mode === "open" ? "1" : "0";

    if (Mode === "hold") return;

    const Options: KeyframeAnimationOptions = {
      duration: Configuration.Duration,
      easing: Configuration.Easing,
      fill: "forwards",
      direction: Mode === "close" ? "reverse" : "normal",
    };

    const Panel_Animation = Panel.animate([Start, End], Options);
    const Text_Animation = Text.animate(
      [
        { offset: 0, opacity: 1 },
        { offset: 0.2, opacity: 1 },
        { offset: 1, opacity: 0 },
      ],
      Options
    );

    Panel_Animation.onfinish = () => {
      if (Mode === "open") Latest.current.On_Open_Done();
      else Latest.current.On_Close_Done();
    };

    return () => {
      Panel_Animation.onfinish = null;
      Panel_Animation.cancel();
      Text_Animation.cancel();
    };
  }, [Mode, Configuration, Page_Transition_Enabled]);

  if (!Page_Transition_Enabled) return null;

  return createPortal(
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        overflow: "hidden",
        pointerEvents: "auto",
      }}
    >
      <div
        ref={Panel_Ref}
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "inherit",
          willChange: "transform",
          backgroundColor: Configuration.BG_Color,
        }}
      >
        <span
          ref={Label_Ref}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 14,
            fontWeight: 700,
            textTransform: "uppercase",
            whiteSpace: "nowrap",
          }}
        >
          {Label}
        </span>
      </div>
    </div>,
    document.body
  );
};

