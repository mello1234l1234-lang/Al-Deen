import { useCallback, useState } from "react";
import type { Page_Transition_Type } from "./Types";

/* Eigen presets per transitietype, bewaard in localStorage.
   Een preset bevat de instellingen van het Light- en het Dark-thema. */

const Storage_Key = "Page_Transition_Presets";

export interface Page_Transition_Preset {
  Name: string;
  Configuration: {
    Light: Record<string, unknown>;
    Dark: Record<string, unknown>;
  };
}

type Store = Partial<Record<Page_Transition_Type, Page_Transition_Preset[]>>;

const Read_Store = (): Store => {
  try {
    const Raw = localStorage.getItem(Storage_Key);
    const Parsed = Raw ? JSON.parse(Raw) : {};
    return typeof Parsed === "object" && Parsed !== null ? Parsed : {};
  } catch {
    return {};
  }
};

const Write_Store = (Value: Store) => {
  try {
    localStorage.setItem(Storage_Key, JSON.stringify(Value));
  } catch {
    /* opslag vol of geblokkeerd: negeren */
  }
};

export const Use_Page_Transition_Presets = (Type: Page_Transition_Type) => {
  const [Store_State, Set_Store] = useState<Store>(Read_Store);

  const Presets = Store_State[Type] ?? [];

  const Save_Preset = useCallback(
    (Name: string, Configuration: Page_Transition_Preset["Configuration"]) => {
      Set_Store((Previous) => {
        const Others = (Previous[Type] ?? []).filter(
          (Preset) => Preset.Name !== Name
        );
        const Next: Store = {
          ...Previous,
          [Type]: [
            ...Others,
            { Name, Configuration: JSON.parse(JSON.stringify(Configuration)) },
          ],
        };
        Write_Store(Next);
        return Next;
      });
    },
    [Type]
  );

  const Delete_Preset = useCallback(
    (Name: string) => {
      Set_Store((Previous) => {
        const Next: Store = {
          ...Previous,
          [Type]: (Previous[Type] ?? []).filter((Preset) => Preset.Name !== Name),
        };
        Write_Store(Next);
        return Next;
      });
    },
    [Type]
  );

  return { Presets, Save_Preset, Delete_Preset };
};