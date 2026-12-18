// Quran/Index.tsx
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import { useSearchParams } from "react-router-dom";
import { Virtuoso } from "react-virtuoso";
import type { VirtuosoHandle } from "react-virtuoso";
import { ChevronUp } from "lucide-react";

import { Layout } from "@Web/Component/UI/Layout/Index";
import { Audio_Player } from "@Web/Component/Audio-Player/Index";
import { Surah_Header } from "@Web/Component/Quran/Surah/Header";
import { Page_View } from "@Web/Component/Quran/Layout/Page/View";
import { Ayah_List } from "@Web/Component/Quran/Layout/Ayah/List";
import { Audio_Controls } from "@Web/Component/Quran/Record";
import { Notes_Dialog } from "@Web/Component/Dialog/Notes";
import { Share_Dialog } from "@Web/Component/Dialog/Share";
import { Surah_Info_Dialog } from "@Web/Component/Dialog/Surah-Info";
import { Tafsir_Dialog } from "@Web/Component/Dialog/Tafsir";
import { Render_Surah_Dialog } from "@Web/Component/Dialog/Render-Quran/Index";
import { Button } from "@Web/Component/UI/Button";
import { Alert, Alert_Description } from "@Web/Component/UI/Alert";
import { Use_App } from "@Web/Context/App";
import { Use_Audio } from "@Web/Context/Audio";
import { Use_Reading_Progress } from "@/Hook/Use-Reading-Progress";
import { Use_Reading_Session } from "@/Hook/Use-Reading-Session";
import { Use_Quran_Goals } from "@/Hook/Use-Quran-Goals";
import { Use_Deepgram } from "@/Hook/Use-STT";
import { Fetch_Surah_Details } from "@/Library/Quran-API";
import type { Surah_Details } from "@/Library/Quran-API";
import type { Ayah } from "@/Library/Quran-Types";

const Ayah_Counts = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
];

const Chunk_Size = 10;

type Item = { Key: string; Surah: number; From: number; To: number };
type Position = { Surah: number; Ayah: number };
type Ayah_Map = MutableRefObject<Map<number, HTMLDivElement>>;

// Ayah-layout: blokken van 10 ayat. Page-layout: één item per surah.
const Build_Items = (Is_Page_Layout: boolean): Item[] =>
  Ayah_Counts.flatMap((Count, Index) => {
    const Surah = Index + 1;
    const Size = Is_Page_Layout ? Count : Chunk_Size;
    return Array.from({ length: Math.ceil(Count / Size) }, (_, i) => ({
      Key: `${Is_Page_Layout ? "p" : "a"}:${Surah}:${i}`,
      Surah,
      From: i * Size + 1,
      To: Math.min(Count, (i + 1) * Size),
    }));
  });

// ---------- Cache: een surah blijft enkel in het geheugen zolang ze gebruikt wordt ----------

type Config = {
  Key: string;
  Load: (Surah: number) => Promise<Surah_Details | null>;
};

type Entry = { Users: number; Data: Surah_Details | null; Promise: Promise<Surah_Details | null> };

const Cache = new Map<string, Entry>();

const Use_Surah = (Surah: number, Config: Config) => {
  const Key = `${Surah}|${Config.Key}`;
  const [Result, Set_Result] = useState<{ Key: string; Data: Surah_Details | null; Error: string | null }>();
  const [Attempt, Set_Attempt] = useState(0);

  useEffect(() => {
    let Cancelled = false;
    let Current = Cache.get(Key);
    if (!Current) {
      const Created: Entry = { Users: 0, Data: null, Promise: Config.Load(Surah) };
      Created.Promise.then((Data) => { Created.Data = Data; }).catch(() => Cache.delete(Key));
      Cache.set(Key, Created);
      Current = Created;
    }
    const Used = Current;
    Used.Users += 1;

    Used.Promise.then((Data) => {
      if (!Cancelled) Set_Result({ Key, Data, Error: Data ? null : `Surah ${Surah} niet gevonden` });
    }).catch((err: Error) => {
      if (!Cancelled) Set_Result({ Key, Data: null, Error: err.message });
    });

    return () => {
      Cancelled = true;
      Used.Users -= 1;
      // Even wachten: het volgende blok van dezelfde surah kan ze meteen overnemen.
      setTimeout(() => {
        if (Used.Users === 0 && Cache.get(Key) === Used) Cache.delete(Key);
      }, 0);
    };
  }, [Key, Attempt]);

  const Match = Result?.Key === Key ? Result : undefined;
  return {
    Data: Cache.get(Key)?.Data ?? Match?.Data ?? null,
    Error: Match?.Error ?? null,
    Retry: () => Set_Attempt((n) => n + 1),
  };
};

// ---------- Eén blok in de virtuele lijst ----------

type Block_Props = {
  Item: Item;
  Config: Config;
  Heights: Map<string, number>;
  Is_Page_Layout: boolean;
  Target: Position | null;
  Highlight: string | null;
  On_Target_Reached: () => void;
  Register: (Surah: number, Ayah_Reference: Ayah_Map) => () => void;
  On_Rendered: () => void;
  On_Info: (Surah: number) => void;
  On_Audio: (Surah: number) => void;
  On_Tafsir: (Surah: number, Ayah_ID: number) => void;
  On_Notes: (Surah: number, Ayah_ID: number, Ayah_Object: unknown) => void;
  On_Share: (Surah: number, Ayah_ID: number, Text?: string, Translation?: string) => void;
  On_Render: (Surah: number, Mode: "render" | "embed", Ayah_ID?: number) => void;
};

const Block = (Props: Block_Props) => {
  const { Item, Config, Heights, Is_Page_Layout, Target, Register, On_Rendered } = Props;
  const {
    fontSize, Translation_Font_Size, Transliteration_Size, Quran_Font, Show_Arabic_Text,
    Ayah_Translation, Hover_Translation, Inline_Translation, Selected_Ayah_Transliterator,
    Hover_Transliteration, Inline_Transliteration, Hide_Ayaat, Hide_Verse_Markers,
  } = Use_App();

  const { Data, Error, Retry } = Use_Surah(Item.Surah, Config);
  const Ayah_References = useRef<Map<number, HTMLDivElement>>(new Map());
  const Root_Reference = useRef<HTMLDivElement>(null);

  const Is_Target =
    Target !== null && Target.Surah === Item.Surah && Target.Ayah >= Item.From && Target.Ayah <= Item.To;

  useEffect(() => Register(Item.Surah, Ayah_References), [Item.Surah, Register]);

  // Onthoud de echte hoogte, zodat de scrollpositie niet verspringt na het ontladen.
  useEffect(() => {
    const Element = Root_Reference.current;
    if (!Element || !Data) return;
    const Observer = new ResizeObserver(() => {
      Heights.set(Item.Key, Element.offsetHeight);
      On_Rendered();
    });
    Observer.observe(Element);
    return () => Observer.disconnect();
  }, [Data, Heights, Item.Key, On_Rendered]);

  useEffect(() => {
    if (!Data || !Is_Target || !Target) return;
    const Timer = setTimeout(() => {
      const Element = Ayah_References.current.get(Target.Ayah);
      if (!Element) return;
      Element.scrollIntoView({ block: "center" });
      Props.On_Target_Reached();
    }, 100);
    return () => clearTimeout(Timer);
  }, [Data, Is_Target, Target]);

  const Placeholder_Height =
    Heights.get(Item.Key) ?? (Is_Page_Layout ? window.innerHeight : (Item.To - Item.From + 1) * 160);

  if (Error) {
    return (
      <div style={{ minHeight: Placeholder_Height }}>
        <Alert variant="destructive">
          <Alert_Description>{Error}</Alert_Description>
        </Alert>
        <Button onClick={Retry}>Opnieuw proberen</Button>
      </div>
    );
  }

  if (!Data) return <div style={{ minHeight: Placeholder_Height }} aria-busy="true" />;

  const Meta = Data.Surah;
  const Arabic_Font_Size = `${(1.5 * fontSize) / 5}rem`;
  const Translation_Size = `${Translation_Font_Size / 3}rem`;
  const Transliteration_Font_Size = `${Transliteration_Size / 3}rem`;
  const Show_Transliteration = Selected_Ayah_Transliterator !== "None";
  const Font_Class =
    Quran_Font === "IndoPak" || Quran_Font === "Uthmani_V1" || Quran_Font === "Uthmani_V2" || Quran_Font === "Uthmani_V4"
      ? `Font-${Quran_Font}`
      : "Font-Uthmani";

  const Page_Footer = (Page_Number: number) => {
    const Juz = Math.min(30, Math.max(1, Math.floor((Page_Number - 2) / 20) + 1));
    return (
      <span className="text-sm text-muted-foreground font-medium">
        Juz - {Juz} | Page - {Page_Number} | Hizb - {(Juz - 1) * 2 + 1}
      </span>
    );
  };

  return (
    <div ref={Root_Reference} className="flow-root">
      {Item.From === 1 && (
        <Surah_Header
          Surah={{
            Surah: Meta.Surah ?? Item.Surah,
            Translation: Meta.Translation || "",
            Transliteration: Meta.Transliteration || Data.Transliterations?.[0]?.Text || "",
          }}
          Arabic_Font_Size={Arabic_Font_Size}
          On_Info_Click={() => Props.On_Info(Item.Surah)}
          On_Audio_Click={() => Props.On_Audio(Item.Surah)}
          On_Tafsir_Click={() => Props.On_Tafsir(Item.Surah, 1)}
          On_Render_Click={() => Props.On_Render(Item.Surah, "render")}
        />
      )}

      {Is_Page_Layout ? (
        <Page_View
          Surah={Meta}
          Show_Arabic_Text={Show_Arabic_Text}
          Hover_Translation={Hover_Translation}
          Hover_Transliteration={Hover_Transliteration}
          Inline_Translation={Inline_Translation}
          Inline_Transliteration={Inline_Transliteration}
          Font_Class={Font_Class}
          Arabic_Font_Size={Arabic_Font_Size}
          Translation_Font_Size={Translation_Size}
          Transliteration_Font_Size={Transliteration_Font_Size}
          Show_Transliteration={Show_Transliteration}
          Ayah_Reference={Ayah_References}
          Hide_Ayaat={Hide_Ayaat}
          Hide_Ayah_Markers={Hide_Verse_Markers}
          Page_Footer={Page_Footer}
        />
      ) : (
        <Ayah_List
          Surah={Meta}
          Ayah={Data.Ayah.slice(Item.From - 1, Item.To)}
          Kalimah={Data.Words}
          Translation={Data.Translations}
          Transliteration={Data.Transliterations}
          KBK_Translation={Data.Word_Translations}
          KBK_Transliteration={Data.Word_Transliterations}
          Footnote={Data.Footnotes}
          Show_Arabic_Text={Show_Arabic_Text && !Hide_Ayaat}
          Show_Translation={Ayah_Translation}
          Show_Transliteration={Show_Transliteration}
          Translation_Font_Size={Translation_Size}
          Transliteration_Font_Size={Transliteration_Font_Size}
          Hover_Translation={Hover_Translation}
          Hover_Transliteration={Hover_Transliteration}
          Inline_Translation={Inline_Translation}
          Inline_Transliteration={Inline_Transliteration}
          Target_Ayah={Props.Highlight}
          Ayah_Reference={Ayah_References}
          On_Notes_Click={(Ayah_ID: number, Text?: string) =>
            Props.On_Notes(
              Item.Surah,
              Ayah_ID,
              Data.Ayah.find((v: Ayah) => v.Ayah === Ayah_ID) ?? { Surah: Item.Surah, Ayah: Ayah_ID, Text }
            )
          }
          On_Share_Click={(Ayah_ID: number, Text?: string, Translation?: string) =>
            Props.On_Share(Item.Surah, Ayah_ID, Text, Translation)
          }
          On_Tafsir_Click={(Ayah_ID: number) => Props.On_Tafsir(Item.Surah, Ayah_ID)}
          On_Embed_Click={(Ayah_ID: number) => Props.On_Render(Item.Surah, "embed", Ayah_ID)}
          On_Render_Click={(Ayah_ID: number) => Props.On_Render(Item.Surah, "render", Ayah_ID)}
        />
      )}
    </div>
  );
};

// ---------- Pagina ----------

const ScrollSeekPlaceholder = ({ height }: { height: number }) => <div style={{ height }} />;

const Quran = () => {
  const [Search_Params] = useSearchParams();
  const {
    layout, fontSize, Active_Translation_IDs, Selected_Ayah_Transliterator, Hover_Translation,
    Inline_Translation, Hover_Transliteration, Inline_Transliteration, Hide_Ayaat,
    Set_Hide_Ayaat, Record_Audio_Enabled, Hifz,
  } = Use_App();

  const Is_Page_Layout = layout === "page";
  const Items = useMemo(() => Build_Items(Is_Page_Layout), [Is_Page_Layout]);

  const Clean = (IDs: (string | null | undefined)[]) =>
    Array.from(new Set(IDs.filter((id): id is string => Boolean(id) && id !== "None")));

  const Translation_IDs = Array.isArray(Active_Translation_IDs) ? Active_Translation_IDs : [];
  const Transliteration_IDs = Clean([Selected_Ayah_Transliterator]);
  const Word_Translation_IDs = Clean([Hover_Translation, Inline_Translation]);
  const Word_Transliteration_IDs = Clean([Hover_Transliteration, Inline_Transliteration]);

  const Config_Key = JSON.stringify([
    Translation_IDs, Transliteration_IDs, Word_Translation_IDs, Word_Transliteration_IDs,
  ]);

  const Config = useMemo<Config>(
    () => ({
      Key: Config_Key,
      Load: (Surah) =>
        Fetch_Surah_Details(
          Surah, Translation_IDs, Transliteration_IDs, Word_Translation_IDs, Word_Transliteration_IDs
        ),
    }),
    [Config_Key]
  );

  const Heights = useMemo(() => new Map<string, number>(), [Config_Key, Is_Page_Layout]);

  // Doel uit de URL: /Quran?Surah=2&Ayah=255
  const Surah_Param = Number(Search_Params.get("Surah")) || 1;
  const Target_Surah = Math.min(114, Math.max(1, Surah_Param));
  const Target_Ayah = Math.min(Ayah_Counts[Target_Surah - 1], Math.max(1, Number(Search_Params.get("Ayah")) || 1));

  const Index_Of = useCallback(
    ({ Surah, Ayah }: Position) =>
      Math.max(0, Items.findIndex((i) => i.Surah === Surah && Ayah >= i.From && Ayah <= i.To)),
    [Items]
  );

  const [Current, Set_Current] = useState<Position>({ Surah: Target_Surah, Ayah: Target_Ayah });
  const Current_Reference = useRef(Current);
  Current_Reference.current = Current;

  const [Target, Set_Target] = useState<Position | null>(
    Target_Ayah > 1 ? { Surah: Target_Surah, Ayah: Target_Ayah } : null
  );

  const Virtuoso_Reference = useRef<VirtuosoHandle>(null);
  const Previous_Jump = useRef(`${Target_Surah}:${Target_Ayah}:${Is_Page_Layout}`);

  // Nieuwe URL of andere layout: spring naar de juiste plaats.
  useEffect(() => {
    const Jump = `${Target_Surah}:${Target_Ayah}:${Is_Page_Layout}`;
    if (Previous_Jump.current === Jump) return;
    const Layout_Changed = !Previous_Jump.current.endsWith(`:${Is_Page_Layout}`);
    Previous_Jump.current = Jump;
    const Destination = Layout_Changed ? Current_Reference.current : { Surah: Target_Surah, Ayah: Target_Ayah };
    Set_Target(Destination.Ayah > 1 ? Destination : null);
    Virtuoso_Reference.current?.scrollToIndex({ index: Index_Of(Destination), align: "start" });
  }, [Target_Surah, Target_Ayah, Is_Page_Layout, Index_Of]);

  // Alle gemonteerde blokken, om te weten welke ayah in het midden van het scherm staat.
  const Blocks = useRef(new Set<{ Surah: number; Ayah_Reference: Ayah_Map }>());

  const Register = useCallback((Surah: number, Ayah_Reference: Ayah_Map) => {
    const Registered = { Surah, Ayah_Reference };
    Blocks.current.add(Registered);
    return () => { Blocks.current.delete(Registered); };
  }, []);

  const Find_Element = (Surah: number, Ayah_ID: number) => {
    for (const Registered of Blocks.current) {
      if (Registered.Surah !== Surah) continue;
      const Element = Registered.Ayah_Reference.current.get(Ayah_ID);
      if (Element) return Element;
    }
  };

  const { Update_Progress } = Use_Reading_Progress();

  const Measure = useCallback(() => {
    const Middle = window.innerHeight / 2;
    let Found: Position | null = null;
    let Best = -Infinity;
    Blocks.current.forEach(({ Surah, Ayah_Reference }) => {
      Ayah_Reference.current.forEach((Element, Ayah_ID) => {
        if (!Element?.isConnected) return;
        const { top } = Element.getBoundingClientRect();
        if (top <= Middle && top > Best) {
          Best = top;
          Found = { Surah, Ayah: Ayah_ID };
        }
      });
    });
    const Next = Found as Position | null;
    const Previous = Current_Reference.current;
    if (!Next || (Next.Surah === Previous.Surah && Next.Ayah === Previous.Ayah)) return;
    Current_Reference.current = Next;
    Set_Current(Next);
    if (Next.Ayah > 1) Update_Progress(Next.Surah, Next.Ayah);
  }, [Update_Progress]);

  useEffect(() => {
    let Frame = 0;
    const On_Scroll = () => {
      cancelAnimationFrame(Frame);
      Frame = requestAnimationFrame(Measure);
    };
    window.addEventListener("scroll", On_Scroll, { passive: true });
    return () => {
      cancelAnimationFrame(Frame);
      window.removeEventListener("scroll", On_Scroll);
    };
  }, [Measure]);

  // ---------- Opname ----------

  const { Data: Current_Data } = Use_Surah(Current.Surah, Config);

  const Handle_Ayah_Completion = useCallback(
    (Completed_Ayah: number) => {
      const Surah = Current_Reference.current.Surah;
      const Next = Completed_Ayah + 1;
      if (Next > Ayah_Counts[Surah - 1]) return;
      const Element = Find_Element(Surah, Next);
      if (Element) {
        Element.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      Set_Target({ Surah, Ayah: Next });
      Virtuoso_Reference.current?.scrollToIndex({ index: Index_Of({ Surah, Ayah: Next }) });
    },
    [Index_Of]
  );

  const {
    Toggle_Recording,
    Is_Recording,
    Transcript,
  } = Use_Deepgram({
    Surah_ID: Current.Surah,
    Ayaat: Current_Data?.Ayah,
    Visible_Ayah_Index: Current.Ayah,
    Hifz,
    On_Ayah_Complete: Handle_Ayah_Completion,
  });

  // ---------- Leesdoelen ----------

  const { Start_Session, Stop_Session, Save_Seconds_To_Goal, Is_Tracking_Enabled } = Use_Reading_Session();
  const { Active_Goal } = Use_Quran_Goals();
  const Should_Track = Is_Tracking_Enabled && Active_Goal?.Goal_Type === "time_based";

  useEffect(() => {
    if (!Should_Track) return;
    const Save = async () => {
      const Seconds = await Stop_Session();
      if (Seconds > 0 && Active_Goal) Save_Seconds_To_Goal(Active_Goal.id, Seconds);
    };
    Start_Session();
    const Interval = setInterval(async () => {
      await Save();
      Start_Session();
    }, 10000);
    return () => {
      clearInterval(Interval);
      void Save();
    };
  }, [Should_Track, Active_Goal, Start_Session, Stop_Session, Save_Seconds_To_Goal]);

  // ---------- Audio en dialogen (onthouden hun eigen surah) ----------

  const { stop: Stop_Current_Audio, Play_Full_Surah } = Use_Audio();
  const [Audio, Set_Audio] = useState({ Open: false, Surah: Target_Surah });
  const [Info, Set_Info] = useState({ Open: false, Surah: 1 });
  const [Tafsir, Set_Tafsir] = useState({ Open: false, Surah: 1, Ayah_ID: 1 });
  const [Notes, Set_Notes] = useState<{ Open: boolean; Surah: number; Ayah_ID?: number; Ayah?: any }>({ Open: false, Surah: 1 });
  const [Share, Set_Share] = useState<{ Open: boolean; Surah: number; Ayah_ID?: number; Text?: string; Translation?: string }>({ Open: false, Surah: 1 });
  const [Render, Set_Render] = useState<{ Open: boolean; Surah: number; Ayah_ID?: number; Mode: "render" | "embed" }>({ Open: false, Surah: 1, Mode: "render" });

  const On_Target_Reached = () => Set_Target(null);

  const Surah_Name = (Data: Surah_Details | null) => Data?.Surah.Transliteration || "";
  const { Data: Audio_Data } = Use_Surah(Audio.Open ? Audio.Surah : Current.Surah, Config);
  const { Data: Share_Data } = Use_Surah(Share.Open ? Share.Surah : Current.Surah, Config);

  return (
    <Layout Hide_Footer>
      <div className="w-full max-w-[19em] mx-auto pt-0 px-0" style={{ fontSize: `${(1.5 * fontSize) / 5}rem` }}>
        <Virtuoso
          key={Is_Page_Layout ? "page" : "ayah"}
          ref={Virtuoso_Reference}
          useWindowScroll
          data={Items}
          computeItemKey={(_, Item) => Item.Key}
          initialTopMostItemIndex={Index_Of(Current)}
          increaseViewportBy={0}
          itemContent={(_, Item) => (
            <Block
              Item={Item}
              Config={Config}
              Heights={Heights}
              Is_Page_Layout={Is_Page_Layout}
              Target={Target}
              Highlight={Item.Surah === Target_Surah ? Search_Params.get("Ayah") : null}
              On_Target_Reached={On_Target_Reached}
              Register={Register}
              On_Rendered={Measure}
              On_Info={(Surah) => Set_Info({ Open: true, Surah })}
              On_Audio={(Surah) => Set_Audio({ Open: true, Surah })}
              On_Tafsir={(Surah, Ayah_ID) => Set_Tafsir({ Open: true, Surah, Ayah_ID })}
              On_Notes={(Surah, Ayah_ID, Ayah) => Set_Notes({ Open: true, Surah, Ayah_ID, Ayah })}
              On_Share={(Surah, Ayah_ID, Text, Translation) =>
                Set_Share({ Open: true, Surah, Ayah_ID, Text, Translation })
              }
              On_Render={(Surah, Mode, Ayah_ID) => Set_Render({ Open: true, Surah, Mode, Ayah_ID })}
            />
          )}
          // Tijdens snel scrollen: enkel lege vakken, er wordt niets geladen.
          scrollSeekConfiguration={{
            enter: (Velocity) => Math.abs(Velocity) > 800,
            exit: (Velocity) => Math.abs(Velocity) < 100,
          }}
          components={{ ScrollSeekPlaceholder }}
        />
      </div>

      <Button
        onClick={() => Virtuoso_Reference.current?.scrollToIndex({ index: 0 })}
        size="icon"
        className="fixed bottom-24 right-4 h-8 w-8"
      >
        <ChevronUp className="h-4 w-4" />
      </Button>

      {Record_Audio_Enabled && (
        <Audio_Controls
          Is_Recording={Is_Recording}
          On_Record_Toggle={() => Toggle_Recording()}
          On_Test_Audio={() => {
            Set_Audio({ Open: true, Surah: Current.Surah });
            Play_Full_Surah(Current.Surah);
          }}
          Hide_Ayaat={Hide_Ayaat}
          On_Hide_Ayaat_Toggle={Set_Hide_Ayaat}
          Transcript={Transcript}
        />
      )}
      <Audio_Player
        Is_Visible={Audio.Open}
        On_Close={() => { Stop_Current_Audio(); Set_Audio((p) => ({ ...p, Open: false })); }}
        Surah_ID={Audio.Open ? Audio.Surah : Current.Surah}
        Surah_Name={Surah_Name(Audio_Data)}
      />
      <Notes_Dialog
        Open={Notes.Open}
        On_Open_Change={(Open: boolean) => Set_Notes((p) => ({ ...p, Open }))}
        Surah_ID={Notes.Surah}
        Ayah_ID={Notes.Ayah_ID}
        Ayah={Notes.Ayah}
      />
      <Share_Dialog
        Open={Share.Open}
        On_Open_Change={(Open: boolean) => Set_Share((p) => ({ ...p, Open }))}
        Surah_ID={Share.Surah}
        Surah_Name={Surah_Name(Share_Data)}
        Ayah_ID={Share.Ayah_ID}
        Ayah_Text={Share.Text}
        Translation={Share.Translation}
      />
      <Surah_Info_Dialog
        Open={Info.Open}
        On_Open_Change={(Open: boolean) => Set_Info((p) => ({ ...p, Open }))}
        Surah_ID={Info.Surah}
      />
      <Tafsir_Dialog
        Open={Tafsir.Open}
        On_Open_Change={(Open: boolean) => Set_Tafsir((p) => ({ ...p, Open }))}
        Surah_ID={Tafsir.Surah}
        Ayah_ID={Tafsir.Ayah_ID}
      />
      <Render_Surah_Dialog
        Open={Render.Open}
        On_Open_Change={(Open: boolean) => Set_Render((p) => ({ ...p, Open }))}
        Surah_ID={Render.Surah}
        Ayah_ID={Render.Ayah_ID}
        Mode={Render.Mode}
      />
    </Layout>
  );
};

export default Quran;