import { useCallback, useMemo, useState } from "react";

import { Use_UI } from "@Web/Context/UI";
import type { Theme_Mode } from "@Web/Component/UI/Button/Types";
import type {
  Gooey_Active_Configuration,
  Gooey_Default_Configuration,
  Gooey_Hover_Configuration,
} from "@Web/Component/UI/Button/Types";
import type {
  Segmented_Control_Configuration_Map,
} from "@Web/Component/UI/Segmented_Control/Types";
import { Segmented_Control } from "@Web/Component/UI/Segmented_Control/Index";
import { Accordion_Item } from "@Web/Component/UI/Accordion/Index";
import { Button as Custom_Button } from "@Web/Component/UI/Button/Index";
import type {
  UI_Color_Mode,
  UI_Custom_Design_ID,
  UI_Custom_Theme_ID,
  UI_Design_Selection,
  UI_Theme_Selection,
  UI_Segmented_Control_Theme_Configuration,
} from "@Web/Context/UI_Storage";

type Segmented_State = keyof Segmented_Control_Configuration_Map[Theme_Mode];
type Gooey_Configuration =
  | Gooey_Default_Configuration
  | Gooey_Hover_Configuration
  | Gooey_Active_Configuration;
type Gooey_Key =
  | keyof Gooey_Default_Configuration
  | keyof Gooey_Hover_Configuration
  | keyof Gooey_Active_Configuration;

function Color_Field({
  Label,
  Value,
  On_Change,
}: {
  Label: string;
  Value: string;
  On_Change: (Value: string) => void;
}) {
  const Is_Hex = /^#[0-9a-fA-F]{6}$/.test(Value);
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span className="font-medium">{Label}</span>
      <span className="flex items-center gap-2">
        <input
          value={Value}
          onChange={(Event) => On_Change(Event.target.value)}
          className="w-36 min-w-0 rounded border border-border bg-transparent p-1 text-xs"
        />
        <input
          type="color"
          value={Is_Hex ? Value : "#ffffff"}
          onChange={(Event) => On_Change(Event.target.value)}
          aria-label={`${Label} color picker`}
          className="h-6 w-7 cursor-pointer border-0 bg-transparent"
        />
      </span>
    </label>
  );
}

function Number_Field({
  Label,
  Value,
  On_Change,
  Min,
  Max,
  Step = 1,
}: {
  Label: string;
  Value: number;
  On_Change: (Value: number) => void;
  Min?: number;
  Max?: number;
  Step?: number;
}) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span className="font-medium">{Label}</span>
      <input
        type="number"
        value={Value}
        min={Min}
        max={Max}
        step={Step}
        onChange={(Event) => On_Change(Number(Event.target.value))}
        className="w-28 rounded border border-border bg-transparent p-1 text-right text-xs"
      />
    </label>
  );
}

function Segmented_Control_Appearance_Content() {
  const UI = Use_UI();
  const {
    Storage,
    Reset_Segmented_Control_To_Defaults,
    Segmented_Control_Selection,
    Segmented_Control_Resolved_Theme,
    Set_Segmented_Control_Selection,
    Create_Segmented_Control_Custom_Design,
    Rename_Segmented_Control_Custom_Design,
    Delete_Segmented_Control_Custom_Design,
    Update_Segmented_Control_Design_Property,
    Update_Segmented_Control_Custom_Theme_Property,
    Create_Segmented_Control_Custom_Theme,
    Rename_Segmented_Control_Custom_Theme,
    Delete_Segmented_Control_Custom_Theme,
  } = UI;

  const [Open_Sections, Set_Open_Sections] = useState<Record<string, boolean>>({
    Design: true,
    Theme: true,
    Preview: true,
    Appearance: true,
    Gooey: false,
  });
  const [New_Design_Name, Set_New_Design_Name] = useState("");
  const [Rename_Design_Name, Set_Rename_Design_Name] = useState("");
  const [New_Theme_Name, Set_New_Theme_Name] = useState("");
  const [Rename_Theme_Name, Set_Rename_Theme_Name] = useState("");
  const [New_Theme_Base_Mode, Set_New_Theme_Base_Mode] = useState<UI_Color_Mode>("Light");
  const [Editing_State, Set_Editing_State] = useState<Segmented_State>("Default");
  const [Preview_Value, Set_Preview_Value] = useState("one");

  const Design = Segmented_Control_Selection.Design;
  const Theme_Selection = Segmented_Control_Selection.Theme;
  const Is_System_Design = Design === "System";
  const Design_ID: "Default" | UI_Custom_Design_ID =
    Design === "System" ? "Default" : (Design as "Default" | UI_Custom_Design_ID);
  const Design_Config = Design === "System" || Design === "Default"
    ? Storage.Element.Segmented_Control.Default
    : Storage.Element.Segmented_Control.Custom[Design] ?? Storage.Element.Segmented_Control.Default;

  const Is_Custom_Theme = Theme_Selection !== "Automatic" && Theme_Selection !== "Light" && Theme_Selection !== "Dark";
  const Requested_Custom_Theme_ID = Is_Custom_Theme ? Theme_Selection as UI_Custom_Theme_ID : null;
  const Selected_Custom_Theme = Requested_Custom_Theme_ID
    ? Design_Config.Custom_Themes[Requested_Custom_Theme_ID]
    : undefined;
  const Custom_Theme_ID = Selected_Custom_Theme ? Requested_Custom_Theme_ID : null;
  const Active_Theme_Mode: Theme_Mode = Selected_Custom_Theme?.Base_Mode ??
    (Theme_Selection === "Light" || Theme_Selection === "Dark" ? Theme_Selection : Segmented_Control_Resolved_Theme);
  const Config: UI_Segmented_Control_Theme_Configuration = Selected_Custom_Theme?.Configuration ?? Design_Config[Active_Theme_Mode];
  const State_Config = Config[Editing_State];

  const Design_Options = useMemo(() => [
    { Value: "System", Label: "System" },
    { Value: "Default", Label: "Default" },
    ...Object.entries(Storage.Catalog.Designs)
      .filter(([ID]) => Boolean(Storage.Element.Segmented_Control.Custom[ID]))
      .map(([ID, Entry]) => ({ Value: ID, Label: Entry.Name })),
  ], [Storage.Catalog.Designs, Storage.Element.Segmented_Control.Custom]);

  const Theme_Options = useMemo(() => {
    const Built_In = [
      { Value: "Automatic", Label: "Automatic" },
      { Value: "Light", Label: "Light" },
      { Value: "Dark", Label: "Dark" },
    ];
    if (Is_System_Design) return Built_In;
    return [
      ...Built_In,
      ...Object.entries(Design_Config.Custom_Themes).map(([ID, Entry]) => ({ Value: ID, Label: Entry.Name })),
    ];
  }, [Is_System_Design, Design_Config.Custom_Themes]);

  const Toggle_Section = useCallback((Key: string) => {
    Set_Open_Sections((Previous) => ({ ...Previous, [Key]: !Previous[Key] }));
  }, []);

  const Handle_Select_Design = useCallback((Value: string) => {
    const Next_Design = Value as UI_Design_Selection;
    const Next_Config = Next_Design === "System" || Next_Design === "Default"
      ? Storage.Element.Segmented_Control.Default
      : Storage.Element.Segmented_Control.Custom[Next_Design];
    const Theme_Exists = Theme_Selection === "Automatic" || Theme_Selection === "Light" || Theme_Selection === "Dark" ||
      (Next_Design !== "System" && Boolean(Next_Config?.Custom_Themes[Theme_Selection]));
    Set_Segmented_Control_Selection({
      Design: Next_Design,
      ...(Theme_Exists ? {} : { Theme: "Automatic" }),
    });
  }, [Set_Segmented_Control_Selection, Storage.Element.Segmented_Control, Theme_Selection]);

  const Handle_Update = useCallback(<S extends Segmented_State, K extends keyof Segmented_Control_Configuration_Map[Theme_Mode][S]>(
    State: S,
    Key: K,
    Value: Segmented_Control_Configuration_Map[Theme_Mode][S][K]
  ) => {
    if (Is_System_Design) return;
    if (Custom_Theme_ID) {
      Update_Segmented_Control_Custom_Theme_Property(Design_ID, Custom_Theme_ID, State, Key, Value);
    } else {
      Update_Segmented_Control_Design_Property(Design_ID, Active_Theme_Mode, State, Key, Value);
    }
  }, [Is_System_Design, Custom_Theme_ID, Design_ID, Active_Theme_Mode, Update_Segmented_Control_Custom_Theme_Property, Update_Segmented_Control_Design_Property]);

  const Handle_Update_Current = useCallback(<K extends keyof typeof State_Config>(Key: K, Value: (typeof State_Config)[K]) => {
    Handle_Update(Editing_State, Key, Value as never);
  }, [Handle_Update, Editing_State]);

  const Handle_Gooey_Update = useCallback((Key: Gooey_Key, Value: unknown) => {
    Handle_Update_Current("Gooey", { ...State_Config.Gooey, [Key]: Value } as typeof State_Config.Gooey);
  }, [Handle_Update_Current, State_Config.Gooey]);

  const Handle_Create_Design = () => {
    const Name = New_Design_Name.trim();
    if (!Name) return;
    Create_Segmented_Control_Custom_Design(Name);
    Set_New_Design_Name("");
  };

  const Handle_Create_Theme = () => {
    const Name = New_Theme_Name.trim();
    if (!Name || Is_System_Design) return;
    const ID = Create_Segmented_Control_Custom_Theme(Design_ID, Name, New_Theme_Base_Mode, Config);
    Set_Segmented_Control_Selection({ Theme: ID });
    Set_New_Theme_Name("");
  };

  const Gooey = State_Config.Gooey as Gooey_Configuration;
  const Gooey_Fields = Object.entries(Gooey) as [Gooey_Key, unknown][];
  const Preview_Options = [
    { Value: "one", Label: "One" },
    { Value: "two", Label: "Two" },
    { Value: "three", Label: "Three" },
  ];

  return (
    <div className="grid w-full grid-cols-1 gap-6 bg-transparent md:grid-cols-12">
      <div className="min-w-0 space-y-3 md:col-span-7">
        <Accordion_Item Title="Design" IsOpen={!!Open_Sections.Design} On_Toggle={() => Toggle_Section("Design")}>
          <div className="space-y-3">
            <Segmented_Control Options={Design_Options} Value={String(Design)} On_Change={Handle_Select_Design} Variant="Secondary" />
            <div className="flex gap-2">
              <input value={New_Design_Name} onChange={(Event) => Set_New_Design_Name(Event.target.value)} placeholder="New design name" className="min-w-0 flex-1 rounded border border-border bg-transparent p-1.5 text-xs" />
              <Custom_Button Variant="Secondary" Label="Create" On_Click={Handle_Create_Design} Disabled={!New_Design_Name.trim()} />
            </div>
            {Design !== "System" && Design !== "Default" && (
              <div className="space-y-2 border-t border-border pt-2">
                <input value={Rename_Design_Name} onChange={(Event) => Set_Rename_Design_Name(Event.target.value)} placeholder="Rename current design" className="w-full rounded border border-border bg-transparent p-1.5 text-xs" />
                <div className="flex gap-2">
                  <Custom_Button Variant="Secondary" Label="Rename" On_Click={() => { Rename_Segmented_Control_Custom_Design(Design as UI_Custom_Design_ID, Rename_Design_Name); Set_Rename_Design_Name(""); }} Disabled={!Rename_Design_Name.trim()} />
                  <Custom_Button Variant="Secondary" Label="Delete Design" On_Click={() => Delete_Segmented_Control_Custom_Design(Design as UI_Custom_Design_ID)} />
                </div>
              </div>
            )}
          </div>
        </Accordion_Item>

        <Accordion_Item Title="Theme" IsOpen={!!Open_Sections.Theme} On_Toggle={() => Toggle_Section("Theme")}>
          <div className="space-y-3">
            <Segmented_Control Options={Theme_Options} Value={String(Theme_Selection)} On_Change={(Value) => Set_Segmented_Control_Selection({ Theme: Value as UI_Theme_Selection })} Variant="Secondary" />
            {!Is_System_Design && (
              <>
                <div className="flex gap-2">
                  <input value={New_Theme_Name} onChange={(Event) => Set_New_Theme_Name(Event.target.value)} placeholder="New theme name" className="min-w-0 flex-1 rounded border border-border bg-transparent p-1.5 text-xs" />
                  <Custom_Button Variant="Secondary" Label="Create" On_Click={Handle_Create_Theme} Disabled={!New_Theme_Name.trim()} />
                </div>
                <Segmented_Control Options={[{ Value: "Light", Label: "Based on Light" }, { Value: "Dark", Label: "Based on Dark" }]} Value={New_Theme_Base_Mode} On_Change={(Value) => Set_New_Theme_Base_Mode(Value as UI_Color_Mode)} Variant="Secondary" />
              </>
            )}
            {Custom_Theme_ID && (
              <div className="space-y-2 border-t border-border pt-2">
                <input value={Rename_Theme_Name} onChange={(Event) => Set_Rename_Theme_Name(Event.target.value)} placeholder="Rename current theme" className="w-full rounded border border-border bg-transparent p-1.5 text-xs" />
                <div className="flex gap-2">
                  <Custom_Button Variant="Secondary" Label="Rename" On_Click={() => { Rename_Segmented_Control_Custom_Theme(Design_ID, Custom_Theme_ID, Rename_Theme_Name); Set_Rename_Theme_Name(""); }} Disabled={!Rename_Theme_Name.trim()} />
                  <Custom_Button Variant="Secondary" Label="Delete Theme" On_Click={() => Delete_Segmented_Control_Custom_Theme(Design_ID, Custom_Theme_ID)} />
                </div>
              </div>
            )}
          </div>
        </Accordion_Item>

        <Accordion_Item Title="Appearance" IsOpen={!!Open_Sections.Appearance} On_Toggle={() => Toggle_Section("Appearance")}>
          <div className="space-y-3">
            <Segmented_Control Options={[{ Value: "Default", Label: "Default" }, { Value: "Hover", Label: "Hover" }, { Value: "Active", Label: "Active" }]} Value={Editing_State} On_Change={(Value) => Set_Editing_State(Value as Segmented_State)} Variant="Secondary" />
            <Color_Field Label="Background" Value={State_Config.BG_Color} On_Change={(Value) => Handle_Update_Current("BG_Color", Value)} />
            <Color_Field Label="Text" Value={State_Config.Text_Color} On_Change={(Value) => Handle_Update_Current("Text_Color", Value)} />
            <Color_Field Label="Muted Text" Value={State_Config.Muted_Text_Color} On_Change={(Value) => Handle_Update_Current("Muted_Text_Color", Value)} />
            <Number_Field Label="Border Radius" Value={State_Config.Border_Radius} Min={0} Max={100} On_Change={(Value) => Handle_Update_Current("Border_Radius", Value)} />
            <Number_Field Label="Height" Value={State_Config.Height} Min={24} Max={120} On_Change={(Value) => Handle_Update_Current("Height", Value)} />
            <Number_Field Label="Item Padding X" Value={State_Config.Item_Padding_X} Min={0} Max={80} On_Change={(Value) => Handle_Update_Current("Item_Padding_X", Value)} />
            <Number_Field Label="Item Gap" Value={State_Config.Item_Gap} Min={0} Max={80} On_Change={(Value) => Handle_Update_Current("Item_Gap", Value)} />
            <Number_Field Label="Gap Size" Value={State_Config.Gap_Size} Min={0} Max={100} On_Change={(Value) => Handle_Update_Current("Gap_Size", Value)} />
            <Number_Field Label="Font Size" Value={State_Config.Font_Size} Min={8} Max={48} On_Change={(Value) => Handle_Update_Current("Font_Size", Value)} />
            <Number_Field Label="Font Weight" Value={State_Config.Font_Weight} Min={100} Max={900} Step={100} On_Change={(Value) => Handle_Update_Current("Font_Weight", Value)} />
            <Number_Field Label="Active Font Weight" Value={State_Config.Active_Font_Weight} Min={100} Max={900} Step={100} On_Change={(Value) => Handle_Update_Current("Active_Font_Weight", Value)} />
            <label className="flex items-center justify-between gap-3 text-sm"><span className="font-medium">Shadow</span><input value={State_Config.Shadow} onChange={(Event) => Handle_Update_Current("Shadow", Event.target.value)} className="w-48 rounded border border-border bg-transparent p-1 text-xs" /></label>
            <label className="flex items-center justify-between gap-3 text-sm"><span className="font-medium">Transition</span><input value={State_Config.Transition} onChange={(Event) => Handle_Update_Current("Transition", Event.target.value)} className="w-48 rounded border border-border bg-transparent p-1 text-xs" /></label>
          </div>
        </Accordion_Item>

        <Accordion_Item Title={`Gooey — ${Editing_State}`} IsOpen={!!Open_Sections.Gooey} On_Toggle={() => Toggle_Section("Gooey")}>
          <div className="space-y-3">
            {Gooey_Fields.map(([Key, Value]) => {
              if (typeof Value === "boolean") {
                return <label key={String(Key)} className="flex items-center justify-between gap-3 text-sm"><span>{String(Key).replaceAll("_", " ")}</span><input type="checkbox" checked={Value} onChange={(Event) => Handle_Gooey_Update(Key, Event.target.checked as never)} className="h-4 w-4 accent-foreground" /></label>;
              }
              if (typeof Value === "number") {
                return <Number_Field key={String(Key)} Label={String(Key).replaceAll("_", " ")} Value={Value} Min={0} Step={0.01} On_Change={(Next) => Handle_Gooey_Update(Key, Next as never)} />;
              }
              return null;
            })}
          </div>
        </Accordion_Item>
      </div>

      <div className="min-w-0 space-y-3 md:col-span-5">
        <Accordion_Item Title="Preview" IsOpen={!!Open_Sections.Preview} On_Toggle={() => Toggle_Section("Preview")}>
          <div className="space-y-4 rounded-lg border border-border p-4">
            <p className="text-xs text-muted-foreground">Preview of the selected Design, Theme and interaction state.</p>
            <Segmented_Control Options={Preview_Options} Value={Preview_Value} On_Change={Set_Preview_Value} Variant="Primary" />
            <div className="text-xs text-muted-foreground">Selected value: {Preview_Value}</div>
          </div>
        </Accordion_Item>
        {Is_System_Design && <p className="text-xs text-muted-foreground">System Design uses the browser-native appearance. Custom visual settings are available under Default and Custom Designs.</p>}
        {Design === "Default" && !Custom_Theme_ID && <Custom_Button Variant="Secondary" Label="Reset Default Design" On_Click={Reset_Segmented_Control_To_Defaults} />}
      </div>
    </div>
  );
}

export function Segmented_Control_Appearance() {
  return <Segmented_Control_Appearance_Content />;
}

export default Segmented_Control_Appearance;
