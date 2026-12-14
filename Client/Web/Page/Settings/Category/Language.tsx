import { Globe, Check } from "lucide-react";
import { Button } from "@Web/Component/UI/Button/Index";
import { Container } from "@Web/Component/UI/Container";
import { Use_Translation } from "@/Hook/Use-Translation";
import { Use_Page_Transition_Optional } from "@Web/Component/UI/Page_Transition/Provider";
import { Class_Names } from "@/Library/Utility";
import { Languages } from "../Constants";

export function Language_Section() {
  const { Current_Language, Set_Language } = Use_Translation();
  const Transition_State = Use_Page_Transition_Optional();

  const Is_Dark_Transition =
    Transition_State?.Cover_Is_Dark === true ||
    Transition_State?.Active_Transition_Theme === "Dark";

  return (
    <div
      className={Class_Names(
        "h-full p-4 transition-colors",
        Is_Dark_Transition ? "dark text-neutral-50" : "text-foreground"
      )}
    >
      <div className="space-y-2">
        {Languages.map((lang) => {
          const Is_Selected = Current_Language === lang.code;
          return (
            <Container
              key={lang.code}
              Theme={Is_Dark_Transition ? "Dark" : undefined}
              className={Class_Names(
                "!p-0 overflow-hidden",
                Is_Selected && "border-primary/60"
              )}
            >
              <Button
                Label={lang.name}
                Icon={<Globe className="h-4 w-4" />}
                Variant="Primary"
                Active={Is_Selected}
                Theme={Is_Dark_Transition ? "Dark" : undefined}
                On_Click={() => Set_Language(lang.code)}
                className="w-full justify-between py-3 px-4"
                fullWidth
              >
                {Is_Selected && <Check className="h-4 w-4" />}
              </Button>
            </Container>
          );
        })}
      </div>
    </div>
  );
}