import Markdown from "react-markdown";

interface ChatMarkdownProps {
  content: string;
}

/** AIチャットの回答をMarkdownとして描画する。重いのでChatWidgetから動的に読む */
export default function ChatMarkdown({ content }: ChatMarkdownProps) {
  return (
    <Markdown
      components={{
        a: ({ href, children }) => (
          <a
            href={href}
            className="text-primary underline underline-offset-2"
          >
            {children}
          </a>
        ),
        code: ({ children, className }) => {
          const isBlock = className?.includes("language-");
          return isBlock ? (
            <pre className="bg-background/50 rounded-lg p-2 my-1 overflow-x-auto text-xs">
              <code>{children}</code>
            </pre>
          ) : (
            <code className="bg-background/50 rounded px-1 py-0.5 text-xs">
              {children}
            </code>
          );
        },
        p: ({ children }) => (
          <p className="mb-1 last:mb-0">{children}</p>
        ),
        ul: ({ children }) => (
          <ul className="list-disc pl-4 mb-1">{children}</ul>
        ),
        ol: ({ children }) => (
          <ol className="list-decimal pl-4 mb-1">
            {children}
          </ol>
        ),
      }}
    >
      {content}
    </Markdown>
  );
}
