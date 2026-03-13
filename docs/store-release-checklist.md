# 上架检查清单

## 代码与产物

- 执行 `npm run check`
- 执行 `npm run prepare:store`
- 确认存在 `dist/packages/print-service-extension-chrome-store.zip`
- 确认 `dist/extension/manifest.json` 包含 `icons`

## Native Host

- 使用正式扩展 ID 执行：

  ```bash
  node scripts/register-native-host.mjs --extension-id=<正式扩展ID>
  ```

- 在目标机器确认 Options 页能连接宿主
- 至少在一台真实打印机环境下完成一次打印

## 商店素材

- 扩展图标
  - `assets/extension/icons/icon-16.png`
  - `assets/extension/icons/icon-48.png`
  - `assets/extension/icons/icon-128.png`
- 商店图
  - `assets/store/small-promo-440x280.png`
  - `assets/store/marquee-1400x560.png`
- 截图
  - `assets/store/screenshots/popup-1280x800.png`
  - `assets/store/screenshots/options-1280x800.png`
  - `assets/store/screenshots/diagnostics-1280x800.png`

建议：

- 当前仓库已提供可用占位素材
- 正式提交前，最好替换成真实界面截图和正式品牌图

## 文案与合规

- 检查 [privacy-policy.md](/Users/admin/Code/print_service/docs/privacy-policy.md) 是否替换为正式公司信息
- 检查 [chrome-web-store.md](/Users/admin/Code/print_service/docs/chrome-web-store.md) 的标题、简介、详细描述是否满足你的品牌要求
- 明确写出“扩展本身不上传文档到远程服务器”
- 明确写出“需要单独安装 Native Messaging Host”

## 审核风险点

- `nativeMessaging` 权限必须有清晰用途说明
- 若审核人员未安装宿主，扩展应能打开 Options 页并看到安装说明，而不是白屏
- 商店描述不能误导用户认为扩展单独即可完成系统打印

## 提交前最终检查

- 卸载并重新加载扩展一次
- 完全退出并重启 Chrome 一次
- 运行一次 Options 页“运行诊断”
- 检查 `~/Library/Logs/print-service-native-host.log` 没有新的崩溃信息
