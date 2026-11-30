/** SDK 消息来源标识，父页面可用它过滤非本 SDK 的消息 */
export const SDK_MESSAGE_SOURCE = 'ckc-xiaolan-sdk' as const;

/** 消息类型，内置 'menu-change'，可扩展自定义类型 */
export type XiaolanMessageType = 'menu-change' | (string & {});

/** 统一消息信封结构（postMessage 的 data） */
export interface XiaolanMessage<T = unknown> {
  /** 固定为 SDK_MESSAGE_SOURCE，用于识别消息来源 */
  source: typeof SDK_MESSAGE_SOURCE;
  /** 消息通道标识，用于区分多个 SDK 实例 */
  channel: string;
  /** 消息类型 */
  type: XiaolanMessageType;
  /** 业务载荷 */
  payload: T;
  /** 消息发送时间戳（ms） */
  timestamp: number;
}

/** 菜单变动载荷 */
export interface MenuChangePayload {
  /** 菜单项唯一标识 */
  menuId: string;
  /** 菜单项名称 */
  menuName?: string;
  /** 菜单层级路径，如 ['系统管理', '用户管理'] */
  path?: string[];
  /** 自定义扩展字段 */
  [key: string]: unknown;
}

/** createXiaolanSdk 实例化配置 */
export interface XiaolanSdkOptions {
  /**
   * postMessage 的 targetOrigin，父页面的源。
   * 默认 '*'（不限制），生产环境强烈建议指定为父页面的确切 origin。
   */
  targetOrigin?: string;
  /** 消息通道标识，同一页面存在多个实例时用于区分，默认 'xiaolan' */
  channel?: string;
  /**
   * 接收消息的目标窗口。
   * 默认取 iframe 的父窗口（window.parent）。
   */
  targetWindow?: Window;
}

/** SDK 实例 */
export interface XiaolanSdk {
  /** 当前使用的通道标识 */
  readonly channel: string;
  /** 当前使用的 targetOrigin */
  readonly targetOrigin: string;
  /**
   * 菜单变动：iframe 内菜单发生变动时调用，
   * 向外部父页面发送一条 type 为 'menu-change' 的消息。
   */
  notifyMenuChange<T extends MenuChangePayload = MenuChangePayload>(
    payload: T,
  ): void;
  /** 销毁实例，销毁后不再发送消息 */
  destroy(): void;
}
