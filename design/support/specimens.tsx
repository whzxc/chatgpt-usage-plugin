import { frame } from "./frame";

type Example = {
  name: string;
  title: string;
  children: unknown;
  fixture?: string;
};

// Each Compare fixture selects an existing appearance of the same part.
export function specimens(
  source: string,
  cases: Example[],
  {
    component = false,
    dialog = false,
  }: { component?: boolean; dialog?: boolean } = {},
) {
  const primary = cases[0];
  const state = (name: string) => `example=${name}`;
  return {
    ...frame(source, primary.name),
    title: primary.title,
    fixture: primary.fixture ?? frame(source, primary.name).fixture,
    width: dialog ? 728 : 680,
    capture: {
      selector: component ? "[data-design-specimen]" : "[data-design-module]",
      viewport: dialog ? "728x2400" : "720x2400",
    },
    samples: cases.slice(1).map(({ name, title, fixture }) => ({
      name,
      title,
      state: state(name),
      fixture: fixture ?? frame(source, name).fixture,
    })),
    children: (
      <div
        data-design-specimen={component || undefined}
        data-design-module={!component || undefined}
        class="w-full p-1 font-ui text-body leading-normal flex flex-col gap-6"
      >
        {cases.map(({ name, children }) => (
          <div
            class="contents"
            data-adg-state={state(name)}
            hidden={name !== primary.name}
          >
            {children}
          </div>
        ))}
      </div>
    ),
  };
}
