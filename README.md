# ckc-xiaolan-sdk

iframe 与外部父页面 `postMessage` 通信的轻量 SDK。TypeScript + Vite 构建，产物同时支持 **UMD**（`<script>` 直接引入）和 **npm 包**（ESM / CJS）两种使用方式。

## 安装

```bash
npm install ckc-xiaolan-sdk
```

或通过 `<script>` 引入 UMD 产物（全局变量 `CkcXiaolanSdk`）：

```html
<script src="dist/xiaolan-sdk.umd.js"></script>
```

## 使用

### 在 iframe 内（子页面）

```ts
import { createXiaolanSdk } from 'ckc-xiaolan-sdk';

// 创建实例（integrator 为接入方标识，必填）
// 创建时会自动向父页面发送 type 为 'ready' 的握手消息
const sdk = createXiaolanSdk({
  integrator: 'my-app',
  // agent 执行结果回调，创建时即注册（早于 ready 握手，不会漏消息）
  onAgentResult: (result) => {
    console.log('agent 执行结果：', result);
  },
});

// 菜单变动时，向外部父页面发送菜单变动消息
sdk.notifyMenuChange({
  key: 'user-mgmt',             // 必填：菜单项唯一标识
  label: '用户管理',             // 可选：菜单名称
  path: ['系统管理', '用户管理'], // 可选：菜单层级路径（string 或 string[]）
});

// iframe 内 token 过期时，通知父级重新加载当前 iframe（payload 为空）
sdk.notifyTokenExpired();

// 不再使用时销毁实例
sdk.destroy();
```

UMD 方式：

```html
<script src="dist/xiaolan-sdk.umd.js"></script>
<script>
  const sdk = CkcXiaolanSdk.createXiaolanSdk({ integrator: 'my-app' });
  sdk.notifyMenuChange({ key: 'user-mgmt', label: '用户管理' });
</script>
```

### 在父页面监听消息（握手 / 菜单变动）

```ts
window.addEventListener('message', (event) => {
  const data = event.data;
  // 通过 source 标识过滤出本 SDK 的消息
  if (data?.source !== 'ckc-xiaolan-sdk') return;

  if (data.type === 'ready') {
    console.log('iframe 已就绪，接入方：', data.integrator);
  } else if (data.type === 'menu-change') {
    console.log('菜单变动：', data.payload);
  }
});
```

## 消息协议

所有外发消息使用统一信封结构，例如 `notifyMenuChange` 发出的消息：

```json
{
  "source": "ckc-xiaolan-sdk",
  "integrator": "my-app",
  "version": "0.1.0",
  "type": "menu-change",
  "payload": {
    "key": "user-mgmt",
    "label": "用户管理",
    "path": ["系统管理", "用户管理"]
  },
  "timestamp": 1767072000000
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `source` | `string` | 固定 `ckc-xiaolan-sdk`，用于识别消息来源 |
| `integrator` | `string` | 接入方标识，用于父级区分是哪一个接入方发的消息 |
| `version` | `string` | SDK 版本号（取自 `package.json`），便于调试排查 |
| `type` | `string` | 消息类型，菜单变动为 `menu-change` |
| `payload` | `object` | 业务载荷，菜单变动时为 `MenuChangePayload` |
| `timestamp` | `number` | 发送时间戳（ms） |

### 消息类型

| `type` | 发送时机 | `payload` |
| --- | --- | --- |
| `ready` | `createXiaolanSdk` 创建实例时自动发送（握手） | `null` |
| `menu-change` | 调用 `notifyMenuChange` 时 | `MenuChangePayload` |
| `token-expired` | 调用 `notifyTokenExpired` 时（iframe 内 token 过期），父级收到后重新加载 iframe | `null` |

### 父级下发消息（agent 执行结果）

父级向 iframe 发送 agent 执行结果时，使用如下格式：

```json
{
  "source": "ckc-xiaolan-sdk",
  "type": "agent-result",
  "payload": {
    "taskId": "task-001",
    "success": true,
    "result": {}
  }
}
```

| 字段 | 说明 |
| --- | --- |
| `source` | 固定为 `ckc-xiaolan-sdk`，用于识别消息来源 |
| `type` | 固定为 `agent-result` |
| `payload` | agent 执行结果载荷，具体结构由接入方与平台约定 |

注意：**父级必须在收到 `ready` 握手消息后再发送**。SDK 在发送 `ready` 前就已注册监听，握手后立即下发也不会漏消息。

## API

### `createXiaolanSdk(options: XiaolanSdkOptions): XiaolanSdk`

创建 SDK 实例（需在 iframe 内调用）。创建时会自动向父页面发送 type 为 `ready` 的握手消息。

#### `XiaolanSdkOptions`

| 选项 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `integrator` | `string` | **必填** | 接入方标识，每条外发消息都会携带，用于父级区分来源 |
| `onAgentResult` | `(payload) => void` | — | agent 执行结果回调，创建实例时即注册（早于 `ready` 握手） |
| `targetWindow` | `Window` | `window.parent` | 接收消息的目标窗口 |

> 消息统一以 `targetOrigin: '*'` 发送，不对父页面做 origin 校验。

#### `XiaolanSdk` 实例

| 成员 | 说明 |
| --- | --- |
| `notifyMenuChange(payload)` | 菜单变动时调用，向父页面发送 `menu-change` 消息（`payload.key` 必填） |
| `notifyTokenExpired()` | token 过期时调用，向父页面发送 `token-expired` 消息（payload 为空），父级收到后重新加载 iframe |
| `destroy()` | 销毁实例，之后不再发送消息，也不再接收父级消息 |

### `SDK_VERSION`

导出的版本号常量（取自 `package.json` 的 `version`，构建时自动注入），开发调试时可用来确认加载的产物版本：

```ts
import { SDK_VERSION } from 'ckc-xiaolan-sdk';
console.log(SDK_VERSION); // '0.1.0'
```

每条外发消息的信封中也会携带 `version` 字段，父页面可直接从消息中看到发送方的 SDK 版本。

## 示例

`examples/` 目录提供了一对父子页面的完整示例，覆盖 SDK 的全部用法。

### 运行

```bash
npm install
npm run build     # 先构建，生成 examples 依赖的 dist/xiaolan-sdk.umd.js
npm run example   # 启动静态服务并自动打开 examples/parent.html
```

也可以用任意静态服务器（或直接用浏览器）打开 `examples/parent.html`。

### 示例内容

**`examples/child.html`** — iframe 子页面，演示 SDK 的完整用法：

- `createXiaolanSdk({ integrator })` 创建实例（接入方标识，必填），自动发送 `ready` 握手消息
- 页面顶部展示 `SDK_VERSION` 版本号，便于调试时确认产物版本
- `notifyMenuChange(payload)` 菜单变动：内置菜单项、自定义扩展载荷、`key` 缺失时的参数校验
- `destroy()` 销毁实例 / 重新创建实例的生命周期
- 发送日志面板，实时查看每次调用
- 代码注释中附有 npm / ESM 引入的等价写法

**`examples/parent.html`** — 父页面，演示消息接收的标准写法：

- 通过 `data.source === 'ckc-xiaolan-sdk'` 过滤出 SDK 消息
- 通过 `data.integrator` 区分是哪一个接入方发的消息
- 按 `data.type` 分发处理（`ready` 握手 / `menu-change` 菜单变动）
- 消息列表实时展示载荷、接入方、SDK 版本号、时间戳与统计

## 开发

```bash
npm install
npm run build       # 构建 dist/（ESM + UMD + .d.ts）
npm run typecheck   # 类型检查
```

产物：

| 文件 | 说明 |
| --- | --- |
| `dist/xiaolan-sdk.umd.js` | UMD 产物，`<script>` 引入，全局变量 `CkcXiaolanSdk` |
| `dist/xiaolan-sdk.esm.js` | ESM 产物，供打包器 / `import` 使用 |
| `dist/index.d.ts` | TypeScript 类型声明 |
