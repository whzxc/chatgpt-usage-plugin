import { useState } from "react";
import Root from "../../ui/app/root";
import { QuotaBlock, QuotaBar } from "../../ui/overview/quota";
import { UsageSummary } from "../../ui/overview/usage-summary";
import { ModelLegend, UsageChart } from "../../ui/overview/usage-trend";
import {
  Search,
  TaskTable,
  TaskColumns,
  TaskRow,
} from "../../ui/overview/task-list";
import { searchExamples } from "../../design/fixtures/search";
import { statusProgress } from "../../design/fixtures/status";
import { summaryData, tasksData, quotaData } from "./data";
import { FixturePanel, Stack } from "./fixture-layout";

const noop = () => {};

function TaskListFixture({ form }: { form: string }) {
  const [query, setQuery] = useState(
      form === "search-empty" ? "未找到的观测站" : "",
    ),
    [sort, setSort] = useState<"recent" | "cost" | "tokens">("recent");
  const data = tasksData(query ? "search-empty" : "ready");
  return (
    <TaskTable
      data={data}
      query={query}
      sort={sort}
      setSort={setSort}
      setQuery={setQuery}
      setPage={noop}
      open={noop}
    />
  );
}

function SearchFixture() {
  const [values, setValues] = useState(
    searchExamples.map((item) => item.value),
  );
  return (
    <Stack>
      {values.map((v, i) => (
        <Search
          key={i}
          value={v}
          disabled={i === 2}
          onChange={(value) =>
            setValues((old) => old.map((v, j) => (i === j ? value : v)))
          }
        />
      ))}
    </Stack>
  );
}

export function renderOverviewFixture(fixture: string) {
  if (fixture.startsWith("cup-overview-")) return <Root />;
  if (fixture.startsWith("cup-usage-summary-")) {
    const loading = fixture.endsWith("indexing");
    const error = fixture.endsWith("unavailable");
    const base = summaryData();
    return (
      <FixturePanel>
        <UsageSummary
          summary={
            loading || error
              ? {
                  ...base,
                  index: {
                    ...base.index,
                    state: loading ? "indexing" : "unavailable",
                    processed: statusProgress.processed,
                    total: statusProgress.total,
                    reason: null,
                  },
                }
              : base
          }
          range="7d"
          onRange={noop}
          busy={fixture.endsWith("refreshing")}
          retry={noop}
        />
      </FixturePanel>
    );
  }
  if (fixture.startsWith("cup-quota-section-")) {
    const form = fixture.endsWith("credits-and-exhaustion")
      ? "credits-and-exhaustion"
      : fixture.endsWith("loading")
        ? "indexing"
        : "quota-unavailable";
    return (
      <FixturePanel>
        <QuotaBlock quota={quotaData(form)} retry={noop} />
      </FixturePanel>
    );
  }
  if (fixture === "cup-quota-bar-windows")
    return (
      <FixturePanel>
        <Stack>
          {quotaData("windows").windows.map((window) => (
            <QuotaBar window={window} key={window.id} />
          ))}
        </Stack>
      </FixturePanel>
    );
  if (fixture.startsWith("cup-usage-trend-chart-")) {
    const hourly = fixture.endsWith("hourly-cost");
    const single = fixture.endsWith("single-model");
    return (
      <FixturePanel>
        <UsageChart
          summary={summaryData("ready", hourly, single)}
          range={hourly ? "today" : "7d"}
        />
      </FixturePanel>
    );
  }
  if (fixture === "cup-usage-trend-legend-models")
    return (
      <FixturePanel>
        <ModelLegend summary={summaryData()} />
      </FixturePanel>
    );
  if (fixture.startsWith("cup-task-list-list-"))
    return (
      <FixturePanel>
        <TaskListFixture
          form={fixture.endsWith("search-empty") ? "search-empty" : "ready"}
        />
      </FixturePanel>
    );
  if (fixture === "cup-task-list-row-selection-long")
    return (
      <FixturePanel>
        <div>
          <TaskColumns />
          {tasksData("selection-long").tasks.map((task) => (
            <TaskRow key={task.threadId} task={task} open={noop} />
          ))}
        </div>
      </FixturePanel>
    );
  if (fixture === "cup-task-list-search-field")
    return (
      <FixturePanel width={188}>
        <SearchFixture />
      </FixturePanel>
    );
  return null;
}
