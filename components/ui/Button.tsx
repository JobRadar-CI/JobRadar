import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/ui/cn";

export type ButtonVariant = "primary" | "secondary" | "accent" | "ghost";
/** `compact` keeps two pill buttons side by side on a 360–390 px screen. */
export type ButtonSize = "md" | "compact";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full font-bold whitespace-nowrap " +
  "transition-[transform,background-color,box-shadow] duration-150 ease-soft active:scale-[0.97] " +
  "disabled:pointer-events-none disabled:opacity-50 select-none";

const sizes: Record<ButtonSize, string> = {
  md: "px-6 text-base",
  compact: "px-4 text-[15px] sm:px-6 sm:text-base",
};

const variants: Record<ButtonVariant, string> = {
  primary: "bg-navy text-white hover:bg-[#0f2a4a] shadow-sm",
  secondary: "border-2 border-navy bg-white text-navy hover:bg-bg",
  accent: "bg-mint text-navy hover:bg-[#3fe0ad] shadow-sm",
  ghost: "text-navy hover:bg-navy/5",
};

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  extra?: string,
) {
  return cn(base, sizes[size], variants[variant], extra);
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  block,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses(variant, size, cn(block && "w-full", className))}
      {...props}
    />
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  block,
  className,
  children,
  prefetch,
}: {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  className?: string;
  children: ReactNode;
  prefetch?: boolean;
}) {
  return (
    <Link
      href={href}
      prefetch={prefetch}
      className={buttonClasses(variant, size, cn(block && "w-full", className))}
    >
      {children}
    </Link>
  );
}
