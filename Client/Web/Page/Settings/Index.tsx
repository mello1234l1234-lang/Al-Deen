import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast as Toast } from "sonner";
import { User as User_Icon } from "lucide-react";
import { UI } from "@Web/Context/UI";
import { Use_App } from "@Web/Context/App";
import { Use_Auth } from "@Web/Context/Auth";
import { Use_Translation } from "@/Hook/Use-Translation";
import { Use_Is_Mobile } from "@/Hook/Use-Mobile";
import { Use_Bookmarks } from "@/Hook/Use-Bookmarks";
import { Use_Reading_Progress } from "@/Hook/Use-Reading-Progress";
import { Use_Notes } from "@/Hook/Use-Notes";
import { supabase } from "@/Integration/supabase/client";
import { Container } from "@Web/Component/UI/Container";
import { Button } from "@Web/Component/UI/Button/Index";
import { Desktop } from "./Layout/Desktop";
import { Mobile } from "./Layout/Mobile";
import { Language_Section } from "./Category/Language";
import { Accessibility_Section } from "./Category/Accessibility";
import { Profile_Tab } from "./Category/Account/Profile";
import { Bookmarks_Tab } from "./Category/Account/Bookmark";
import { Notes_Tab } from "./Category/Account/Note";
import { History_Tab } from "./Category/Account/History";
import { Dua_Tab } from "./Category/Aid/Dua";
import { Prayer_Times_Tab } from "./Category/Aid/PrayerTimes";
import { Button_Appearance } from "./Category/Appearance/Button";
import { Theme_Section } from "./Category/Appearance/General";
import { Page_Transition_Section } from "./Category/Appearance/Page_Transition";
import { Arabic } from "./Category/Quran/Arabic";
import { Audio } from "./Category/Quran/Audio";
import { Hifz } from "./Category/Quran/Hifz";
import { Layout } from "./Category/Quran/Layout";
import { Surah_Info } from "./Category/Quran/Surah-Info";
import { Tafsir } from "./Category/Quran/Tafsir";
import { Translation } from "./Category/Quran/Translation";
import { Transliteration } from "./Category/Quran/Transliteration";
import { WBW } from "./Category/Quran/WBW";
import { Arabic_Section } from "./Category/Hadith/Arabic";
import { Translation_Section } from "./Category/Hadith/Translation";
import { Transliteration_Section } from "./Category/Hadith/Transliteration";
import { WBW_Section } from "./Category/Hadith/WBW";
import type {
  Account_Subcategory,
  Aid_Subcategory,
  Appearance_Subcategory,
  Hadith_Subcategory,
  Quran_Subcategory,
  Settings_Category,
} from "./Types";

const Backend_Base_URL =
  "https://humble-lamp-v6xj65jprx7xc6pqv-8081.app.github.dev";

async function Fetch_Quran_Corpus_From_Backend() {
  const response = await fetch(`${Backend_Base_URL}/api/Quran-Corpus`);
  if (!response.ok) {
    throw new Error("Failed to load unified Quran Corpus data map");
  }
  return response.json();
}

const VALID_CATEGORIES: Settings_Category[] = [
  "Language",
  "Theme",
  "Accessibility",
  "Account",
  "Aid",
  "Appearance",
  "Quran",
  "Hadith",
];

const VALID_ACCOUNT_SUBCATEGORIES: Account_Subcategory[] = [
  "Profile",
  "Bookmarks",
  "Notes",
  "History",
];

const VALID_AID_SUBCATEGORIES: Aid_Subcategory[] = ["Dua", "PrayerTimes"];

const VALID_APPEARANCE_SUBCATEGORIES: Appearance_Subcategory[] = [
  "Button",
  "General",
  "Page_Transition",
];

const VALID_QURAN_SUBCATEGORIES: Quran_Subcategory[] = [
  "Arabic",
  "Audio",
  "Hifz",
  "Layout",
  "Surah-Info",
  "Tafsir",
  "Translation",
  "Transliteration",
  "WBW",
];

const VALID_HADITH_SUBCATEGORIES: Hadith_Subcategory[] = [
  "Arabic",
  "Translation",
  "Transliteration",
  "WBW",
];

const Noop = () => {};

export function Settings_Page() {
  const { category, subcategory } = useParams();
  const navigate = useNavigate();
  const Is_Mobile = Use_Is_Mobile();
  const { Is_RTL } = Use_Translation();
  const { User, Sign_Out } = Use_Auth();
  const {
    Bookmarks,
    Is_Loading_Corpus_Data: Is_Bookmarks_Loading,
    Remove_Bookmark,
  } = Use_Bookmarks();
  const { Render_Progress } = Use_Reading_Progress();
  const {
    Notes,
    Is_Loading_Corpus_Data: Is_Notes_Loading,
    Delete_Note,
  } = Use_Notes();
  const {
    Set_Theme,
    Set_Quran_Font,
    Set_Font_Size,
    Set_Translation_Font_Size,
    Set_Hover_Translation,
    Set_Hover_Recitation,
    Set_Inline_Translation,
    Set_Ayah_Translation,
    Set_Selected_Translations,
    Set_Current_Language,
    Set_Show_Arabic_Text,
  } = Use_App();

  const [Is_Deleting_Account, Set_Is_Deleting_Account] = useState(false);

  const Active_Category: Settings_Category = VALID_CATEGORIES.includes(
    category as Settings_Category
  )
    ? (category as Settings_Category)
    : "Language";

  const Active_Subcategory: string | null =
    Active_Category === "Account"
      ? VALID_ACCOUNT_SUBCATEGORIES.includes(
          subcategory as Account_Subcategory
        )
        ? (subcategory as Account_Subcategory)
        : "Profile"
      : Active_Category === "Aid"
        ? VALID_AID_SUBCATEGORIES.includes(subcategory as Aid_Subcategory)
          ? (subcategory as Aid_Subcategory)
          : "Dua"
        : Active_Category === "Appearance"
          ? VALID_APPEARANCE_SUBCATEGORIES.includes(
              subcategory as Appearance_Subcategory
            )
            ? (subcategory as Appearance_Subcategory)
            : "Button"
          : Active_Category === "Quran"
            ? VALID_QURAN_SUBCATEGORIES.includes(
                subcategory as Quran_Subcategory
              )
              ? (subcategory as Quran_Subcategory)
              : "Arabic"
            : Active_Category === "Hadith"
              ? VALID_HADITH_SUBCATEGORIES.includes(
                  subcategory as Hadith_Subcategory
                )
                ? (subcategory as Hadith_Subcategory)
                : "Arabic"
              : null;

  useEffect(() => {
    // Uitgesteld: Use_Is_Mobile kan bij de eerste render nog false zijn. De
    // cleanup annuleert dit dan voordat er op mobiel omgeleid wordt.
    const Redirect = () => {
      // Op mobiel toont /Settings/X de lijst met subcategorieën.
      if (Is_Mobile && category && !subcategory) return;

      if (category && !VALID_CATEGORIES.includes(category as Settings_Category)) {
        navigate("/Settings", { replace: true });
        return;
      }

      if (Active_Category === "Account") {
        if (
          !subcategory ||
          !VALID_ACCOUNT_SUBCATEGORIES.includes(
            subcategory as Account_Subcategory
          )
        ) {
          navigate("/Settings/Account/Profile", { replace: true });
        }
      } else if (Active_Category === "Aid") {
        if (
          !subcategory ||
          !VALID_AID_SUBCATEGORIES.includes(subcategory as Aid_Subcategory)
        ) {
          navigate("/Settings/Aid/Dua", { replace: true });
        }
      } else if (Active_Category === "Appearance") {
        if (
          !subcategory ||
          !VALID_APPEARANCE_SUBCATEGORIES.includes(
            subcategory as Appearance_Subcategory
          )
        ) {
          navigate("/Settings/Appearance/Button", { replace: true });
        }
      } else if (Active_Category === "Quran") {
        if (
          !subcategory ||
          !VALID_QURAN_SUBCATEGORIES.includes(subcategory as Quran_Subcategory)
        ) {
          navigate("/Settings/Quran/Arabic", { replace: true });
        }
      } else if (Active_Category === "Hadith") {
        if (
          !subcategory ||
          !VALID_HADITH_SUBCATEGORIES.includes(subcategory as Hadith_Subcategory)
        ) {
          navigate("/Settings/Hadith/Arabic", { replace: true });
        }
      } else if (subcategory) {
        navigate(`/Settings/${Active_Category}`, { replace: true });
      }
    };

    const Timer = window.setTimeout(Redirect, 0);
    return () => window.clearTimeout(Timer);
  }, [category, subcategory, Active_Category, navigate, Is_Mobile]);

  const { data: Corpus } = useQuery({
    queryKey: ["Quran_Corpus_Backend"],
    queryFn: Fetch_Quran_Corpus_From_Backend,
    staleTime: 1000 * 60 * 30,
    enabled:
      Active_Category === "Account" &&
      !!User &&
      (Active_Subcategory === "Bookmarks" ||
        Active_Subcategory === "Notes" ||
        (Active_Subcategory === "History" && !!Render_Progress?.Last_Surah_ID)),
  });

  const Surah_List = useMemo(() => Corpus?.Suwar || [], [Corpus]);

  const Continue_Reading_Surah = useMemo(() => {
    if (!Render_Progress?.Last_Surah_ID || Surah_List.length === 0) return null;
    return (
      Surah_List.find((s: any) => s.id === Render_Progress.Last_Surah_ID) ||
      null
    );
  }, [Render_Progress?.Last_Surah_ID, Surah_List]);

  if (category && !VALID_CATEGORIES.includes(category as Settings_Category)) {
    return <Navigate to="/Settings" replace />;
  }

  const Handle_Category_Change = (next_category: Settings_Category) => {
    if (next_category === "Account") {
      navigate("/Settings/Account/Profile");
    } else if (next_category === "Aid") {
      navigate("/Settings/Aid/Dua");
    } else if (next_category === "Appearance") {
      navigate("/Settings/Appearance/Button");
    } else if (next_category === "Quran") {
      navigate("/Settings/Quran/Arabic");
    } else if (next_category === "Hadith") {
      navigate("/Settings/Hadith/Arabic");
    } else {
      navigate(`/Settings/${next_category}`);
    }
  };

  const Handle_Subcategory_Change = (next_sub: string | null) => {
    if (Active_Category === "Account") {
      const target_sub = VALID_ACCOUNT_SUBCATEGORIES.includes(
        next_sub as Account_Subcategory
      )
        ? next_sub
        : "Profile";
      navigate(`/Settings/Account/${target_sub}`);
    } else if (Active_Category === "Aid") {
      const target_sub = VALID_AID_SUBCATEGORIES.includes(
        next_sub as Aid_Subcategory
      )
        ? next_sub
        : "Dua";
      navigate(`/Settings/Aid/${target_sub}`);
    } else if (Active_Category === "Appearance") {
      const target_sub = VALID_APPEARANCE_SUBCATEGORIES.includes(
        next_sub as Appearance_Subcategory
      )
        ? next_sub
        : "Button";
      navigate(`/Settings/Appearance/${target_sub}`);
    } else if (Active_Category === "Quran") {
      const target_sub = VALID_QURAN_SUBCATEGORIES.includes(
        next_sub as Quran_Subcategory
      )
        ? next_sub
        : "Arabic";
      navigate(`/Settings/Quran/${target_sub}`);
    } else if (Active_Category === "Hadith") {
      const target_sub = VALID_HADITH_SUBCATEGORIES.includes(
        next_sub as Hadith_Subcategory
      )
        ? next_sub
        : "Arabic";
      navigate(`/Settings/Hadith/${target_sub}`);
    } else {
      navigate(`/Settings/${Active_Category}`);
    }
  };

  const Handle_Close = () => {
    navigate(-1);
  };

  const Handle_Reset_Settings = () => {
    Set_Theme("auto");
    Set_Quran_Font("Uthmani");
    Set_Font_Size(5);
    Set_Translation_Font_Size(3);
    Set_Hover_Translation(true);
    Set_Hover_Recitation(true);
    Set_Inline_Translation(false);
    Set_Ayah_Translation(true);
    Set_Selected_Translations(["Translation"]);
    Set_Current_Language("en");
    Set_Show_Arabic_Text(true);
    Toast.success("Settings reset to defaults");
  };

  const Handle_Sign_Out = async () => {
    await Sign_Out?.();
    navigate("/");
  };

  const Handle_Delete_Account = async () => {
    if (!User?.id) return;
    Set_Is_Deleting_Account(true);
    try {
      await Promise.all([
        supabase.from("Bookmarks").delete().eq("User_ID", User.id),
        supabase.from("Notes").delete().eq("User_ID", User.id),
        supabase.from("reading_progress").delete().eq("User_ID", User.id),
        supabase.from("goal_progress").delete().eq("User_ID", User.id),
        supabase.from("quran_goals").delete().eq("User_ID", User.id),
        supabase.from("profiles").delete().eq("User_ID", User.id),
      ]);
      await Sign_Out?.();
      Toast.success("Account deleted successfully");
      navigate("/");
    } catch {
      Toast.error("Failed to delete account");
    } finally {
      Set_Is_Deleting_Account(false);
    }
  };

  const Render_Account_Content = () => {
    if (!User) {
      return (
        <Container className="text-center py-8 space-y-4">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
            <User_Icon className="h-8 w-8 text-muted-foreground" />
          </div>
          <p className="text-muted-foreground text-sm">
            Sign in to access your account.
          </p>
          <Button
            Label="Sign In"
            On_Click={() => navigate("/Sign-In")}
          />
        </Container>
      );
    }

    const Display_Name =
      User.user_metadata?.full_name ||
      User.user_metadata?.name ||
      User.email?.split("@")[0] ||
      "User";
    const Email = User.email || User.Email_Address_Input || "";
    const Initials = Display_Name
      .split(" ")
      .map((Part: string) => Part.charAt(0))
      .join("")
      .slice(0, 2)
      .toUpperCase();

    return (
      <div className="space-y-4">
        <Container className="!p-3 md:!p-4 flex items-center gap-3 md:gap-4">
          <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-semibold text-sm md:text-base">
            {Initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-foreground truncate text-sm md:text-base">
              {Display_Name}
            </p>
            <p className="text-xs text-muted-foreground truncate">{Email}</p>
          </div>
        </Container>

        {Active_Subcategory === "Profile" && (
          <Profile_Tab
            navigate={navigate}
            Set_Settings_Sidebar_Open={Noop}
            On_Open_Modal={Noop}
            On_Reset_Settings={Handle_Reset_Settings}
            On_Sign_Out={Handle_Sign_Out}
            On_Delete_Account={Handle_Delete_Account}
            Is_Deleting_Account={Is_Deleting_Account}
          />
        )}

        {Active_Subcategory === "Bookmarks" && (
          <Bookmarks_Tab
            Bookmarks={Bookmarks}
            Is_Loading_Corpus_Data={Is_Bookmarks_Loading}
            Remove_Bookmark={Remove_Bookmark}
            Set_Settings_Sidebar_Open={Noop}
          />
        )}

        {Active_Subcategory === "Notes" && (
          <Notes_Tab
            Notes={Notes}
            Is_Loading_Corpus_Data={Is_Notes_Loading}
            Delete_Note={Delete_Note}
            Set_Settings_Sidebar_Open={Noop}
          />
        )}

        {Active_Subcategory === "History" && (
          <History_Tab
            Continue_Reading_Surah={Continue_Reading_Surah}
            Render_Progress={Render_Progress}
            Set_Settings_Sidebar_Open={Noop}
          />
        )}
      </div>
    );
  };

  const Render_Aid_Content = () => {
    if (Active_Subcategory === "PrayerTimes") {
      return <Prayer_Times_Tab />;
    }
    return <Dua_Tab />;
  };

  const Render_Appearance_Content = () => {
    if (Active_Subcategory === "General") {
      return <Theme_Section />;
    }
    if (Active_Subcategory === "Page_Transition") {
      return <Page_Transition_Section />;
    }
    return <Button_Appearance />;
  };

  const Render_Quran_Content = () => {
    switch (Active_Subcategory) {
      case "Audio":
        return <Audio />;
      case "Hifz":
        return <Hifz />;
      case "Layout":
        return <Layout />;
      case "Surah-Info":
        return <Surah_Info />;
      case "Tafsir":
        return <Tafsir />;
      case "Translation":
        return <Translation />;
      case "Transliteration":
        return <Transliteration />;
      case "WBW":
        return <WBW />;
      case "Arabic":
      default:
        return <Arabic />;
    }
  };

  const Render_Hadith_Content = () => {
    switch (Active_Subcategory) {
      case "Translation":
        return <Translation_Section />;
      case "Transliteration":
        return <Transliteration_Section />;
      case "WBW":
        return <WBW_Section />;
      case "Arabic":
      default:
        return <Arabic_Section />;
    }
  };

  const Content = (
    <div className="w-full flex-1 min-w-0">
      {Active_Category === "Language" && <Language_Section />}
      {Active_Category === "Accessibility" && <Accessibility_Section />}
      {Active_Category === "Account" && Render_Account_Content()}
      {Active_Category === "Aid" && Render_Aid_Content()}
      {Active_Category === "Appearance" && Render_Appearance_Content()}
      {Active_Category === "Quran" && Render_Quran_Content()}
      {Active_Category === "Hadith" && Render_Hadith_Content()}
    </div>
  );

  const View = Is_Mobile ? (
    <Mobile On_Close={Handle_Close}>
      {Content}
    </Mobile>
  ) : (
    <Desktop
      Active_Category={Active_Category}
      Active_Subcategory={Active_Subcategory}
      On_Category_Change={Handle_Category_Change}
      On_Subcategory_Change={Handle_Subcategory_Change}
    >
      {Content}
    </Desktop>
  );

  return (
    <UI>
      <div className="w-full" dir={Is_RTL ? "rtl" : "ltr"}>
        {View}
      </div>
    </UI>
  );
}

export default Settings_Page;