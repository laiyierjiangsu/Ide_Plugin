# CopyWithLineNumber

一个 Visual Studio 扩展，用于复制当前文件的绝对路径，并附带：

- 当前光标所在行号
- 或选中文本对应的起止行号范围

## 示例

```text
D:\work\demo\main.cpp:42
D:\work\demo\main.cpp:42-56
```

## 适用场景

- 提交代码审查意见时快速引用文件位置
- 在 IM、文档、Issue 中粘贴可定位的代码位置
- 与支持 Markdown 文件路径跳转的工具配合使用

## 开发

- 解决方案：`CopyWithLineNumber.sln`
- 目标环境：Visual Studio 2019
- 目标框架：`.NET Framework 4.7.2`
