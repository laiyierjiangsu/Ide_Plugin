# KTranslate

一款由大模型驱动的浏览器翻译扩展，以**侧边栏**形态工作。自带 API Key（BYOK），通过任意 OpenAI 兼容端点完成翻译；所有配置仅保存在本地。

> 第一版仅支持 **中文 ⇄ 英文** 互译，检测到其他语言时自动忽略。

## 功能

- **快捷键开关侧边栏**：默认 `Alt+T` 打开/关闭翻译面板。
- **选中即翻译**：在网页选中中/英文本，自动判断方向并翻译。
- **聊天框翻译**：在面板输入文本翻译，支持 ⇄ 方向切换（默认自动判断）。
- **发音朗读**：原文与译文均可朗读（基于浏览器内置 Web Speech API）。
- **生词本**：一键保存生词到本地，支持英文朗读，并可手动同步到指定 Markdown 文件。

## 技术栈

- [WXT](https://wxt.dev/) + TypeScript
- Preact（侧边栏与设置界面）
- Manifest V3，仅面向 Chrome / Edge（使用 `sidePanel` API）

## 开发

```bash
# 安装依赖
npm install

# 开发模式（自动加载到 Chrome，支持热更新）
npm run dev

# 类型检查
npm run compile

# 生产构建
npm run build

# 打包为 zip
npm run zip
```

## 安装（从 Release 下载，推荐给其他机器）

1. 打开仓库的 [Releases](https://github.com/laiyierjiangsu/KTranslate/releases) 页面，下载最新版的 `ktranslate-x.y.z-chrome.zip`。
2. 解压该 zip，得到一个文件夹。
3. 打开 `chrome://extensions`，开启右上角「开发者模式」。
4. 点击「加载已解压的扩展程序」，选择解压出来的文件夹。
5. 打开侧边栏（`Alt+T`，macOS 为 `Command+Shift+Y`），在设置里填入 API Key 即可使用。

> 注意：Chrome 不能直接安装 `.zip`，需要先解压再「加载已解压的扩展程序」。

## 在浏览器中加载（未打包，开发用）

1. 执行 `npm run build`，产物位于 `dist/ktranslate-x.y.z/`。
2. 打开 `chrome://extensions`，开启右上角「开发者模式」。
3. 点击「加载已解压的扩展程序」，选择 `dist/ktranslate-x.y.z/` 目录。
4. 按 `Alt+T` 打开侧边栏，或点击工具栏图标。

## 配置模型

点击侧边栏右上角的设置按钮（或扩展的「选项」），填写：

- **Base URL**：OpenAI 兼容端点，如 `https://api.openai.com/v1`、`https://api.deepseek.com/v1`、本地 `http://localhost:11434/v1`。
- **API Key**：仅本地存储，仅用于向上面的 Base URL 发起请求；本地端点可留空。
- **Model**：如 `gpt-4o-mini`、`deepseek-chat` 等。

可点击「连通性自检」验证端点与模型是否可用。

## 隐私

API Key 与全部配置仅保存在本地。若你启用了生词本 Markdown 同步，扩展只会在你手动点击“同步到 Markdown”时写入你选中的本地文件，不会上传到除你所配置端点以外的任何服务。
