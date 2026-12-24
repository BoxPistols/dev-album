import { useEffect, useRef, useState, type RefObject } from "react";
import { ArrowLeft, ArrowRight, Play, Square } from "lucide-react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import Choices from "@/features/course/ui/Choices";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import CheckField from "../ui/CheckField";
import RangeField from "../ui/RangeField";
import Stats from "../ui/Stats";
import UxLab from "../ui/UxLab";
import {
  EASINGS,
  HERO,
  KINDS,
  STAGE,
  THUMB,
  motionOf,
  waitingSeconds,
  type EasingName,
  type Frames,
  type Kind,
} from "./motion";

/** くり返しのとき、次の遷移まで画面を止めておく時間（ミリ秒） */
const PAUSE = 900;
const PHOTO = "linear-gradient(135deg, #0F766E, #F59E0B)";

interface Layers {
  list: RefObject<HTMLDivElement | null>;
  detail: RefObject<HTMLDivElement | null>;
  photo: RefObject<HTMLDivElement | null>;
}

function Stage({ layers, open }: { layers: Layers; open: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto overflow-hidden rounded-xl border border-border"
      style={{ ...STAGE, backgroundColor: "#FFFFFF", color: "#18181B" }}
    >
      <div
        ref={layers.list}
        className="absolute inset-0 text-sm"
        style={{ backgroundColor: "#FFFFFF" }}
      >
        <p className="px-3 py-3 text-base font-bold">教室の一覧</p>
        <div
          className="absolute rounded-lg"
          style={{ ...THUMB, background: PHOTO }}
        />
        <p className="absolute left-20 top-16 font-bold">陶芸の教室</p>
        <p className="absolute left-20 top-[5.25rem] text-xs">土曜10:00</p>
        {[132, 200].map((top) => (
          <div
            key={top}
            className="absolute inset-x-3 flex gap-3"
            style={{ top }}
          >
            <span
              className="h-14 w-14 rounded-lg"
              style={{ backgroundColor: "#E4E4E7" }}
            />
            <span
              className="mt-2 h-3 w-24 rounded-full"
              style={{ backgroundColor: "#E4E4E7" }}
            />
          </div>
        ))}
      </div>
      <div
        ref={layers.detail}
        className="absolute inset-0 text-sm"
        style={{
          backgroundColor: "#F4F4F5",
          visibility: open ? "visible" : "hidden",
        }}
      >
        <div
          ref={layers.photo}
          className="absolute"
          style={{ ...HERO, background: PHOTO, transformOrigin: "0 0" }}
        />
        <div className="absolute inset-x-3 space-y-1" style={{ top: 144 }}>
          <p className="text-base font-bold">陶芸の教室</p>
          <p className="text-xs">土曜10:00〜12:00</p>
          <p className="text-xs leading-relaxed">
            茶わんを1つ作ります。道具は教室にあります。
          </p>
        </div>
      </div>
    </div>
  );
}

/** 一覧から詳細への遷移を、種類・時間・動きの調子を変えて比べる */
export default function TransitionLab() {
  const prefersLess = useMediaQuery("(prefers-reduced-motion: reduce)");
  /** nullのあいだは、OSの設定に従う */
  const [choice, setChoice] = useState<boolean | null>(null);
  const less = choice ?? prefersLess;
  const [kind, setKind] = useState<Kind>("dissolve");
  const [duration, setDuration] = useState(300);
  const [easing, setEasing] = useState<EasingName>("ease-out");
  const [open, setOpen] = useState(false);
  const [looping, setLooping] = useState(false);
  const [slowTrips, setSlowTrips] = useState(0);
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());

  const list = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const layers: Layers = { list, detail, photo };

  const time = less || kind === "instant" ? 0 : duration;

  const go = () => {
    const forward = !open;
    setOpen(forward);
    setSeen(
      (prev) =>
        new Set([
          ...prev,
          `${less ? "less" : kind}:${forward ? "go" : "back"}`,
        ]),
    );
    if (time >= 1000) setSlowTrips((n) => n + 1);
    if (time === 0) return;

    const motion = motionOf(kind, forward);
    const play = (ref: RefObject<HTMLDivElement | null>, frames: Frames) => {
      const element = ref.current;
      // Element.animateの無い環境では、画面だけを切り替える
      if (!element || !frames || !element.animate) return;
      for (const running of element.getAnimations()) running.cancel();
      element.animate(
        frames.map((frame) => ({ ...frame, visibility: "visible" })),
        { duration: time, easing },
      );
    };
    play(list, motion.list);
    play(detail, motion.detail);
    play(photo, motion.photo);
  };

  // 動きを減らしているあいだは、くり返さない
  const running = looping && !less;
  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  });
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => goRef.current(), time + PAUSE);
    return () => clearInterval(timer);
  }, [running, time]);

  const current = KINDS.find(({ value }) => value === kind);
  const both = (value: Kind) =>
    seen.has(`${value}:go`) && seen.has(`${value}:back`);

  return (
    <UxLab
      title="遷移の種類と時間を変えて、動きを比べる"
      hint="「進む」と「戻る」を押すと、一覧と詳細の画面が切り替わります。種類・時間・動きの調子を変えて、画面のつながりの感じ方を比べます。"
      missions={[
        {
          text: "ムーブインかプッシュで進んで戻り、向きが逆になるのを見る",
          met: both("moveIn") || both("push"),
        },
        {
          text: "スマートアニメートで、写真がつながって大きくなるのを見る",
          met: seen.has("smart:go"),
        },
        {
          text: "時間を1000ms以上にして2回切り替え、待つ感じを確かめる",
          met: slowTrips >= 2,
        },
        {
          text: "「動きを減らす」をオンにして、動かなくても画面が切り替わるのを確かめる",
          met: seen.has("less:go") || seen.has("less:back"),
        },
      ]}
      note="Figmaの動きを、ブラウザーで近い形に作り直したものです。Figmaのムーブインやプッシュは向きを選べますが、ここでは右から左だけです。戻るときは、進むときの逆をたどるようにしています。"
    >
      <Choices
        label="遷移の種類"
        showLabel
        items={KINDS}
        value={kind}
        onPick={setKind}
      />
      <div className="grid gap-4 @lg:grid-cols-[14rem_1fr]">
        <div className="space-y-3">
          <Stage layers={layers} open={open} />
          <div className="flex justify-center gap-2">
            <button type="button" onClick={go} className={PRIMARY_BUTTON}>
              {open ? (
                <ArrowLeft size={16} aria-hidden="true" />
              ) : (
                <ArrowRight size={16} aria-hidden="true" />
              )}
              {open ? "戻る" : "進む"}
            </button>
            <button
              type="button"
              aria-disabled={less}
              onClick={() => !less && setLooping(!looping)}
              className={SECONDARY_BUTTON}
            >
              {running ? (
                <Square size={16} aria-hidden="true" />
              ) : (
                <Play size={16} aria-hidden="true" />
              )}
              {running ? "止める" : "くり返す"}
            </button>
          </div>
          <p
            role="status"
            className="text-center text-xs text-muted-foreground"
          >
            {!running && (open ? "詳細の画面です" : "一覧の画面です")}
          </p>
        </div>
        <div className="space-y-3">
          <RangeField
            label="時間"
            value={duration}
            min={100}
            max={1500}
            step={100}
            format={(v) => `${v}ms`}
            onChange={setDuration}
          />
          <Choices
            label="動きの調子（イージング）"
            showLabel
            items={EASINGS}
            value={easing}
            onPick={setEasing}
          />
          <CheckField
            label="動きを減らす"
            checked={less}
            onChange={(on) => {
              setChoice(on);
              // オフに戻したときに、くり返しが勝手に始まらないようにする
              setLooping(false);
            }}
          />
          <p className="min-h-10 text-xs leading-relaxed text-muted-foreground">
            {less
              ? prefersLess && choice === null
                ? "お使いの端末の「視差効果を減らす」などの設定に合わせて、止めて始めています。"
                : "動きを使わずに、画面をすぐ切り替えます。"
              : "オンにすると、動きを使わずに画面をすぐ切り替えます。"}
          </p>
          <Stats
            items={[
              {
                label: "1回の切り替え",
                value: `${time}ms`,
                sub: less
                  ? "動きを減らしています"
                  : `Figmaでは: ${current?.figma}`,
              },
              {
                label: "20往復で動きを待つ時間",
                value: `${waitingSeconds(less ? "instant" : kind, duration)}秒`,
                sub: "毎日使う画面ほど、積み重なる",
              },
            ]}
          />
        </div>
      </div>
    </UxLab>
  );
}
