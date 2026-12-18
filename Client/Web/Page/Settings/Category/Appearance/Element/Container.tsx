import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Use_UI } from "@Web/Context/UI";
import type { Theme_Mode } from "@Web/Component/UI/Button/Types";
import type {
  Container_Configuration,
  Container_Spacing,
  Container_Title_Align,
  Container_Title_Position,
} from "@Web/Component/UI/Container/Types";
import { Default_Container_Configuration } from "@Web/Component/UI/Container/Preset/Default";
import { Container } from "@Web/Component/UI/Container/Index";
import { Segmented_Control } from "@Web/Component/UI/Segmented_Control/Index";
import { Button as Custom_Button } from "@Web/Component/UI/Button/Index";
import { Accordion_Item } from "@Web/Component/UI/Accordion/Index";
import type {
  UI_Custom_Design_ID,
  UI_Custom_Theme_ID,
  UI_Design_Selection,
  UI_Theme_Selection,
} from "@Web/Context/UI_Storage";

const HEX_REGEX = /^#[0-9a-fA-F]{6}$/;
const Directions = ["Top", "Right", "Bottom", "Left"] as const;
type Direction = (typeof Directions)[number];

function Color_Field({
  Label,
  Value,
  Fallback,
  On_Change,
}: {
  Label: string;
  Value: string;
  Fallback: string;
  On_Change: (Value: string) => void;
}) {
  const Picker_Value = HEX_REGEX.test(Value) ? Value : Fallback;

  return (
    <div className="flex items-center justify-between gap-3">
      <label className="text-sm font-medium">{Label}</label>
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={Value}
          onChange={(Event) => On_Change(Event.target.value)}
          className="w-40 min-w-0 p-1 border border-border rounded bg-transparent text-xs"
        />
        <input
          type="color"
          value={Picker_Value}
          onChange={(Event) => On_Change(Event.target.value)}
          aria-label={`${Label} color picker`}
          className="w-6 h-6 rounded cursor-pointer border-none bg-transparent"
        />
      </div>
    </div>
  );
}

function Range_Field({
  Label,
  Value,
  Min,
  Max,
  Step = 1,
  On_Change,
}: {
  Label: string;
  Value: number;
  Min: number;
  Max: number;
  Step?: number;
  On_Change: (Value: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between gap-3 text-sm font-medium">
        <span>{Label}</span>
        <span className="text-muted-foreground tabular-nums">{Value}</span>
      </div>
      <input
        type="range"
        min={Min}
        max={Max}
        step={Step}
        value={Value}
        onChange={(Event) => On_Change(Number(Event.target.value))}
        className="w-full accent-foreground"
      />
    </div>
  );
}

function Toggle_Field({
  Label,
  Value,
  On_Change,
}: {
  Label: string;
  Value: boolean;
  On_Change: (Value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <label className="text-sm font-medium">{Label}</label>
      <input
        type="checkbox"
        checked={Value}
        onChange={(Event) => On_Change(Event.target.checked)}
        className="h-4 w-4 rounded accent-foreground cursor-pointer"
      />
    </div>
  );
}

const Normalize = (Value: unknown): unknown => {
  if (Array.isArray(Value)) return Value.map(Normalize);

  if (typeof Value === "object" && Value !== null) {
    const Result: Record<string, unknown> = {};
    for (const Key of Object.keys(Value).sort()) {
      const Item = (Value as Record<string, unknown>)[Key];
      if (Item === undefined) continue;
      if (
        (Key === "Glass_Inner_Shadow" || Key === "Glass_Backdrop_Filter") &&
        Item === ""
      ) {
        continue;
      }
      Result[Key] = Normalize(Item);
    }
    return Result;
  }

  return Value;
};

const Is_Different = (
  A: Container_Configuration,
  B: Container_Configuration
): boolean =>
  JSON.stringify(Normalize(A)) !== JSON.stringify(Normalize(B));

const Fallback_Shadow = "0 4px 12px rgba(0, 0, 0, 0.15)";
const Fallback_Inner_Shadow = "inset 0 1px 3px rgba(255,255,255,0.35)";
const Fallback_Backdrop_Filter = "blur(10px)";

function Container_Appearance_Content() {
  const {
    Storage,
    Design,
    Theme_Selection,
    Resolved_Theme,
    Set_Design,
    Set_Theme_Selection,
    Update_Container_Design_Property,
    Update_Container_Custom_Theme_Property,
    Update_Container_System_Override,
    Reset_Container_To_Defaults,
    Create_Custom_Design,
    Rename_Custom_Design,
    Delete_Custom_Design,
    Create_Custom_Theme,
    Rename_Custom_Theme,
    Delete_Custom_Theme,
  } = Use_UI();

  const [Open_Sections, Set_Open_Sections] = useState<Record<string, boolean>>({
    Design: true,
    Theme: true,
    Title: true,
    Style: true,
    Glass: false,
    Padding: false,
    Margin: false,
    Custom: false,
  });
  const [Editing_Mode, Set_Editing_Mode] = useState<Theme_Mode>(Resolved_Theme);
  const [New_Design_Name, Set_New_Design_Name] = useState("");
  const [Is_Adding_Design, Set_Is_Adding_Design] = useState(false);
  const [New_Theme_Name, Set_New_Theme_Name] = useState("");
  const [Is_Adding_Theme, Set_Is_Adding_Theme] = useState(false);
  const [Rename_Design_Name, Set_Rename_Design_Name] = useState("");
  const [Rename_Theme_Name, Set_Rename_Theme_Name] = useState("");

  const Is_System_Design = Design === "System";
  const Design_ID: "Default" | UI_Custom_Design_ID =
    Design === "System" ? "Default" : (Design as "Default" | UI_Custom_Design_ID);

  const Design_Configuration =
    Design === "System" || Design === "Default"
      ? Storage.Element.Container.Default
      : Storage.Element.Container.Custom[Design] ??
        Storage.Element.Container.Default;

  const Is_Custom_Theme =
    Theme_Selection !== "Automatic" &&
    Theme_Selection !== "Light" &&
    Theme_Selection !== "Dark";
  const Custom_Theme_ID = Is_Custom_Theme
    ? (Theme_Selection as UI_Custom_Theme_ID)
    : null;
  const Selected_Custom_Theme = Custom_Theme_ID
    ? Design_Configuration.Custom_Themes[Custom_Theme_ID]
    : undefined;

  const Effective_Editing_Mode: Theme_Mode = Selected_Custom_Theme
    ? Selected_Custom_Theme.Base_Mode
    : Theme_Selection === "Light"
      ? "Light"
      : Theme_Selection === "Dark"
        ? "Dark"
        : Editing_Mode;

  const System_Base = Default_Container_Configuration[Resolved_Theme];
  const System_Overrides = Storage.Element.Container.System.Overrides;

  const Config: Container_Configuration = Is_System_Design
    ? {
        ...System_Base,
        Padding: System_Overrides.Padding ?? System_Base.Padding,
        Margin: System_Overrides.Margin ?? System_Base.Margin,
      }
    : Selected_Custom_Theme?.Configuration ??
      Design_Configuration[Effective_Editing_Mode];

  const Design_Options = useMemo(
    () => [
      { Value: "System", Label: "System" },
      { Value: "Default", Label: "Default" },
      ...Object.entries(Storage.Catalog.Designs)
        .filter(([ID]) => Boolean(Storage.Element.Container.Custom[ID]))
        .map(([ID, Entry]) => ({ Value: ID, Label: Entry.Name })),
    ],
    [Storage.Catalog.Designs, Storage.Element.Container.Custom]
  );

  const Theme_Options = useMemo(() => [
    { Value: "Automatic", Label: "Automatic" },
    { Value: "Light", Label: "Light" },
    { Value: "Dark", Label: "Dark" },
    ...(!Is_System_Design
      ? Object.entries(Design_Configuration.Custom_Themes).map(
          ([ID, Entry]) => ({ Value: ID, Label: Entry.Name })
        )
      : []),
  ], [Is_System_Design, Design_Configuration.Custom_Themes]);

  const Has_Design_Changes =
    !Is_System_Design &&
    (Is_Different(
      Design_Configuration.Light,
      Default_Container_Configuration.Light
    ) ||
      Is_Different(
        Design_Configuration.Dark,
        Default_Container_Configuration.Dark
      ));

  const Is_Config_Different_From_Default =
    !Is_System_Design &&
    !Is_Custom_Theme &&
    Is_Different(Config, Default_Container_Configuration[Effective_Editing_Mode]);

  const Has_Shadow = !!Config.Shadow && Config.Shadow !== "none";
  const Title_In_Container = Config.Title_In_Container ?? false;
  const Title_Position: Container_Title_Position =
    Config.Title_Position ?? "Inside";
  const Title_Align: Container_Title_Align = Config.Title_Align ?? "Center";

  const Handle_Select_Design = useCallback(
    (Value: string) => {
      const Next_Design = Value as UI_Design_Selection;
      const Next_Configuration =
        Next_Design === "System" || Next_Design === "Default"
          ? Storage.Element.Container.Default
          : Storage.Element.Container.Custom[Next_Design];
      const Current_Custom_Theme_Is_Available =
        Theme_Selection === "Automatic" ||
        Theme_Selection === "Light" ||
        Theme_Selection === "Dark" ||
        (Next_Design !== "System" &&
          Boolean(Next_Configuration?.Custom_Themes[Theme_Selection]));

      Set_Design(Next_Design);
      if (!Current_Custom_Theme_Is_Available) Set_Theme_Selection("Automatic");
      Set_New_Design_Name("");
      Set_Is_Adding_Design(false);
      Set_New_Theme_Name("");
      Set_Is_Adding_Theme(false);
      if (Next_Design === "System") Set_Editing_Mode(Resolved_Theme);
    },
    [Set_Design, Set_Theme_Selection, Storage.Element.Container, Theme_Selection, Resolved_Theme]
  );

  const Handle_Select_Theme = useCallback(
    (Value: string) => {
      const Next_Theme = Value as UI_Theme_Selection;
      Set_Theme_Selection(Next_Theme);
      Set_New_Theme_Name("");
      Set_Is_Adding_Theme(false);
      if (Value === "Light" || Value === "Dark") {
        Set_Editing_Mode(Value as Theme_Mode);
      } else if (Value === "Automatic") {
        Set_Editing_Mode(Resolved_Theme);
      } else {
        const Custom_Theme = Design_Configuration.Custom_Themes[Value];
        if (Custom_Theme) Set_Editing_Mode(Custom_Theme.Base_Mode);
      }
    },
    [Set_Theme_Selection, Resolved_Theme, Design_Configuration.Custom_Themes]
  );

  const Toggle_Section = useCallback((Key: string) => {
    Set_Open_Sections((Previous) => ({ ...Previous, [Key]: !Previous[Key] }));
  }, []);

  const Handle_Update = useCallback(
    <K extends keyof Container_Configuration>(
      Key: K,
      Value: Container_Configuration[K]
    ) => {
      if (Is_System_Design) return;

      if (Custom_Theme_ID) {
        Update_Container_Custom_Theme_Property(
          Design_ID,
          Custom_Theme_ID,
          Key,
          Value
        );
      } else {
        Update_Container_Design_Property(
          Design_ID,
          Effective_Editing_Mode,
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
      Update_Container_Custom_Theme_Property,
      Update_Container_Design_Property,
    ]
  );

  const Handle_Spacing_Update = useCallback(
    (Key: "Padding" | "Margin", Side: Direction, Value: number) => {
      const Current: Container_Spacing = Config[Key];
      const Updated: Container_Spacing = { ...Current, [Side]: Value };

      if (Is_System_Design) {
        Update_Container_System_Override(Key, Updated);
      } else {
        Handle_Update(Key, Updated);
      }
    },
    [Config, Is_System_Design, Update_Container_System_Override, Handle_Update]
  );

  const Handle_Save_New_Design = useCallback(() => {
    const Clean_Name = New_Design_Name.trim();
    if (!Clean_Name) return;
    try {
      const New_ID = Create_Custom_Design(Clean_Name);
      Set_Design(New_ID);
      Set_New_Design_Name("");
      Set_Is_Adding_Design(false);
      Set_Is_Adding_Theme(false);
    } catch (Error) {
      console.error("Could not create Container Design:", Error);
    }
  }, [New_Design_Name, Create_Custom_Design, Set_Design]);

  const Handle_Start_Adding_Design = useCallback(() => {
    Set_New_Design_Name("");
    Set_New_Theme_Name("");
    Set_Is_Adding_Theme(false);
    Set_Is_Adding_Design(true);
  }, []);

  const Handle_Cancel_Adding_Design = useCallback(() => {
    Set_New_Design_Name("");
    Set_Is_Adding_Design(false);
  }, []);

  const Handle_Save_New_Theme = useCallback(() => {
    const Clean_Name = New_Theme_Name.trim();
    if (!Clean_Name || Is_System_Design) return;
    try {
      const ID = Create_Custom_Theme(Design_ID, Clean_Name, Effective_Editing_Mode);
      Set_Theme_Selection(ID);
      Set_New_Theme_Name("");
      Set_Is_Adding_Theme(false);
    } catch (Error) {
      console.error("Could not create Container Theme:", Error);
    }
  }, [New_Theme_Name, Is_System_Design, Create_Custom_Theme, Design_ID, Effective_Editing_Mode, Set_Theme_Selection]);

  const Handle_Start_Adding_Theme = useCallback(() => {
    Set_New_Theme_Name("");
    Set_New_Design_Name("");
    Set_Is_Adding_Design(false);
    Set_Is_Adding_Theme(true);
  }, []);

  const Handle_Cancel_Adding_Theme = useCallback(() => {
    Set_New_Theme_Name("");
    Set_Is_Adding_Theme(false);
  }, []);

  const Handle_Rename_Design = useCallback(() => {
    const Clean_Name = Rename_Design_Name.trim();
    if (!Clean_Name || Design === "System" || Design === "Default") return;
    Rename_Custom_Design(Design as UI_Custom_Design_ID, Clean_Name);
    Set_Rename_Design_Name("");
  }, [Rename_Design_Name, Design, Rename_Custom_Design]);

  const Handle_Rename_Theme = useCallback(() => {
    const Clean_Name = Rename_Theme_Name.trim();
    if (!Clean_Name || !Custom_Theme_ID) return;
    Rename_Custom_Theme(Design_ID, Custom_Theme_ID, Clean_Name);
    Set_Rename_Theme_Name("");
  }, [Rename_Theme_Name, Custom_Theme_ID, Rename_Custom_Theme, Design_ID]);

  const Selected_Custom_Design_Name =
    Design !== "System" && Design !== "Default"
      ? Storage.Element.Container.Custom[Design]?.Name ?? ""
      : "";
  const Selected_Custom_Theme_Name = Selected_Custom_Theme?.Name ?? "";

  useEffect(() => {
    Set_Rename_Design_Name(Selected_Custom_Design_Name);
    Set_Rename_Theme_Name(Selected_Custom_Theme_Name);
  }, [Selected_Custom_Design_Name, Selected_Custom_Theme_Name, Design, Theme_Selection]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 w-full bg-transparent">
      <div className="md:col-span-7 min-w-0 flex flex-col gap-3">
        <div className="flex flex-col gap-3">
          <div className="mb-3"><Accordion_Item
            Title="Design"
            IsOpen={!!Open_Sections.Design}
            On_Toggle={() => Toggle_Section("Design")}
          >
            <div className="space-y-3">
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
                  Size="sm" Width={34} Height={34} Variant="Primary"
                  On_Click={Handle_Start_Adding_Design}
                  aria-label="Create Container design"
                  Class_Name_String="shrink-0"
                />
              </div>
              {Is_Adding_Design && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input autoFocus value={New_Design_Name}
                    onChange={(Event) => Set_New_Design_Name(Event.target.value)}
                    onKeyDown={(Event) => {
                      if (Event.key === "Enter") Handle_Save_New_Design();
                      if (Event.key === "Escape") Handle_Cancel_Adding_Design();
                    }}
                    placeholder="New Container design name"
                    aria-label="New Container design name"
                    className="min-w-0 flex-1 p-2 border border-border rounded bg-transparent text-xs"
                  />
                  <Custom_Button Label="Create Design" Size="sm" Width={116} Height={34}
                    Variant="Secondary" On_Click={Handle_Save_New_Design}
                    Disabled={!New_Design_Name.trim()} />
                  <Custom_Button Label="Cancel" Size="sm" Width={76} Height={34}
                    Variant="Secondary" On_Click={Handle_Cancel_Adding_Design} />
                </div>
              )}
              {Design !== "System" && Design !== "Default" && (
                <div className="flex flex-wrap gap-2">
                  <input value={Rename_Design_Name}
                    onChange={(Event) => Set_Rename_Design_Name(Event.target.value)}
                    placeholder="Rename current design"
                    className="min-w-0 flex-1 p-2 border border-border rounded bg-transparent text-xs" />
                  <Custom_Button Label="Rename Design" Size="sm" Width={128} Height={34}
                    Variant="Secondary" On_Click={Handle_Rename_Design} Disabled={!Rename_Design_Name.trim()} />
                  <Custom_Button Label="Delete Design" Size="sm" Width={128} Height={34}
                    Variant="Secondary" On_Click={() => {
                      Delete_Custom_Design(Design as UI_Custom_Design_ID);
                      Set_Design("Default");
                      Set_Theme_Selection("Automatic");
                    }} />
                </div>
              )}
            </div>
          </Accordion_Item></div>

          <div className="mb-3"><Accordion_Item
            Title="Theme"
            IsOpen={!!Open_Sections.Theme}
            On_Toggle={() => Toggle_Section("Theme")}
          >
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <Segmented_Control Options={Theme_Options} Value={String(Theme_Selection)}
                    On_Change={Handle_Select_Theme} Variant="Secondary" />
                </div>
                <Custom_Button Icon={<span aria-hidden="true" className="text-lg leading-none">+</span>}
                  Size="sm" Width={34} Height={34} Variant="Primary"
                  On_Click={Handle_Start_Adding_Theme} Disabled={Is_System_Design}
                  aria-label="Create Container theme" Class_Name_String="shrink-0" />
              </div>
              {Is_Adding_Theme && !Is_System_Design && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input autoFocus value={New_Theme_Name}
                    onChange={(Event) => Set_New_Theme_Name(Event.target.value)}
                    onKeyDown={(Event) => {
                      if (Event.key === "Enter") Handle_Save_New_Theme();
                      if (Event.key === "Escape") Handle_Cancel_Adding_Theme();
                    }}
                    placeholder="New Container theme name" aria-label="New Container theme name"
                    className="min-w-0 flex-1 p-2 border border-border rounded bg-transparent text-xs" />
                  <Custom_Button Label="Create Theme" Size="sm" Width={116} Height={34}
                    Variant="Secondary" On_Click={Handle_Save_New_Theme} Disabled={!New_Theme_Name.trim()} />
                  <Custom_Button Label="Cancel" Size="sm" Width={76} Height={34}
                    Variant="Secondary" On_Click={Handle_Cancel_Adding_Theme} />
                </div>
              )}
              {Theme_Selection === "Automatic" && !Is_System_Design && (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Automatic is currently using {Resolved_Theme}. You can still choose which color configuration to edit below.</p>
                  <span className="text-sm font-medium">Edit configuration</span>
                  <Segmented_Control Options={[{ Value: "Light", Label: "Light" }, { Value: "Dark", Label: "Dark" }]}
                    Value={Editing_Mode} On_Change={(Value) => Set_Editing_Mode(Value as Theme_Mode)} Variant="Secondary" />
                </div>
              )}
              {Custom_Theme_ID && (
                <div className="flex flex-wrap gap-2">
                  <input value={Rename_Theme_Name}
                    onChange={(Event) => Set_Rename_Theme_Name(Event.target.value)}
                    placeholder="Rename current theme"
                    className="min-w-0 flex-1 p-2 border border-border rounded bg-transparent text-xs" />
                  <Custom_Button Label="Rename Theme" Size="sm" Width={128} Height={34}
                    Variant="Secondary" On_Click={Handle_Rename_Theme} Disabled={!Rename_Theme_Name.trim()} />
                  <Custom_Button Label="Delete Theme" Size="sm" Width={128} Height={34}
                    Variant="Secondary" On_Click={() => {
                      Delete_Custom_Theme(Design_ID, Custom_Theme_ID);
                      Set_Theme_Selection("Automatic");
                    }} />
                </div>
              )}
            </div>
          </Accordion_Item></div>
        </div>

        {Is_System_Design ? (
          <>
            <Accordion_Item
              Title="Padding (Inner)"
              IsOpen={!!Open_Sections.Padding}
              On_Toggle={() => Toggle_Section("Padding")}
            >
              <div className="grid grid-cols-2 gap-2">
                {Directions.map((Side) => (
                  <div key={Side} className="flex flex-col gap-1">
                    <span className="text-[10px] uppercase font-semibold text-muted-foreground">
                      {Side}
                    </span>
                    <input
                      type="number"
                      value={Config.Padding[Side]}
                      onChange={(Event) =>
                        Handle_Spacing_Update("Padding", Side, Number(Event.target.value))
                      }
                      className="w-full p-1 border border-border rounded bg-transparent text-xs"
                    />
                  </div>
                ))}
              </div>
            </Accordion_Item>

            <Accordion_Item
              Title="Margin (Outer)"
              IsOpen={!!Open_Sections.Margin}
              On_Toggle={() => Toggle_Section("Margin")}
            >
              <div className="grid grid-cols-2 gap-2">
                {Directions.map((Side) => (
                  <div key={Side} className="flex flex-col gap-1">
                    <span className="text-[10px] uppercase font-semibold text-muted-foreground">
                      {Side}
                    </span>
                    <input
                      type="number"
                      value={Config.Margin[Side]}
                      onChange={(Event) =>
                        Handle_Spacing_Update("Margin", Side, Number(Event.target.value))
                      }
                      className="w-full p-1 border border-border rounded bg-transparent text-xs"
                    />
                  </div>
                ))}
              </div>
            </Accordion_Item>
          </>
        ) : (
          <>
            <Accordion_Item
              Title="Title"
              IsOpen={!!Open_Sections.Title}
              On_Toggle={() => Toggle_Section("Title")}
            >
              <div className="space-y-3">
                <Toggle_Field
                  Label="Title in Container"
                  Value={Title_In_Container}
                  On_Change={(Value) => Handle_Update("Title_In_Container", Value)}
                />

                <div className="space-y-1">
                  <span className="text-sm font-medium">Title Position</span>
                  <Segmented_Control
                    Options={[
                      { Value: "Inside", Label: "Inside" },
                      { Value: "Outside", Label: "Outside" },
                    ]}
                    Value={Title_Position}
                    On_Change={(Value) =>
                      Handle_Update("Title_Position", Value as Container_Title_Position)
                    }
                    Variant="Secondary"
                  />
                </div>

                <div className="space-y-1">
                  <span className="text-sm font-medium">Title Align</span>
                  <Segmented_Control
                    Options={[
                      { Value: "Left", Label: "Left" },
                      { Value: "Center", Label: "Center" },
                      { Value: "Right", Label: "Right" },
                    ]}
                    Value={Title_Align}
                    On_Change={(Value) =>
                      Handle_Update("Title_Align", Value as Container_Title_Align)
                    }
                    Variant="Secondary"
                  />
                </div>
              </div>
            </Accordion_Item>

            <Accordion_Item
              Title="Style"
              IsOpen={!!Open_Sections.Style}
              On_Toggle={() => Toggle_Section("Style")}
            >
              <div className="space-y-3">
                <Color_Field
                  Label="BG Color"
                  Value={Config.BG_Color}
                  Fallback="#ffffff"
                  On_Change={(Value) => Handle_Update("BG_Color", Value)}
                />
                <Range_Field
                  Label="Border Radius"
                  Value={Config.Border_Radius}
                  Min={0}
                  Max={60}
                  On_Change={(Value) => Handle_Update("Border_Radius", Value)}
                />
                <Toggle_Field
                  Label="Has Border"
                  Value={Config.Has_Border}
                  On_Change={(Value) => Handle_Update("Has_Border", Value)}
                />
                {Config.Has_Border && (
                  <Color_Field
                    Label="Border Color"
                    Value={Config.Border_Color}
                    Fallback="#000000"
                    On_Change={(Value) => Handle_Update("Border_Color", Value)}
                  />
                )}
              </div>
            </Accordion_Item>

            <Accordion_Item
              Title="Shadow & Glass"
              IsOpen={!!Open_Sections.Glass}
              On_Toggle={() => Toggle_Section("Glass")}
            >
              <div className="space-y-3">
                <Toggle_Field
                  Label="Has Shadow"
                  Value={Has_Shadow}
                  On_Change={(Enabled) =>
                    Handle_Update(
                      "Shadow",
                      Enabled
                        ? Config.Shadow !== "none"
                          ? Config.Shadow
                          : Default_Container_Configuration[Effective_Editing_Mode]
                              .Shadow !== "none"
                            ? Default_Container_Configuration[Effective_Editing_Mode].Shadow
                            : Fallback_Shadow
                        : "none"
                    )
                  }
                />
                {Has_Shadow && (
                  <label className="flex flex-col gap-1">
                    <span className="text-sm font-medium">Shadow Value</span>
                    <input
                      type="text"
                      value={Config.Shadow}
                      onChange={(Event) => Handle_Update("Shadow", Event.target.value)}
                      placeholder="0 4px 12px rgba(0,0,0,0.12)"
                      className="w-full p-1.5 border border-border rounded bg-transparent text-xs"
                    />
                  </label>
                )}

                <Toggle_Field
                  Label="Has Inner Shadow"
                  Value={!!Config.Glass_Inner_Shadow}
                  On_Change={(Enabled) =>
                    Handle_Update(
                      "Glass_Inner_Shadow",
                      Enabled ? Config.Glass_Inner_Shadow || Fallback_Inner_Shadow : ""
                    )
                  }
                />
                {!!Config.Glass_Inner_Shadow && (
                  <label className="flex flex-col gap-1">
                    <span className="text-sm font-medium">Inner Shadow Value</span>
                    <textarea
                      rows={3}
                      value={Config.Glass_Inner_Shadow}
                      onChange={(Event) =>
                        Handle_Update("Glass_Inner_Shadow", Event.target.value)
                      }
                      className="w-full p-1.5 border border-border rounded bg-transparent text-xs"
                    />
                  </label>
                )}

                <Toggle_Field
                  Label="Has Backdrop Blur"
                  Value={!!Config.Glass_Backdrop_Filter}
                  On_Change={(Enabled) =>
                    Handle_Update(
                      "Glass_Backdrop_Filter",
                      Enabled
                        ? Config.Glass_Backdrop_Filter || Fallback_Backdrop_Filter
                        : ""
                    )
                  }
                />
                {!!Config.Glass_Backdrop_Filter && (
                  <label className="flex flex-col gap-1">
                    <span className="text-sm font-medium">Backdrop Filter Value</span>
                    <input
                      type="text"
                      value={Config.Glass_Backdrop_Filter}
                      onChange={(Event) =>
                        Handle_Update("Glass_Backdrop_Filter", Event.target.value)
                      }
                      placeholder="blur(10px)"
                      className="w-full p-1.5 border border-border rounded bg-transparent text-xs"
                    />
                  </label>
                )}
              </div>
            </Accordion_Item>

            <Accordion_Item
              Title="Padding (Inner)"
              IsOpen={!!Open_Sections.Padding}
              On_Toggle={() => Toggle_Section("Padding")}
            >
              <div className="grid grid-cols-2 gap-2">
                {Directions.map((Side) => (
                  <div key={Side} className="flex flex-col gap-1">
                    <span className="text-[10px] uppercase font-semibold text-muted-foreground">
                      {Side}
                    </span>
                    <input
                      type="number"
                      value={Config.Padding[Side]}
                      onChange={(Event) =>
                        Handle_Spacing_Update("Padding", Side, Number(Event.target.value))
                      }
                      className="w-full p-1 border border-border rounded bg-transparent text-xs"
                    />
                  </div>
                ))}
              </div>
            </Accordion_Item>

            <Accordion_Item
              Title="Margin (Outer)"
              IsOpen={!!Open_Sections.Margin}
              On_Toggle={() => Toggle_Section("Margin")}
            >
              <div className="grid grid-cols-2 gap-2">
                {Directions.map((Side) => (
                  <div key={Side} className="flex flex-col gap-1">
                    <span className="text-[10px] uppercase font-semibold text-muted-foreground">
                      {Side}
                    </span>
                    <input
                      type="number"
                      value={Config.Margin[Side]}
                      onChange={(Event) =>
                        Handle_Spacing_Update("Margin", Side, Number(Event.target.value))
                      }
                      className="w-full p-1 border border-border rounded bg-transparent text-xs"
                    />
                  </div>
                ))}
              </div>
            </Accordion_Item>
          </>
        )}

        {((Is_System_Design) || Design === "Default") && (
          <div className="pt-2">
            <Custom_Button
              Variant="Secondary"
              Label="Reset to Default"
              On_Click={() => {
                if (Is_System_Design) {
                  Update_Container_System_Override(
                    "Padding",
                    Default_Container_Configuration[Resolved_Theme].Padding
                  );
                  Update_Container_System_Override(
                    "Margin",
                    Default_Container_Configuration[Resolved_Theme].Margin
                  );
                } else {
                  Reset_Container_To_Defaults();
                }
              }}
            />
          </div>
        )}
      </div>

      <div className="md:col-span-5 flex flex-col gap-4 h-fit sticky top-4 bg-transparent">
        {Is_System_Design ? null : (
          <>
            <Container Theme="Light" Title="Light Theme Preview">
              <div className="space-y-4">
                <Custom_Button Variant="Primary" Label="Primary Button" />
                <Custom_Button Variant="Secondary" Label="Secondary Button" />
              </div>
            </Container>

            <Container Theme="Dark" Title="Dark Theme Preview">
              <div className="space-y-4">
                <Custom_Button Variant="Primary" Label="Primary Button" />
                <Custom_Button Variant="Secondary" Label="Secondary Button" />
              </div>
            </Container>
          </>
        )}
      </div>
    </div>
  );
}

export function Container_Appearance() {
  return <Container_Appearance_Content />;
}

export default Container_Appearance;
