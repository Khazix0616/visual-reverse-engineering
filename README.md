# Visual reverse engineering · production preview

[Browse the visual gallery / 浏览应用示例](examples/README.md) · [Asset credits](NOTICE.md) · [Pinned asset catalog](catalog.json)

This limited prerelease contains S12 procedural cloth and particle planes, S13 lighting, and the code for loading, sampling and rendering them. It does not include the full research library, production workbenches, protocols, third-party footage, typefaces, or historical projects. It makes no parity or affiliation claim.

本次预览提供独立生成的织物、粒子与光场。未覆盖全部作品、正式生产协议或跨平台验收。请使用高清包制作，图库只用于选样。

## Restore

Use Python 3.12 or newer from the root of a trusted checkout. Pin the exact commit before use. No external Python packages are needed. Keep the checkout and its catalog together. Each fetch verifies the ZIP and every member before installation. Rerunning verifies existing files. Set --cache and --target to choose separate directories. To restore previously downloaded release archives add --offline followed by the archive folder.

    python preview_cli.py doctor
    python preview_cli.py list
    python preview_cli.py route "S12黑金织物"
    python preview_cli.py fetch "采用S13黑底暖金静态光场"
    python preview_cli.py fetch fabric
    python preview_cli.py fetch light-motion
    python preview_cli.py verify all

The catalog maps every example ID to a pack, files, code and dimensions. Assets are installed below assets/ by default. The base cloth PNGs are 3840×2160. The atmosphere variants and particle overlays are 2560×1440. Blue-white is a registered alias for blue-white-gold. The three atmosphere variants are separate from the base cloth. Only the atmosphere set supports the live overlay adapter. A particle composite does not deform the cloth. Shader deformation is unavailable.

## Use the fabric adapter

Serve the checkout on a local HTTP origin after fetching fabric. In a module script with a sized host element, import mountFabric from ./fabric/fabric.mjs and await mountFabric(host, {manifestURL:'./assets/fabric/variants.json', variant:'black-gold-particles', animated:true}). Call the returned object's dispose() on teardown. Honor reduced motion and user pause preferences.

## Render a new light field

Use Node 24, Playwright 1.63.0 and a locally installed compatible Edge browser. Install the matching Playwright package in a separate tool directory and set PLAYWRIGHT_ENTRY to the absolute path of its index.mjs. Set VISUAL_EDGE_EXE to the browser executable and FFMPEG to an FFmpeg executable with libx264 for video. Runtimes are separately licensed. Use new filenames in a writable target.

    node light.mjs list
    node light.mjs static gold my-gold.png
    node light.mjs dynamic red my-red.mp4
    node light.mjs combined gold my-gold.mp4

The optional final argument is a JSON file with numeric overrides. See the constraints in the sidecar files for default, minimum and maximum values. Static, key, fill, medium and particles produce stills. Dynamic and combined produce silent 4-second clips at 1920×1080 and 60 fps. The light model shades each pixel using interpolated low-frequency density samples (160×90 at 8 Hz). It is a screen-space reconstruction. Combined adds an independent additive particle layer. Video uses JPEG intermediate frames and H.264 output.

## Validation and rollback

Windows test environment with Edge 159. All eleven clips decoded to 240 frames. Headless playback recorded 1–6 dropped frames per clip. Test presentation hardware, color, looping, readability and performance on each target. Downloads and local rendering are separate capabilities. Never promote a visual match to a runtime guarantee.

For updates, use a fresh directory. Keep the previous commit, catalog, compatible runtime and verified pack cache until target checks pass. To roll back, return to that complete set. Stop on integrity errors or missing permissions.

Code and technical documentation use MIT. Original visuals and gallery derivatives use CC BY 4.0 with credit to Khazix0616. Preserve the [additional notices](NOTICE.md).
