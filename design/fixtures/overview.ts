import { history, variant, summaryMetrics, taskData } from "./usage";
export const overviewFrames = {
  ready: "本机用量",
  indexing: "建立索引",
  unavailable: "读取失败",
  empty: "暂无用量",
  stale: "更新失败",
  unpriced: "部分模型未定价",
};
export function overviewScene(name: string) {
  const empty = name === "empty",
    unknown = name === "unpriced";
  const records = empty
    ? []
    : unknown
      ? history.map((h) => ({ ...h, turn: variant("unknown") }))
      : history;
  return {
    indexing: name === "indexing",
    unavailable: name === "unavailable",
    empty,
    unknown,
    metrics: summaryMetrics(records),
    tasks: taskData(records),
    processed: history.length / 3,
    total: history.length,
  };
}
export const usageSummaryExamples = [
  {
    name: "ready",
    title: "本机用量",
    props: { items: summaryMetrics(history) },
  },
  {
    name: "refreshing",
    title: "刷新中",
    props: { items: summaryMetrics(history), disabled: true },
  },
  {
    name: "indexing",
    title: "建立索引",
    props: {
      loading: true,
      processed: history.length / 3,
      total: history.length,
    },
  },
  { name: "unavailable", title: "读取失败", props: { error: true } },
];
