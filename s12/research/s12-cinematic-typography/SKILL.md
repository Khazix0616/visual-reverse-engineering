---
name: s12-cinematic-typography
description: Compose large editable type over original moving cloth with readable holds and separate layer ownership.
---

# 大字与材质

用于用户要求大字与材质的原创工程。现有宿主先检查结构、内容、字体/颜色、状态、滚动与生命周期；若用户明确征用S12作为参考，遵守当前项目manifest-first完整curated读取规则，不能用本短入口代替完整读取。仅调用原创功能的普通任务按本资源闭包实施。

读 [references/workflow.md](references/workflow.md) 获取可执行调用、参数、复杂示例与验收。默认 preset:blue, kind:hero。核心参数：heading/title/font/color/fabric.text。底层从 [resources/invoke.mjs](resources/invoke.mjs) 进入，其余五个.mjs是同目录依赖；THREE由host注入（MIT），字体由host提供合法字体。无源MP4、Logo或商业字体文件。

ONE前后景角色与双字体节奏；源相机和字体路径未知。这是INFERRED/RECONSTRUCTED实现，源外观PARTIAL；不要称作恢复私有源工程。换短/长文字，检查停留、材质与文字互不争夺注意，合法字体。完整资源包可在06/该Skill文件夹独立复制；先记录copy/参数，再渲染和修正，分别报告执行、外观、跨项目。SSR在mount后调用；dispose只清理自有节点。PPT/WPS使用原创PNG/视频或可编辑静态状态，未经实际播放不得声称native等效。
