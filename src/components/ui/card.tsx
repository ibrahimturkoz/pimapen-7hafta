import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

type CardProps = HTMLAttributes<HTMLElement> & {
  title?: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  as?: "section" | "article" | "div";
};

export function Card({
  title,
  description,
  footer,
  as: Tag = "section",
  className,
  children,
  ...props
}: CardProps) {
  return (
    <Tag
      className={cn(
        "border-border bg-bg flex flex-col gap-4 rounded-lg border p-4 sm:p-6",
        className,
      )}
      {...props}
    >
      {(title || description) && (
        <header className="flex flex-col gap-1">
          {title && <h2>{title}</h2>}
          {description && <p className="text-muted">{description}</p>}
        </header>
      )}
      {children}
      {footer && <footer className="flex flex-wrap gap-3">{footer}</footer>}
    </Tag>
  );
}
