import {
  SDK_MESSAGE_SOURCE,
  type AgentResultHandler,
  type AgentResultMessage,
  type MenuChangePayload,
  type XiaolanMessage,
  type XiaolanMessageType,
  type XiaolanSdk,
  type XiaolanSdkOptions,
} from './types';
import { SDK_VERSION } from './version';

/** 消息固定以 '*' 发送，不对父页面做 origin 校验 */
const POST_TARGET_ORIGIN = '*';

class XiaolanSdkImpl implements XiaolanSdk {
  private readonly integrator: string;
  private readonly targetWindow?: Window;
  private destroyed = false;
  private readonly agentResultHandlers = new Set<AgentResultHandler>();

  /** 父级消息监听函数（稳定引用，便于销毁时移除） */
  private readonly handleWindowMessage = (event: MessageEvent): void => {
    const target = this.targetWindow ?? window.parent;
    // 只接受来自目标窗口（父级）的消息
    if (event.source !== target) return;
    const data = event.data as Partial<AgentResultMessage> | null;
    // 通过 source 识别消息来源，只接受本协议的消息
    if (!data || data.source !== SDK_MESSAGE_SOURCE || data.type !== 'agent-result') return;
    for (const handler of this.agentResultHandlers) {
      try {
        handler(data.payload);
      } catch (err) {
        console.error('[ckc-xiaolan-sdk] agent 执行结果回调出错', err);
      }
    }
  };

  constructor(options: XiaolanSdkOptions) {
    if (typeof window === 'undefined') {
      throw new Error('ckc-xiaolan-sdk 只能在浏览器环境中使用');
    }
    if (!options || typeof options.integrator !== 'string' || options.integrator.trim() === '') {
      throw new TypeError('createXiaolanSdk 需要提供 integrator（string）作为接入方标识');
    }
    this.integrator = options.integrator;
    this.targetWindow = options.targetWindow;
    // 先注册父级消息监听，再发送 ready 握手：
    // 保证父级收到 ready 后立刻下发的消息不会漏掉
    window.addEventListener('message', this.handleWindowMessage);
    // 握手：创建完成即向外部发送 ready 消息
    this.post('ready', null);
  }

  notifyMenuChange<T extends MenuChangePayload = MenuChangePayload>(
    payload: T,
  ): void {
    if (!payload || typeof payload.key !== 'string') {
      throw new TypeError('notifyMenuChange 需要携带 key（string）');
    }
    this.post('menu-change', payload);
  }

  onAgentResult<T = unknown>(handler: AgentResultHandler<T>): () => void {
    if (this.destroyed) {
      console.warn('[ckc-xiaolan-sdk] 实例已销毁，onAgentResult 注册无效');
      return () => {};
    }
    const wrapped = handler as AgentResultHandler;
    this.agentResultHandlers.add(wrapped);
    return () => {
      this.agentResultHandlers.delete(wrapped);
    };
  }

  destroy(): void {
    this.destroyed = true;
    window.removeEventListener('message', this.handleWindowMessage);
    this.agentResultHandlers.clear();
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
      integrator: this.integrator,
      version: SDK_VERSION,
      type,
      payload,
      timestamp: Date.now(),
    };
    target.postMessage(message, POST_TARGET_ORIGIN);
  }
}

/**
 * 创建 SDK 实例（在 iframe 内调用）。
 * 创建时会自动向父页面发送 type 为 'ready' 的握手消息。
 *
 * @example
 * const sdk = createXiaolanSdk({ integrator: 'demo-app' });
 * sdk.notifyMenuChange({ key: 'user-mgmt', label: '用户管理' });
 * sdk.onAgentResult((result) => console.log('agent 执行结果：', result));
 */
export function createXiaolanSdk(options: XiaolanSdkOptions): XiaolanSdk {
  return new XiaolanSdkImpl(options);
}
