import { Frame } from "adg";
import { panel } from "../support/frame";
import { turnFrames, turnScenes, turnTitle } from "../fixtures/turn";
import { Panel, Stack } from "../components/layout";
import { Header } from "../components/header";
import { TurnHeader } from "../modules/turn-summary";
import { Waterfall } from "../modules/waterfall";

export default () => (
  <Frame
    {...panel("turn", turnFrames, "completed")}
    links={{
      '[aria-label="全部任务"]': "surfaces/overview#ready",
      '[data-adg-part="turn-header"]': "surfaces/task#ready",
      '[data-call="r2"]': "#request-detail",
      '[aria-label="关闭请求详情"]': "#completed",
      '[data-call="t2"]': "modules/tool-dialog#dialog-ready",
    }}
  >
    <Panel>
      <Header title={turnTitle} back />
      <Stack>
        <TurnHeader turn={turnScenes.completed.turn} open />
        {Object.entries(turnScenes).map(([name, props]) => (
          <div
            class="contents"
            data-adg-state={`turn=${name}`}
            hidden={name !== "completed"}
          >
            <Waterfall {...props} interactive />
          </div>
        ))}
        <div class="contents" data-adg-state="turn=expanded" hidden>
          <Waterfall all interactive />
        </div>
        <div class="contents" data-adg-state="turn=collapsed" hidden>
          <Waterfall collapsed interactive />
        </div>
      </Stack>
    </Panel>
  </Frame>
);
