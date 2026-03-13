# Chrome 商店上架说明

## 发布模型

发布时需要区分两部分：

- Chrome Web Store：只上传 `dist/extension`
- Native Host：通过你自己的官网、GitHub Release、企业分发或安装包单独发布

## 打包步骤

1. 执行：

   ```bash
   npm install
   npm run prepare:store
   ```

2. 检查扩展产物：

   - `dist/extension/manifest.json`
   - `dist/extension/icons/icon-16.png`
   - `dist/extension/icons/icon-48.png`
   - `dist/extension/icons/icon-128.png`
   - `dist/extension/background.js`
   - `dist/extension/popup/index.html`
   - `dist/extension/options/index.html`
   - `dist/packages/print-service-extension-chrome-store.zip`

3. 直接上传 `dist/packages/print-service-extension-chrome-store.zip`

## 已生成的商店素材

仓库已自动生成一组可用的基础素材：

- `assets/extension/icons/icon-16.png`
- `assets/extension/icons/icon-48.png`
- `assets/extension/icons/icon-128.png`
- `assets/store/small-promo-440x280.png`
- `assets/store/marquee-1400x560.png`
- `assets/store/screenshots/popup-1280x800.png`
- `assets/store/screenshots/options-1280x800.png`
- `assets/store/screenshots/diagnostics-1280x800.png`

说明：

- 图标可以直接用于开发版和首版上架
- `assets/store/screenshots/*.png` 是当前仓库自动生成的展示图，可用于先完成素材位，但更建议在正式提交前替换为真实产品截图

## 权限说明

当前 manifest 仅申请：

- `nativeMessaging`
- `storage`

权限解释建议：

- `nativeMessaging`
  - 用于将浏览器扩展连接到本机安装的打印宿主程序
- `storage`
  - 用于保存默认打印机、默认模式、默认顺序和最近一次打印结果

## 商店文案草稿

### 标题

```text
Print Service Bridge
```

### 简介

```text
在 Chrome 中上传 PDF，并通过本机宿主程序把任务发送到桌面打印机，支持奇偶页、倒序和自动补空白页。
```

### 详细描述

```text
Print Service Bridge 用于把浏览器中的 PDF 打印需求安全地桥接到本地打印机。

功能包括：
1. 上传本地 PDF
2. 选择桌面打印机
3. 单数页、双数页或全部页面打印
4. 正序或倒序输出
5. 在奇偶页打印时自动补空白页，方便手动双面打印

说明：
- 扩展本身不上传你的文档到远程服务器
- 打印能力由单独安装在本机的原生宿主程序提供
- 首次使用前需要在本机完成宿主安装
```

## 截图建议

- Popup 主界面：展示文件选择、打印机选择、模式、顺序
- Options 页面：展示安装步骤和连接状态
- 打印结果页：展示 `completed` 或错误提示
- 诊断页面：展示日志和宿主探测结果，帮助审核理解 `nativeMessaging` 的用途

## 发布注意事项

- 商店审核人员无法自动安装你的宿主程序，描述中必须清楚说明“需要本地安装宿主”
- 发布后你的扩展 ID 会固定，宿主安装脚本应使用正式扩展 ID 重新注册一次
- 如果你替换了图标或截图，重新执行 `npm run prepare:store`
