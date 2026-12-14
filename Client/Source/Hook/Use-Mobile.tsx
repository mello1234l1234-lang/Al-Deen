import * as React from "react";

const MOBILE_BREAKPOINT = 768;
const Query = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`;

const Subscribe = (On_Change: () => void) => {
  const Media_Query_List = window.matchMedia(Query);
  Media_Query_List.addEventListener("change", On_Change);
  return () => Media_Query_List.removeEventListener("change", On_Change);
};

const Get_Snapshot = () => window.matchMedia(Query).matches;

// Klopt al bij de eerste render en volgt daarna schermwijzigingen.
export function Use_Is_Mobile() {
  return React.useSyncExternalStore(Subscribe, Get_Snapshot);
}