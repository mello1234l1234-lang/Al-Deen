// @Web/Component/Settings/Layout/Desktop.tsx
import { Scroll_Area } from "@Web/Component/UI/Scroll-Area";
import { Button } from "@Web/Component/UI/Button/Index";
import { Settings_Categories, Get_Subcategories } from "../Constants";
import type { Settings_Category, Account_Subcategory, Aid_Subcategory } from "../Types";

type Subcategory_Identifier = Account_Subcategory | Aid_Subcategory;

interface Desktop_Properties {
  Active_Category: Settings_Category;
  Active_Subcategory: Subcategory_Identifier | null;
  On_Category_Change: (Category: Settings_Category) => void;
  On_Subcategory_Change: (Subcategory: Subcategory_Identifier | null) => void;
  children: React.ReactNode;
}

export function Desktop({
  Active_Category,
  Active_Subcategory,
  On_Category_Change,
  On_Subcategory_Change,
  children,
}: Desktop_Properties) {
  return (
    <div className="fixed inset-0 z-40 bg-background">
      <div className="h-full flex">
        {/* Sidebar */}
        <div className="shrink-0 w-64 max-h-full flex flex-col pt-10 pl-6 pb-6 overflow-hidden self-start">
          <div className="flex-1 min-h-0 p-2 flex flex-col overflow-y-auto">
            <div className="space-y-2 flex-1 py-4">
              {Settings_Categories.map((cat) => {
                const Is_Active = Active_Category === cat.id;
                const Subcategories = cat.Has_Subcategories
                  ? Get_Subcategories(cat.id)
                  : [];
                const Has_Subcategories = Subcategories.length > 0;

                return (
                  <div key={cat.id}>
                    <Button
                      Label={cat.label}
                      Variant={Is_Active ? "Primary" : "Secondary"}
                      Height={44}
                      On_Click={() => {
                        On_Category_Change(cat.id);

                        if (Has_Subcategories) {
                          On_Subcategory_Change(
                            Subcategories[0].id as Subcategory_Identifier
                          );
                        } else {
                          On_Subcategory_Change(null);
                        }
                      }}
                    />

                    {Has_Subcategories && Is_Active && (
                      <div className="mt-2 space-y-2 ml-6">
                        {Subcategories.map((sub) => (
                          <Button
                            key={sub.id}
                            Label={sub.label}
                            Variant={
                              Active_Subcategory === sub.id
                                ? "Primary"
                                : "Secondary"
                            }
                            Height={36}
                            On_Click={() =>
                              On_Subcategory_Change(sub.id as Subcategory_Identifier)
                            }
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Content area */}
        <Scroll_Area className="flex-1 h-full">
          <div className="pt-10">
            <div className="p-6 w-full max-w-none text-left">{children}</div>
          </div>
        </Scroll_Area>
      </div>
    </div>
  );
}