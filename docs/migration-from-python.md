# 从 Python 版本迁移

## 原项目来源

迁移来源：

```text
/Users/admin/Code/print
```

原项目核心模块：

- `printer_service/service.py`
- `printer_service/web.py`
- `printer_service/cli.py`
- `printer_service/gui.py`

## 能力映射

### 已保留

- 打印机列表读取
- PDF 提交打印
- `normal / odd / even`
- `asc / desc`
- 奇数总页数时补空白页
- 返回任务状态与失败原因

### 入口变化

Python 版本入口：

- Tk GUI
- CLI
- 本地 Web Server

TypeScript 版本入口：

- Chrome 扩展 Popup
- Chrome 扩展 Options
- Native Messaging Host

## 关键实现差异

### Python 版本

- 使用 `pycups`
- 使用 `pypdf`
- 通过 CUPS 选项 `page-set` 和 `outputorder` 提交任务

### TypeScript 版本

- 使用 `pdf-lib`
- 使用 `@printers/printers`
- 为保证跨平台语义统一，先在宿主中重写 PDF 页面，再调用打印库

## 为什么不继续保留纯 Web 版本

因为目标是上架 Chrome 商店，而浏览器扩展本身不能直接访问本地 CUPS 或系统打印机队列。要保留原项目能力，只能改为：

- Chrome 扩展负责 UI
- 原生宿主负责本地打印

## v1 已知差异

- Python 版本更贴近 CUPS 队列状态
- 当前 TypeScript v1 更偏宿主内部状态机
- Chrome 扩展发布与宿主发布是两套分发链路

## 后续可选增强

- 打包成独立桌面安装器，去掉 Node.js 前置要求
- 细化各平台打印状态映射
- 增加打印历史列表
- 增加多文件队列
