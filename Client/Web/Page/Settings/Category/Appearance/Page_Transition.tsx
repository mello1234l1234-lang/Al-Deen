import { useState } from "react";
import { Play } from "lucide-react";
import { Button, Button as Custom_Button } from "@Web/Component/UI/Button/Index";
import { Accordion_Item } from "@Web/Component/UI/Accordion/Index";
import {
  Page_Transition_Types,
  Page_Transition_Type_List,
  Use_Transition_Preview,
  type Page_Transition_Type,
} from "@Web/Component/UI/Page_Transition/Index";
import {
  Resolve_Text_Color,
  type Expand_From_Element_Configuration,
} from "@Web/Component/UI/Page_Transition/Type/Expand_From_Element";
import type {
  Move_Configuration,
  Move_Direction,
} from "@Web/Component/UI/Page_Transition/Type/Move";
import type {
  Page_Transition_Type_Configuration_Map,
} from "@Web/Component/UI/Page_Transition/Types";
import type { Theme_Mode } from "@Web/Component/UI/Button/Types";
import { Use_UI } from "@Web/Context/UI";

/* ---------------------------------------------------------- */
/* Kleine veldcomponenten                                     */
/* ---------------------------------------------------------- */

const Input_Class =
  "w-full p-1.5 border border-border rounded bg-transparent text-xs";

function Check_Row({
  Label,
  Value,
  On_Change,
}: {
  Label: string;
  Value: boolean;
  On_Change: (Value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <label className="text-sm font-medium">{Label}</label>
      <input
        type="checkbox"
        checked={Value}
        onChange={(E) => On_Change(E.target.checked)}
        className="h-4 w-4 rounded accent-foreground cursor-pointer"
      />
    </div>
  );
}

function Color_Row({
  Label,
  Value,
  On_Change,
}: {
  Label: string;
  Value: string;
  On_Change: (Value: string) => void;
}) {
  const Safe = /^#[0-9a-fA-F]{6}$/.test(Value) ? Value : "#000000";

  return (
    <div className="flex items-center justify-between">
      <label className="text-sm font-medium">{Label}</label>
      <input
        type="color"
        value={Safe}
        onChange={(E) => On_Change(E.target.value)}
        className="w-6 h-6 rounded cursor-pointer border-none bg-transparent"
      />
    </div>
  );
}

function Slider_Row({
  Label,
  Value,
  Min,
  Max,
  Step = 1,
  Unit = "",
  On_Change,
}: {
  Label: string;
  Value: number;
  Min: number;
  Max: number;
  Step?: number;
  Unit?: string;
  On_Change: (Value: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm font-medium">
        <span>{Label}</span>
        <span>
          {Value}
          {Unit}
        </span>
      </div>
      <input
        type="range"
        min={Min}
        max={Max}
        step={Step}
        value={Value}
        onChange={(E) => On_Change(Number(E.target.value))}
        className="w-full accent-foreground"
      />
    </div>
  );
}

function Text_Row({
  Label,
  Value,
  Placeholder,
  On_Change,
}: {
  Label: string;
  Value: string;
  Placeholder?: string;
  On_Change: (Value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium">{Label}</label>
      <input
        type="text"
        value={Value}
        placeholder={Placeholder}
        onChange={(E) => On_Change(E.target.value)}
        className={Input_Class}
      />
    </div>
  );
}

const Easing_Presets = [
  { label: "Ease in-out (cubic)", value: "cubic-bezier(0.65, 0, 0.35, 1)" },
  { label: "Standard", value: "cubic-bezier(0.4, 0, 0.2, 1)" },
  { label: "Ease out (expo)", value: "cubic-bezier(0.16, 1, 0.3, 1)" },
  { label: "Ease in-out", value: "ease-in-out" },
  { label: "Linear", value: "linear" },
];

/* ---------------------------------------------------------- */
/* Expand_From_Element: eigen configuratie per kleurthema     */
/* ---------------------------------------------------------- */

type Full_Expand_Configuration =
  Page_Transition_Type_Configuration_Map["Expand_From_Element"] &
    Expand_From_Element_Configuration;

function Expand_From_Element_Fields({ Theme }: { Theme: Theme_Mode }) {
  const {
    Page_Transition_Customization,
    Update_Page_Transition_Property,
  } = Use_UI();

  const [Open, Set_Open] = useState<string | null>("Timing");
  const Config: Full_Expand_Configuration =
    Page_Transition_Customization[Theme].Expand_From_Element;

  const Set = <K extends keyof Full_Expand_Configuration>(
    Key: K,
    Value: Full_Expand_Configuration[K]
  ) => {
    Update_Page_Transition_Property(
      Theme,
      "Expand_From_Element",
      Key,
      Value as Page_Transition_Type_Configuration_Map["Expand_From_Element"][K]
    );
  };

  const Toggle = (Key: string) => () =>
    Set_Open((Previous) => (Previous === Key ? null : Key));

  const Is_Known_Easing = Easing_Presets.some((P) => P.value === Config.Easing);
  const Auto_Text = Config.Text_Color === "";

  return (
    <div className="space-y-2">
      <Accordion_Item
        Title="Timing"
        IsOpen={Open === "Timing"}
        On_Toggle={Toggle("Timing")}
      >
        <div className="space-y-3">
          <Slider_Row
            Label="Duration"
            Value={Config.Duration}
            Min={100}
            Max={5000}
            Step={50}
            Unit="ms"
            On_Change={(V) => Set("Duration", V)}
          />
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Easing</label>
            <select
              value={Config.Easing}
              onChange={(E) => Set("Easing", E.target.value)}
              className="p-1 border border-border rounded bg-transparent text-xs cursor-pointer"
            >
              {Easing_Presets.map((P) => (
                <option key={P.value} value={P.value} className="bg-background">
                  {P.label}
                </option>
              ))}
              {!Is_Known_Easing && (
                <option value={Config.Easing} className="bg-background">
                  Custom
                </option>
              )}
            </select>
          </div>
        </div>
      </Accordion_Item>

      <Accordion_Item
        Title="Layer"
        IsOpen={Open === "Layer"}
        On_Toggle={Toggle("Layer")}
      >
        <div className="space-y-3">
          <Color_Row
            Label="BG Color"
            Value={Config.BG_Color}
            On_Change={(V) => Set("BG_Color", V)}
          />
          <Slider_Row
            Label="Transparency (Opacity)"
            Value={Config.Opacity}
            Min={0.1}
            Max={1}
            Step={0.05}
            On_Change={(V) => Set("Opacity", V)}
          />
          <Slider_Row
            Label="Border Radius"
            Value={Config.Border_Radius}
            Min={0}
            Max={80}
            Unit="px"
            On_Change={(V) => Set("Border_Radius", V)}
          />
        </div>
      </Accordion_Item>

      <Accordion_Item
        Title="Text"
        IsOpen={Open === "Text"}
        On_Toggle={Toggle("Text")}
      >
        <div className="space-y-3">
          <Check_Row
            Label="Automatic Color"
            Value={Auto_Text}
            On_Change={(On) =>
              Set("Text_Color", On ? "" : Resolve_Text_Color(Config))
            }
          />
          {!Auto_Text && (
            <Color_Row
              Label="Text Color"
              Value={Config.Text_Color}
              On_Change={(V) => Set("Text_Color", V)}
            />
          )}
        </div>
      </Accordion_Item>

      <Accordion_Item
        Title="Border"
        IsOpen={Open === "Border"}
        On_Toggle={Toggle("Border")}
      >
        <div className="space-y-3">
          <Check_Row
            Label="Has Border"
            Value={Config.Has_Border}
            On_Change={(V) => Set("Has_Border", V)}
          />
          {Config.Has_Border && (
            <>
              <Slider_Row
                Label="Border Width"
                Value={Config.Border_Width}
                Min={1}
                Max={8}
                Unit="px"
                On_Change={(V) => Set("Border_Width", V)}
              />
              <Color_Row
                Label="Border Color"
                Value={Config.Border_Color}
                On_Change={(V) => Set("Border_Color", V)}
              />
            </>
          )}
        </div>
      </Accordion_Item>

      <Accordion_Item
        Title="Effects"
        IsOpen={Open === "Effects"}
        On_Toggle={Toggle("Effects")}
      >
        <div className="space-y-3">
          <Text_Row
            Label="Shadow Value"
            Value={Config.Shadow}
            Placeholder="e.g., 0 10px 40px rgba(0,0,0,0.4)"
            On_Change={(V) => Set("Shadow", V)}
          />
          <Slider_Row
            Label="Backdrop Blur (needs opacity below 1)"
            Value={Config.Blur}
            Min={0}
            Max={40}
            Unit="px"
            On_Change={(V) => Set("Blur", V)}
          />
        </div>
      </Accordion_Item>

      <Accordion_Item
        Title="Spacing Around Layer"
        IsOpen={Open === "Spacing"}
        On_Toggle={Toggle("Spacing")}
      >
        <div className="space-y-3">
          <Slider_Row
            Label="Below Header"
            Value={Config.Padding_Top}
            Min={0}
            Max={80}
            Unit="px"
            On_Change={(V) => Set("Padding_Top", V)}
          />
          <Slider_Row
            Label="Bottom"
            Value={Config.Padding_Bottom}
            Min={0}
            Max={80}
            Unit="px"
            On_Change={(V) => Set("Padding_Bottom", V)}
          />
          <Slider_Row
            Label="Left and Right"
            Value={Config.Padding_Horizontal}
            Min={0}
            Max={80}
            Unit="px"
            On_Change={(V) => Set("Padding_Horizontal", V)}
          />
        </div>
      </Accordion_Item>

      <Accordion_Item
        Title="Content Padding"
        IsOpen={Open === "Content_Padding"}
        On_Toggle={Toggle("Content_Padding")}
      >
        <div className="space-y-3">
          {(["Top", "Right", "Bottom", "Left"] as const).map((Side) => (
            <Slider_Row
              key={Side}
              Label={Side}
              Value={Config[`Content_Padding_${Side}`] ?? 0}
              Min={0}
              Max={80}
              Unit="px"
              On_Change={(V) => Set(`Content_Padding_${Side}`, V)}
            />
          ))}
        </div>
      </Accordion_Item>
    </div>
  );
}

/* ---------------------------------------------------------- */
/* Move: richting en timing, met Light/Dark coverkleuren      */
/* ---------------------------------------------------------- */

function Move_Fields() {
  const {
    Page_Transition_Customization,
    Update_Page_Transition_Property,
  } = Use_UI();

  const [Open, Set_Open] = useState<string | null>("Movement");
  const Light = Page_Transition_Customization.Light.Move;
  const Dark = Page_Transition_Customization.Dark.Move;
  const Set_Shared = <K extends "Direction" | "Duration" | "Easing">(
    Key: K,
    Value: Move_Configuration[K]
  ) => {
    Update_Page_Transition_Property("Light", "Move", Key, Value);
    Update_Page_Transition_Property("Dark", "Move", Key, Value);
  };

  const Direction_Options: { Value: Move_Direction; Label: string }[] = [
    { Value: "Move_To_Left_From_Right", Label: "Move to left / from right" },
    { Value: "Move_To_Right_From_Left", Label: "Move to right / from left" },
    { Value: "Move_To_Top_From_Bottom", Label: "Move to top / from bottom" },
    { Value: "Move_To_Bottom_From_Top", Label: "Move to bottom / from top" },
  ];

  const Toggle = (Key: string) => () =>
    Set_Open((Previous) => (Previous === Key ? null : Key));

  const Set_Color = (Theme: Theme_Mode, Value: string) =>
    Update_Page_Transition_Property(Theme, "Move", "BG_Color", Value);

  const Is_Known_Easing = Easing_Presets.some((P) => P.value === Light.Easing);

  return (
    <Accordion_Item
      Title="Move Settings"
      IsOpen={Open === "Movement"}
      On_Toggle={Toggle("Movement")}
    >
      <div className="space-y-3">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Direction</label>
          <select
            value={Light.Direction}
            onChange={(E) => Set_Shared("Direction", E.target.value as Move_Direction)}
            className="w-full p-1.5 border border-border rounded bg-transparent text-xs cursor-pointer"
          >
            {Direction_Options.map((Option) => (
              <option
                key={Option.Value}
                value={Option.Value}
                className="bg-background"
              >
                {Option.Label}
              </option>
            ))}
          </select>
        </div>
        <Slider_Row
          Label="Duration"
          Value={Light.Duration}
          Min={100}
          Max={5000}
          Step={50}
          Unit="ms"
          On_Change={(V) => Set_Shared("Duration", V)}
        />
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium">Easing</label>
          <select
            value={Light.Easing}
            onChange={(E) => Set_Shared("Easing", E.target.value)}
            className="p-1 border border-border rounded bg-transparent text-xs cursor-pointer"
          >
            {Easing_Presets.map((P) => (
              <option key={P.value} value={P.value} className="bg-background">
                {P.label}
              </option>
            ))}
            {!Is_Known_Easing && (
              <option value={Light.Easing} className="bg-background">
                Custom
              </option>
            )}
          </select>
        </div>
        <div className="border-t border-border pt-3 space-y-3">
          <span className="text-sm font-medium">Cover Colors</span>
          <Color_Row
            Label="Light Theme"
            Value={Light.BG_Color}
            On_Change={(V) => Set_Color("Light", V)}
          />
          <Color_Row
            Label="Dark Theme"
            Value={Dark.BG_Color}
            On_Change={(V) => Set_Color("Dark", V)}
          />
        </div>
      </div>
    </Accordion_Item>
  );
}

/* ---------------------------------------------------------- */
/* Sectie                                                     */
/* ---------------------------------------------------------- */

export function Page_Transition_Section() {
  const {
    Page_Transition_Enabled,
    Set_Page_Transition_Enabled,
    Page_Transition_Type,
    Set_Page_Transition_Type,
    Resolved_Theme,
    Reset_Page_Transition,
  } = Use_UI();

  const Preview = Use_Transition_Preview();
  const [Open_General, Set_Open_General] = useState(true);
  const [Open_Light, Set_Open_Light] = useState(true);
  const [Open_Dark, Set_Open_Dark] = useState(false);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 w-full bg-transparent">
      <div className="md:col-span-7 min-w-0 flex flex-col gap-3">
        <Accordion_Item
          Title="General"
          IsOpen={Open_General}
          On_Toggle={() => Set_Open_General((Previous) => !Previous)}
        >
          <div className="space-y-3">
            <Check_Row
              Label="Enabled"
              Value={Page_Transition_Enabled}
              On_Change={Set_Page_Transition_Enabled}
            />
            <div className="flex items-center justify-between gap-3">
              <label className="text-sm font-medium">Transition Type</label>
              <select
                value={Page_Transition_Type}
                onChange={(Event) =>
                  Set_Page_Transition_Type(
                    Event.target.value as Page_Transition_Type
                  )
                }
                className="min-w-0 p-1 border border-border rounded bg-transparent text-xs cursor-pointer"
              >
                {Page_Transition_Type_List.map((Type) => (
                  <option key={Type} value={Type} className="bg-background">
                    {Page_Transition_Types[Type].Label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Accordion_Item>

        {Page_Transition_Type === "Expand_From_Element" ? (
          <>
            <Accordion_Item
              Title="Light Theme"
              IsOpen={Open_Light}
              On_Toggle={() => Set_Open_Light((Previous) => !Previous)}
            >
              <Expand_From_Element_Fields Theme="Light" />
            </Accordion_Item>
            <Accordion_Item
              Title="Dark Theme"
              IsOpen={Open_Dark}
              On_Toggle={() => Set_Open_Dark((Previous) => !Previous)}
            >
              <Expand_From_Element_Fields Theme="Dark" />
            </Accordion_Item>
          </>
        ) : (
          <Move_Fields />
        )}

        <div className="pt-2">
          <Custom_Button
            Variant="Secondary"
            Label="Reset to Default"
            On_Click={Reset_Page_Transition}
          />
        </div>
      </div>

      <div className="md:col-span-5 flex flex-col gap-4 h-fit sticky top-4 bg-transparent">
        <div className="flex flex-col items-center justify-center p-6 rounded-xl border border-border bg-transparent gap-4">
          <h3 className="w-full text-center text-sm font-semibold text-muted-foreground">
            Preview ({Resolved_Theme} active theme)
          </h3>
          <div className="w-full flex flex-col items-center space-y-4">
            <Button
              Label="Test"
              Icon={<Play size={16} />}
              Height={44}
              On_Click={(Event) =>
                Preview(Event?.currentTarget ?? null, "Test", {
                  Variant: "Primary",
                })
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default Page_Transition_Section;
