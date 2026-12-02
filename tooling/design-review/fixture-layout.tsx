import type { ReactNode } from "react";

export function FixturePanel({
  children,
  region = "module",
  width = 680,
}: {
  children: ReactNode;
  region?: "module" | "specimen";
  width?: number | "max-content";
}) {
  return (
    <div
      {...{ [`data-design-${region}`]: "" }}
      className="panel"
      style={{ padding: 4, width }}
    >
      {children}
    </div>
  );
}

export function Stack({
  children,
  compact = false,
}: {
  children: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className="stack" style={compact ? { gap: 12 } : undefined}>
      {children}
    </div>
  );
}
