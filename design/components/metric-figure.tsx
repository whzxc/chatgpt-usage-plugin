import { Frame } from "adg";
import { specimens } from "../support/specimens";
import { metricExamples } from "../fixtures/metric-figure";
import { Grid } from "./layout";
export function MetricFigure({
  label,
  value,
  detail,
  small = false,
}: {
  label: string;
  value: string;
  detail?: string;
  small?: boolean;
}) {
  return (
    <div class="flex flex-col gap-1 min-w-0">
      <span class="text-meta text-muted">{label}</span>
      <strong
        class={`${small ? "text-title" : "text-display"} font-semibold leading-tight`}
      >
        {value}
      </strong>
      {detail && <span class="text-meta text-muted">{detail}</span>}
    </div>
  );
}
export function MetricGrid({
  items,
  small = false,
  columns = 3,
}: {
  columns?: number;
  items: { label: string; value: string; detail?: string }[];
  small?: boolean;
}) {
  return (
    <Grid columns={columns}>
      {items.map((m) => (
        <MetricFigure {...m} small={small} />
      ))}
    </Grid>
  );
}
export default () => [
  <Frame
    {...specimens(
      "metric-figure",
      [
        {
          name: "grid-overview",
          title: "用量指标",
          children: <MetricGrid items={metricExamples.overview} />,
        },
        {
          name: "grid-unknown",
          title: "指标缺失",
          children: <MetricGrid items={metricExamples.unknown} small />,
        },
      ],
      { component: true },
    )}
  />,
];
