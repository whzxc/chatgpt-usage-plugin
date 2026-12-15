export function frame(source: string, name: string) {
  return {
    name,
    width: 720,
    fixture: `cup-${source}-${name}`,
    capture: { page: true as const, viewport: "720x2400" },
  };
}

export function panel(
  source: string,
  titles: Record<string, string>,
  name = "ready",
) {
  return {
    ...frame(source, name),
    entry: source,
    title: titles[name],
    samples: Object.entries(titles)
      .filter(([id]) => id !== name)
      .map(([id, title]) => ({
        name: id,
        title,
        fixture: frame(source, id).fixture,
        state:
          id === "stale" ? `${source}=ready&refresh=stale` : `${source}=${id}`,
      })),
  };
}
