---
name: s12-procedural-cloth
description: Build a deterministic constrained flag with editable pin-edge forces and fixed-step seeking.
---

# 约束旗帜

用于用户要求约束旗帜的原创工程。现有宿主先检查结构、内容、字体/颜色、状态、滚动与生命周期；若用户明确征用S12作为参考，遵守当前项目manifest-first完整curated读取规则，不能用本短入口代替完整读取。仅调用原创功能的普通任务按本资源闭包实施。

读 [references/workflow.md](references/workflow.md) 获取可执行调用、参数、复杂示例与验收。默认 preset:flag, mode:physical。核心参数：wind/gravity/damping/tension/amplitude。底层从 [resources/invoke.mjs](resources/invoke.mjs) 进入，其余五个.mjs是同目录依赖；THREE由host注入（MIT），字体由host提供合法字体。无源MP4、Logo或商业字体文件。

源C4D柱子Connector与双力场；Web整条左边固定，无自碰撞。这是INFERRED/RECONSTRUCTED实现，源外观PARTIAL；不要称作恢复私有源工程。pins不漂移，有限坐标，反向seek重算一致；交叉/穿透必须报告。完整资源包可在06/该Skill文件夹独立复制；先记录copy/参数，再渲染和修正，分别报告执行、外观、跨项目。SSR在mount后调用；dispose只清理自有节点。PPT/WPS使用原创PNG/视频或可编辑静态状态，未经实际播放不得声称native等效。
