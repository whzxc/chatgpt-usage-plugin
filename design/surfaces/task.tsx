import { Frame } from "adg";
import { panel } from "../support/frame";
import { taskFrames, taskScene } from "../fixtures/task";
import { Panel, Section, Stack } from "../components/layout";
import { Header } from "../components/header";
import { MetricGrid } from "../components/metric-figure";
import { Status } from "../components/status";
import { ContextSection } from "../modules/context";
import { TurnHeader } from "../modules/turn-summary";

export default () => (
  <Frame
    {...panel("task", taskFrames)}
    links={{
      '[aria-label="全部任务"]': "surfaces/overview#ready",
      '[aria-label="刷新"]': "#stale",
      '[aria-label="重试"]': "#ready",
      '[data-adg-part="turn-header"]:first-child': "surfaces/turn#completed",
    }}
  >
    <Panel>
      {Object.keys(taskFrames)
        .filter((name) => name !== "stale")
        .map((name) => {
          const scene = taskScene(name);
          return (
            <div
              class="contents"
              data-adg-state={`task=${name}`}
              hidden={name !== "ready"}
            >
              {scene.empty ? (
                <Status kind="empty" message={scene.emptyMessage} />
              ) : (
                <>
                  <Header title={scene.title} back />
                  {scene.indexing ? (
                    <Status
                      kind="indexing"
                      total={scene.total}
                      processed={scene.processed}
                    />
                  ) : scene.unavailable ? (
                    <Status kind="error" />
                  ) : (
                    <>
                      {name === "ready" && (
                        <>
                          <div
                            class="contents"
                            data-adg-state="refresh=fresh"
                          />
                          <div
                            class="contents"
                            data-adg-state="refresh=stale"
                            hidden
                          >
                            <Status kind="stale" />
                          </div>
                        </>
                      )}
                      <MetricGrid columns={2} items={scene.metrics} />
                      {[false, true].map((selected) => (
                        <div
                          class="contents"
                          hidden={selected}
                          data-adg-state={`context=${selected ? "selected" : "normal"}`}
                        >
                          <ContextSection selected={selected} interactive />
                        </div>
                      ))}
                      <Section title="轮次 · 最新在前">
                        <Stack>
                          {scene.turns.map((turn) => (
                            <TurnHeader turn={turn} />
                          ))}
                        </Stack>
                      </Section>
                    </>
                  )}
                </>
              )}
            </div>
          );
        })}
    </Panel>
  </Frame>
);
