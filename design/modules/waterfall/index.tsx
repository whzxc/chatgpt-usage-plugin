import { specimens } from "../../support/specimens";
import { Frame } from "adg";
import { frame } from "../../support/frame";
import {
  baseTurn,
  variant,
  copy,
  turnMetrics,
  turnMeta,
  type Turn,
} from "../../fixtures/usage";
import { waterfallPilot } from "../../fixtures/waterfall-pilot";
import { waterfallProps } from "../../fixtures/waterfall";
import { Stack, Section } from "../../components/layout";
import { MetricGrid } from "../../components/metric-figure";
import { Status } from "../../components/status";
import { Button } from "../../components/button";
import { Minimap } from "./minimap";
import { TimeAxis, WaterfallRow } from "./row";
import { RequestDetails } from "./request-details";
export function Waterfall({
  turn = baseTurn,
  details = false,
  narrative = "collapsed",
  partial = false,
  all = false,
  collapsed = false,
  interactive = false,
  viewRange,
  pilot,
}: {
  turn?: Turn;
  details?: boolean;
  narrative?: "collapsed" | "full" | "loading" | "error";
  partial?: boolean;
  all?: boolean;
  collapsed?: boolean;
  interactive?: boolean;
  viewRange?: [number, number];
  pilot?: { status: keyof typeof waterfallPilot; jumped: boolean };
}) {
  const scene = pilot && waterfallPilot[pilot.status];
  const layout =
    pilot && scene && (pilot.jumped ? scene.jumped : scene.initial);
  const expanded = collapsed
      ? []
      : all
        ? turn.calls.filter((c) => c.kind === "model").map((c) => c.id)
        : pilot?.status === "running"
          ? ["r1", "r2"]
          : ["r2"],
    visible = turn.calls.filter(
      (c) =>
        (!c.parent || expanded.includes(c.parent)) &&
        (!partial || (c.start ?? c.at) < 24000),
    ),
    range: [number, number] = layout
      ? [...layout.range]
      : (viewRange ?? (partial ? [0, 24000] : [0, turn.end ?? turn.now])),
    hidden = turn.calls.filter(
      (c) => c.kind === "model" && !visible.includes(c),
    ).length;
  const rows = (
    <>
      <div role="tree" aria-label="轮次调用瀑布时间线">
        {visible
          .filter((c) => !c.parent)
          .map((c) => (
            <div
              key={c.id}
              class={details && c.id === "r2" ? "border-l-2 border-accent" : ""}
            >
              <WaterfallRow
                call={c}
                turn={turn}
                expanded={expanded.includes(c.id)}
                selected={details && c.id === "r2"}
                focus={details && c.id === "r2"}
                range={range}
                anchor={pilot ? `waterfall-row-request-${c.id}` : undefined}
              />
              {visible
                .filter((child) => child.parent === c.id)
                .map((child) => (
                  <WaterfallRow
                    key={child.id}
                    call={child}
                    turn={turn}
                    range={range}
                    anchor={
                      pilot ? `waterfall-row-tool-${child.id}` : undefined
                    }
                  />
                ))}
              {details && c.id === "r2" && (
                <div class="p-3">
                  <RequestDetails call={c} turn={turn} narrative={narrative} />
                </div>
              )}
            </div>
          ))}
      </div>
      {turn.state === "running" && (
        <p class={pilot ? "mt-4 text-meta text-muted" : "text-meta text-muted"}>
          尚未记录完成的模型请求暂无独立时间条。
        </p>
      )}
      {turn.calls.some((c) => c.start === null) && (
        <Status kind="warning" message={copy.unknownWarning} />
      )}
    </>
  );
  if (layout) {
    return (
      <div class="h-[480px] flex flex-col overflow-hidden">
        <div
          data-adg-id="waterfall-sticky-header"
          class="sticky top-0 z-10 shrink-0 bg-canvas border-t border-border pt-5 pb-4 flex flex-col gap-4"
        >
          <header class="flex items-center justify-between gap-4">
            <h2 class="text-body font-semibold">调用时间线</h2>
            <Button
              label={pilot?.status === "running" ? "全部折叠" : "全部展开"}
            />
          </header>
          <Minimap turn={turn} range={range} pilot />
          <TimeAxis range={range} />
        </div>
        <div class="relative grow">
          <div
            data-free
            class="absolute inset-x-0"
            style={{ top: `${layout.firstRowTop - 225}px` }}
          >
            {rows}
          </div>
        </div>
      </div>
    );
  }
  return (
    <Stack>
      <MetricGrid items={turnMetrics(turn)} small />
      <div class="flex flex-wrap gap-x-4 gap-y-2 text-meta text-muted">
        {turnMeta(turn).map((t) => (
          <span>{t}</span>
        ))}
      </div>
      <Section
        title="调用时间线"
        actions={
          <Button
            change={
              interactive
                ? all
                  ? "turn=collapsed"
                  : "turn=expanded"
                : undefined
            }
            label={all ? "全部折叠" : "全部展开"}
          />
        }
      >
        <Minimap turn={turn} range={range} />
        <TimeAxis range={range} />
        {rows}
      </Section>
      {partial && <Button label={`显示其余 ${hidden} 次请求`} />}
    </Stack>
  );
}
export default () => [
  ...(["completed", "running"] as const).flatMap((status) =>
    [false, true].map((jumped) => (
      <Frame
        {...frame("waterfall", `waterfall-${status}${jumped ? "-jumped" : ""}`)}
        width={680}
        title={
          (status === "running" ? "进行中" : "已完成") +
          (jumped ? " · 定位最慢调用" : "")
        }
        stateOf={jumped ? "waterfall-" + status : undefined}
        links={
          jumped
            ? undefined
            : {
                '[data-adg-id="waterfall-slowest"]':
                  "#waterfall-" + status + "-jumped",
              }
        }
        capture={{ selector: "[data-design-module]", viewport: "720x2400" }}
      >
        <div
          data-design-module
          class="w-full p-1 font-ui text-body leading-normal"
        >
          <Waterfall {...waterfallProps(status)} pilot={{ status, jumped }} />
        </div>
      </Frame>
    )),
  ),
  <Frame
    {...specimens("waterfall", [
      {
        name: "waterfall-failed",
        title: "调用失败",
        children: <Waterfall {...waterfallProps("failed")} />,
      },
      {
        name: "waterfall-unknown",
        title: "时间缺失",
        children: <Waterfall {...waterfallProps("unknown")} />,
      },
      {
        name: "waterfall-partial",
        title: "部分加载",
        children: <Waterfall {...waterfallProps("partial")} />,
      },
    ])}
  />,
  <Frame
    {...specimens("waterfall", [
      {
        name: "minimap-selected-range",
        title: "已选时间范围",
        children: <Minimap range={[7000, 24000]} selected={12000} />,
      },
      {
        name: "minimap-loading-target",
        title: "正在定位",
        children: <Minimap busy />,
      },
    ])}
  />,
  <Frame
    {...specimens("waterfall", [
      {
        name: "row-branches",
        title: "调用分支",
        children: (
          <Stack compact>
            <TimeAxis />
            {baseTurn.calls
              .filter((c) => ["r1", "r2", "t2", "t3"].includes(c.id))
              .map((c) => (
                <WaterfallRow
                  call={c}
                  expanded={c.id === "r2"}
                  focus={c.id === "t2"}
                  selected={c.id === "t2"}
                />
              ))}
          </Stack>
        ),
      },
      {
        name: "row-unknown",
        title: "时间未知",
        children: (
          <WaterfallRow
            call={variant("unknown").calls[0]}
            turn={variant("unknown")}
          />
        ),
      },
    ])}
  />,
  <Frame
    {...specimens(
      "waterfall",
      (["collapsed", "full", "loading", "error"] as const).map((narrative) => ({
        name: "request-details-" + narrative,
        fixture: "cup-request-details-" + narrative,
        title: {
          collapsed: "收起内容",
          full: "完整内容",
          loading: "读取中",
          error: "读取失败",
        }[narrative],
        children: <RequestDetails narrative={narrative} />,
      })),
    )}
  />,
];
