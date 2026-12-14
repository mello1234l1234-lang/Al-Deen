import { Button } from "@Web/Component/UI/Button/Index";
import { UI } from "@Web/Context/UI";
import { Use_Translation } from "@/Hook/Use-Translation";

const Root = () => {
  const { t, Is_RTL } = Use_Translation();

  const Button_Properties = {
    Height: 64,
  };

  const Buttons = [
    {
      Label: t.nav.Quran,
      Path: "/Quran",
    },
    {
      Label: t.nav.Hadith,
      Path: "/Hadith",
    },
    {
      Label: t.nav?.kitab || "Kitab",
      Path: "/Kitab",
    },
    {
      Label: t.nav?.More || "...",
      Path: "/More",
    },
  ];

  const secondRowButtons = Buttons.slice(3);

  return (
    <UI>
      <div className="w-full" dir={Is_RTL ? "rtl" : "ltr"}>
        <div className="flex flex-col gap-4 w-full">
          {/* EERSTE RIJ: 3 KOLOMMEN OP DESKTOP */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
            {Buttons.slice(0, 3).map((Item) => (
              <div key={Item.Path} className="w-full min-w-0">
                <Button
                  Label={Item.Label}
                  Navigate_To={Item.Path}
                  {...Button_Properties}
                />
              </div>
            ))}
          </div>

          {/* TWEEDE RIJ: VULT DE HELE BREEDTE OP DESKTOP */}
          <div
            className={`grid grid-cols-1 gap-4 w-full ${
              secondRowButtons.length === 1
                ? "md:grid-cols-1"
                : secondRowButtons.length === 2
                  ? "md:grid-cols-2"
                  : "md:grid-cols-3"
            }`}
          >
            {secondRowButtons.map((Item) => (
              <div key={Item.Path} className="w-full min-w-0">
                <Button
                  Label={Item.Label}
                  Navigate_To={Item.Path}
                  {...Button_Properties}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </UI>
  );
};

export default Root;