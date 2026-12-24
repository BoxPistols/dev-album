import { Link } from "wouter";
import { getPageByPath } from "@/lib/navigation";

/**
 * 本文から別のページを「STEP 32「React Router」」の形で指すリンク。
 * 番号と題名はlib/navigation.tsから取るので、ページを足しても、題名を変えてもずれない
 */
export default function StepLink({ to }: { to: string }) {
  const page = getPageByPath(to);
  if (!page) return null;
  return (
    <Link
      href={to}
      className="rounded-sm text-primary underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      STEP {page.step}「{page.title}」
    </Link>
  );
}
