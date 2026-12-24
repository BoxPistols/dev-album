import { useEffect, useState } from "react";
import InlineCode from "./InlineCode";
import Missions from "./Missions";

export interface LabMission {
  id: string;
  /** `で囲んだところはコードの見た目になる */
  text: string;
  /** いまの操作で、条件に合っているか */
  done: boolean;
}

/** 模擬の図に付けるミッション。1度合えば、その後の操作で外れても印を残す */
export default function LabMissions({
  missions,
}: {
  missions: readonly LabMission[];
}) {
  const [achieved, setAchieved] = useState<ReadonlySet<string>>(new Set());
  const met = missions.filter(({ done }) => done).map(({ id }) => id);
  const key = met.join(" ");

  useEffect(() => {
    if (key === "") return;
    setAchieved((current) => new Set([...current, ...key.split(" ")]));
  }, [key]);

  return (
    <Missions
      missions={missions.map(({ id, text }) => ({
        id,
        text: <InlineCode text={text} />,
      }))}
      achieved={achieved}
    />
  );
}
