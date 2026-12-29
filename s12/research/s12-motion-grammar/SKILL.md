---
name: s12-motion-grammar
description: Sequence recognition, reconfiguration, material and scene handoff with one shared clock.
---

# 共享时序

用于用户要求共享时序的原创工程。现有宿主先检查结构、内容、字体/颜色、状态、滚动与生命周期；若用户明确征用S12作为参考，遵守当前项目manifest-first完整curated读取规则，不能用本短入口代替完整读取。仅调用原创功能的普通任务按本资源闭包实施。

读 [references/workflow.md](references/workflow.md) 获取可执行调用、参数、复杂示例与验收。默认 preset:black, kind:title, planned cues2s/5s。核心参数：scene.duration/rate/transitionTo/adapters。底层从 [resources/invoke.mjs](resources/invoke.mjs) 进入，其余五个.mjs是同目录依赖；THREE由host注入（MIT），字体由host提供合法字体。无源MP4、Logo或商业字体文件。

官方reconfiguration与UI交接角色；旧15仍负责模块身份重排。这是INFERRED/RECONSTRUCTED实现，源外观PARTIAL；不要称作恢复私有源工程。验证唯一clock owner、媒体时间对齐、pause/resume/reverse、卸载。完整资源包可在06/该Skill文件夹独立复制；先记录copy/参数，再渲染和修正，分别报告执行、外观、跨项目。SSR在mount后调用；dispose只清理自有节点。PPT/WPS使用原创PNG/视频或可编辑静态状态，未经实际播放不得声称native等效。
