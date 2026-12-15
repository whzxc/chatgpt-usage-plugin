import { copy, history, summaryMetrics, primaryTurns } from "./usage";
export const taskFrames = {
  ready: "已完成",
  empty: "暂无用量",
  indexing: "建立索引",
  unavailable: "读取失败",
  stale: "更新失败",
};
export function taskScene(name: string) {
  return {
    title: name === "long-title" ? copy.longTitle : copy.task,
    empty: name === "empty",
    indexing: name === "indexing",
    unavailable: name === "unavailable",
    metrics: summaryMetrics(history.filter((h) => h.task === 0)).filter(
      (_, i) => [0, 1, 4, 5].includes(i),
    ),
    turns: [...primaryTurns].reverse(),
    processed: history.length / 3,
    total: history.length,
    emptyMessage: copy.noTask,
  };
}
