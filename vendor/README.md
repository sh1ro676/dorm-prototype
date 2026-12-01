# 第三方文件

这里存放外部运行文件和来源说明，不放项目自己的功能代码。

| 目录 | 内容 | 来源与许可 |
| --- | --- | --- |
| `three/` | Three.js 许可证；运行代码通过 npm 安装并打进 `dist/scene.js` | [LICENSE.txt](three/LICENSE.txt)，MIT |
| `v86/` | 浏览器里的 x86 模拟器、WASM 和 BIOS | [NOTICE.md](v86/NOTICE.md) |
| `os/` | 默认演示用的 KolibriOS 软盘镜像 | [NOTICE.md](os/NOTICE.md) |

版本锁定在根目录的 [package.json](../package.json) 和 [package-lock.json](../package-lock.json)。`node_modules/` 是本机安装的依赖，不提交。不要直接修改第三方运行文件；升级时核对来源、许可证和实际启动效果。

Windows 镜像不随仓库分发，也不要提交。配置方法见 [电脑系统说明](../docs/windows-desktop.md)。
