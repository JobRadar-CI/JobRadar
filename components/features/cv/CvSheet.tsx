"use client";

import {
  createContext,
  useContext,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  CvLayout,
  type LayoutInput,
  type Prims,
  type Style,
} from "@/lib/cv/templates/layout";
import { PAGE_SIZE } from "@/lib/cv/templates/style";
export { sheetWidthPx } from "@/lib/cv/templates/style";
import { cn } from "@/lib/ui/cn";
import { CV_FONT_CLASSES, CV_FONT_CSS } from "./cv-fonts";

/**
 * On-screen CV, drawn by the same layout engine as the PDF (M3). Sizes stay in points,
 * so the sheet is the PDF page at 1:1; `zoom` shrinks it for previews and thumbnails.
 */

const UNITLESS = new Set([
  "lineHeight",
  "fontWeight",
  "flex",
  "flexGrow",
  "flexShrink",
  "opacity",
  "zIndex",
]);

const SHORTHAND: Record<string, string[]> = {
  paddingHorizontal: ["paddingLeft", "paddingRight"],
  paddingVertical: ["paddingTop", "paddingBottom"],
  marginHorizontal: ["marginLeft", "marginRight"],
  marginVertical: ["marginTop", "marginBottom"],
};

function css(style?: Style): CSSProperties {
  const out: Record<string, string | number> = {};
  for (const [name, value] of Object.entries(style ?? {})) {
    if (value === undefined) continue;
    // react-pdf shorthands: paddingHorizontal → paddingLeft + paddingRight, etc.
    const axis = SHORTHAND[name];
    if (axis) {
      for (const key of axis)
        out[key] = typeof value === "number" ? `${value}pt` : value;
      continue;
    }
    const key = name;
    if (key === "fontFamily")
      out[key] =
        CV_FONT_CSS[value as keyof typeof CV_FONT_CSS] ?? String(value);
    else if (typeof value === "number" && !UNITLESS.has(key))
      out[key] = `${value}pt`;
    else out[key] = value;
  }
  return out as CSSProperties;
}

/** react-pdf boxes are flex columns, positioned, border-box. */
const VIEW: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  position: "relative",
  boxSizing: "border-box",
  minWidth: 0,
};

const InText = createContext(false);

function HtmlText({
  style,
  children,
  render,
}: {
  style?: Style;
  children?: ReactNode;
  render?: unknown;
}) {
  const inline = useContext(InText);
  if (render) return null; // page-number texts exist in the PDF only
  const Tag = inline ? "span" : "div";
  return (
    <InText.Provider value>
      <Tag
        style={{
          ...css(style),
          ...(inline ? {} : { boxSizing: "border-box" }),
        }}
      >
        {children}
      </Tag>
    </InText.Provider>
  );
}

const HTML: Prims = {
  Icon: ({ d, size, color }) => (
    <svg
      width={`${size}pt`}
      height={`${size}pt`}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d={d}
        stroke={color}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  ),
  Page: ({ size, style, children }) => {
    const { width, height } = PAGE_SIZE[size];
    return (
      <div
        style={{
          ...VIEW,
          ...css(style),
          width: `${width}pt`,
          minHeight: `${height}pt`,
          overflow: "hidden",
          overflowWrap: "break-word",
        }}
      >
        {children}
      </div>
    );
  },
  View: ({ style, children }) => (
    <div style={{ ...VIEW, ...css(style) }}>{children}</div>
  ),
  Text: (p) => <HtmlText {...p} />,
  Link: ({ href, style, children }) => (
    <a href={href} style={css(style)} tabIndex={-1}>
      {children}
    </a>
  ),
  Image: ({ src, style }) =>
    typeof src === "string" ? (
      // eslint-disable-next-line @next/next/no-img-element -- signed URL of the user's photo
      <img src={src} alt="" style={{ ...css(style), display: "block" }} />
    ) : null,
};

export function CvSheet({
  input,
  zoom = 1,
  className,
  label = "Aperçu du CV",
}: {
  input: LayoutInput;
  zoom?: number;
  className?: string;
  label?: string;
}) {
  const { height } = PAGE_SIZE[input.style.format];
  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={cn(
        CV_FONT_CLASSES,
        "relative w-max bg-white text-left shadow-sm",
        className,
      )}
      style={{ zoom }}
    >
      <CvLayout P={HTML} input={input} />
      {/* Page breaks of the PDF, as dashed guides. */}
      {[1, 2].map((n) => (
        <div
          key={n}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 border-t border-dashed border-muted/40"
          style={{ top: `${height * n}pt` }}
        />
      ))}
    </div>
  );
}
