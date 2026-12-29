# VPI · Production v1.0.0

正式支持范围包括 S12 布面与粒子、S13 光场、PPT 资源适配、Video 作业、五份独立协议及跨仓恢复。每份协议在 [protocols](protocols/) 中提供 DOCX 和 TXT，登记表固定正文摘要与段落数量。

Use Git and Python 3.12+ in a new directory. The installer checks tagged commits, adapter locks, all three original archives and their members. Run from the parent directory.

    git clone --branch v1.0.0 --depth 1 https://github.com/Khazix0616/visual-reverse-engineering.git bootstrap
    python bootstrap/restore_workbenches.py VPI-workbench
    cd VPI-workbench
    python core/production.py verify all
    python core/production.py run P
    python core/production.py run U
    python core/production.py run M --ffprobe ffprobe
    python core/production.py run L

The E protocol governs verification. The asset archives retain the original versioned release URLs and CC BY 4.0 attribution. The workbench lock records exact commits. Physical playback, WPS, historic source parity and retired cloth routes remain outside the supported acceptance scope.

[Gallery](examples/README.md) · [Asset credits](NOTICE.md) · [Catalog](catalog.json) · [PPT](https://github.com/Khazix0616/ppt-production-workbench) · [Video](https://github.com/Khazix0616/video-production-workbench)

## Asset operations

Use Python 3.12 or newer from the root of a trusted checkout. Pin the exact commit before use. No external Python packages are needed. Keep the checkout and its catalog together. Each fetch verifies the ZIP and every member before installation. Rerunning verifies existing files. Set --cache and --target to choose separate directories. To restore previously downloaded release archives add --offline followed by the archive folder.

    git clone --branch v1.0.0 --depth 1 https://github.com/Khazix0616/visual-reverse-engineering.git core
    cd core
    python preview_cli.py doctor
    python preview_cli.py list
    python preview_cli.py route "S12黑金织物"
    python preview_cli.py fetch "采用S13黑底暖金静态光场"
    python preview_cli.py fetch fabric
    python preview_cli.py fetch light-motion
    python preview_cli.py reverse examples/s13-combined-gold.jpg
    python preview_cli.py verify all

Use exact IDs when possible. Color selection now rejects unsupported requests instead of silently selecting another color. A full ID can select a key, fill, medium or particle-only source. Reverse lookup matches original bytes, including aliases. When using an adapter, point it at this checkout and its assets directory. An offline directory must contain fabric.zip, light-stills.zip and/or light-motion.zip as named in the catalog.

    python preview_cli.py list
    python preview_cli.py route "S13暖金余烬"
    python preview_cli.py reverse assets/light-motion/gold-combined.mp4
    python preview_cli.py fetch all --offline ../packs

The catalog maps every example ID to a pack, files, code and dimensions. Assets are installed below assets/ by default. The base cloth PNGs are 3840×2160. The atmosphere variants and particle overlays are 2560×1440. Blue-white is a registered alias for blue-white-gold. The three atmosphere variants are separate from the base cloth. Only the atmosphere set supports the live overlay adapter. A particle composite does not deform the cloth. Shader deformation is unavailable.

## Use the fabric adapter

Serve the checkout on a local HTTP origin after fetching fabric. In a module script with a sized host element, import mountFabric from ./fabric/fabric.mjs and await mountFabric(host, {manifestURL:'./assets/fabric/variants.json', variant:'black-gold-particles', animated:true}). Call the returned object's dispose() on teardown. Honor reduced motion and user pause preferences.

## Render a new light field

Use Node 24, Playwright 1.63.0 and a locally installed compatible Edge browser. Install the matching Playwright package in a separate tool directory and set PLAYWRIGHT_ENTRY to the absolute path of its index.mjs. Set VISUAL_EDGE_EXE to the browser executable and FFMPEG to an FFmpeg executable with libx264 for video. Runtimes are separately licensed. Use new filenames in a writable target.

    node light.mjs list
    node light.mjs static gold my-gold.png
    node light.mjs dynamic red my-red.mp4
    node light.mjs combined gold my-gold.mp4

The optional final argument is a JSON file with numeric overrides. See the constraints in the sidecar files for default, minimum and maximum values. Static, key, fill, medium and particles produce stills. Dynamic and combined produce silent 4-second clips at 1920×1080 and 60 fps. The light model shades each pixel using interpolated low-frequency density samples (160×90 at 8 Hz). It is a screen-space reconstruction. Combined adds an independent additive particle layer. Video uses lossless sRGB PNG intermediates. FFmpeg with zscale converts sRGB to limited-range BT.709 before encoding H.264. The encoder uses 30-frame handles before and after the four-second cycle. The adjacent handles file is diagnostic only. Ship the 240-frame output. Set VPI_MASTER to an empty directory to retain all lossless frames, including the endpoint at index 240. Leave VPI_REUSE unset for a fresh render.

## Validation and rollback

The new motion archive is on [v0.2.0-preview.2](https://github.com/Khazix0616/visual-reverse-engineering/releases/tag/v0.2.0-preview.2). The other two packs retain their exact public prerelease versions. Use reverse for exact original file matches, including aliases. Recompressed images require manual selection.

For these updated 1080p60 clips, one two-cycle Edge 159 test reported 0–3 dropped frames per clip. Nine of eleven clips recorded drops. Browser, compositor and physical display cadence remain separate checks. The earlier release remains available at v0.1.0-preview.1.

本次修订使用无损中间帧、显式色彩转换与循环编码。原生播放仍可能在启动、回跳或负载变化时掉帧。需要无缝演出时请在目标设备实测。未提供完整协议、第三方素材、字体或私人项目。

Prior public preview results follow. Windows test environment with Edge 159. All eleven clips decoded to 240 frames. Headless playback recorded 1–6 dropped frames per clip. Test presentation hardware, color, looping, readability and performance on each target. Downloads and local rendering are separate capabilities. Never promote a visual match to a runtime guarantee.

For updates, use a fresh directory. Keep the previous commit, catalog, compatible runtime and verified pack cache until target checks pass. To roll back, return to that complete set. Stop on integrity errors or missing permissions.

Code and technical documentation use MIT. Original visuals and gallery derivatives use CC BY 4.0 with credit to Khazix0616. Preserve the [additional notices](NOTICE.md).
