import { Globe, Check } from "lucide-react";
import { Button } from "@Web/Component/UI/Button/Index";
import { Use_Translation } from "@/Hook/Use-Translation";
import { Languages } from "../Constants";

export function Language_Section() {
  const { Current_Language, Set_Language } = Use_Translation();

  return (
    <div className="h-full space-y-2">
      {Languages.map((lang) => {
        const Is_Selected = Current_Language === lang.code;

        return (
          <Button
            key={lang.code}
            Label={lang.name}
            Icon={
              Is_Selected ? (
                <Check className="h-4 w-4" />
              ) : (
                <Globe className="h-4 w-4" />
              )
            }
            Variant="Primary"
            Active={Is_Selected}
            On_Click={() => Set_Language(lang.code)}
          />
        );
      })}
    </div>
  );
}

export default Language_Section;