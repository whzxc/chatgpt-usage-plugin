import { useState } from "react";
import type { CSSProperties } from "react";
import { Panel, Header, Button } from "../../ui/components/ui/controls";
import TaskPage, { CurrentContext } from "../../ui/task/task";
import { ContextChart } from "../../ui/task/context-chart";
import type { Thread } from "../../ui/shared/types";
import { TurnHeader, TurnRow } from "../../ui/task/turn";
import { Waterfall } from "../../ui/task/waterfall/index";
import { Minimap } from "../../ui/task/waterfall/minimap";
import { TraceRow } from "../../ui/task/waterfall/row";
import { RequestDetailsPanel } from "../../ui/task/waterfall/request-details";
import { ToolDialog, ToolBody } from "../../ui/task/tool-dialog";
import { traceSpans } from "../../ui/task/waterfall-model";
import { baseTurn, copy, variant } from "../../design/fixtures/usage";
import { longOutput } from "../../design/fixtures/tool-dialog";
import {
  reviewClock,
  scrollTurn,
  turnSummary,
  turnData,
  requestDetailsSpan,
  threadData,
  body,
} from "./data";
import { FixturePanel, Stack } from "./fixture-layout";

const noop = () => {};

function ContextChartFixture({ thread }: { thread: Thread }) {
  const [expanded, setExpanded] = useState(new Set<string>());
  return (
    <ContextChart
      thread={thread}
      expanded={expanded}
      onOpen={(id) => setExpanded((s) => new Set(s).add(id))}
    />
  );
}
function WaterfallFixture({
  form,
  header = false,
  pilot = false,
}: {
  form: string;
  header?: boolean;
  pilot?: boolean;
}) {
  const missingTarget = form === "missing-target";
  const scroll = form === "scroll" || missingTarget;
  const scene = scroll ? scrollTurn : variant(form),
    turn = turnData(scene),
    summary = turnSummary(scene),
    [partial, setPartial] = useState(form === "partial" || missingTarget),
    [tool, setTool] = useState<string>();
  if (missingTarget && turn.overview?.slowest) {
    const target = turn.overview.slowest.target;
    turn.overview.slowest.target = { ...target, id: "tool:missing" };
  }
  const timeline = partial
    ? turn.timeline.filter((r) =>
        r.kind === "request"
          ? r.sequence <= 2
          : r.kind === "reasoning" || r.kind === "reply"
            ? r.id.endsWith("r1") || r.id.endsWith("r2")
            : true,
      )
    : turn.timeline;
  return (
    <>
      {header && (
        <Header
          title={copy.task}
          updated={reviewClock}
          refresh={noop}
          back={noop}
        />
      )}
      <div
        className="stack"
        style={scroll || pilot ? { height: 480, overflowY: "auto" } : undefined}
      >
        {header && <TurnHeader summary={summary} open toggle={noop} />}
        <Waterfall
          timeline={timeline}
          turn={turn}
          summary={summary}
          threadId="fictional-task-0"
          openTool={setTool}
          busy={false}
          complete={!partial}
          reveal={async () => {
            setPartial(false);
            return true;
          }}
        />
        {partial && (
          <Button label="显示其余 2 次请求" onClick={() => setPartial(false)} />
        )}
      </div>
      {tool && (
        <ToolDialog
          toolId={tool}
          threadId="fictional-task-0"
          close={() => setTool(undefined)}
        />
      )}
    </>
  );
}
function RowFixture({ unknown = false }: { unknown?: boolean }) {
  const scene = variant(unknown ? "unknown" : "completed"),
    turn = turnData(scene),
    spans = traceSpans(turn.timeline, false),
    [active, setActive] = useState("tool:t2");
  const rows = unknown
    ? [{ span: spans[0], position: 1, size: 1 }]
    : [
        { span: spans[0], position: 1, size: 2 },
        { span: spans[1], position: 2, size: 2 },
        ...spans[1].children.map((span, i) => ({
          span,
          parent: spans[1],
          position: i + 1,
          size: 2,
        })),
      ];
  return (
    <div
      className="waterfall"
      style={{ "--wf-unit": 100 / 45000 } as CSSProperties}
    >
      <Stack compact>
        {!unknown && (
          <div className="wf-heading">
            <span>调用 · 模型耗时为推算</span>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              {[0, 15, 30, 45].map((n) => (
                <span key={n}>{n}s</span>
              ))}
            </div>
          </div>
        )}
        {rows.map((row) => (
          <TraceRow
            key={row.span.id}
            row={row}
            active={active === row.span.id}
            expanded={active === row.span.id}
            closed={row.span.id !== "request:r2"}
            slowest="tool:t2"
            origin={reviewClock - scene.now}
            detailsId=""
            register={noop}
            activate={(s) => setActive(s.id)}
            toggle={noop}
          />
        ))}
      </Stack>
    </div>
  );
}

export function renderTaskFixture(fixture: string) {
  if (fixture.startsWith("cup-task-") && !fixture.startsWith("cup-task-list-"))
    return (
      <TaskPage
        initial={threadData(fixture.slice("cup-task-".length))}
        onBack={fixture === "cup-task-empty" ? undefined : noop}
      />
    );
  if (fixture.startsWith("cup-context-allocation-"))
    return (
      <FixturePanel>
        <CurrentContext
          context={
            threadData(
              fixture.endsWith("unknown-capacity")
                ? "unknown-capacity"
                : "ready",
            ).thread!.context
          }
        />
      </FixturePanel>
    );
  if (fixture.startsWith("cup-context-chart-")) {
    const form = fixture.endsWith("missing-measurements")
      ? "missing-measurements"
      : fixture.endsWith("unknown-capacity")
        ? "unknown-capacity"
        : "ready";
    return (
      <FixturePanel>
        <ContextChartFixture thread={threadData(form).thread!} />
      </FixturePanel>
    );
  }
  if (fixture.startsWith("cup-waterfall-minimap-")) {
    const selected = fixture.endsWith("selected-range");
    return (
      <FixturePanel>
        <div
          className="waterfall"
          style={
            {
              "--wf-map-start": selected ? `${(7000 / 45000) * 100}%` : "0%",
              "--wf-map-width": selected ? `${(17000 / 45000) * 100}%` : "100%",
            } as CSSProperties
          }
        >
          <Minimap
            overview={turnData().overview!}
            busy={!selected}
            navigate={noop}
            slowestDuration={12000}
            range={selected ? [7000, 24000] : undefined}
          />
        </div>
      </FixturePanel>
    );
  }
  if (fixture.startsWith("cup-waterfall-row-"))
    return (
      <FixturePanel>
        <RowFixture unknown={fixture.endsWith("unknown")} />
      </FixturePanel>
    );
  if (fixture.startsWith("cup-waterfall-waterfall-")) {
    const form = fixture
      .slice("cup-waterfall-waterfall-".length)
      .replace(/-jumped$/, "");
    return (
      <FixturePanel>
        <WaterfallFixture
          form={form}
          pilot={form === "completed" || form === "running"}
        />
      </FixturePanel>
    );
  }
  if (
    fixture === "cup-waterfall-scroll" ||
    fixture === "cup-waterfall-missing-target"
  )
    return (
      <Panel>
        <WaterfallFixture form={fixture.slice("cup-waterfall-".length)} />
      </Panel>
    );
  if (fixture.startsWith("cup-request-details-"))
    return (
      <FixturePanel>
        <RequestDetailsPanel
          span={requestDetailsSpan()}
          threadId="fictional-task-0"
          turnId={baseTurn.id}
          close={noop}
        />
      </FixturePanel>
    );
  if (fixture.startsWith("cup-tool-dialog-dialog-"))
    return <ToolDialog threadId="fictional-task-0" toolId="t2" close={noop} />;
  if (fixture === "cup-tool-dialog-body-truncated")
    return (
      <FixturePanel>
        <ToolBody title="输出" body={body(longOutput)} onCopyError={noop} />
      </FixturePanel>
    );
  if (fixture === "cup-turn-summary-header-states")
    return (
      <FixturePanel>
        <Stack>
          {["long", "scheduled", "failed", "running", "interrupted"].map(
            (kind, i) => (
              <TurnHeader
                key={kind}
                summary={turnSummary({ ...variant(kind), sequence: i + 1 })}
                toggle={noop}
              />
            ),
          )}
        </Stack>
      </FixturePanel>
    );
  if (fixture.startsWith("cup-turn-summary-summary-"))
    return (
      <FixturePanel>
        <TurnRow
          threadId="fictional-task-0"
          summary={turnSummary()}
          open
          toggle={noop}
        />
      </FixturePanel>
    );
  if (fixture.startsWith("cup-turn-"))
    return (
      <Panel>
        <WaterfallFixture form={fixture.slice("cup-turn-".length)} header />
      </Panel>
    );
  return null;
}
