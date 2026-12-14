import { useMemo, useState } from "react";
import { Play, Copy } from "lucide-react";
import { Button } from "@Web/Component/UI/Button/Index";
import { Accordion_Item } from "@Web/Component/UI/Accordion/Index";
import {
  Page_Transition_Types,
  Page_Transition_Type_List,
  Use_Transition_Preview,
  type Page_Transition_Type,
} from "@Web/Component/UI/Page_Transition/Index";
import {
  Default_Expand_From_Element_Configuration,
  Resolve_Text_Color,
  type Expand_From_Element_Configuration,
} from "@Web/Component/UI/Page_Transition/Type/Expand_From_Element";
import { Use_Page_Transition_Presets } from "@Web/Component/UI/Page_Transition/Preset_Store";
import type { Theme_Mode } from "@Web/Component/UI/Button/Types";
import { Use_UI } from "@Web/Context/UI";

/* ---------------------------------------------------------- */
/* Kleine veldcomponenten (zelfde stijl als Button)            */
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

/* ---------------------------------------------------------- */
/* Velden van Expand_From_Element                             */
/* ---------------------------------------------------------- */

const Easing_Presets = [
  { label: "Ease in-out (cubic)", value: "cubic-bezier(0.65, 0, 0.35, 1)" },
  { label: "Standard", value: "cubic-bezier(0.4, 0, 0.2, 1)" },
  { label: "Ease out (expo)", value: "cubic-bezier(0.16, 1, 0.3, 1)" },
  { label: "Ease in-out", value: "ease-in-out" },
  { label: "Linear", value: "linear" },
];

function Expand_From_Element_Fields({ Theme }: { Theme: Theme_Mode }) {
  const { Page_Transition_Customization, Update_Page_Transition_Property } =
    Use_UI();

  const [Open, Set_Open] = useState<string | null>("Timing");

  const Config: Expand_From_Element_Configuration =
    Page_Transition_Customization[Theme].Expand_From_Element;

  const Set = <K extends keyof Expand_From_Element_Configuration>(
    Key: K,
    Value: Expand_From_Element_Configuration[K]
  ) => Update_Page_Transition_Property(Theme, "Expand_From_Element", Key, Value);

  const Toggle = (Key: string) => () =>
    Set_Open((Previous) => (Previous === Key ? null : Key));

  const Is_Known_Easing = Easing_Presets.some((P) => P.value === Config.Easing);
  const Auto_Text = Config.Text_Color === "";

  return (
    <>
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
    </>
  );
}

// Een nieuw type: hier de velden-component registreren.
const Type_Fields: Record<
  Page_Transition_Type,
  React.FC<{ Theme: Theme_Mode }>
> = {
  Expand_From_Element: Expand_From_Element_Fields,
};

/* Ingebouwde presets per type. */
const Built_In_Presets: Record<
  Page_Transition_Type,
  { Name: string; Light: Record<string, unknown>; Dark: Record<string, unknown> }[]
> = {
  Expand_From_Element: [
    {
      Name: "Default",
      Light: Default_Expand_From_Element_Configuration.Light,
      Dark: Default_Expand_From_Element_Configuration.Dark,
    },
  ],
};

// Sleutels sorteren zodat de volgorde de vergelijking niet verstoort.
const Normalize = (Value: unknown): unknown => {
  if (Array.isArray(Value)) return Value.map(Normalize);

  if (typeof Value === "object" && Value !== null) {
    const Result: Record<string, unknown> = {};

    for (const Key of Object.keys(Value).sort()) {
      const Item = (Value as Record<string, unknown>)[Key];
      if (Item !== undefined) Result[Key] = Normalize(Item);
    }

    return Result;
  }

  return Value;
};

const Same = (A: unknown, B: unknown) =>
  JSON.stringify(Normalize(A)) === JSON.stringify(Normalize(B));

/* ---------------------------------------------------------- */
/* Sectie                                                     */
/* ---------------------------------------------------------- */

export function Page_Transition_Section() {
  const UI = Use_UI() as ReturnType<typeof Use_UI> & {
    // Optioneel: een setter die beide thema's in één keer vervangt.
    Set_Page_Transition_Full_Configuration?: (
      Type: Page_Transition_Type,
      Configuration: { Light: Record<string, unknown>; Dark: Record<string, unknown> }
    ) => void;
  };

  const {
    Resolved_Theme,
    Page_Transition_Enabled,
    Set_Page_Transition_Enabled,
    Page_Transition_Type,
    Set_Page_Transition_Type,
    Page_Transition_Customization,
    Update_Page_Transition_Property,
    Copy_Page_Transition_Theme,
    Reset_Page_Transition,
  } = UI;

  const Preview = Use_Transition_Preview();
  const { Presets: Custom_Presets, Save_Preset, Delete_Preset } =
    Use_Page_Transition_Presets(Page_Transition_Type);

  // Net als bij Button: altijd het actieve thema.
  const Active_Theme_Mode: Theme_Mode = Resolved_Theme;
  const Other_Theme: Theme_Mode =
    Active_Theme_Mode === "Light" ? "Dark" : "Light";

  const [Open_General, Set_Open_General] = useState(true);
  const [Open_Preset, Set_Open_Preset] = useState(true);
  const [Preset_Name, Set_Preset_Name] = useState("");

  const Fields = Type_Fields[Page_Transition_Type];

  const Current = {
    Light: Page_Transition_Customization.Light[Page_Transition_Type],
    Dark: Page_Transition_Customization.Dark[Page_Transition_Type],
  };

  const All_Presets = useMemo(
    () => [
      ...Built_In_Presets[Page_Transition_Type].map((P) => ({
        Name: P.Name,
        Built_In: true,
        Light: P.Light,
        Dark: P.Dark,
      })),
      ...Custom_Presets.map((P) => ({
        Name: P.Name,
        Built_In: false,
        Light: P.Configuration.Light,
        Dark: P.Configuration.Dark,
      })),
    ],
    [Page_Transition_Type, Custom_Presets]
  );

  const Selected_Preset = useMemo(() => {
    const Found = All_Presets.find(
      (P) => Same(P.Light, Current.Light) && Same(P.Dark, Current.Dark)
    );
    return Found?.Name ?? null;
  }, [All_Presets, Current.Light, Current.Dark]);

  const Apply_Preset = (
    Light: Record<string, unknown>,
    Dark: Record<string, unknown>
  ) => {
    if (UI.Set_Page_Transition_Full_Configuration) {
      UI.Set_Page_Transition_Full_Configuration(Page_Transition_Type, {
        Light,
        Dark,
      });
      return;
    }

    const Sets: [Theme_Mode, Record<string, unknown>][] = [
      ["Light", Light],
      ["Dark", Dark],
    ];

    for (const [Theme, Config] of Sets) {
      for (const Key of Object.keys(Config)) {
        (Update_Page_Transition_Property as any)(
          Theme,
          Page_Transition_Type,
          Key,
          Config[Key]
        );
      }
    }
  };

  const Handle_Select_Preset = (Name: string) => {
    const Preset = All_Presets.find((P) => P.Name === Name);
    if (!Preset) return;

    if (Preset.Built_In && Name === "Default") {
      Reset_Page_Transition();
      return;
    }

    Apply_Preset(Preset.Light, Preset.Dark);
  };

  const Handle_Save_Preset = () => {
    const Name = Preset_Name.trim();
    if (!Name) return;
    if (Built_In_Presets[Page_Transition_Type].some((P) => P.Name === Name))
      return;

    Save_Preset(Name, {
      Light: Current.Light as unknown as Record<string, unknown>,
      Dark: Current.Dark as unknown as Record<string, unknown>,
    });
    Set_Preset_Name("");
  };

  const Name_Is_Reserved = Built_In_Presets[Page_Transition_Type].some(
    (P) => P.Name === Preset_Name.trim()
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 w-full bg-transparent">
      <div className="md:col-span-7 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-border">
          <span className="text-sm font-semibold">Page Transition Settings</span>
          <button
            onClick={Reset_Page_Transition}
            className="px-3 py-1.5 text-xs font-medium bg-red-600/10 hover:bg-red-600/20 text-red-500 rounded-md transition-colors border border-red-500/20 cursor-pointer"
          >
            Reset to Defaults
          </button>
        </div>

        {/* General */}
        <Accordion_Item
          Title="General"
          IsOpen={Open_General}
          On_Toggle={() => Set_Open_General((Prev) => !Prev)}
        >
          <div className="space-y-3">
            <Check_Row
              Label="Enabled"
              Value={Page_Transition_Enabled}
              On_Change={Set_Page_Transition_Enabled}
            />
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Type</label>
              <select
                value={Page_Transition_Type}
                onChange={(E) =>
                  Set_Page_Transition_Type(E.target.value as Page_Transition_Type)
                }
                className="p-1 border border-border rounded bg-transparent text-xs cursor-pointer"
              >
                {Page_Transition_Type_List.map((T) => (
                  <option key={T} value={T} className="bg-background">
                    {Page_Transition_Types[T].Label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Accordion_Item>

        {/* Presets */}
        <Accordion_Item
          Title="Presets"
          IsOpen={Open_Preset}
          On_Toggle={() => Set_Open_Preset((Prev) => !Prev)}
        >
          <div className="grid grid-cols-3 gap-2">
            {All_Presets.map((P) => (
              <div key={P.Name} className="relative">
                <button
                  onClick={() => Handle_Select_Preset(P.Name)}
                  className={`w-full p-2.5 text-xs font-medium rounded-lg border text-center transition-all cursor-pointer truncate ${
                    Selected_Preset === P.Name
                      ? "bg-foreground text-background border-foreground shadow-sm font-semibold"
                      : "bg-muted/30 border-border hover:bg-muted text-foreground opacity-60 hover:opacity-100"
                  }`}
                >
                  {P.Name}
                </button>
                {!P.Built_In && (
                  <button
                    onClick={() => Delete_Preset(P.Name)}
                    aria-label={`Delete preset ${P.Name}`}
                    title="Delete preset"
                    className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-red-600 text-white text-[10px] leading-none flex items-center justify-center cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex gap-2 pt-3 mt-3 border-t border-border">
            <input
              type="text"
              value={Preset_Name}
              onChange={(E) => Set_Preset_Name(E.target.value)}
              onKeyDown={(E) => E.key === "Enter" && Handle_Save_Preset()}
              placeholder="Name of new preset"
              className={Input_Class}
            />
            <button
              onClick={Handle_Save_Preset}
              disabled={!Preset_Name.trim() || Name_Is_Reserved}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-border bg-muted/30 hover:bg-muted text-foreground transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Save Preset
            </button>
          </div>
          <p className="text-[10px] text-muted-foreground pt-1">
            Saves the current Light and Dark settings. An existing name is
            overwritten.
          </p>
        </Accordion_Item>

        {/* Settings van het actieve thema */}
        <Fields Theme={Active_Theme_Mode} />
      </div>

      <div className="md:col-span-5 flex flex-col items-center justify-center p-6 rounded-xl border border-border bg-transparent gap-4 h-fit sticky top-4">
        <h3 className="w-full text-center text-sm font-semibold mb-4 text-muted-foreground">
          Preview ({Active_Theme_Mode} theme)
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
          <Button
            Label={`Copy to ${Other_Theme}`}
            Icon={<Copy size={16} />}
            Height={44}
            Variant="Secondary"
            On_Click={() => Copy_Page_Transition_Theme(Active_Theme_Mode)}
          />
        </div>
      </div>
    </div>
  );
}

export default Page_Transition_Section;