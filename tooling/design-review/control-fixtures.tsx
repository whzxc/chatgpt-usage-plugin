import { useState } from "react";
import {
  Panel,
  Section,
  Header,
  Button,
  MetricGrid,
  Tooltip,
} from "../../ui/components/ui/controls";
import { SingleChoice } from "../../ui/components/ui/SingleChoice";
import { RefreshIcon, CloseIcon } from "../../ui/components/ui/Icons";
import { Status } from "../../ui/shared/status";
import { Figures } from "../../ui/overview/usage-summary";
import { buttonActions } from "../../design/fixtures/button";
import { headerExamples } from "../../design/fixtures/header";
import { layoutExample } from "../../design/fixtures/layout";
import { selectionExamples } from "../../design/fixtures/single-choice";
import { statusExamples, statusProgress } from "../../design/fixtures/status";
import { tooltipExample } from "../../design/fixtures/tooltip";
import { variant } from "../../design/fixtures/usage";
import { compact, money } from "../../ui/shared/format";
import { reviewClock, summaryData, turnData } from "./data";
import { FixturePanel, Stack } from "./fixture-layout";

const noop = () => {};

function SelectionFixture() {
  const [values, setValues] = useState(
    selectionExamples.map((item) => item.value),
  );
  return (
    <Stack>
      {selectionExamples.map((item, index) => (
        <SingleChoice
          key={item.label}
          label={item.label}
          value={values[index]}
          options={item.items.map((value) => [value, value])}
          disabled={item.disabled}
          onChange={(value) =>
            setValues((old) => old.map((v, i) => (i === index ? value : v)))
          }
        />
      ))}
    </Stack>
  );
}

export function renderControlFixture(fixture: string) {
  if (fixture === "cup-button-actions")
    return (
      <Panel>
        <div
          data-design-button-actions
          style={{
            display: "flex",
            alignItems: "center",
            alignSelf: "flex-start",
            gap: 16,
            padding: 4,
          }}
        >
          {buttonActions.map(({ label, busy, disabled, icon }) => (
            <Button key={label} label={label} busy={busy} disabled={disabled}>
              {icon === "refresh-cw" ? (
                <RefreshIcon />
              ) : icon === "x" ? (
                <CloseIcon />
              ) : undefined}
            </Button>
          ))}
        </div>
      </Panel>
    );
  if (fixture === "cup-layout-panel-shell")
    return (
      <div data-design-specimen style={{ padding: 4, width: 728 }}>
        <Panel>
          <Section title={layoutExample.title} />
        </Panel>
      </div>
    );
  if (fixture.startsWith("cup-header-")) {
    const longTitle = fixture.endsWith("long-title");
    return (
      <FixturePanel region="specimen">
        <Header
          title={
            longTitle
              ? headerExamples.longTitle.title
              : headerExamples.refreshing.title
          }
          updated={reviewClock}
          busy={fixture.endsWith("refreshing")}
          back={longTitle ? noop : undefined}
          refresh={noop}
        />
      </FixturePanel>
    );
  }
  if (fixture === "cup-metric-figure-grid-overview")
    return (
      <FixturePanel region="specimen">
        <Figures summary={summaryData()} />
      </FixturePanel>
    );
  if (fixture === "cup-metric-figure-grid-unknown") {
    const turn = turnData(variant("unknown"));
    return (
      <FixturePanel region="specimen">
        <MetricGrid
          small
          items={[
            { label: "用时", value: "45s" },
            { label: "估算费用", value: money(turn.metrics.cost) },
            { label: "Tokens", value: compact(turn.metrics.tokens) },
            { label: "模型调用", value: String(turn.requestTotal) },
            { label: "工具调用", value: String(turn.calls.tools) },
            { label: "失败", value: String(turn.calls.failed) },
          ]}
        />
      </FixturePanel>
    );
  }
  if (fixture === "cup-single-choice-selection")
    return (
      <FixturePanel region="specimen" width="max-content">
        <SelectionFixture />
      </FixturePanel>
    );
  if (fixture === "cup-status-feedback")
    return (
      <FixturePanel region="specimen">
        <Stack>
          {statusExamples.map((kind) => (
            <Status
              key={kind}
              kind={kind}
              processed={statusProgress.processed}
              total={statusProgress.total}
              retry={kind === "error" || kind === "stale" ? noop : undefined}
            />
          ))}
        </Stack>
      </FixturePanel>
    );
  if (fixture === "cup-tooltip-bucket")
    return (
      <FixturePanel region="specimen" width={248}>
        <Tooltip {...tooltipExample} />
      </FixturePanel>
    );
  return null;
}
