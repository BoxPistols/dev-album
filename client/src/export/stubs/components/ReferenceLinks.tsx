import type { ComponentProps } from "react";
import type Original from "@/components/ReferenceLinks";

// 元の部品はリンクの中に題と説明を縦に並べる。1行の箇条書きにして、題と説明の対応を保つ
export default function ReferenceLinks({ title = "公式リファレンス", links }: ComponentProps<typeof Original>) {
  return (
    <section>
      <p>
        <strong>{title}</strong>
      </p>
      <ul>
        {links.map((link) => (
          <li key={`${link.url}#${link.title}`}>
            <a href={link.url}>{link.title}</a>
            {link.description ? `: ${link.description}` : ""}
          </li>
        ))}
      </ul>
    </section>
  );
}
