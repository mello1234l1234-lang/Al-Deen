import { Container_Configuration_Map } from "../Types";

export const Default_Container_Configuration: Container_Configuration_Map = {
  Light: {
    BG_Color: "#ffffff",
    Border_Radius: 24,
    Has_Border: false,
    Border_Color: "#000000",
    Shadow: "0 1px 3px rgba(15, 23, 42, 0.08), 0 1px 2px rgba(15, 23, 42, 0.04)",
    Title_In_Container: true,
    Title_Position: "Inside",
    Title_Align: "Right",
    Padding: { Top: 24, Right: 24, Bottom: 24, Left: 24 },
    Margin: { Top: 0, Right: 0, Bottom: 0, Left: 0 },
  },
  Dark: {
    BG_Color: "#010101",
    Border_Radius: 24,
    Has_Border: false,
    Border_Color: "rgb(255, 255, 255)",
    Shadow: "0 1px 3px rgba(0, 0, 0, 0.4)",
    Title_In_Container: true,
    Title_Position: "Inside",
    Title_Align: "Center",
    Padding: { Top: 24, Right: 24, Bottom: 24, Left: 24 },
    Margin: { Top: 0, Right: 0, Bottom: 0, Left: 0 },
  },
};