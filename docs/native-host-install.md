# 原生宿主安装

## 前提条件

- Node.js `20+`
- 已执行 `npm install`
- 已执行 `npm run build`
- 已知 Chrome 扩展 ID

本项目使用的宿主名称：

```text
com.print_service.native_host
```

## 一键注册

```bash
node scripts/register-native-host.mjs --extension-id=<你的扩展ID>
```

该命令会：

- 读取 `dist/native-host/com.print_service.native_host.template.json`
- 写入真实的 `allowed_origins`
- 为当前平台选择 launcher
- 把宿主 manifest 安装到 Chrome 的 Native Messaging 目录
- 在 Windows 上写入当前用户注册表

## 各平台默认位置

### macOS

宿主 manifest 安装路径：

```text
~/Library/Application Support/Google/Chrome/NativeMessagingHosts/com.print_service.native_host.json
```

### Linux

宿主 manifest 安装路径：

```text
~/.config/google-chrome/NativeMessagingHosts/com.print_service.native_host.json
```

### Windows

宿主 manifest 文件默认写入：

```text
%LOCALAPPDATA%\Google\Chrome\User Data\NativeMessagingHosts\com.print_service.native_host.json
```

同时写入注册表：

```text
HKCU\Software\Google\Chrome\NativeMessagingHosts\com.print_service.native_host
```

## 构建产物

构建完成后，`dist/native-host/` 目录应包含：

- `index.js`
- `index.d.ts`
- `launch-native-host`
- `launch-native-host.cmd`
- `com.print_service.native_host.template.json`

## 本地调试建议

1. 先在 Chrome 中加载 `dist/extension`
2. 打开扩展 Options 页面查看扩展 ID
3. 执行注册脚本
4. 回到 Options 页面点“重新检测”

## 常见问题

### 未检测到本地宿主

排查顺序：

1. `dist/native-host/index.js` 是否存在
2. 是否执行过 `npm run build`
3. `register-native-host.mjs` 的 `--extension-id` 是否与当前扩展 ID 一致
4. 当前系统是否安装 `Node.js 20+`

### Windows 上注册表存在但仍无法连接

- 重新确认 manifest `path` 指向 `launch-native-host.cmd`
- 确认 `.cmd` 能在终端里执行 `node index.js`

### Linux 上 Chrome 路径不同

如果你使用的是 Chromium 或自定义安装路径，需要按实际环境调整宿主 manifest 安装目录。
