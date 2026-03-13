# 架构说明

## 总览

本项目分成两部分：

- Chrome 扩展：负责 UI、文件上传、偏好存储、与原生宿主通信
- Native Messaging Host：负责接收 PDF 分片、预处理 PDF、调用本地打印库

## 运行链路

1. 用户在 `popup` 选择 PDF 和打印参数
2. `popup` 把 `ArrayBuffer` 发给 `background service worker`
3. `background` 将文件按块编码为 base64，并通过 Native Messaging 发给宿主
4. 宿主重组 PDF，按规则进行页选择、倒序、补空白页
5. 宿主将处理后的临时 PDF 交给 `@printers/printers`
6. `background` 轮询任务状态并把最终结果返回给 popup
7. 扩展把默认打印机、默认模式、默认顺序、最近一次结果保存到 `chrome.storage.local`

## 模块划分

### `src/shared`

- `types.ts`
  - 固定公共类型，如 `PrintMode`、`PrintOrder`、`PrintSubmissionRequest`
- `protocol.ts`
  - Native Messaging 的 envelope、payload 和 response 类型
- `validation.ts`
  - 上传会话与打印请求校验
- `encoding.ts`
  - base64 与字节数组转换

### `src/native_host`

- `native_host_service.ts`
  - 宿主业务入口，处理 `session.start`、`file.chunk`、`print.submit` 等消息
- `session_store.ts`
  - 管理分片上传会话
- `pdf_pipeline.ts`
  - PDF 预处理逻辑
- `printer_gateway.ts`
  - 对 `@printers/printers` 的薄封装
- `native_stdio.ts`
  - 长度前缀的 Native Messaging 帧读写

### `src/extension`

- `background.ts`
  - 统一管理宿主连接、分片上传和任务轮询
- `popup/`
  - 用户主入口，负责选择文件、参数和提交打印
- `options/`
  - 宿主安装说明、连接检测和默认参数设置

## Native Messaging 协议

请求类型：

- `health.check`
- `printers.list`
- `session.start`
- `file.chunk`
- `session.finish`
- `print.submit`
- `job.status`
- `job.cleanup`

Envelope 结构：

```ts
interface NativeEnvelope<TPayload = unknown> {
  requestId: string;
  type: NativeRequestType;
  payload: TPayload;
}
```

成功响应：

```ts
{
  ok: true,
  requestId,
  type,
  payload
}
```

失败响应：

```ts
{
  ok: false,
  requestId,
  type,
  payload: {
    jobId,
    state,
    reason
  },
  error: {
    jobId,
    state,
    reason
  }
}
```

## PDF 处理语义

与 Python 版本对齐：

- `normal`
  - 保留全部页面
- `odd` / `even`
  - 若原 PDF 页数为奇数，先补 1 页空白页
  - 再按 1-based 页码奇偶筛选
- `desc`
  - 在筛选完成后逆序输出页面

## 任务状态

统一状态集合：

- `pending`
- `processing`
- `completed`
- `canceled`
- `aborted`
- `stopped`
- `timeout`
- `invalid-argument`
- `printer-not-found`
- `submission-failed`
- `internal-error`

说明：

- 当前宿主为 v1 实现，任务状态以宿主内部状态机为主
- 若底层打印库不暴露系统队列状态，`completed` 表示宿主侧提交流程已完成
