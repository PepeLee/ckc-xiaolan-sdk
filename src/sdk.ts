import {
  SDK_MESSAGE_SOURCE,
  type MenuChangePayload,
  type XiaolanMessage,
  type XiaolanMessageType,
  type XiaolanSdk,
  type XiaolanSdkOptions,
} from './types';

const DEFAULT_CHANNEL = 'xiaolan';
const DEFAULT_TARGET_ORIGIN = '*';

class XiaolanSdkImpl implements XiaolanSdk {
  readonly channel: string;
  readonly targetOrigin: string;

  private readonly targetWindow?: Window;
  private destroyed = false;

  constructor(options: XiaolanSdkOptions = {}) {
    if (typeof window === 'undefined') {
      throw new Error('ckc-xiaolan-sdk 只能在浏览器环境中使用');
    }
    this.channel = options.channel ?? DEFAULT_CHANNEL;
    this.targetOrigin = options.targetOrigin ?? DEFAULT_TARGET_ORIGIN;
    this.targetWindow = options.targetWindow;
  }

  notifyMenuChange<T extends MenuChangePayload = MenuChangePayload>(
    payload: T,
  ): void {
    if (!payload || typeof payload.menuId !== 'string') {
      throw new TypeError('notifyMenuChange 需要携带 menuId（string）');
    }
    this.post('menu-change', payload);
  }

  destroy(): void {
    this.destroyed = true;
  }

  /** 构造统一信封并发送给外部 */
  private post(type: XiaolanMessageType, payload: unknown): void {
    if (this.destroyed) {
      console.warn('[ckc-xiaolan-sdk] 实例已销毁，消息未发送');
      return;
    }

    const target = this.targetWindow ?? window.parent;
    if (!this.targetWindow && target === window) {
      console.warn('[ckc-xiaolan-sdk] 当前不在 iframe 中，没有可发送的父窗口');
      return;
    }

    const message: XiaolanMessage = {
      source: SDK_MESSAGE_SOURCE,
      channel: this.channel,
      type,
      payload,
      timestamp: Date.now(),
    };
    target.postMessage(message, this.targetOrigin);
  }
}

/**
 * 创建 SDK 实例（在 iframe 内调用）。
 *
 * @example
 * const sdk = createXiaolanSdk({ targetOrigin: 'https://parent.example.com' });
 * sdk.notifyMenuChange({ menuId: 'user-mgmt', menuName: '用户管理' });
 */
export function createXiaolanSdk(options: XiaolanSdkOptions = {}): XiaolanSdk {
  return new XiaolanSdkImpl(options);
}
