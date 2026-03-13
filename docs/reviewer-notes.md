# Chrome Web Store 审核备注

以下内容可直接用于 Chrome Web Store 提交时的“给审核人员的说明”或补充备注。

```text
Print Service Bridge uses the nativeMessaging permission only to communicate with a locally installed Native Messaging Host on the same machine.

Why nativeMessaging is required:
- Chrome extensions cannot directly access desktop printers or the operating system print queue
- The local native host acts as a bridge between the extension UI and the local printing system
- The host is required for reading installed printers, preparing PDF page order, odd/even page handling, and submitting print jobs locally

How user data is handled:
- The user manually selects a PDF file in the extension
- The document is processed locally on the same machine
- The extension does not upload document contents to the developer's servers
- The extension stores only local print preferences and recent task results using chrome.storage.local

Important product limitation:
- The extension alone cannot print without the separately installed local native host
- The Options page clearly explains that a local host installation is required before first use

Diagnostics:
- The extension includes a diagnostics page that shows host connection state, printer discovery results, and local error logs
- This helps users troubleshoot local environment issues without sending data to remote services
```

## 中文版本

如审核沟通需要中文说明，可使用下面这版：

```text
Print Service Bridge 使用 nativeMessaging 权限，仅用于连接同一台电脑上单独安装的本地打印宿主程序。

需要 nativeMessaging 的原因：
1. Chrome 扩展本身不能直接访问系统打印机或桌面打印队列
2. 本地宿主程序负责在本机读取已安装打印机、处理 PDF 页面顺序与奇偶页规则，并将任务提交到本地打印系统
3. 没有本地宿主程序，扩展无法完成系统打印能力

数据处理方式：
1. 用户主动在扩展中选择 PDF 文件
2. 文档只在本机处理
3. 扩展不会将文档内容上传到开发者服务器
4. chrome.storage.local 仅保存默认打印机、默认打印方式、默认顺序和最近一次任务结果

重要说明：
1. 该扩展必须配合单独安装的本地宿主程序使用
2. Options 页面中已明确告知用户首次使用前需要完成本地宿主安装
3. 扩展内提供诊断页面，可查看宿主连接状态、打印机探测结果和本地错误日志，便于排查本地环境问题
```
