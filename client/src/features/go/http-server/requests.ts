import serverSource from "@tutorials/go/step-14-http-server/server.go?raw";
import { goItem } from "../core/go-source";

const SITE = "http://localhost:9000/cafe.xml";

export interface Exchange {
  label: string;
  /** 画面が送るもの */
  method: "GET" | "POST" | "DELETE";
  path: string;
  body?: string;
  /** サーバーが返すもの */
  status: 200 | 400;
  reply: string;
  /** Goの側で動くこと */
  work: string;
  /** 画面で起きること */
  screen: string;
}

/** 画面の操作ごとの、サーバーとのやり取り */
export const EXCHANGES: readonly Exchange[] = [
  {
    label: "画面を開く",
    method: "GET",
    path: "/api/sites",
    status: 200,
    reply: "サイトと記事の一覧",
    work: "app.view()が、覚えている一覧を画面に渡す形にする",
    screen: "一覧が並ぶ",
  },
  {
    label: "いま確かめる",
    method: "POST",
    path: "/api/check",
    status: 200,
    reply: "新しい記事が入った一覧",
    work: "app.check()が、全部のサイトを同時に確かめる",
    screen: "新しい記事が増える",
  },
  {
    label: "サイトを足す",
    method: "POST",
    path: "/api/sites",
    body: JSON.stringify({ url: SITE }),
    status: 200,
    reply: "サイトが1つ増えた一覧",
    work: "app.add()が、フィードを読めることを確かめてから、sites.txtに足す",
    screen: "足したサイトが並ぶ",
  },
  {
    label: "同じサイトを、もう一度足す",
    method: "POST",
    path: "/api/sites",
    body: JSON.stringify({ url: SITE }),
    status: 400,
    reply: JSON.stringify({ error: "このサイトは、もう入っています" }),
    work: "app.add()が、errKnownを返す",
    screen: "理由が文で出る",
  },
  {
    label: "記事を読む",
    method: "POST",
    path: "/api/read",
    body: JSON.stringify({ key: "http://localhost:9000/cafe#2" }),
    status: 200,
    reply: "その記事が既読になった一覧",
    work: "app.markRead()が、同じkeyの記事のUnreadを消す",
    screen: "新しい記事から消える",
  },
  {
    label: "サイトを外す",
    method: "DELETE",
    path: "/api/sites",
    body: JSON.stringify({ url: SITE }),
    status: 200,
    reply: "サイトが1つ減った一覧",
    work: "app.remove()が、sites.txtの行と、覚えた記事を消す",
    screen: "一覧から消える",
  },
];

/** そのやり取りを受け持つ、server.goのコード */
export const handlerOf = ({ method, path }: Exchange) =>
  goItem(serverSource, `mux.HandleFunc("${method} ${path}"`);
