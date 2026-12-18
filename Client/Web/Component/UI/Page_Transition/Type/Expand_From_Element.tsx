import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { Use_UI } from "@Web/Context/UI";
import type {
  Cover_Layer_Properties,
  Page_Transition_Origin,
  Transition_Overlay_Properties,
} from "../Types";

/* ---------------------------------------------------------- */
/* Configuratie                                               */
/* ---------------------------------------------------------- */

export interface Expand_From_Element_Configuration {
  // Timing
  Duration: number; // ms
  Easing: string; // CSS easing

  // Eindgebied (fullscreen), de ruimte rond de laag
  Padding_Top: number; // onder de header
  Padding_Bottom: number;
  Padding_Horizontal: number;

  // Laag
  BG_Color: string; // #rrggbb
  Opacity: number; // 0.1 - 1
  Text_Color: string; // "" = automatisch contrast met BG_Color
  Border_Radius: number;

  // Rand
  Has_Border: boolean;
  Border_Width: number;
  Border_Color: string;

  // Effecten
  Shadow: string; // CSS box-shadow, "" = geen
  Blur: number; // px backdrop-blur, 0 = uit
}

const Default_Easing = "cubic-bezier(0.65, 0, 0.35, 1)";

const Default_Light: Expand_From_Element_Configuration = {
  Duration: 1500,
  Easing: Default_Easing,
  Padding_Top: 8,
  Padding_Bottom: 16,
  Padding_Horizontal: 16,
  BG_Color: "#000000",
  Opacity: 1,
  Text_Color: "",
  Border_Radius: 26,
  Has_Border: false,
  Border_Width: 2,
  Border_Color: "#ffffff",
  Shadow: "",
  Blur: 0,
};
const Default_Dark: Expand_From_Element_Configuration = {
  Duration: 1500,
  Easing: Default_Easing,
  Padding_Top: 8,
  Padding_Bottom: 16,
  Padding_Horizontal: 16,
  BG_Color: "#ffffff",
  Opacity: 1,
  Text_Color: "",
  Border_Radius: 26,
  Has_Border: false,
  Border_Width: 2,
  Border_Color: "#000000",
  Shadow: "",
  Blur: 0,
};

export const Default_Expand_From_Element_Configuration = {
  Light: Default_Light,
  Dark: Default_Dark,
};

/* ---------------------------------------------------------- */
/* Helpers                                                    */
/* ---------------------------------------------------------- */

const Parse_Hex = (Color: string): [number, number, number] | null => {
  const Hex = Color.replace("#", "");
  const Full =
    Hex.length === 3
      ? Hex.split("").map((Char) => Char + Char).join("")
      : Hex;

  if (!/^[0-9a-fA-F]{6}$/.test(Full)) return null;

  return [
    parseInt(Full.slice(0, 2), 16),
    parseInt(Full.slice(2, 4), 16),
    parseInt(Full.slice(4, 6), 16),
  ];
};

export const Get_Contrast_Color = (Color: string) => {
  const Rgb = Parse_Hex(Color);

  if (!Rgb) return "#FFFFFF";

  const [R, G, B] = Rgb;

  return (0.299 * R + 0.587 * G + 0.114 * B) / 255 > 0.5
    ? "#000000"
    : "#FFFFFF";
};

const With_Alpha = (Color: string, Alpha: number) => {
  const Rgb = Parse_Hex(Color);

  if (!Rgb || Alpha >= 1) return Color;

  return `rgba(${Rgb[0]}, ${Rgb[1]}, ${Rgb[2]}, ${Math.max(0, Alpha)})`;
};

export const Resolve_Text_Color = (
  Configuration: Expand_From_Element_Configuration
) => Configuration.Text_Color || Get_Contrast_Color(Configuration.BG_Color);

// Is de laag "donker"? Dan krijgt de pagina erboven het donkere thema.
export const Is_Cover_Dark = (
  Configuration: Expand_From_Element_Configuration
) => Get_Contrast_Color(Resolve_Text_Color(Configuration)) === "#000000";

// Echte hoogte van de header (zelfde waarde als de spacer in Layout).
// Vereist data-app-header op het <header>-element.
const Get_Header_Height = () => {
  if (typeof document === "undefined") return 72;

  const Header = document.querySelector("[data-app-header]");

  return Header ? Math.round(Header.getBoundingClientRect().height) : 72;
};

export const Get_End_Rect = (
  Configuration: Expand_From_Element_Configuration
) => {
  const Top = Get_Header_Height() + Configuration.Padding_Top;

  return {
    X: Configuration.Padding_Horizontal,
    Y: Top,
    Width: Math.max(
      0,
      window.innerWidth - Configuration.Padding_Horizontal * 2
    ),
    Height: Math.max(
      0,
      window.innerHeight - Top - Configuration.Padding_Bottom
    ),
  };
};

// Cover die uit een knop groeit: 1x "Spacing Around Layer" binnen de eerste
// cover, en aan de kant van de sidebar 1x spacing vanaf het inhoudsvlak.
// Target_Position is het vlak naast de sidebar zonder spacing; een zijde die
// tot de vensterrand loopt volgt de eerste cover. Zo werkt alles direct bij.
export const Get_Target_Rect = (
  Configuration: Expand_From_Element_Configuration,
  Target_Position: Page_Transition_Origin
) => {
  const Outer = Get_End_Rect(Configuration);
  const Space = Configuration.Padding_Horizontal;
  const Target_Right = Target_Position.X + Target_Position.Width;

  const Left =
    Target_Position.X > 0 ? Target_Position.X + Space * 2 : Outer.X + Space;
  const Right =
    Target_Right < window.innerWidth - 1
      ? Target_Right - Space * 2
      : Outer.X + Outer.Width - Space;
  const Top = Outer.Y + Configuration.Padding_Top;
  const Bottom = Outer.Y + Outer.Height - Configuration.Padding_Bottom;

  return {
    X: Left,
    Y: Top,
    Width: Math.max(0, Right - Left),
    Height: Math.max(0, Bottom - Top),
  };
};

const Get_End_Style = (
  Configuration: Expand_From_Element_Configuration,
  Target_Position?: Page_Transition_Origin | null
) => {
  const Rect = Target_Position
    ? Get_Target_Rect(Configuration, Target_Position)
    : Get_End_Rect(Configuration);

  const Radius =
    Target_Position?.Border_Radius !== undefined &&
    Target_Position.Border_Radius > 0
      ? Target_Position.Border_Radius
      : Configuration.Border_Radius;

  return {
    left: `${Rect.X}px`,
    top: `${Rect.Y}px`,
    width: `${Rect.Width}px`,
    height: `${Rect.Height}px`,
    borderRadius: `${Radius}px`,
    backgroundColor: With_Alpha(
      Configuration.BG_Color,
      Configuration.Opacity
    ),
    borderWidth: `${Configuration.Has_Border ? Configuration.Border_Width : 0}px`,
    borderColor: Configuration.Has_Border
      ? Configuration.Border_Color
      : "transparent",
    boxShadow: Configuration.Shadow || "none",
    backdropFilter:
      Configuration.Blur > 0 ? `blur(${Configuration.Blur}px)` : "none",
  };
};

// Viewport-rect -> clip-path die alles buiten de rect afknipt.
const To_Clip_Path = (Rect?: Page_Transition_Origin | null) => {
  if (!Rect || typeof window === "undefined") return undefined;

  const Right = Math.max(0, window.innerWidth - Rect.X - Rect.Width);
  const Bottom = Math.max(0, window.innerHeight - Rect.Y - Rect.Height);

  return `inset(${Math.max(0, Rect.Y)}px ${Right}px ${Bottom}px ${Math.max(
    0,
    Rect.X
  )}px)`;
};

/* ---------------------------------------------------------- */
/* Actuele instellingen                                       */
/* ---------------------------------------------------------- */

// De blijvende laag krijgt altijd de actuele instellingen. Ze geeft die hier
// door, zodat de overlay haar spacing direct kan bijwerken.
let Live_Configuration: Expand_From_Element_Configuration | null = null;
const Live_Listeners = new Set<() => void>();

const Set_Live_Configuration = (
  Next: Expand_From_Element_Configuration | null
) => {
  Live_Configuration = Next;
  Live_Listeners.forEach((Listener) => Listener());
};

const Subscribe_Live = (Listener: () => void) => {
  Live_Listeners.add(Listener);
  return () => {
    Live_Listeners.delete(Listener);
  };
};

const Get_Live = () => Live_Configuration;

/* ---------------------------------------------------------- */
/* Overlay: de animatie tijdens het overgaan                  */
/* ---------------------------------------------------------- */

export const Expand_Overlay = ({
  Origin,
  Target_Position,
  Clip_Rect,
  Settled = false,
  Label,
  Icon,
  Start_Color,
  Start_Text_Color,
  Start_Extra,
  Mode,
  Configuration,
  On_Open_Done,
  On_Close_Done,
}: Transition_Overlay_Properties<Expand_From_Element_Configuration>) => {
  const { Page_Transition_Enabled } = Use_UI();
  const Box_Ref = useRef<HTMLDivElement>(null);
  const Label_Ref = useRef<HTMLSpanElement>(null);

  // Spacing van nu, niet die van het moment van klikken.
  const Spacing =
    useSyncExternalStore(Subscribe_Live, Get_Live, Get_Live) ?? Configuration;
  const { Padding_Top, Padding_Bottom, Padding_Horizontal } = Spacing;

  // Callbacks via ref, zodat de effect niet opnieuw start als ze wisselen.
  const Latest = useRef({ On_Open_Done, On_Close_Done });
  Latest.current = { On_Open_Done, On_Close_Done };

  // Transitie uit: niets tekenen, maar de provider wel laten afronden.
  useEffect(() => {
    if (Page_Transition_Enabled) return;
    if (Mode === "open") Latest.current.On_Open_Done();
    else if (Mode === "close") Latest.current.On_Close_Done();
  }, [Page_Transition_Enabled, Mode]);

  useLayoutEffect(() => {
    const Box = Box_Ref.current;
    const Text = Label_Ref.current;
    if (!Box || !Text) return;

    // Begin-radius: die van de knop, begrensd op de helft van de kleinste zijde.
    const Start_Radius = Math.min(
      Origin.Border_Radius,
      Origin.Width / 2,
      Origin.Height / 2
    );

    // Begin: precies het uiterlijk van de knop.
    const Start = {
      left: `${Origin.X}px`,
      top: `${Origin.Y}px`,
      width: `${Origin.Width}px`,
      height: `${Origin.Height}px`,
      borderRadius: `${Start_Radius}px`,
      backgroundColor: Start_Color,
      borderWidth: `${Start_Extra.Border_Width}px`,
      borderColor: Start_Extra.Border_Color,
      boxShadow: Start_Extra.Box_Shadow || "none",
      backdropFilter: Start_Extra.Backdrop_Filter || "none",
    };

    // Eind: Target_Position indien opgegeven, anders de ingestelde laag.
    const End = Get_End_Style(
      {
        ...Configuration,
        Padding_Top,
        Padding_Bottom,
        Padding_Horizontal,
      },
      Target_Position
    );

    const Label_Start = Start_Text_Color;
    const Label_End = Resolve_Text_Color(Configuration);

    // Beginstand direct zetten (nog voor de eerste paint).
    Object.assign(Box.style, Mode === "open" ? Start : End);
    Text.style.color = Mode === "open" ? Label_Start : Label_End;
    Text.style.opacity = Mode === "open" ? "1" : "0";

    if (Mode === "hold") return;

    const Options: KeyframeAnimationOptions = {
      duration: Configuration.Duration,
      easing: Configuration.Easing,
      fill: "forwards",
      // Terug = dezelfde animatie omgekeerd.
      direction: Mode === "close" ? "reverse" : "normal",
    };

    const Box_Animation = Box.animate([Start, End], Options);

    const Text_Animation = Text.animate(
      [
        { offset: 0, opacity: 1, color: Label_Start },
        { offset: 0.2, opacity: 1 },
        { offset: 1, opacity: 0, color: Label_End },
      ],
      Options
    );

    Box_Animation.onfinish = () => {
      if (Mode === "open") Latest.current.On_Open_Done();
      else Latest.current.On_Close_Done();
    };

    return () => {
      Box_Animation.onfinish = null;
      Box_Animation.cancel();
      Text_Animation.cancel();
    };
  }, [
    Mode,
    Origin,
    Target_Position,
    Start_Color,
    Start_Text_Color,
    Start_Extra,
    Configuration,
    Padding_Top,
    Padding_Bottom,
    Padding_Horizontal,
    Page_Transition_Enabled,
  ]);

  if (!Page_Transition_Enabled) return null;

  return createPortal(
    <div
      style={{
        position: "fixed",
        inset: 0,
        // Na het laden zakt de overlay onder de paginacontent (zelfde laag als
        // de cover), zodat de settings zichtbaar zijn en klikbaar blijven.
        zIndex: Settled ? 0 : 1000,
        pointerEvents: "none",
        // Alles buiten de settings-container wordt afgeknipt.
        clipPath: To_Clip_Path(Clip_Rect),
      }}
    >
      <div
        ref={Box_Ref}
        style={{
          position: "absolute",
          boxSizing: "border-box",
          borderStyle: "solid",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          // Blokkeert klikken tijdens de transitie, niet meer zodra settled.
          pointerEvents: Settled ? "none" : "auto",
          willChange: "left, top, width, height",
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
          {Icon}
          {Label && <span>{Label}</span>}
        </span>
      </div>
    </div>,
    document.body
  );
};

/* ---------------------------------------------------------- */
/* Cover_Layer: de blijvende laag onder de pagina             */
/* ---------------------------------------------------------- */

export const Expand_Cover_Layer = ({
  Configuration,
}: Cover_Layer_Properties<Expand_From_Element_Configuration>) => {
  // Herberekenen bij resize (het eindgebied hangt van het venster af).
  const [, Set_Tick] = useState(0);

  useEffect(() => {
    const On_Resize = () => Set_Tick((Tick) => Tick + 1);
    window.addEventListener("resize", On_Resize);
    return () => window.removeEventListener("resize", On_Resize);
  }, []);

  useEffect(() => {
    Set_Live_Configuration(Configuration);
    return () => Set_Live_Configuration(null);
  }, [Configuration]);

  const Style = Get_End_Style(Configuration);

  return (
    <div
      aria-hidden
      style={{
        position: "fixed",
        boxSizing: "border-box",
        borderStyle: "solid",
        pointerEvents: "none",
        zIndex: 0,
        WebkitBackdropFilter: Style.backdropFilter,
        ...Style,
      }}
    />
  );
};