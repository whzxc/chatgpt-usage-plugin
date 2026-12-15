import { Frame } from "adg";
import { panel } from "../support/frame";
import { copy } from "../fixtures/usage";
import { overviewFrames, overviewScene } from "../fixtures/overview";
import { Panel } from "../components/layout";
import { Header } from "../components/header";
import { QuotaSection } from "../modules/quota";
import { Status } from "../components/status";
import { UsageSummary } from "../modules/usage-summary";
import { UsageChart } from "../modules/usage-trend";
import { TaskList } from "../modules/task-list";

export default () => (
  <Frame
    {...panel("overview", overviewFrames)}
    links={{ '[aria-label="刷新"]': "#stale", '[aria-label="重试"]': "#ready" }}
  >
    <Panel>
      <Header title="用量" />
      {Object.keys(overviewFrames)
        .filter((name) => name !== "stale")
        .map((name) => {
          const scene = overviewScene(name);
          return (
            <div
              class="contents"
              data-adg-state={`overview=${name}`}
              hidden={name !== "ready"}
            >
              <QuotaSection loading={scene.indexing} />
              {name === "ready" && (
                <>
                  <div class="contents" data-adg-state="refresh=fresh" />
                  <div class="contents" data-adg-state="refresh=stale" hidden>
                    <Status kind="stale" />
                  </div>
                </>
              )}
              <UsageSummary
                items={scene.metrics}
                loading={scene.indexing}
                error={scene.unavailable}
                processed={scene.processed}
                total={scene.total}
              />
              {scene.empty && <Status kind="empty" />}
              {scene.unknown && (
                <>
                  <Status
                    kind="warning"
                    message="部分模型未定价，用量字段缺失。"
                  />
                  <TaskList data={scene.tasks} />
                </>
              )}
            </div>
          );
        })}
      <div class="contents" data-adg-state="overview=ready">
        {copy.metrics.map((metric, i) => (
          <div class="contents" data-adg-state={`metric=${i}`} hidden={i !== 0}>
            <UsageChart metric={metric} interactive />
          </div>
        ))}
        <TaskList interactive />
      </div>
    </Panel>
  </Frame>
);
