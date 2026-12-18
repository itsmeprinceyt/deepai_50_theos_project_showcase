"use client";

import ReactMarkdown from "react-markdown";

/** Renders basic GitHub-flavoured markdown (no raw HTML, so it is safe by default). */
export function Markdown({ children, className = "" }: { children: string; className?: string }) {
  return (
    <div className={`markdown ${className}`}>
      <ReactMarkdown
        components={{
          // Open links in a new tab without a renderer library for the target attribute.
          a: (props) => <a {...props} target="_blank" rel="noopener noreferrer" />,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
