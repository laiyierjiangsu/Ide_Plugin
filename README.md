# Ide_Plugin

统一管理个人插件项目的 mono repo。

## 仓库目标

这个仓库用于集中管理不同平台、不同技术栈的插件，避免每个插件分散在独立仓库里带来的维护成本：

- 统一目录结构，按平台分组、按插件拆分。
- 每个插件保留自己的构建方式和发布方式，互不干扰。
- 根目录只承担导航和管理说明，不强行把所有插件塞进同一套构建系统。

## 当前结构

```text
Ide_Plugin/
|- chrome/
|  |- README.md
|  `- KTranslate/
|- visual-studio/
|  |- README.md
|  |- CopyWithLineNumber/
|  `- ForceEncodeType/
`- README.md
```

## 插件清单

| 平台 | 插件 | 路径 | 说明 |
| --- | --- | --- | --- |
| Chrome | KTranslate | `chrome/KTranslate` | 基于大模型的侧边栏翻译扩展 |
| Visual Studio | CopyWithLineNumber | `visual-studio/CopyWithLineNumber` | 复制文件绝对路径并附带当前行号或选中行范围 |
| Visual Studio | ForceEncodeType | `visual-studio/ForceEncodeType` | 保存文件后自动转成 UTF-8 with BOM |

## 管理约定

新增插件时建议遵循以下约定：

1. 一级目录按平台或宿主产品划分，例如 `chrome`、`visual-studio`。
2. 二级目录使用插件名，一个插件一个独立目录。
3. 每个插件目录至少包含：
   - 独立 `README.md`
   - 源码和项目配置
   - 如有需要，保留自己的锁文件、解决方案文件、构建脚本
4. 跨插件的通用说明写在根 `README.md`，插件私有说明留在各自目录。

## 开发方式

- Chrome 插件：进入对应目录后使用 `npm` / `wxt` 开发与构建。
- Visual Studio 插件：进入对应目录后使用 `.sln` 或 `.csproj` 在 Visual Studio 中打开。
- 各插件当前仍然独立发布，mono repo 主要解决统一归档、统一浏览和统一维护的问题。

## 后续可选优化

如果后面你希望进一步把 mono repo 做成“真正可批量管理”的形态，可以继续加这些内容：

- 根目录统一 `.gitignore`
- 根目录统一变更日志或 release 规范
- 自动扫描子项目的脚本
- CI：按目录变化只构建受影响的插件
