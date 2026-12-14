import React, { useState, useCallback, useMemo } from "react";
import { Use_UI, UI, Deep_Merge } from "@Web/Context/UI";
import {
  Button_Variant,
  Button_State,
  Theme_Mode,
  Button_Configuration_Map,
  Gooey_Default_Configuration,
  Gooey_Hover_Configuration,
  Gooey_Active_Configuration,
} from "@Web/Component/UI/Button/Types";
import { Default_Button_Configuration } from "@Web/Component/UI/Button/Preset/Default";
import { Glassmorphism_Button_Configuration } from "@Web/Component/UI/Button/Preset/Glassmorphism";
import { Flat_Button_Configuration } from "@Web/Component/UI/Button/Preset/Flat";
import { Gooey_Configuration } from "@Web/Component/UI/Button/Fluid";
import { Button as CustomButton } from "@Web/Component/UI/Button/Index";
import { Accordion_Item } from "@Web/Component/UI/Accordion/Index";

const HEX_REGEX = /^#[0-9a-fA-F]{6}$/;

function Safe_Color_Input(
  props: React.InputHTMLAttributes<HTMLInputElement> & { Fallback?: string }
) {
  const { value, Fallback = "#000000", ...Rest } = props;
  const String_Value = typeof value === "string" ? value : "";
  const Safe_Value = HEX_REGEX.test(String_Value) ? String_Value : Fallback;

  if (String_Value && !HEX_REGEX.test(String_Value)) {
    console.warn(
      "Niet-hex kleur opgevangen voor input[type=color]:",
      String_Value,
      "-> fallback:",
      Safe_Value
    );
  }

  return <input type="color" {...Rest} value={Safe_Value} />;
}

const Variants: Button_Variant[] = ["Primary", "Secondary"];
const States: Button_State[] = ["Default", "Hover", "Active"];
const Directions = ["Top", "Right", "Bottom", "Left"] as const;

type Preset_Option = "Default" | "Glassmorphism" | "Flat";

const Presets: Record<Preset_Option, Button_Configuration_Map> = {
  Default: Default_Button_Configuration,
  Glassmorphism: Glassmorphism_Button_Configuration,
  Flat: Flat_Button_Configuration,
};

// Sorteert de sleutels en laat lege waarden weg, zodat de volgorde en
// een lege Glass_Inner_Shadow de vergelijking niet verstoren.
const Normalize = (Value: unknown): unknown => {
  if (Array.isArray(Value)) return Value.map(Normalize);

  if (typeof Value === "object" && Value !== null) {
    const Result: Record<string, unknown> = {};

    for (const Key of Object.keys(Value).sort()) {
      const Item = (Value as Record<string, unknown>)[Key];

      if (Item === undefined) continue;
      if (Key === "Glass_Inner_Shadow" && Item === "") continue;

      Result[Key] = Normalize(Item);
    }

    return Result;
  }

  return Value;
};

// Beide kanten gaan door dezelfde merge als bij het laden uit localStorage.
// Anders verschilt een preset van de opgeslagen versie (ontbrekende
// Gooey-velden worden bij het laden aangevuld uit Default).
const Is_Same_Configuration = (
  A: Button_Configuration_Map,
  B: Button_Configuration_Map
): boolean =>
  JSON.stringify(Normalize(Deep_Merge(Default_Button_Configuration, A))) ===
  JSON.stringify(Normalize(Deep_Merge(Default_Button_Configuration, B)));

type All_Gooey_Fields = Gooey_Default_Configuration &
  Gooey_Hover_Configuration &
  Gooey_Active_Configuration;

type Fluid_Number_Key = Exclude<keyof All_Gooey_Fields, "Enabled" | "Draw_Body">;

interface Fluid_Field {
  Key: Fluid_Number_Key;
  Label: string;
  Min: number;
  Max: number;
  Step: number;
}

const Fluid_Groups: { Title: string; Fields: Fluid_Field[] }[] = [
  {
    Title: "Shape",
    Fields: [
      { Key: "Canvas_Padding", Label: "Canvas Padding", Min: 0, Max: 100, Step: 1 },
      { Key: "Wave_Amplitude", Label: "Wave Amplitude (hover)", Min: 0, Max: 10, Step: 0.1 },
      { Key: "Rest_Outline_Amplitude", Label: "Rest Amplitude", Min: 0, Max: 5, Step: 0.1 },
      { Key: "Wave_Frequency", Label: "Wave Frequency", Min: 0, Max: 0.2, Step: 0.01 },
      { Key: "Scale_Breathe_Amplitude", Label: "Breathe Amplitude", Min: 0, Max: 0.2, Step: 0.01 },
    ],
  },
  {
    Title: "Droplets",
    Fields: [
      { Key: "Droplet_Min_Radius", Label: "Min Radius", Min: 0, Max: 30, Step: 1 },
      { Key: "Droplet_Max_Radius", Label: "Max Radius", Min: 0, Max: 40, Step: 1 },
      { Key: "Friction", Label: "Friction", Min: 0, Max: 1, Step: 0.01 },
      { Key: "Attraction", Label: "Attraction", Min: 0, Max: 0.2, Step: 0.005 },
      { Key: "Attraction_Jitter", Label: "Attraction Jitter", Min: 0, Max: 0.2, Step: 0.005 },
    ],
  },
  {
    Title: "Spring (Press)",
    Fields: [
      { Key: "Press_Scale_X", Label: "Press Scale X", Min: 0.5, Max: 1.5, Step: 0.01 },
      { Key: "Press_Scale_Y", Label: "Press Scale Y", Min: 0.5, Max: 1.5, Step: 0.01 },
      { Key: "Spring_Stiffness", Label: "Spring Stiffness", Min: 0, Max: 0.5, Step: 0.01 },
      { Key: "Spring_Damping", Label: "Spring Damping", Min: 0, Max: 1, Step: 0.01 },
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

function Button_Appearance_Content() {
  const {
    Button_Customization = Default_Button_Configuration,
    Resolved_Theme,
    Update_Button_Single_Property,
    Set_Button_Full_Configuration,
    Reset_To_Defaults,
  } = Use_UI();

  const [Open_Preset, Set_Open_Preset] = useState<boolean>(true);
  const [Open_Variant, Set_Open_Variant] = useState<Button_Variant | null>("Primary");
  const [Open_Sub_State, Set_Open_Sub_State] = useState<string | null>("Primary-Default");
  const [Open_Sub_Sections, Set_Open_Sub_Sections] = useState<Record<string, boolean>>({});

  const Active_Theme_Mode: Theme_Mode = Resolved_Theme;

  const Selected_Preset = useMemo<Preset_Option | null>(() => {
    const Names = Object.keys(Presets) as Preset_Option[];

    return (
      Names.find((Name) =>
        Is_Same_Configuration(Button_Customization, Presets[Name])
      ) ?? null
    );
  }, [Button_Customization]);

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
      Update_Button_Single_Property?.(Active_Theme_Mode, Variant, State, Key, Value);
    },
    [Update_Button_Single_Property, Active_Theme_Mode]
  );

  const Handle_Select_Preset = useCallback(
    (Preset: Preset_Option) => {
      if (Preset === "Default") {
        Reset_To_Defaults();
      } else {
        Set_Button_Full_Configuration(Presets[Preset]);
      }
    },
    [Reset_To_Defaults, Set_Button_Full_Configuration]
  );

  const Handle_Reset = Reset_To_Defaults;

  const Toggle_Sub_Section = useCallback((Key: string) => {
    Set_Open_Sub_Sections((Prev) => ({ ...Prev, [Key]: !Prev[Key] }));
  }, []);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 w-full bg-transparent">
      <div className="md:col-span-7 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-border">
          <span className="text-sm font-semibold">Button Settings</span>
          <button
            onClick={Handle_Reset}
            className="px-3 py-1.5 text-xs font-medium bg-red-600/10 hover:bg-red-600/20 text-red-500 rounded-md transition-colors border border-red-500/20 cursor-pointer"
          >
            Reset to Defaults
          </button>
        </div>

        {/* Presets Accordion */}
        <Accordion_Item
          Title="Presets"
          IsOpen={Open_Preset}
          On_Toggle={() => Set_Open_Preset((Prev) => !Prev)}
        >
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => Handle_Select_Preset("Default")}
              className={`p-2.5 text-xs font-medium rounded-lg border text-center transition-all cursor-pointer ${
                Selected_Preset === "Default"
                  ? "bg-foreground text-background border-foreground shadow-sm font-semibold"
                  : "bg-muted/30 border-border hover:bg-muted text-foreground"
              }`}
            >
              Default
            </button>

            <button
              onClick={() => Handle_Select_Preset("Glassmorphism")}
              className={`p-2.5 text-xs font-medium rounded-lg border text-center transition-all cursor-pointer ${
                Selected_Preset === "Glassmorphism"
                  ? "bg-foreground text-background border-foreground shadow-sm font-semibold"
                  : "bg-muted/30 border-border hover:bg-muted text-foreground opacity-60 hover:opacity-100"
              }`}
            >
              Glassmorphism
            </button>

            <button
              onClick={() => Handle_Select_Preset("Flat")}
              className={`p-2.5 text-xs font-medium rounded-lg border text-center transition-all cursor-pointer ${
                Selected_Preset === "Flat"
                  ? "bg-foreground text-background border-foreground shadow-sm font-semibold"
                  : "bg-muted/30 border-border hover:bg-muted text-foreground opacity-60 hover:opacity-100"
              }`}
            >
              Flat
            </button>
          </div>
        </Accordion_Item>

        {/* Variants */}
        {Variants.map((Variant) => (
          <Accordion_Item
            key={Variant}
            Title={`${Variant} Variant`}
            IsOpen={Open_Variant === Variant}
            On_Toggle={() => Set_Open_Variant((Prev) => (Prev === Variant ? null : Variant))}
          >
            {States.map((State) => {
              const Sub_Key = `${Variant}-${State}`;
              const Default_Config =
                Default_Button_Configuration[Active_Theme_Mode][Variant][State];
              const Config =
                Button_Customization?.[Active_Theme_Mode]?.[Variant]?.[State] || Default_Config;

              const Gooey: All_Gooey_Fields = {
                ...(Default_Config.Gooey as All_Gooey_Fields),
                ...(Config.Gooey as All_Gooey_Fields),
              };

              return (
                <Accordion_Item
                  key={State}
                  Title={`${State} State`}
                  IsOpen={Open_Sub_State === Sub_Key}
                  On_Toggle={() =>
                    Set_Open_Sub_State((Prev) => (Prev === Sub_Key ? null : Sub_Key))
                  }
                  Size="small"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium">BG Color</label>
                      <Safe_Color_Input
                        value={Config.BG_Color}
                        Fallback="#000000"
                        onChange={(E) => Handle_Update(Variant, State, "BG_Color", E.target.value)}
                        className="w-6 h-6 rounded cursor-pointer border-none bg-transparent"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium">Text Color</label>
                      <Safe_Color_Input
                        value={Config.Text_Color}
                        Fallback="#ffffff"
                        onChange={(E) =>
                          Handle_Update(Variant, State, "Text_Color", E.target.value)
                        }
                        className="w-6 h-6 rounded cursor-pointer border-none bg-transparent"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-sm font-medium">
                        <span>Border Radius</span>
                        <span>{Config.Border_Radius}px</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="50"
                        value={Config.Border_Radius}
                        onChange={(E) =>
                          Handle_Update(Variant, State, "Border_Radius", Number(E.target.value))
                        }
                        className="w-full accent-foreground"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium">Has Border</label>
                      <input
                        type="checkbox"
                        checked={Config.Has_Border}
                        onChange={(E) =>
                          Handle_Update(Variant, State, "Has_Border", E.target.checked)
                        }
                        className="h-4 w-4 rounded accent-foreground cursor-pointer"
                      />
                    </div>

                    {Config.Has_Border && (
                      <div className="flex items-center justify-between">
                        <label className="text-sm font-medium">Border Color</label>
                        <Safe_Color_Input
                          value={Config.Border_Color}
                          Fallback="#000000"
                          onChange={(E) =>
                            Handle_Update(Variant, State, "Border_Color", E.target.value)
                          }
                          className="w-6 h-6 rounded cursor-pointer border-none bg-transparent"
                        />
                      </div>
                    )}

                    {/* Schaduw */}
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium">Has Shadow</label>
                      <input
                        type="checkbox"
                        checked={Config.Has_Shadow ?? false}
                        onChange={(E) =>
                          Handle_Update(Variant, State, "Has_Shadow", E.target.checked)
                        }
                        className="h-4 w-4 rounded accent-foreground cursor-pointer"
                      />
                    </div>

                    {Config.Has_Shadow && (
                      <div className="flex flex-col gap-1">
                        <label className="text-sm font-medium">Shadow Value</label>
                        <input
                          type="text"
                          value={Config.Shadow || ""}
                          onChange={(E) =>
                            Handle_Update(Variant, State, "Shadow", E.target.value)
                          }
                          placeholder="e.g., 0px 4px 12px rgba(0,0,0,0.1)"
                          className="w-full p-1.5 border border-border rounded bg-transparent text-xs"
                        />
                      </div>
                    )}

                    {/* Inner shadow (glass) */}
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium">Has Inner Shadow</label>
                      <input
                        type="checkbox"
                        checked={!!Config.Glass_Inner_Shadow}
                        onChange={(E) =>
                          Handle_Update(
                            Variant,
                            State,
                            "Glass_Inner_Shadow",
                            E.target.checked
                              ? Glassmorphism_Button_Configuration[Active_Theme_Mode][Variant][State]
                                  .Glass_Inner_Shadow
                              : ""
                          )
                        }
                        className="h-4 w-4 rounded accent-foreground cursor-pointer"
                      />
                    </div>

                    {!!Config.Glass_Inner_Shadow && (
                      <div className="flex flex-col gap-1">
                        <label className="text-sm font-medium">Inner Shadow Value</label>
                        <textarea
                          rows={3}
                          value={Config.Glass_Inner_Shadow}
                          onChange={(E) =>
                            Handle_Update(Variant, State, "Glass_Inner_Shadow", E.target.value)
                          }
                          placeholder="e.g., inset 0 0 4px 1px rgba(255,255,255,0.7)"
                          className="w-full p-1.5 border border-border rounded bg-transparent text-xs"
                        />
                      </div>
                    )}

                    {/* Backdrop blur (glass) */}
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium">Has Backdrop Blur</label>
                      <input
                        type="checkbox"
                        checked={!!Config.Glass_Backdrop_Filter}
                        onChange={(E) =>
                          Handle_Update(
                            Variant,
                            State,
                            "Glass_Backdrop_Filter",
                            E.target.checked
                              ? Glassmorphism_Button_Configuration[Active_Theme_Mode][Variant][State]
                                  .Glass_Backdrop_Filter || "blur(10px)"
                              : ""
                          )
                        }
                        className="h-4 w-4 rounded accent-foreground cursor-pointer"
                      />
                    </div>

                    {!!Config.Glass_Backdrop_Filter && (
                      <div className="flex flex-col gap-1">
                        <label className="text-sm font-medium">Backdrop Filter Value</label>
                        <input
                          type="text"
                          value={Config.Glass_Backdrop_Filter}
                          onChange={(E) =>
                            Handle_Update(Variant, State, "Glass_Backdrop_Filter", E.target.value)
                          }
                          placeholder="e.g., blur(10px)"
                          className="w-full p-1.5 border border-border rounded bg-transparent text-xs"
                        />
                      </div>
                    )}

                    {/* Transparency */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm font-medium">
                        <span>Transparency (Opacity)</span>
                        <span>{Config.Transparency ?? 1}</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={Config.Transparency ?? 1}
                        onChange={(E) =>
                          Handle_Update(Variant, State, "Transparency", Number(E.target.value))
                        }
                        className="w-full accent-foreground"
                      />
                    </div>

                    {/* Cursor */}
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium">Cursor</label>
                      <select
                        value={Config.Cursor || "pointer"}
                        onChange={(E) =>
                          Handle_Update(Variant, State, "Cursor", E.target.value as any)
                        }
                        className="p-1 border border-border rounded bg-transparent text-xs cursor-pointer"
                      >
                        <option value="pointer" className="bg-background">pointer</option>
                        <option value="default" className="bg-background">default</option>
                        <option value="not-allowed" className="bg-background">not-allowed</option>
                        <option value="wait" className="bg-background">wait</option>
                      </select>
                    </div>

                    {/* Transform */}
                    <div className="flex flex-col gap-1">
                      <label className="text-sm font-medium">Transform</label>
                      <input
                        type="text"
                        value={Config.Transform || "scale(1)"}
                        onChange={(E) =>
                          Handle_Update(Variant, State, "Transform", E.target.value)
                        }
                        placeholder="e.g., scale(1) rotate(0deg)"
                        className="w-full p-1.5 border border-border rounded bg-transparent text-xs"
                      />
                    </div>
                  </div>

                  <Accordion_Item
                    Title="Gooey Effect"
                    IsOpen={!!Open_Sub_Sections[`${Sub_Key}-gooey`]}
                    On_Toggle={() => Toggle_Sub_Section(`${Sub_Key}-gooey`)}
                    Size="small"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-sm font-medium">Enabled</label>
                        <input
                          type="checkbox"
                          checked={Gooey.Enabled}
                          onChange={(E) =>
                            Handle_Update(Variant, State, "Gooey", {
                              ...Gooey,
                              Enabled: E.target.checked,
                            } as Gooey_Configuration)
                          }
                          className="h-4 w-4 rounded accent-foreground cursor-pointer"
                        />
                      </div>

                      {Gooey.Enabled && (
                        <>
                          <div className="space-y-1">
                            <div className="flex justify-between text-sm font-medium">
                              <span>Blur</span>
                              <span>{Gooey.Blur}</span>
                            </div>
                            <input
                              type="range"
                              min="1"
                              max="20"
                              value={Gooey.Blur}
                              onChange={(E) =>
                                Handle_Update(Variant, State, "Gooey", {
                                  ...Gooey,
                                  Blur: Number(E.target.value),
                                } as Gooey_Configuration)
                              }
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-1">
                            <div className="flex justify-between text-sm font-medium">
                              <span>Contrast</span>
                              <span>{Gooey.Contrast}</span>
                            </div>
                            <input
                              type="range"
                              min="1"
                              max="50"
                              value={Gooey.Contrast}
                              onChange={(E) =>
                                Handle_Update(Variant, State, "Gooey", {
                                  ...Gooey,
                                  Contrast: Number(E.target.value),
                                } as Gooey_Configuration)
                              }
                              className="w-full"
                            />
                          </div>

                          <div className="flex items-center justify-between">
                            <label className="text-sm font-medium">Draw Body</label>
                            <input
                              type="checkbox"
                              checked={Gooey.Draw_Body}
                              onChange={(E) =>
                                Handle_Update(Variant, State, "Gooey", {
                                  ...Gooey,
                                  Draw_Body: E.target.checked,
                                } as Gooey_Configuration)
                              }
                              className="h-4 w-4 rounded accent-foreground cursor-pointer"
                            />
                          </div>

                          {Fluid_Groups.map((Group) => (
                            <div
                              key={Group.Title}
                              className="space-y-2 pt-2 border-t border-border"
                            >
                              <span className="text-[10px] uppercase font-semibold text-muted-foreground">
                                {Group.Title}
                              </span>
                              {Group.Fields.map((Field) => (
                                <div key={Field.Key} className="space-y-1">
                                  <div className="flex justify-between text-sm font-medium">
                                    <span>{Field.Label}</span>
                                    <span>{Gooey[Field.Key]}</span>
                                  </div>
                                  <input
                                    type="range"
                                    min={Field.Min}
                                    max={Field.Max}
                                    step={Field.Step}
                                    value={Gooey[Field.Key]}
                                    onChange={(E) =>
                                      Handle_Update(Variant, State, "Gooey", {
                                        ...Gooey,
                                        [Field.Key]: Number(E.target.value),
                                      } as Gooey_Configuration)
                                    }
                                    className="w-full accent-foreground"
                                  />
                                </div>
                              ))}
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  </Accordion_Item>

                  <Accordion_Item
                    Title="Padding (Inner)"
                    IsOpen={!!Open_Sub_Sections[`${Sub_Key}-padding`]}
                    On_Toggle={() => Toggle_Sub_Section(`${Sub_Key}-padding`)}
                    Size="small"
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
                            onChange={(E) =>
                              Handle_Update(Variant, State, "Padding", {
                                ...Config.Padding,
                                [Side]: Number(E.target.value),
                              })
                            }
                            className="w-full p-1 border border-border rounded bg-transparent text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </Accordion_Item>

                  <Accordion_Item
                    Title="Margin (Outer)"
                    IsOpen={!!Open_Sub_Sections[`${Sub_Key}-margin`]}
                    On_Toggle={() => Toggle_Sub_Section(`${Sub_Key}-margin`)}
                    Size="small"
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
                            onChange={(E) =>
                              Handle_Update(Variant, State, "Margin", {
                                ...Config.Margin,
                                [Side]: Number(E.target.value),
                              })
                            }
                            className="w-full p-1 border border-border rounded bg-transparent text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </Accordion_Item>
                </Accordion_Item>
              );
            })}
          </Accordion_Item>
        ))}
      </div>

      <div className="md:col-span-5 flex flex-col items-center justify-center p-6 rounded-xl border border-border bg-transparent gap-4 h-fit sticky top-4">
        <h3 className="w-full text-center text-sm font-semibold mb-4 text-muted-foreground">
          Preview Buttons
        </h3>
        <div className="w-full flex flex-col items-center space-y-8">
          <CustomButton Variant="Primary" Label="Primary Button" />
          <CustomButton Variant="Secondary" Label="Secondary Button" />
        </div>
      </div>
    </div>
  );
}

export function Button_Appearance() {
  return (
      <Button_Appearance_Content />
  );
}

export default Button_Appearance;