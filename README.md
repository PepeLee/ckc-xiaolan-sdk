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

// 创建实例
const sdk = createXiaolanSdk({
  // 父页面的 origin，生产环境请务必指定，如 'https://parent.example.com'
  targetOrigin: '*',
  // 可选：消息通道标识，默认 'xiaolan'
  channel: 'xiaolan',
});

// 菜单变动时，向外部父页面发送菜单变动消息
sdk.notifyMenuChange({
  menuId: 'user-mgmt',          // 必填：菜单项唯一标识
  menuName: '用户管理',          // 可选：菜单名称
  path: ['系统管理', '用户管理'], // 可选：菜单层级路径
});

// 不再使用时销毁实例
sdk.destroy();
```

UMD 方式：

```html
<script src="dist/xiaolan-sdk.umd.js"></script>
<script>
  const sdk = CkcXiaolanSdk.createXiaolanSdk({ targetOrigin: '*' });
  sdk.notifyMenuChange({ menuId: 'user-mgmt', menuName: '用户管理' });
</script>
```

### 在父页面监听菜单变动

```ts
window.addEventListener('message', (event) => {
  const data = event.data;
  // 通过 source 标识过滤出本 SDK 的消息
  if (data?.source !== 'ckc-xiaolan-sdk') return;

  if (data.type === 'menu-change') {
    console.log('菜单变动：', data.payload, '通道：', data.channel);
  }
});
```

## 消息协议

`notifyMenuChange` 发送的消息结构：

```json
{
  "source": "ckc-xiaolan-sdk",
  "channel": "xiaolan",
  "type": "menu-change",
  "payload": {
    "menuId": "user-mgmt",
    "menuName": "用户管理",
    "path": ["系统管理", "用户管理"]
  },
  "timestamp": 1767072000000
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `source` | `string` | 固定 `ckc-xiaolan-sdk`，用于识别消息来源 |
| `channel` | `string` | 实例化时配置的通道标识，用于区分多实例 |
| `type` | `string` | 消息类型，菜单变动为 `menu-change` |
| `payload` | `object` | 业务载荷，菜单变动时为 `MenuChangePayload` |
| `timestamp` | `number` | 发送时间戳（ms） |

## API

### `createXiaolanSdk(options?): XiaolanSdk`

创建 SDK 实例（需在 iframe 内调用）。

#### `XiaolanSdkOptions`

| 选项 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `targetOrigin` | `string` | `'*'` | `postMessage` 的 targetOrigin，建议指定父页面确切 origin |
| `channel` | `string` | `'xiaolan'` | 消息通道标识 |
| `targetWindow` | `Window` | `window.parent` | 接收消息的目标窗口 |

#### `XiaolanSdk` 实例

| 成员 | 说明 |
| --- | --- |
| `channel` | 当前通道标识（只读） |
| `targetOrigin` | 当前 targetOrigin（只读） |
| `notifyMenuChange(payload)` | 菜单变动时调用，向父页面发送 `menu-change` 消息（`payload.menuId` 必填） |
| `destroy()` | 销毁实例，之后不再发送消息 |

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

- `createXiaolanSdk(options)` 创建实例（`targetOrigin` / `channel` 配置）
- `notifyMenuChange(payload)` 菜单变动：内置菜单项、自定义扩展载荷、`menuId` 缺失时的参数校验
- `destroy()` 销毁实例 / 重新创建实例的生命周期
- 发送日志面板，实时查看每次调用
- 代码注释中附有 npm / ESM 引入的等价写法

**`examples/parent.html`** — 父页面，演示消息接收的标准写法：

- 通过 `data.source === 'ckc-xiaolan-sdk'` 过滤出 SDK 消息
- 按 `data.channel` 过滤多实例消息
- 按 `data.type` 分发处理（`menu-change`）
- 消息列表实时展示载荷、时间戳与统计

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
