import { useState } from "react";
import Choices from "@/features/course/ui/Choices";
import CodeLines from "@/features/course/ui/CodeLines";
import LabFrame from "@/features/course/ui/LabFrame";
import { FIELDS, TYPE_SOURCE, XML_SOURCE, lineOf } from "./map";

type Field = (typeof FIELDS)[number];
const ITEMS = FIELDS.map((value) => ({ label: value.label, value }));

/** XMLのどこが、構造体のどのフィールドに入るかを見る */
export default function TagMap() {
  const [field, setField] = useState<Field>(FIELDS[0]);
  return (
    <LabFrame
      title="XMLと型を結ぶ"
      hint="読みたいものを選ぶと、XMLの行と、それを受け取るフィールドに色が付きます。"
    >
      <Choices
        label="読みたいもの"
        items={ITEMS}
        value={field}
        onPick={setField}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <p className="mb-1 text-xs text-muted-foreground">
            フィード（samples/cafe.xml）
          </p>
          <CodeLines
            source={XML_SOURCE}
            active={lineOf(XML_SOURCE, field.xml)}
          />
        </div>
        <div className="min-w-0">
          <p className="mb-1 text-xs text-muted-foreground">Goの型</p>
          <CodeLines
            source={TYPE_SOURCE}
            active={lineOf(TYPE_SOURCE, field.type)}
          />
          <p role="status" className="mt-3 text-sm text-foreground">
            {field.text}
          </p>
        </div>
      </div>
    </LabFrame>
  );
}
