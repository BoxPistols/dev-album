import cafeSource from "@tutorials/go/step-06-structs-methods/samples/cafe.xml?raw";
import feedSource from "@tutorials/go/step-06-structs-methods/feed.go?raw";
import { goItems } from "../core/go-source";

export const XML_SOURCE = cafeSource.trimEnd();
export const TYPE_SOURCE = goItems(
  feedSource,
  "type rss2 struct",
  "type rssItem struct",
);

/** XMLの場所と、そこを受け取るフィールド。xmlとtypeは、その行に含まれる文字 */
export const FIELDS = [
  {
    label: "サイトの名前",
    xml: "<title>駅前カフェ",
    type: 'xml:"channel>title"',
    text: "channelの中のtitle。>で、中へ1段ずつ進む",
  },
  {
    label: "記事の並び",
    xml: "<item>",
    type: 'xml:"channel>item"',
    text: "itemが何回出てきても、スライスに順に足される",
  },
  {
    label: "記事の題名",
    xml: "<title>冬の",
    type: 'xml:"title"',
    text: "itemの中のtitle。&amp;は、読むときに&へ戻る",
  },
  {
    label: "記事のURL",
    xml: "<link>",
    type: 'xml:"link"',
    text: "linkの中の文字が、そのまま入る",
  },
  {
    label: "記事の日時",
    xml: "<pubDate>",
    type: 'xml:"pubDate"',
    text: "まだ文字のまま。あとでparseDateが、日時の値に変える",
  },
] as const;

/** textを含む最初の行（1始まり） */
export const lineOf = (source: string, text: string) =>
  source.split("\n").findIndex((line) => line.includes(text)) + 1;
