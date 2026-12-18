import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Use_UI } from "@Web/Context/UI";
import type {
  Button_Configuration_Map,
  Button_State,
  Button_Variant,
  Gooey_Active_Configuration,
  Gooey_Default_Configuration,
  Gooey_Hover_Configuration,
  Spacing_Configuration,
  Theme_Mode,
} from "@Web/Component/UI/Button/Types";
import type { Gooey_Configuration } from "@Web/Component/UI/Button/Fluid";
import { Default_Button_Configuration } from "@Web/Component/UI/Button/Preset/Default";
import { Button as Custom_Button } from "@Web/Component/UI/Button/Index";
import { Container } from "@Web/Component/UI/Container/Index";
import { Accordion_Item } from "@Web/Component/UI/Accordion/Index";
import { Segmented_Control } from "@Web/Component/UI/Segmented_Control/Index";
import type {
  UI_Custom_Design_ID,
  UI_Custom_Theme_ID,
  UI_Design_Selection,
  UI_Theme_Selection,
} from "@Web/Context/UI_Storage";

const HEX_REGEX = /^#[0-9a-fA-F]{6}$/;
const Variants: Button_Variant[] = ["Primary", "Secondary"];
const States: Button_State[] = ["Default", "Hover", "Active"];
const Directions = ["Top", "Right", "Bottom", "Left"] as const;
type Direction = (typeof Directions)[number];
type Button_Theme_Configuration = Button_Configuration_Map["Light"];
type Button_State_Configuration = Button_Theme_Configuration[Button_Variant][Button_State];
type All_Gooey_Fields = Gooey_Default_Configuration &
  Gooey_Hover_Configuration &
  Gooey_Active_Configuration;
type Gooey_Number_Key = Exclude<keyof All_Gooey_Fields, "Enabled" | "Draw_Body">;

interface Gooey_Field {
  Key: Gooey_Number_Key;
  Label: string;
  Min: number;
  Max: number;
  Step: number;
}

const Gooey_Groups: { Title: string; Fields: Gooey_Field[] }[] = [
  {
    Title: "Shape",
    Fields: [
      { Key: "Canvas_Padding", Label: "Canvas Padding", Min: 0, Max: 100, Step: 1 },
      { Key: "Wave_Amplitude", Label: "Wave Amplitude", Min: 0, Max: 10, Step: 0.1 },
      { Key: "Rest_Outline_Amplitude", Label: "Rest Amplitude", Min: 0, Max: 5, Step: 0.1 },
      { Key: "Wave_Frequency", Label: "Wave Frequency", Min: 0, Max: 0.2, Step: 0.001 },
      { Key: "Scale_Breathe_Amplitude", Label: "Breathe Amplitude", Min: 0, Max: 0.2, Step: 0.001 },
    ],
  },
  {
    Title: "Droplets & Physics",
    Fields: [
      { Key: "Droplet_Min_Radius", Label: "Minimum Radius", Min: 0, Max: 30, Step: 0.5 },
      { Key: "Droplet_Max_Radius", Label: "Maximum Radius", Min: 0, Max: 40, Step: 0.5 },
      { Key: "Friction", Label: "Friction", Min: 0, Max: 1, Step: 0.01 },
      { Key: "Attraction", Label: "Attraction", Min: 0, Max: 0.2, Step: 0.001 },
      { Key: "Attraction_Jitter", Label: "Attraction Jitter", Min: 0, Max: 0.2, Step: 0.001 },
    ],
  },
  {
    Title: "Spring & Press",
    Fields: [
      { Key: "Spring_Stiffness", Label: "Spring Stiffness", Min: 0, Max: 0.5, Step: 0.01 },
      { Key: "Spring_Damping", Label: "Spring Damping", Min: 0, Max: 1, Step: 0.01 },
      { Key: "Press_Scale_X", Label: "Press Scale X", Min: 0.5, Max: 1.5, Step: 0.01 },
      { Key: "Press_Scale_Y", Label: "Press Scale Y", Min: 0.5, Max: 1.5, Step: 0.01 },
    ],
  },
  {
    Title: "Splash",
    Fields: [
      { Key: "Hover_Splash_Min", Label: "Hover Min", Min: 0, Max: 10, Step: 1 },
      { Key: "Hover_Splash_Max", Label: "Hover Max", Min: 0, Max: 10, Step: 1 },
      { Key: "Hover_Splash_Intensity", Label: "Hover Intensity", Min: 0, Max: 5, Step: 0.1 },
      { Key: "Press_Splash_Min", Label: "Press Min", Min: 0, Max: 10, Step: 1 },
      { Key: "Press_Splash_Max", Label: "Press Max", Min: 0, Max: 10, Step: 1 },
      { Key: "Press_Splash_Intensity", Label: "Press Intensity", Min: 0, Max: 5, Step: 0.1 },
      { Key: "Release_Splash_Min", Label: "Release Min", Min: 0, Max: 10, Step: 1 },
      { Key: "Release_Splash_Max", Label: "Release Max", Min: 0, Max: 10, Step: 1 },
      { Key: "Release_Splash_Intensity", Label: "Release Intensity", Min: 0, Max: 5, Step: 0.1 },
    ],
  },
];

function Safe_Color_Input({
  Value,
  Fallback,
  On_Change,
}: {
  Value: string;
  Fallback: string;
  On_Change: (Value: string) => void;
}) {
  const Safe_Value = HEX_REGEX.test(Value) ? Value : Fallback;
  return (
    <input
      type="color"
      value={Safe_Value}
      onChange={(Event) => On_Change(Event.target.value)}
      className="w-6 h-6 rounded cursor-pointer border-none bg-transparent"
    />
  );
}

function Spacing_Fields({
  Value,
  On_Change,
}: {
  Value: Spacing_Configuration;
  On_Change: (Side: Direction, Next: number) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {Directions.map((Side) => (
        <label key={Side} className="flex flex-col gap-1">
          <span className="text-[10px] uppercase font-semibold text-muted-foreground">{Side}</span>
          <input
            type="number"
            value={Value[Side]}
            onChange={(Event) => On_Change(Side, Number(Event.target.value))}
            className="w-full p-1 border border-border rounded bg-transparent text-xs"
          />
        </label>
      ))}
    </div>
  );
}

function Button_Appearance_Content() {
  const UI = Use_UI();
  const {
    Storage,
    Button_Selection,
    Button_Resolved_Theme,
    Set_Button_Selection,
    Update_Button_Design_Property,
    Update_Button_Custom_Theme_Property,
    Update_Button_System_Override,
    Reset_Button_System_Overrides,
    Reset_Button_To_Defaults,
    Create_Button_Custom_Design,
    Rename_Custom_Design,
    Delete_Button_Custom_Design,
    Create_Button_Custom_Theme,
    Rename_Button_Custom_Theme,
    Delete_Button_Custom_Theme,
  } = UI;

  // Button settings always use the element-level selection. When no local
  // override exists, the provider resolves Button_Selection from General.
  const Design = Button_Selection.Design;
  const Theme_Selection = Button_Selection.Theme;
  const Resolved_Theme = Button_Resolved_Theme;

  const [Open_Variants, Set_Open_Variants] = useState<Record<string, boolean>>({
    Primary: true,
    Secondary: false,
  });
  const [Open_States, Set_Open_States] = useState<Record<string, boolean>>({
    "Primary-Default": true,
  });
  const [Open_Sections, Set_Open_Sections] = useState<Record<string, boolean>>({});
  const [New_Design_Name, Set_New_Design_Name] = useState("");
  const [Is_Adding_Design, Set_Is_Adding_Design] = useState(false);
  const [New_Theme_Name, Set_New_Theme_Name] = useState("");
  const [Is_Adding_Theme, Set_Is_Adding_Theme] = useState(false);
  const [Rename_Design_Name, Set_Rename_Design_Name] = useState("");
  const [Rename_Theme_Name, Set_Rename_Theme_Name] = useState("");
  const Is_System_Design = Design === "System";
  const Design_ID: "Default" | UI_Custom_Design_ID =
    Design === "System" ? "Default" : (Design as "Default" | UI_Custom_Design_ID);
  const Button_Design =
    Design === "System" || Design === "Default"
      ? Storage.Element.Button.Default
      : Storage.Element.Button.Custom[Design] ?? Storage.Element.Button.Default;

  const Is_Custom_Theme =
    Theme_Selection !== "Automatic" &&
    Theme_Selection !== "Light" &&
    Theme_Selection !== "Dark";
  const Requested_Custom_Theme_ID = Is_Custom_Theme
    ? (Theme_Selection as UI_Custom_Theme_ID)
    : null;
  const Selected_Custom_Theme = Requested_Custom_Theme_ID
    ? Button_Design.Custom_Themes[Requested_Custom_Theme_ID]
    : undefined;
  // A custom Theme is selectable here only when Button owns its configuration.
  const Custom_Theme_ID = Selected_Custom_Theme ? Requested_Custom_Theme_ID : null;

  const Effective_Editing_Mode: Theme_Mode = Selected_Custom_Theme
    ? Selected_Custom_Theme.Base_Mode
    : Theme_Selection === "Light" || Theme_Selection === "Dark"
      ? Theme_Selection
      : Resolved_Theme;

  const System_Overrides = Storage.Element.Button.System.Overrides;
  const Configurations: Button_Theme_Configuration = Selected_Custom_Theme
    ? Selected_Custom_Theme.Configuration
    : Button_Design[Effective_Editing_Mode];

  const Design_Options = useMemo(
    () => [
      { Value: "System", Label: "System" },
      { Value: "Default", Label: "Default" },
      ...Object.entries(Storage.Catalog.Designs)
        .filter(([ID]) => Boolean(Storage.Element.Button.Custom[ID]))
        .map(([ID, Entry]) => ({ Value: ID, Label: Entry.Name })),
    ],
    [Storage.Catalog.Designs, Storage.Element.Button.Custom]
  );

  const Theme_Options = useMemo(() => {
    const Options = [
      { Value: "Automatic", Label: "Automatic" },
      { Value: "Light", Label: "Light" },
      { Value: "Dark", Label: "Dark" },
    ];
    if (Is_System_Design) return Options;
    return [
      ...Options,
      ...Object.entries(Button_Design.Custom_Themes).map(([ID, Entry]) => ({
        Value: ID,
        Label: Entry.Name,
      })),
    ];
  }, [Is_System_Design, Button_Design.Custom_Themes]);



  const Toggle_Section = useCallback((Key: string) => {
    Set_Open_Sections((Previous) => ({ ...Previous, [Key]: !Previous[Key] }));
  }, []);

  const Handle_Select_Design = useCallback(
    (Value: string) => {
      const Next_Design = Value as UI_Design_Selection;
      const Next_Configuration =
        Next_Design === "System" || Next_Design === "Default"
          ? Storage.Element.Button.Default
          : Storage.Element.Button.Custom[Next_Design];
      const Current_Custom_Theme_Is_Available =
        Theme_Selection === "Automatic" ||
        Theme_Selection === "Light" ||
        Theme_Selection === "Dark" ||
        (Next_Design !== "System" &&
          Boolean(Next_Configuration?.Custom_Themes[Theme_Selection]));

      Set_Button_Selection({
        Design: Next_Design,
        ...(Current_Custom_Theme_Is_Available ? {} : { Theme: "Automatic" }),
      });
      Set_New_Design_Name("");
      Set_Is_Adding_Design(false);
      Set_New_Theme_Name("");
      Set_Is_Adding_Theme(false);
    },
    [Set_Button_Selection, Storage.Element.Button, Theme_Selection, Resolved_Theme]
  );

  const Handle_Select_Theme = useCallback(
    (Value: string) => {
      Set_Button_Selection({ Theme: Value as UI_Theme_Selection });
      Set_New_Theme_Name("");
      Set_Is_Adding_Theme(false);
    },
    [Set_Button_Selection]
  );

  const Handle_Update = useCallback(
    <
      S extends Button_State,
      K extends keyof Button_Configuration_Map[Theme_Mode][Button_Variant][S]
    >(
      Variant: Button_Variant,
      State: S,
      Key: K,
      Value: Button_Configuration_Map[Theme_Mode][Button_Variant][S][K]
    ) => {
      if (Is_System_Design) return;
      if (Custom_Theme_ID) {
        Update_Button_Custom_Theme_Property(
          Design_ID,
          Custom_Theme_ID,
          Variant,
          State,
          Key,
          Value
        );
      } else {
        Update_Button_Design_Property(
          Design_ID,
          Effective_Editing_Mode,
          Variant,
          State,
          Key,
          Value
        );
      }
    },
    [
      Is_System_Design,
      Custom_Theme_ID,
      Design_ID,
      Effective_Editing_Mode,
      Update_Button_Custom_Theme_Property,
      Update_Button_Design_Property,
    ]
  );

  const Handle_System_Spacing_Update = useCallback(
    (Key: "Padding" | "Margin", Side: Direction, Next: number) => {
      const Existing = System_Overrides[Key] ??
        Default_Button_Configuration[Resolved_Theme].Primary.Default[Key];
      Update_Button_System_Override(Key, { ...Existing, [Side]: Next });
    },
    [System_Overrides, Resolved_Theme, Update_Button_System_Override]
  );

  const Handle_Save_New_Design = () => {
    const Clean_Name = New_Design_Name.trim();
    if (!Clean_Name) return;
    Create_Button_Custom_Design(Clean_Name);
    Set_New_Design_Name("");
    Set_Is_Adding_Design(false);
    Set_Is_Adding_Theme(false);
  };

  const Handle_Start_Adding_Design = () => {
    Set_New_Design_Name("");
    Set_Is_Adding_Theme(false);
    Set_New_Theme_Name("");
    Set_Is_Adding_Design(true);
  };

  const Handle_Cancel_Adding_Design = () => {
    Set_New_Design_Name("");
    Set_Is_Adding_Design(false);
  };

  const Handle_Save_New_Theme = () => {
    const Clean_Name = New_Theme_Name.trim();
    if (!Clean_Name || Is_System_Design) return;
    const ID = Create_Button_Custom_Theme(
      Design_ID,
      Clean_Name,
      Effective_Editing_Mode,
      Configurations
    );
    Set_Button_Selection({ Theme: ID });
    Set_New_Theme_Name("");
    Set_Is_Adding_Theme(false);
  };

  const Handle_Start_Adding_Theme = () => {
    Set_New_Theme_Name("");
    Set_Is_Adding_Design(false);
    Set_New_Design_Name("");
    Set_Is_Adding_Theme(true);
  };

  const Handle_Cancel_Adding_Theme = () => {
    Set_New_Theme_Name("");
    Set_Is_Adding_Theme(false);
  };

  const Handle_Rename_Design = () => {
    const Clean_Name = Rename_Design_Name.trim();
    if (!Clean_Name || Design === "System" || Design === "Default") return;
    Rename_Custom_Design(Design as UI_Custom_Design_ID, Clean_Name);
    Set_Rename_Design_Name("");
  };

  const Handle_Rename_Theme = () => {
    const Clean_Name = Rename_Theme_Name.trim();
    if (!Clean_Name || !Custom_Theme_ID) return;
    Rename_Button_Custom_Theme(Design_ID, Custom_Theme_ID, Clean_Name);
    Set_Rename_Theme_Name("");
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 w-full bg-transparent">
      <div className="md:col-span-7 min-w-0 space-y-3">
        <div className="space-y-3">
          <div className="mb-3"><Accordion_Item
            Title="Design"
            IsOpen={!!Open_Sections["Design"]}
            On_Toggle={() => Toggle_Section("Design")}
          >
            <div className="space-y-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <Segmented_Control
                  Options={Design_Options}
                  Value={String(Design)}
                  On_Change={Handle_Select_Design}
                  Variant="Secondary"
                />
              </div>
              <Custom_Button
                Icon={<span aria-hidden="true" className="text-lg leading-none">+</span>}
                Size="sm"
                Width={34}
                Height={34}
                Variant="Primary"
                On_Click={Handle_Start_Adding_Design}
                aria-label="Create Button design"
                Class_Name_String="shrink-0"
              />
            </div>
            {Is_Adding_Design && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  autoFocus
                  value={New_Design_Name}
                  onChange={(Event) => Set_New_Design_Name(Event.target.value)}
                  onKeyDown={(Event) => {
                    if (Event.key === "Enter") Handle_Save_New_Design();
                    if (Event.key === "Escape") Handle_Cancel_Adding_Design();
                  }}
                  placeholder="New Button design name"
                  aria-label="New Button design name"
                  className="min-w-0 flex-1 p-2 border border-border rounded bg-transparent text-xs"
                />
                <Custom_Button
                  Label="Create Design"
                  Size="sm"
                  Width={116}
                  Height={34}
                  Variant="Secondary"
                  On_Click={Handle_Save_New_Design}
                  Disabled={!New_Design_Name.trim()}
                />
                <Custom_Button
                  Label="Cancel"
                  Size="sm"
                  Width={76}
                  Height={34}
                  Variant="Secondary"
                  On_Click={Handle_Cancel_Adding_Design}
                />
              </div>
            )}
          </div>
          {Design !== "System" && Design !== "Default" && (
            <div className="flex flex-wrap gap-2">
              <input
                value={Rename_Design_Name}
                onChange={(Event) => Set_Rename_Design_Name(Event.target.value)}
                placeholder="Rename current design"
                className="min-w-0 flex-1 p-2 border border-border rounded bg-transparent text-xs"
              />
              <Custom_Button
                Label="Rename Design"
                Size="sm"
                Width={128}
                Height={34}
                Variant="Secondary"
                On_Click={Handle_Rename_Design}
              />
              <Custom_Button
                Label="Delete Design"
                Size="sm"
                Width={128}
                Height={34}
                Variant="Secondary"
                On_Click={() => Delete_Button_Custom_Design(Design as UI_Custom_Design_ID)}
              />
            </div>
          )}
            </div>
          </Accordion_Item></div>

          <div className="mb-3"><Accordion_Item
            Title="Theme"
            IsOpen={!!Open_Sections["Theme"]}
            On_Toggle={() => Toggle_Section("Theme")}
          >
            <div className="space-y-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <Segmented_Control
                  Options={Theme_Options}
                  Value={String(Theme_Selection)}
                  On_Change={Handle_Select_Theme}
                  Variant="Secondary"
                />
              </div>
              <Custom_Button
                Icon={<span aria-hidden="true" className="text-lg leading-none">+</span>}
                Size="sm"
                Width={34}
                Height={34}
                Variant="Primary"
                On_Click={Handle_Start_Adding_Theme}
                Disabled={Is_System_Design}
                aria-label="Create Button theme"
                Class_Name_String="shrink-0"
              />
            </div>
            {Is_Adding_Theme && !Is_System_Design && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  autoFocus
                  value={New_Theme_Name}
                  onChange={(Event) => Set_New_Theme_Name(Event.target.value)}
                  onKeyDown={(Event) => {
                    if (Event.key === "Enter") Handle_Save_New_Theme();
                    if (Event.key === "Escape") Handle_Cancel_Adding_Theme();
                  }}
                  placeholder="New Button theme name"
                  aria-label="New Button theme name"
                  className="min-w-0 flex-1 p-2 border border-border rounded bg-transparent text-xs"
                />
                <Custom_Button
                  Label="Create Theme"
                  Size="sm"
                  Width={116}
                  Height={34}
                  Variant="Secondary"
                  On_Click={Handle_Save_New_Theme}
                  Disabled={!New_Theme_Name.trim()}
                />
                <Custom_Button
                  Label="Cancel"
                  Size="sm"
                  Width={76}
                  Height={34}
                  Variant="Secondary"
                  On_Click={Handle_Cancel_Adding_Theme}
                />
              </div>
            )}
          </div>
          {Custom_Theme_ID && (
            <div className="flex flex-wrap gap-2">
              <input
                value={Rename_Theme_Name}
                onChange={(Event) => Set_Rename_Theme_Name(Event.target.value)}
                placeholder="Rename current theme"
                className="min-w-0 flex-1 p-2 border border-border rounded bg-transparent text-xs"
              />
              <Custom_Button
                Label="Rename Theme"
                Size="sm"
                Width={128}
                Height={34}
                Variant="Secondary"
                On_Click={Handle_Rename_Theme}
              />
              <Custom_Button
                Label="Delete Theme"
                Size="sm"
                Width={128}
                Height={34}
                Variant="Secondary"
                On_Click={() => Delete_Button_Custom_Theme(Design_ID, Custom_Theme_ID)}
              />
            </div>
          )}
            </div>
          </Accordion_Item></div>
        </div>

        {Is_System_Design ? (
          <div className="space-y-3">
            <div className="mb-3"><Accordion_Item
              Title="System Button"
              IsOpen={!!Open_Sections["System-Button"]}
              On_Toggle={() => Toggle_Section("System-Button")}
            >
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  The browser draws the native HTML button. Its native colors and controls follow the selected Theme: Automatic, Light or Dark. Only spacing can be overridden here.
                </p>
                <div className="space-y-2">
            {(["Padding", "Margin"] as const).map((Key) => {
              const Value = System_Overrides[Key] ??
                Default_Button_Configuration[Resolved_Theme].Primary.Default[Key];
              return (
                <div className="mb-3" key={Key}><Accordion_Item
                  Title={`${Key} (${Key === "Padding" ? "Inner" : "Outer"})`}
                  IsOpen={!!Open_Sections[`System-${Key}`]}
                  On_Toggle={() => Toggle_Section(`System-${Key}`)}
                >
                  <Spacing_Fields
                    Value={Value}
                    On_Change={(Side, Next) => Handle_System_Spacing_Update(Key, Side, Next)}
                  />
                </Accordion_Item></div>
              );
            })}
                </div>
              </div>
            </Accordion_Item></div>

            <Custom_Button
              Label="Reset System Overrides"
              Size="sm"
              Variant="Primary"
              On_Click={Reset_Button_System_Overrides}
            />
          </div>
        ) : (
          <>
            <div className="space-y-3">
            {Variants.map((Variant) => (
              <div className="mb-3" key={Variant}><Accordion_Item
                Title={`${Variant} Variant`}
                IsOpen={!!Open_Variants[Variant]}
                On_Toggle={() =>
                  Set_Open_Variants((Previous) => ({
                    ...Previous,
                    [Variant]: !Previous[Variant],
                  }))
                }
              >
                <div className="space-y-2">
                {States.map((State) => {
                  const Sub_Key = `${Variant}-${State}`;
                  const Config = Configurations[Variant][State] as Button_State_Configuration;
                  const Gooey = Config.Gooey as All_Gooey_Fields;
                  const Update_Gooey = <K extends keyof All_Gooey_Fields>(
                    Key: K,
                    Value: All_Gooey_Fields[K]
                  ) => {
                    const Next = { ...Gooey, [Key]: Value } as Gooey_Configuration;
                    Handle_Update(Variant, State, "Gooey", Next as Button_State_Configuration["Gooey"]);
                  };

                  return (
                    <div className="mb-3" key={State}><Accordion_Item
                      Title={`${State} State`}
                      IsOpen={!!Open_States[Sub_Key]}
                      On_Toggle={() =>
                        Set_Open_States((Previous) => ({
                          ...Previous,
                          [Sub_Key]: !Previous[Sub_Key],
                        }))
                      }
                      Size="small"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="text-sm font-medium">BG Color</label>
                          <Safe_Color_Input
                            Value={Config.BG_Color}
                            Fallback="#000000"
                            On_Change={(Value) => Handle_Update(Variant, State, "BG_Color", Value)}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <label className="text-sm font-medium">Text Color</label>
                          <Safe_Color_Input
                            Value={Config.Text_Color}
                            Fallback="#ffffff"
                            On_Change={(Value) => Handle_Update(Variant, State, "Text_Color", Value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-sm font-medium">
                            <span>Border Radius</span><span>{Config.Border_Radius}px</span>
                          </div>
                          <input type="range" min="0" max="50" value={Config.Border_Radius} onChange={(Event) => Handle_Update(Variant, State, "Border_Radius", Number(Event.target.value))} className="w-full accent-foreground" />
                        </div>
                        <label className="flex items-center justify-between text-sm">
                          <span>Has Border</span>
                          <input type="checkbox" checked={Config.Has_Border} onChange={(Event) => Handle_Update(Variant, State, "Has_Border", Event.target.checked)} />
                        </label>
                        {Config.Has_Border && (
                          <div className="flex items-center justify-between">
                            <label className="text-sm font-medium">Border Color</label>
                            <Safe_Color_Input Value={Config.Border_Color} Fallback="#000000" On_Change={(Value) => Handle_Update(Variant, State, "Border_Color", Value)} />
                          </div>
                        )}
                        <label className="flex items-center justify-between text-sm">
                          <span>Has Shadow</span>
                          <input type="checkbox" checked={Config.Has_Shadow} onChange={(Event) => Handle_Update(Variant, State, "Has_Shadow", Event.target.checked)} />
                        </label>
                        {Config.Has_Shadow && (
                          <label className="flex flex-col gap-1 text-sm">
                            <span>Shadow Value</span>
                            <input type="text" value={Config.Shadow} onChange={(Event) => Handle_Update(Variant, State, "Shadow", Event.target.value)} className="w-full p-1.5 border border-border rounded bg-transparent text-xs" />
                          </label>
                        )}
                        <label className="flex items-center justify-between text-sm">
                          <span>Has Inner Shadow</span>
                          <input type="checkbox" checked={!!Config.Glass_Inner_Shadow} onChange={(Event) => Handle_Update(Variant, State, "Glass_Inner_Shadow", Event.target.checked ? Config.Glass_Inner_Shadow || "inset 0 1px 3px rgba(255,255,255,0.35)" : "")} />
                        </label>
                        {!!Config.Glass_Inner_Shadow && (
                          <label className="flex flex-col gap-1 text-sm">
                            <span>Inner Shadow Value</span>
                            <textarea rows={2} value={Config.Glass_Inner_Shadow} onChange={(Event) => Handle_Update(Variant, State, "Glass_Inner_Shadow", Event.target.value)} className="w-full p-1.5 border border-border rounded bg-transparent text-xs" />
                          </label>
                        )}
                        <label className="flex items-center justify-between text-sm">
                          <span>Has Backdrop Blur</span>
                          <input type="checkbox" checked={!!Config.Glass_Backdrop_Filter} onChange={(Event) => Handle_Update(Variant, State, "Glass_Backdrop_Filter", Event.target.checked ? Config.Glass_Backdrop_Filter || "blur(10px)" : "")} />
                        </label>
                        {!!Config.Glass_Backdrop_Filter && (
                          <label className="flex flex-col gap-1 text-sm">
                            <span>Backdrop Filter Value</span>
                            <input type="text" value={Config.Glass_Backdrop_Filter} onChange={(Event) => Handle_Update(Variant, State, "Glass_Backdrop_Filter", Event.target.value)} className="w-full p-1.5 border border-border rounded bg-transparent text-xs" />
                          </label>
                        )}
                        <div className="space-y-1">
                          <div className="flex justify-between text-sm font-medium"><span>Transparency</span><span>{Config.Transparency}</span></div>
                          <input type="range" min="0" max="1" step="0.05" value={Config.Transparency} onChange={(Event) => Handle_Update(Variant, State, "Transparency", Number(Event.target.value))} className="w-full accent-foreground" />
                        </div>
                        <label className="flex items-center justify-between text-sm">
                          <span>Cursor</span>
                          <select value={Config.Cursor} onChange={(Event) => Handle_Update(Variant, State, "Cursor", Event.target.value)} className="p-1 border border-border rounded bg-transparent text-xs">
                            <option value="pointer">pointer</option><option value="default">default</option><option value="not-allowed">not-allowed</option><option value="wait">wait</option>
                          </select>
                        </label>
                        <label className="flex flex-col gap-1 text-sm">
                          <span>Transform</span>
                          <input type="text" value={Config.Transform} onChange={(Event) => Handle_Update(Variant, State, "Transform", Event.target.value)} className="w-full p-1.5 border border-border rounded bg-transparent text-xs" />
                        </label>
                        <label className="flex flex-col gap-1 text-sm">
                          <span>Font Size</span>
                          <input type="text" value={String(Config.Typography?.Font_Size ?? "14px")} onChange={(Event) => Handle_Update(Variant, State, "Typography", { ...Config.Typography, Font_Size: Event.target.value })} className="w-full p-1.5 border border-border rounded bg-transparent text-xs" />
                        </label>
                        <label className="flex flex-col gap-1 text-sm">
                          <span>Font Weight</span>
                          <input type="number" value={Number(Config.Typography?.Font_Weight ?? 700)} onChange={(Event) => Handle_Update(Variant, State, "Typography", { ...Config.Typography, Font_Weight: Number(Event.target.value) })} className="w-full p-1.5 border border-border rounded bg-transparent text-xs" />
                        </label>
                      </div>

                      <div className="space-y-2">
                      <div className="mb-3"><Accordion_Item
                        Title="Gooey Effect"
                        IsOpen={!!Open_Sections[`${Sub_Key}-gooey`]}
                        On_Toggle={() => Toggle_Section(`${Sub_Key}-gooey`)}
                        Size="small"
                      >
                        <div className="space-y-3">
                          <label className="flex items-center justify-between text-sm">
                            <span>Enabled</span>
                            <input type="checkbox" checked={Gooey.Enabled} onChange={(Event) => Update_Gooey("Enabled", Event.target.checked)} />
                          </label>
                          {Gooey.Enabled && (
                            <>
                              <label className="flex items-center justify-between text-sm">
                                <span>Draw Body</span>
                                <input type="checkbox" checked={Gooey.Draw_Body} onChange={(Event) => Update_Gooey("Draw_Body", Event.target.checked)} />
                              </label>
                              {(["Blur", "Contrast"] as const).map((Key) => (
                                <label key={Key} className="flex flex-col gap-1 text-sm">
                                  <span>{Key}: {Gooey[Key]}</span>
                                  <input type="range" min={Key === "Blur" ? 0 : 1} max={Key === "Blur" ? 20 : 50} step="0.1" value={Gooey[Key]} onChange={(Event) => Update_Gooey(Key, Number(Event.target.value))} className="w-full" />
                                </label>
                              ))}
                              {Gooey_Groups.map((Group) => (
                                <div key={Group.Title} className="space-y-2 border-t border-border pt-2">
                                  <span className="text-[10px] uppercase font-semibold text-muted-foreground">{Group.Title}</span>
                                  {Group.Fields.map((Field) => (
                                    <label key={Field.Key} className="flex flex-col gap-1 text-sm">
                                      <span>{Field.Label}: {Number(Gooey[Field.Key] ?? 0)}</span>
                                      <input type="range" min={Field.Min} max={Field.Max} step={Field.Step} value={Number(Gooey[Field.Key] ?? 0)} onChange={(Event) => Update_Gooey(Field.Key, Number(Event.target.value))} className="w-full accent-foreground" />
                                    </label>
                                  ))}
                                </div>
                              ))}
                            </>
                          )}
                        </div>
                      </Accordion_Item></div>

                      {(["Padding", "Margin"] as const).map((Key) => (
                        <div className="mb-3" key={Key}><Accordion_Item
                          Title={`${Key} (${Key === "Padding" ? "Inner" : "Outer"})`}
                          IsOpen={!!Open_Sections[`${Sub_Key}-${Key}`]}
                          On_Toggle={() => Toggle_Section(`${Sub_Key}-${Key}`)}
                          Size="small"
                        >
                          <Spacing_Fields
                            Value={Config[Key]}
                            On_Change={(Side, Next) =>
                              Handle_Update(Variant, State, Key, {
                                ...Config[Key],
                                [Side]: Next,
                              })
                            }
                          />
                        </Accordion_Item></div>
                      ))}
                      </div>
                    </Accordion_Item></div>
                  );
                })}
                </div>
              </Accordion_Item></div>
            ))}
            </div>

            <div className="space-y-2">
              {Design === "Default" && (
                <Custom_Button
                  Label="Reset Default Button Settings"
                  Size="sm"
                  Variant="Primary"
                  On_Click={Reset_Button_To_Defaults}
                />
              )}
            </div>
          </>
        )}
      </div>

      <div className="md:col-span-5 sticky top-4 h-fit flex flex-col gap-4">
        {(Theme_Selection === "Automatic"
          ? [Resolved_Theme]
          : Theme_Selection === "Light" || Theme_Selection === "Dark"
            ? ["Light", "Dark"] as Theme_Mode[]
            : [Effective_Editing_Mode]
        ).map((Preview_Mode) => {
          const Preview_Configuration = Selected_Custom_Theme
            ? Selected_Custom_Theme.Configuration
            : Button_Design[Preview_Mode];
          const Preview_Title = Selected_Custom_Theme
            ? (Theme_Options.find((Option) => Option.Value === Theme_Selection)?.Label ?? "Custom Theme")
            : `${Preview_Mode} Theme`;
          return (
            <Container
              key={Preview_Mode}
              aria-label={`${Preview_Title} Button Preview`}
              Class_Name_String="w-full flex flex-col items-center justify-center gap-4 rounded-lg border border-border p-4"
              Style_Properties={{ marginTop: 0, marginRight: 0, marginBottom: 0, marginLeft: 0 }}
            >
              <h3 className="w-full text-center text-sm font-semibold text-muted-foreground">{Preview_Title}</h3>
              <div className="w-full flex flex-col items-center gap-6">
                {(["Primary", "Secondary"] as Button_Variant[]).map((Preview_Variant) => {
                  const Preview_Button = Preview_Configuration[Preview_Variant].Default;
                  return (
                    <button
                      key={Preview_Variant}
                      type="button"
                      className="px-4 py-2 font-semibold transition-colors"
                      style={{
                        backgroundColor: Preview_Button.BG_Color,
                        color: Preview_Button.Text_Color,
                        borderRadius: `${Preview_Button.Border_Radius}px`,
                        border: Preview_Button.Has_Border ? `1px solid ${Preview_Button.Border_Color}` : "none",
                        boxShadow: Preview_Button.Has_Shadow ? Preview_Button.Shadow : "none",
                        opacity: 1 - (Preview_Button.Transparency ?? 0),
                        cursor: Preview_Button.Cursor,
                        transform: Preview_Button.Transform,
                      }}
                    >
                      {Preview_Variant} Button
                    </button>
                  );
                })}
              </div>
              {Is_System_Design && (
                <span className="text-xs text-muted-foreground border-t border-border pt-3 w-full text-center">
                  Browser-native buttons are rendered by the browser.
                </span>
              )}
            </Container>
          );
        })}
      </div>
    </div>
  );
}

export function Button_Appearance() {
  return <Button_Appearance_Content />;
}

export default Button_Appearance;
