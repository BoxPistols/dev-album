import type { MissionItem } from "./Missions";

export const achievedText = (missions: MissionItem[], ids: string[]) => {
  const titles = missions.filter((m) => ids.includes(m.id)).map((m) => m.title);
  return titles.length > 0 ? `ミッション達成: ${titles.join("、")}` : "";
};

/** いま達成したミッション。一覧が画面の外にあっても気づけるように、操作する所の近くに置く */
export default function AchievedNote({
  missions,
  latest,
}: {
  missions: MissionItem[];
  latest: string[];
}) {
  return (
    <p
      role="status"
      className="min-h-10 text-sm font-medium text-foreground sm:min-h-5"
    >
      {achievedText(missions, latest)}
    </p>
  );
}
