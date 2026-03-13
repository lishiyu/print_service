中文 | [English](./README.md)

# Print Service Bridge

Print Service Bridge 是一个面向桌面 PDF 打印场景的工具集，包含：

- Chrome 扩展
- 本地 Native Messaging Host
- 静态落地页

它用于在 Chrome 中选择本地 PDF 文件，并把打印任务发送到当前电脑已安装的打印机。

## 功能介绍

- 上传本地 PDF 文件
- 读取当前电脑已安装的打印机列表
- 支持 `normal / odd / even` 打印模式
- 支持 `asc / desc` 打印顺序
- 当 PDF 总页数为奇数且模式为 `odd` 或 `even` 时，自动补 1 页空白页
- 返回打印任务状态、失败原因和耗时
- 提供宿主连接检测、诊断输出和错误日志

## 目录结构

```text
src/
  extension/      Chrome 扩展源码
  landing/        静态落地页源码
  native_host/    Native Messaging 宿主程序
  shared/         共享类型、协议与校验
tests/
  extension/      扩展相关测试
  native_host/    宿主相关测试
  shared/         公共逻辑测试
assets/
  extension/      扩展清单与图标
  store/          商店素材与截图
scripts/
  *.mjs           构建、打包与注册脚本
docs/
  *.md            架构、上架、隐私和使用文档
```

## 安装与命令

安装依赖：

```bash
npm install
```

本地开发：

```bash
make run
make test
make lint
make fmt
```

常用命令：

```bash
npm run build
npm run build:landing
npm run host:dev
npm run host:manifest
npm run package:extension
npm run prepare:store
npm run typecheck
```

注册本地宿主：

```bash
node scripts/register-native-host.mjs --extension-id=<你的扩展ID>
```

构建完成后的产物：

- `dist/extension`
- `dist/native-host`
- `dist/landing`
- `dist/packages/print-service-extension-chrome-store.zip`
