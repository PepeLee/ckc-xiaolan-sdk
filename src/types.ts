/** SDK 消息来源标识，父页面可用它过滤非本 SDK 的消息 */
export const SDK_MESSAGE_SOURCE = 'ckc-xiaolan-sdk' as const;

/** 消息类型，内置 'ready'（握手）与 'menu-change'（菜单变动），可扩展自定义类型 */
export type XiaolanMessageType = 'ready' | 'menu-change' | (string & {});

/** 统一消息信封结构（postMessage 的 data） */
export interface XiaolanMessage<T = unknown> {
  /** 固定为 SDK_MESSAGE_SOURCE，用于识别消息来源 */
  source: typeof SDK_MESSAGE_SOURCE;
  /** 接入方标识，用于父级区分是哪一个接入方发的消息 */
  integrator: string;
  /** SDK 版本号（取自 package.json），便于调试排查 */
  version: string;
  /** 消息类型 */
  type: XiaolanMessageType;
  /** 业务载荷 */
  payload: T;
  /** 消息发送时间戳（ms） */
  timestamp: number;
}

/** 菜单变动载荷 */
export interface MenuChangePayload {
  /** 菜单项唯一标识（必填） */
  key: string;
  /** 菜单项名称（可选） */
  label?: string;
  /** 菜单层级路径，如 '系统管理/用户管理' 或 ['系统管理', '用户管理'] */
  path?: string | string[];
  /** 自定义扩展字段 */
  [key: string]: unknown;
}

/** agent 执行结果载荷，具体结构由接入方与平台约定 */
export interface AgentResultPayload {
  [key: string]: unknown;
}

/** 父级下发的 agent 执行结果消息结构 */
export interface AgentResultMessage<T = unknown> {
  /** 固定为 SDK_MESSAGE_SOURCE，用于识别消息来源 */
  source: typeof SDK_MESSAGE_SOURCE;
  /** 消息类型，固定为 'agent-result' */
  type: 'agent-result';
  /** 执行结果载荷 */
  payload: T;
}

/** agent 执行结果回调 */
export type AgentResultHandler<T = unknown> = (payload: T) => void;

/** createXiaolanSdk 实例化配置 */
export interface XiaolanSdkOptions {
  /** 接入方标识（必填），每条外发消息都会携带，用于父级区分来源 */
  integrator: string;
  /**
   * 接收消息的目标窗口。
   * 默认取 iframe 的父窗口（window.parent）。
   */
  targetWindow?: Window;
}

/** SDK 实例 */
export interface XiaolanSdk {
  /**
   * 菜单变动：iframe 内菜单发生变动时调用，
   * 向外部父页面发送一条 type 为 'menu-change' 的消息。
   */
  notifyMenuChange<T extends MenuChangePayload = MenuChangePayload>(
    payload: T,
  ): void;
  /**
   * 监听父级下发的 agent 执行结果。
   * 父级需在收到 ready 握手消息后再发送；建议创建实例后尽快注册。
   * @returns 取消监听的函数
   */
  onAgentResult<T = unknown>(handler: AgentResultHandler<T>): () => void;
  /** 销毁实例，销毁后不再发送消息，并移除已注册的监听 */
  destroy(): void;
}
