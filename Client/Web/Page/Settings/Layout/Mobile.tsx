import { useState, useEffect, useMemo, type MouseEvent } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Scroll_Area } from "@Web/Component/UI/Scroll-Area";
import { Button } from "@Web/Component/UI/Button/Index";
import { Use_Transition_Navigate } from "@Web/Component/UI/Page_Transition/Provider";
import { Get_Subcategories, Settings_Categories } from "../Constants";
import type { Settings_Category } from "../Types";

type Listener = () => void;

type Modal_State = {
  title: string;
  Show_Back_Button: boolean;
  Go_Back: () => void;
  Close_Picker: () => void;
};

let store_title = "Settings";
let store_show_back_button = false;
let store_go_back_function: (() => void) | null = null;
let store_close_function: (() => void) | null = null;
let store_is_search_mode = false;
let store_on_exit_search_function: (() => void) | null = null;
let store_search_query = "";
let store_ignore_sync = false;
let modal_stack: Modal_State[] = [];

const listeners = new Set<Listener>();
const search_listeners = new Set<Listener>();

export const Mobile_Settings_Store = {
  getState() {
    return {
      title: store_title,
      Show_Back_Button: store_show_back_button,
      Is_Search_Mode: store_is_search_mode,
      Ignore_Sync: store_ignore_sync,
    };
  },
  Set_State(
    New_Title: string,
    New_Show_Back: boolean,
    New_Go_Back: () => void,
    New_Close: () => void,
    New_Ignore_Sync?: boolean
  ) {
    store_title = New_Title;
    store_show_back_button = New_Show_Back;
    store_go_back_function = New_Go_Back;
    store_close_function = New_Close;
    if (New_Ignore_Sync !== undefined) store_ignore_sync = New_Ignore_Sync;
    listeners.forEach((listener) => listener());
  },
  Push_Modal(
    title: string,
    Show_Back_Button: boolean,
    onBack: () => void,
    On_Close: () => void
  ) {
    modal_stack.push({
      title: this.getState().title,
      Show_Back_Button: this.getState().Show_Back_Button,
      Go_Back: store_go_back_function || (() => {}),
      Close_Picker: store_close_function || (() => {}),
    });
    this.Set_State(title, Show_Back_Button, onBack, On_Close, true);
  },
  Pop_Modal() {
    const Previous = modal_stack.pop();
    if (Previous) {
      this.Set_State(
        Previous.title,
        Previous.Show_Back_Button,
        Previous.Go_Back,
        Previous.Close_Picker,
        false
      );
    } else {
      this.Set_State("Settings", false, () => {}, () => {}, false);
    }
  },
  Enter_Search_Mode(onExit: () => void) {
    store_is_search_mode = true;
    store_on_exit_search_function = onExit;
    listeners.forEach((listener) => listener());
  },
  Exit_Search_Mode() {
    store_is_search_mode = false;
    store_on_exit_search_function?.();
    store_on_exit_search_function = null;
    store_search_query = "";
    search_listeners.forEach((l) => l());
    listeners.forEach((listener) => listener());
  },
  Set_Search_Query(query: string) {
    store_search_query = query;
    search_listeners.forEach((l) => l());
  },
  Get_Search_Query() {
    return store_search_query;
  },
  Go_Back() {
    store_go_back_function?.();
  },
  Close_Picker() {
    store_close_function?.();
  },
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  Subscribe_Search(listener: Listener) {
    search_listeners.add(listener);
    return () => {
      search_listeners.delete(listener);
    };
  },
};

interface Mobile_Properties {
  On_Close: () => void;
  children: React.ReactNode;
}

const Get_Path = (Category: Settings_Category, Subcategory?: string) =>
  Subcategory
    ? `/Settings/${Category}/${Subcategory}`
    : `/Settings/${Category}`;

export function Mobile({ On_Close, children }: Mobile_Properties) {
  // De URL bepaalt de weergave:
  // /Settings -> categorieën, /Settings/X -> subcategorieën of inhoud,
  // /Settings/X/Y -> inhoud.
  const { category, subcategory } = useParams();
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  const Transition_Navigate = Use_Transition_Navigate();

  const Category = Settings_Categories.find((c) => c.id === category);
  const Subcategories = Category?.has_subcategories
    ? Get_Subcategories(Category.id)
    : [];
  const Subcategory = Subcategories.find((s) => s.id === subcategory);

  const View = !Category
    ? "categories"
    : Subcategories.length > 0 && !Subcategory
      ? "subcategories"
      : "content";

  const [Is_Search_Mode, Set_Is_Search_Mode] = useState(false);
  const [Search_Query, Set_Search_Query] = useState("");

  useEffect(() => {
    const Sync = () => {
      Set_Is_Search_Mode(Mobile_Settings_Store.getState().Is_Search_Mode);
      Set_Search_Query(Mobile_Settings_Store.Get_Search_Query());
    };

    Sync();
    const Unsubscribe_Mode = Mobile_Settings_Store.subscribe(Sync);
    const Unsubscribe_Query = Mobile_Settings_Store.Subscribe_Search(Sync);

    return () => {
      Unsubscribe_Mode();
      Unsubscribe_Query();
    };
  }, []);

  // Na een navigatie (ook vanuit een zoekresultaat) stopt het zoeken.
  useEffect(() => {
    if (Mobile_Settings_Store.getState().Is_Search_Mode) {
      Mobile_Settings_Store.Exit_Search_Mode();
    }
  }, [pathname]);

  const Filtered_Results = useMemo(() => {
    const Query = Search_Query.trim().toLowerCase();
    if (!Query) return [];

    return Settings_Categories.flatMap((cat) => [
      { Category: cat.id, Subcategory: undefined, label: cat.label },
      ...(cat.has_subcategories ? Get_Subcategories(cat.id) : []).map(
        (sub) => ({
          Category: cat.id,
          Subcategory: sub.id as string | undefined,
          label: sub.label,
        })
      ),
    ]).filter((item) => item.label.toLowerCase().includes(Query));
  }, [Search_Query]);

  useEffect(() => {
    const Go_Back = () => {
      if (Is_Search_Mode) {
        Mobile_Settings_Store.Exit_Search_Mode();
        return;
      }

      if (View === "categories") {
        On_Close();
        return;
      }

      // Rechtstreeks via de URL geopend: er is geen vorige pagina.
      if (key === "default") {
        const Parent =
          View === "content" && Subcategory && Category
            ? Get_Path(Category.id)
            : "/Settings";
        navigate(Parent, { replace: true });
        return;
      }

      navigate(-1);
    };

    const Title = Is_Search_Mode
      ? "Search"
      : Subcategory?.label || Category?.label || "Settings";

    Mobile_Settings_Store.Set_State(Title, true, Go_Back, On_Close);
  }, [
    Is_Search_Mode,
    View,
    Category,
    Subcategory,
    key,
    navigate,
    On_Close,
  ]);

  // De knop groeit uit tot de Settings-cover, daarna wijzigt de URL.
  const Open = (
    Path: string,
    Label: string,
    Event?: MouseEvent<HTMLElement>
  ) => {
    Transition_Navigate(
      Path,
      (Event?.currentTarget as HTMLElement | undefined) ?? null,
      Label,
      { Variant: "Secondary" }
    );
  };

  if (Is_Search_Mode) {
    return (
      <Scroll_Area key="search" className="w-full !rounded-none">
        {Filtered_Results.length > 0 ? (
          <div className="space-y-2">
            {Filtered_Results.map((item) => (
              <Button
                key={Get_Path(item.Category, item.Subcategory)}
                Label={item.label}
                Icon={<ChevronRight className="h-4 w-4" />}
                Variant="Secondary"
                On_Click={(Event) =>
                  Open(
                    Get_Path(item.Category, item.Subcategory),
                    item.label,
                    Event
                  )
                }
              />
            ))}
          </div>
        ) : Search_Query ? (
          <div className="text-center text-muted-foreground">
            No Results for "{Search_Query}"
          </div>
        ) : null}
      </Scroll_Area>
    );
  }

  if (View === "categories") {
    return (
      <Scroll_Area key="categories" className="w-full !rounded-none">
        <div className="space-y-2">
          {Settings_Categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <Button
                key={cat.id}
                Label={cat.label}
                Icon={<Icon className="h-5 w-5" />}
                Variant="Secondary"
                Height={48}
                On_Click={(Event) => Open(Get_Path(cat.id), cat.label, Event)}
              />
            );
          })}
        </div>
      </Scroll_Area>
    );
  }

  if (View === "subcategories" && Category) {
    return (
      <Scroll_Area key={Category.id} className="w-full !rounded-none">
        <div className="space-y-2">
          {Subcategories.map((sub) => (
            <Button
              key={sub.id}
              Label={sub.label}
              Icon={sub.icon}
              Variant="Secondary"
              Height={48}
              On_Click={(Event) =>
                Open(Get_Path(Category.id, sub.id), sub.label, Event)
              }
            />
          ))}
        </div>
      </Scroll_Area>
    );
  }

  return (
    <Scroll_Area key="content" className="w-full !rounded-none">
      {children}
    </Scroll_Area>
  );
}