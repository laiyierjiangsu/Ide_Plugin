# ForceEncodeType

一个 Visual Studio 扩展，用于在文本文件保存后自动检测编码，并统一转换为 `UTF-8 with BOM`。

## 功能

- 监听文档保存事件
- 自动识别当前文件编码
- 非 `UTF-8 with BOM` 时自动转换

## 适用场景

- 老项目对编码格式有固定要求
- 团队里存在 GBK / UTF-8 / UTF-8 with BOM 混用问题
- 需要减少因编码不一致导致的 diff 噪音

## 开发

- 解决方案：`ForceUTF8WithBOM2022.sln`
- 目标环境：Visual Studio 2022
- 目标框架：`.NET Framework 4.7.2`
