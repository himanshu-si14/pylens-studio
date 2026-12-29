import { Fragment } from 'react';

/**
 * Safe inline markdown renderer (no dangerouslySetInnerHTML).
 * Renders `code`, **bold**, and *italic* cleanly inside prose,
 * labels, footnotes, quiz prompts, and rationales.
 */
const TOKEN_RX = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g;

export function RichText({ text }: { text: string }) {
  if (!text || (!text.includes('`') && !text.includes('*'))) {
    return <>{text}</>;
  }

  const parts = text.split(TOKEN_RX);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code key={idx} className="inline-code">
              {part.slice(1, -1)}
            </code>
          );
        }
        if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
          return <strong key={idx}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('*') && part.endsWith('*') && part.length >= 3) {
          return <em key={idx}>{part.slice(1, -1)}</em>;
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </>
  );
}
