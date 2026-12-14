import type { ReactNode } from "react";

export type Appearance_Subcategory = "General" | "Button" | "Page_Transition";

export interface Appearance_Tab_Configuration {
  id: Appearance_Subcategory;
  icon: ReactNode;
  label: string;
}

export interface Appearance_Section_Properties {
  Active_Subcategory: Appearance_Subcategory;
}