// Rustマニュアルが依拠する一次情報。書式と規則はsources.tsと同じ（引用は逐語のみ）。
import type { Source } from "./sources";

export const RUST_SOURCES: Source[] = [
  {
    id: "rust-book-ownership",
    title: "The Rust Programming Language: What Is Ownership?",
    url: "https://github.com/rust-lang/book/blob/main/src/ch04-01-what-is-ownership.md",
    kind: "official-repo",
    verifiedAt: "2026-12-22",
    quotes: [
      "There can only be one owner at a time.",
      "When the owner goes out of scope, the value will be dropped.",
    ],
    usedBy: ["/rust/ownership/move"],
  },
  {
    id: "rust-book-references",
    title: "The Rust Programming Language: References and Borrowing",
    url: "https://github.com/rust-lang/book/blob/main/src/ch04-02-references-and-borrowing.md",
    kind: "official-repo",
    verifiedAt: "2026-12-22",
    quotes: ["some value without taking ownership of it."],
    usedBy: ["/rust/ownership/move"],
  },
];
