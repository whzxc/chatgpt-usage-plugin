import { copy } from "./usage";
import { waterfallProps } from "./waterfall";
export const turnFrames = {
  completed: "已完成",
  "request-detail": "模型请求详情",
};
export const turnTitle = copy.task;
export const turnScenes = {
  completed: waterfallProps("completed"),
  "request-detail": waterfallProps("request-detail"),
};
