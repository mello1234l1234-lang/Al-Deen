import { User, Bookmark, Layers } from "lucide-react";
import type { Appearance_Tab_Configuration } from "./Types";

export const APPEARANCE_TABS: Appearance_Tab_Configuration[] = [
  { id: "General", icon: <User className="h-3.5 w-3.5" />, label: "General" },
  { id: "Button", icon: <Bookmark className="h-3.5 w-3.5" />, label: "Button" },
  { id: "Page_Transition", icon: <Layers className="h-3.5 w-3.5" />, label: "Page Transition" },
];