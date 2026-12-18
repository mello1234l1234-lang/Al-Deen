import type { ElementType, ReactNode } from "react";

export type Settings_Category =
  | "Language"
  | "Accessibility"
  | "Account"
  | "Aid"
  | "Appearance"
  | "Quran"
  | "Hadith";

export type Account_Subcategory =
  | "Profile"
  | "Bookmarks"
  | "Notes"
  | "History";

export type Aid_Subcategory = "Dua" | "PrayerTimes";

export type Appearance_Subcategory = "Element" | "General" | "Page_Transition";

export type Appearance_Element =
  | "Button"
  | "Segmented_Control"
  | "Container"
  | "Accordion";

export type Quran_Subcategory =
  | "Arabic"
  | "Audio"
  | "Hifz"
  | "Layout"
  | "Surah-Info"
  | "Tafsir"
  | "Translation"
  | "Transliteration"
  | "WBW";

export type Hadith_Subcategory =
  | "Arabic"
  | "Translation"
  | "Transliteration"
  | "WBW";

export type Settings_Subcategory =
  | Account_Subcategory
  | Aid_Subcategory
  | Appearance_Subcategory
  | Appearance_Element
  | Quran_Subcategory
  | Hadith_Subcategory
  | string;

export interface Settings_Category_Config {
  id: Settings_Category;
  label: string;
  icon: ElementType;
  has_subcategories?: boolean;
}

export interface Settings_Subcategory_Config {
  id: Settings_Subcategory;
  label: string;
  icon?: ReactNode;
  children?: Settings_Subcategory_Config[];
}
