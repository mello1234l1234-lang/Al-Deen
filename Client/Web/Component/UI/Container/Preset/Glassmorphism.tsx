import { Container_Configuration_Map } from "../Types";

export const Glassmorphism_Container_Configuration: Container_Configuration_Map = {
  Light: {
    BG_Color: "rgba(255, 255, 255, 0.35)",
    Border_Radius: 28,
    Has_Border: true,
    Border_Color: "rgba(0, 0, 0, 0.12)",
    Shadow:
      "0 12px 24px -6px rgba(0, 0, 0, 0.18), 0 4px 8px -2px rgba(0, 0, 0, 0.08)",
    Glass_Inner_Shadow:
      "inset 0 2px 3px rgba(255, 255, 255, 0.9), inset 0 -2px 4px rgba(0, 0, 0, 0.12)",
    Glass_Backdrop_Filter: "blur(16px) saturate(140%)",
    Padding: { Top: 24, Right: 24, Bottom: 24, Left: 24 },
    Margin: { Top: 0, Right: 0, Bottom: 0, Left: 0 },
  },
  Dark: {
    BG_Color: "rgba(17, 17, 17, 0.35)",
    Border_Radius: 28,
    Has_Border: true,
    Border_Color: "rgba(255, 255, 255, 0.12)",
    Shadow: "0 12px 24px -6px rgba(0, 0, 0, 0.45)",
    Glass_Inner_Shadow:
      "inset 1px 1px 0px -1px rgba(255, 255, 255, 0.5), inset 0 0 3px 1px rgba(255, 255, 255, 0.35)",
    Glass_Backdrop_Filter: "blur(16px) saturate(140%)",
    Padding: { Top: 24, Right: 24, Bottom: 24, Left: 24 },
    Margin: { Top: 0, Right: 0, Bottom: 0, Left: 0 },
  },
};