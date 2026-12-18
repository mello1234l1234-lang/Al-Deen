import { useState } from "react";
import {
  Sun,
  Moon,
  Monitor,
  Check,
  Contrast,
  Volume2,
  Link2,
  ZoomIn,
  Sparkles,
  Minus,
  Plus,
} from "lucide-react";
import { Accordion_Item } from "@Web/Component/UI/Accordion/Index";
import { Button } from "@Web/Component/UI/Button/Index";
import { Container } from "@Web/Component/UI/Container/Index";
import { Switch } from "@Web/Component/UI/Switch";
import {
  Use_UI,
  UI_Text_Scale_Min,
  UI_Text_Scale_Max,
} from "@Web/Context/UI";

/* ---------------------------------------------------------- */
/* Thema                                                      */
/* ---------------------------------------------------------- */

const Themes = [
  { id: "light", label: "Light", description: "Bright, clean interface", icon: Sun },
  { id: "dark", label: "Dark", description: "Easier on the eyes at night", icon: Moon },
  { id: "auto", label: "System", description: "Match your device setting", icon: Monitor },
] as const;

/* ---------------------------------------------------------- */
/* Gedeelde rij voor de schakelaars                           */
/* ---------------------------------------------------------- */

const Row_Container_Style: React.CSSProperties = {
  paddingTop: 0,
  paddingRight: 0,
  paddingBottom: 0,
  paddingLeft: 0,
  overflow: "hidden",
};

interface Row_Properties {
  icon: React.ElementType;
  title: string;
  description: string;
  children: React.ReactNode;
}

function Row({ icon: Icon, title, description, children }: Row_Properties) {
  return (
    <Container Style_Properties={Row_Container_Style}>
      <div className="flex items-start justify-between gap-3 py-3 px-4">
        <div className="flex items-start gap-3 min-w-0">
          <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">{title}</p>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
        </div>
        <div className="shrink-0 flex items-center">{children}</div>
      </div>
    </Container>
  );
}

/* ---------------------------------------------------------- */
/* Tekstgrootte                                               */
/* ---------------------------------------------------------- */

const Scale_Step = 0.05;
const Small_Button_Size = 32;

// De padding uit de knop-config is te groot voor een knop van 32px.
const No_Padding = {
  paddingTop: 0,
  paddingRight: 0,
  paddingBottom: 0,
  paddingLeft: 0,
};

/* ---------------------------------------------------------- */
/* Sectie                                                     */
/* ---------------------------------------------------------- */

export function Theme_Section() {
  const {
    theme,
    Set_Theme,
    High_Contrast,
    Set_High_Contrast,
    Reduce_Motion,
    Set_Reduce_Motion,
    Underline_Links,
    Set_Underline_Links,
    Screen_Reader_Hints,
    Set_Screen_Reader_Hints,
    UI_Text_Scale,
    Set_UI_Text_Scale,
  } = Use_UI();

  const [Open_Sections, set_Open_Sections] = useState({
    Theme: true,
    Accessibility: true,
  });

  const Percentage = Math.round(UI_Text_Scale * 100);
  const At_Min = UI_Text_Scale <= UI_Text_Scale_Min;
  const At_Max = UI_Text_Scale >= UI_Text_Scale_Max;

  return (
    <div className="flex flex-col gap-4">
      {/* Thema */}
      <Accordion_Item
        Title="Theme"
        IsOpen={Open_Sections.Theme}
        On_Toggle={() =>
          set_Open_Sections((Prev) => ({ ...Prev, Theme: !Prev.Theme }))
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Choose how the app looks. System follows your device preference.
          </p>

          <div className="flex flex-col gap-2" role="radiogroup" aria-label="Theme">
            {Themes.map((t) => {
              const Icon = t.icon;
              const Is_Selected = theme === t.id;

              return (
                <Container
                  key={t.id}
                  Style_Properties={{
                    ...Row_Container_Style,
                    ...(Is_Selected
                      ? { border: "1px solid var(--primary)" }
                      : undefined),
                  }}
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={Is_Selected}
                    onClick={() => Set_Theme(t.id)}
                    className="w-full flex items-center justify-between gap-3 py-3 px-4 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium text-foreground">{t.label}</p>
                        <p className="text-xs text-muted-foreground">{t.description}</p>
                      </div>
                    </div>
                    {Is_Selected && <Check className="h-4 w-4 text-primary" />}
                  </button>
                </Container>
              );
            })}
          </div>
        </div>
      </Accordion_Item>

      {/* Accessibility */}
      <Accordion_Item
        Title="Accessibility"
        IsOpen={Open_Sections.Accessibility}
        On_Toggle={() =>
          set_Open_Sections((Prev) => ({
            ...Prev,
            Accessibility: !Prev.Accessibility,
          }))
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Adjust the interface to be easier to see, hear, and navigate.
          </p>

          <div className="flex flex-col gap-2">
            <Row
              icon={Contrast}
              title="High Contrast"
              description="Bold borders and stronger separation between elements."
            >
              <Switch
                checked={High_Contrast}
                onCheckedChange={Set_High_Contrast}
                aria-label="Toggle high contrast"
              />
            </Row>

            <Row
              icon={Volume2}
              title="Screen Reader Hints"
              description="Add extra spoken descriptions for actions and controls."
            >
              <Switch
                checked={Screen_Reader_Hints}
                onCheckedChange={Set_Screen_Reader_Hints}
                aria-label="Toggle screen reader hints"
              />
            </Row>

            <Row
              icon={Sparkles}
              title="Reduce Motion"
              description="Minimize animations, transitions and parallax effects."
            >
              <Switch
                checked={Reduce_Motion}
                onCheckedChange={Set_Reduce_Motion}
                aria-label="Toggle reduce motion"
              />
            </Row>

            <Row
              icon={Link2}
              title="Underline Links"
              description="Always show underlines so links are easier to spot."
            >
              <Switch
                checked={Underline_Links}
                onCheckedChange={Set_Underline_Links}
                aria-label="Toggle underline links"
              />
            </Row>

            <Container Style_Properties={Row_Container_Style}>
              <div className="flex items-start justify-between gap-3 py-3 px-4">
                <div className="flex items-start gap-3 min-w-0">
                  <ZoomIn className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">Text Size</p>
                    <p className="text-xs text-muted-foreground">
                      Scale interface text. Current: {Percentage}%
                    </p>
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-2">
                  <div className="shrink-0" style={{ width: Small_Button_Size }}>
                    <Button
                      Icon={<Minus className="h-3.5 w-3.5" />}
                      On_Click={() => Set_UI_Text_Scale(UI_Text_Scale - Scale_Step)}
                      Height={Small_Button_Size}
                      Width={Small_Button_Size}
                      aria-label="Decrease text size"
                      Style_Properties={{ ...No_Padding, opacity: At_Min ? 0.4 : 1 }}
                    />
                  </div>

                  <div className="shrink-0" style={{ width: 80 }}>
                    <Button
                      Label="Reset"
                      On_Click={() => Set_UI_Text_Scale(1)}
                      Height={Small_Button_Size}
                      Width={80}
                      aria-label="Reset text size"
                      Style_Properties={{
                        ...No_Padding,
                        paddingLeft: 8,
                        paddingRight: 8,
                      }}
                    />
                  </div>

                  <div className="shrink-0" style={{ width: Small_Button_Size }}>
                    <Button
                      Icon={<Plus className="h-3.5 w-3.5" />}
                      On_Click={() => Set_UI_Text_Scale(UI_Text_Scale + Scale_Step)}
                      Height={Small_Button_Size}
                      Width={Small_Button_Size}
                      aria-label="Increase text size"
                      Style_Properties={{ ...No_Padding, opacity: At_Max ? 0.4 : 1 }}
                    />
                  </div>
                </div>
              </div>
            </Container>
          </div>
        </div>
      </Accordion_Item>
    </div>
  );
}