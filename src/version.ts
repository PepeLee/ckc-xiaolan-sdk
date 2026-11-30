/** 构建时由 Vite define 注入，值取自 package.json 的 version */
declare const __XIAOLAN_SDK_VERSION__: string;

/** SDK 版本号（取自 package.json），便于开发调试时识别产物版本 */
export const SDK_VERSION: string = __XIAOLAN_SDK_VERSION__;
