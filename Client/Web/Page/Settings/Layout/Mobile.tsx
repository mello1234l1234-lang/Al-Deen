import { useState, useEffect, useLayoutEffect, useMemo, type MouseEvent } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Scroll_Area } from "@Web/Component/UI/Scroll-Area";
import { Button } from "@Web/Component/UI/Button/Index";
import { Use_Transition_Navigate } from "@Web/Component/UI/Page_Transition/Provider";
import {
  Get_Child_Subcategories,
  Get_Subcategories,
  Settings_Categories,
} from "../Constants";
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

// De pagina waar je vandaan kwam voordat je Settings opende. De Header houdt
// dit bij; "sluiten" (Desktop en Mobile) gaat hier direct naartoe.
let settings_origin_path: string | null = null;

export const Settings_Origin = {
  Set(Path: string) {
    settings_origin_path = Path;
  },
  Get() {
    return settings_origin_path;
  },
};

const Padded = ({ children }: { children: React.ReactNode }) => (
  <div className="px-2 pt-4 pb-4">{children}</div>
);

interface Mobile_Properties {
  On_Close: () => void;
  children: React.ReactNode;
}

const EMPTY_CHILD_SUBCATEGORIES: ReturnType<typeof Get_Child_Subcategories> = [];

const Get_Path = (
  Category: Settings_Category,
  Subcategory?: string,
  Child?: string
) => {
  const Path = Subcategory
    ? `/Settings/${Category}/${Subcategory}`
    : `/Settings/${Category}`;
  return Child && Category === "Appearance" && Subcategory === "Element"
    ? `${Path}?element=${encodeURIComponent(Child)}`
    : Path;
};

const Scrollbar_Styles = (
  <style>{`
    .settings-scrollbar-hidden [data-radix-scroll-area-viewport] {
      scrollbar-width: none;
      -ms-overflow-style: none;
      overflow-anchor: none;
    }
    .settings-scrollbar-hidden [data-radix-scroll-area-viewport]::-webkit-scrollbar {
      display: none !important;
      width: 0 !important;
      height: 0 !important;
    }
    .settings-scrollbar-hidden [data-radix-scroll-area-scrollbar] {
      display: none !important;
    }
  `}</style>
);

export function Mobile({ On_Close, children }: Mobile_Properties) {
  // De URL bepaalt de inhoudspagina. Groepen zijn lokale navigatiestappen en
  // krijgen bewust geen eigen /Settings/Category- of /Settings/Category/Group-url.
  const { category, subcategory } = useParams();
  const { pathname, search, key } = useLocation();
  const Active_Element = new URLSearchParams(search).get("element");
  const navigate = useNavigate();
  const Transition_Navigate = Use_Transition_Navigate();

  const Route_Category = Settings_Categories.find((c) => c.id === category);
  const Route_Subcategory = Route_Category
    ? Get_Subcategories(Route_Category.id).find((s) => s.id === subcategory)
    : undefined;
  const Route_Child_Subcategories = Route_Category && Route_Subcategory
    ? Get_Child_Subcategories(Route_Category.id, Route_Subcategory.id)
    : EMPTY_CHILD_SUBCATEGORIES;
  const Route_Active_Child = Route_Child_Subcategories.find(
    (child) => child.id === Active_Element
  );

  const [Navigation_Category, Set_Navigation_Category] =
    useState<Settings_Category | null>(null);
  const [Navigation_Subcategory, Set_Navigation_Subcategory] =
    useState<string | null>(null);
  const [Is_Search_Mode, Set_Is_Search_Mode] = useState(false);
  const [Search_Query, Set_Search_Query] = useState("");

  const Navigation_Category_Config = Settings_Categories.find(
    (c) => c.id === Navigation_Category
  );
  const Navigation_Subcategories = Navigation_Category
    ? Get_Subcategories(Navigation_Category)
    : [];
  const Navigation_Subcategory_Config = Navigation_Subcategories.find(
    (s) => s.id === Navigation_Subcategory
  );
  const Navigation_Children = Navigation_Category && Navigation_Subcategory
    ? Get_Child_Subcategories(Navigation_Category, Navigation_Subcategory)
    : EMPTY_CHILD_SUBCATEGORIES;

  const View = Is_Search_Mode
    ? "search"
    : Navigation_Subcategory && Navigation_Children.length > 0
      ? "child_subcategories"
      : Navigation_Category
        ? "subcategories"
        : !category
          ? "categories"
          : "content";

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

  // Na het kiezen van een echte instellingenpagina tonen we de inhoud, niet
  // een eerder geopende lokale groepslijst.
  useLayoutEffect(() => {
    Set_Navigation_Category(null);
    Set_Navigation_Subcategory(null);
    if (Mobile_Settings_Store.getState().Is_Search_Mode) {
      Mobile_Settings_Store.Exit_Search_Mode();
    }
  }, [pathname, search, key]);

  const Filtered_Results = useMemo(() => {
    const Query = Search_Query.trim().toLowerCase();
    if (!Query) return [];

    return Settings_Categories.flatMap((cat) => [
      { Category: cat.id, Subcategory: undefined, Child: undefined, label: cat.label },
      ...(cat.has_subcategories ? Get_Subcategories(cat.id) : []).flatMap(
        (sub) => [
          {
            Category: cat.id,
            Subcategory: sub.id as string | undefined,
            Child: undefined as string | undefined,
            label: sub.label,
          },
          ...Get_Child_Subcategories(cat.id, sub.id).map((child) => ({
            Category: cat.id,
            Subcategory: sub.id as string | undefined,
            Child: child.id as string | undefined,
            label: child.label,
          })),
        ]
      ),
    ]).filter((item) => item.label.toLowerCase().includes(Query));
  }, [Search_Query]);

  useEffect(() => {
    const Go_Back = () => {
      if (Is_Search_Mode) {
        Mobile_Settings_Store.Exit_Search_Mode();
        return;
      }

      // Eerst binnen de lokale navigatieboom teruggaan; deze stappen wijzigen
      // de URL niet, omdat het geen zelfstandige instellingenpagina's zijn.
      if (Navigation_Subcategory) {
        Set_Navigation_Subcategory(null);
        return;
      }

      if (Navigation_Category) {
        Set_Navigation_Category(null);
        if (pathname.replace(/\/+$/, "").toLowerCase() !== "/settings") {
          navigate("/Settings", { replace: true });
        }
        return;
      }

      // Vanaf een child-instelling terug naar de Element-kinderenlijst.
      if (
        Route_Category?.id === "Appearance" &&
        Route_Subcategory?.id === "Element" &&
        Active_Element
      ) {
        Set_Navigation_Category("Appearance");
        Set_Navigation_Subcategory("Element");
        return;
      }

      // Vanaf een gewone subcategorie terug naar de categorielijst ervan.
      if (Route_Category && Route_Subcategory) {
        Set_Navigation_Category(Route_Category.id);
        Set_Navigation_Subcategory(null);
        return;
      }

      if (category) {
        navigate("/Settings", { replace: true });
        return;
      }

      On_Close();
    };

    const Title = Is_Search_Mode
      ? "Search"
      : Navigation_Subcategory_Config?.label ||
        Navigation_Category_Config?.label ||
        Route_Active_Child?.label ||
        Route_Subcategory?.label ||
        Route_Category?.label ||
        "Settings";

    Mobile_Settings_Store.Set_State(Title, true, Go_Back, On_Close);
  }, [
    Is_Search_Mode,
    Navigation_Category,
    Navigation_Subcategory,
    Navigation_Category_Config,
    Navigation_Subcategory_Config,
    Route_Category,
    Route_Subcategory,
    Route_Active_Child,
    Active_Element,
    category,
    pathname,
    key,
    navigate,
    On_Close,
  ]);

  const Open_Leaf = (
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

  const Open_Category_Group = (Category: Settings_Category) => {
    Mobile_Settings_Store.Exit_Search_Mode();
    Set_Navigation_Category(Category);
    Set_Navigation_Subcategory(null);
  };

  const Open_Subcategory_Group = (
    Category: Settings_Category,
    Subcategory: string
  ) => {
    Mobile_Settings_Store.Exit_Search_Mode();
    Set_Navigation_Category(Category);
    Set_Navigation_Subcategory(Subcategory);
  };

  const Open_Search_Result = (
    item: (typeof Filtered_Results)[number],
    Event: MouseEvent<HTMLElement>
  ) => {
    if (item.Child) {
      Open_Leaf(
        Get_Path(item.Category, item.Subcategory, item.Child),
        item.label,
        Event
      );
      return;
    }

    if (item.Subcategory) {
      if (Get_Child_Subcategories(item.Category, item.Subcategory).length > 0) {
        Open_Subcategory_Group(item.Category, item.Subcategory);
      } else {
        Open_Leaf(Get_Path(item.Category, item.Subcategory), item.label, Event);
      }
      return;
    }

    if (Get_Subcategories(item.Category).length > 0) {
      Open_Category_Group(item.Category);
      return;
    }

    Open_Leaf(Get_Path(item.Category), item.label, Event);
  };

  if (View === "search") {
    return (
      <>
        {Scrollbar_Styles}
        <Scroll_Area key="search" className="settings-scrollbar-hidden w-full !rounded-none">
          <Padded>
            {Filtered_Results.length > 0 ? (
              <div className="space-y-2">
                {Filtered_Results.map((item) => (
                  <Button
                    key={Get_Path(item.Category, item.Subcategory, item.Child)}
                    Label={item.label}
                    Icon={<ChevronRight className="h-4 w-4" />}
                    Variant="Secondary"
                    On_Click={(Event) => Open_Search_Result(item, Event)}
                  />
                ))}
              </div>
            ) : Search_Query ? (
              <div className="text-center text-muted-foreground">
                No Results for "{Search_Query}"
              </div>
            ) : null}
          </Padded>
        </Scroll_Area>
      </>
    );
  }

  if (View === "categories") {
    return (
      <>
        {Scrollbar_Styles}
        <Scroll_Area key="categories" className="settings-scrollbar-hidden w-full !rounded-none">
          <Padded>
            <div className="space-y-2">
              {Settings_Categories.map((cat) => {
                const Icon = cat.icon;
                const Has_Subcategories = Get_Subcategories(cat.id).length > 0;
                return (
                  <Button
                    key={cat.id}
                    Label={cat.label}
                    Icon={<Icon className="h-5 w-5" />}
                    Variant="Secondary"
                    Height={48}
                    On_Click={(Event) =>
                      Has_Subcategories
                        ? Open_Category_Group(cat.id)
                        : Open_Leaf(Get_Path(cat.id), cat.label, Event)
                    }
                  />
                );
              })}
            </div>
          </Padded>
        </Scroll_Area>
      </>
    );
  }

  if (View === "subcategories" && Navigation_Category_Config) {
    return (
      <>
        {Scrollbar_Styles}
        <Scroll_Area key={Navigation_Category_Config.id} className="settings-scrollbar-hidden w-full !rounded-none">
          <Padded>
            <div className="space-y-2">
              {Navigation_Subcategories.map((sub) => {
                const Has_Children =
                  Get_Child_Subcategories(Navigation_Category_Config.id, sub.id).length > 0;
                return (
                  <Button
                    key={sub.id}
                    Label={sub.label}
                    Icon={sub.icon}
                    Variant="Secondary"
                    Height={48}
                    On_Click={(Event) =>
                      Has_Children
                        ? Open_Subcategory_Group(Navigation_Category_Config.id, sub.id)
                        : Open_Leaf(
                            Get_Path(Navigation_Category_Config.id, sub.id),
                            sub.label,
                            Event
                          )
                    }
                  />
                );
              })}
            </div>
          </Padded>
        </Scroll_Area>
      </>
    );
  }

  if (
    View === "child_subcategories" &&
    Navigation_Category_Config &&
    Navigation_Subcategory_Config
  ) {
    return (
      <>
        {Scrollbar_Styles}
        <Scroll_Area
          key={`${Navigation_Category_Config.id}-${Navigation_Subcategory_Config.id}-children`}
          className="settings-scrollbar-hidden w-full !rounded-none"
        >
          <Padded>
            <div className="space-y-2">
              {Navigation_Children.map((child) => (
                <Button
                  key={child.id}
                  Label={child.label}
                  Icon={child.icon}
                  Variant="Secondary"
                  Height={48}
                  On_Click={(Event) =>
                    Open_Leaf(
                      Get_Path(
                        Navigation_Category_Config.id,
                        Navigation_Subcategory_Config.id,
                        child.id
                      ),
                      child.label,
                      Event
                    )
                  }
                />
              ))}
            </div>
          </Padded>
        </Scroll_Area>
      </>
    );
  }

  return (
    <>
      {Scrollbar_Styles}
      <Scroll_Area key="content" className="settings-scrollbar-hidden w-full !rounded-none">
        <Padded>{children}</Padded>
      </Scroll_Area>
    </>
  );
}
