export type ChatSegment = { text: string; style?: "bold" | "italic" };

/**
 * The two marks Radar's answers use, `**bold**` and `*italic*`, as segments for React
 * to render. Anything else, including a lone asterisk, stays as typed.
 */
export function chatSegments(text: string): ChatSegment[] {
  return text
    .split(/(\*\*[^*\n]+?\*\*|(?<![\w*])\*(?![\s*])[^*\n]*?[^\s*]\*(?![\w*]))/)
    .filter(Boolean)
    .map((part) => {
      if (/^\*\*[^*\n]+\*\*$/.test(part))
        return { text: part.slice(2, -2), style: "bold" };
      if (/^\*[^*\s](?:[^*\n]*[^*\s])?\*$/.test(part))
        return { text: part.slice(1, -1), style: "italic" };
      return { text: part };
    });
}
