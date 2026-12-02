import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { applyMcpHostTheme } from "../../ui/theme";
import { fixture } from "./bridge";
import fixtures from "./fixtures.json";
import { renderControlFixture } from "./control-fixtures";
import { renderOverviewFixture } from "./overview-fixtures";
import { renderTaskFixture } from "./task-fixtures";
import "../../ui/shared/layout.css";
import "../../ui/overview/overview.css";
import "../../ui/task/task.css";

applyMcpHostTheme({
  theme: matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
});

function Review() {
  useEffect(() => {
    document.documentElement.dataset.fixtureReady = fixture;
  }, []);
  if (!fixtures.includes(fixture))
    throw Error(`Unknown design fixture: ${fixture}`);

  const content =
    renderOverviewFixture(fixture) ??
    renderTaskFixture(fixture) ??
    renderControlFixture(fixture);
  if (content === null) throw Error(`No renderer for fixture: ${fixture}`);
  return content;
}

window.addEventListener("error", (event) => {
  document.documentElement.dataset.fixtureError = event.message;
});
createRoot(document.getElementById("root")!).render(<Review />);
