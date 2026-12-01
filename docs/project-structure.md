# 项目结构与迁移说明

这次是目录整理，不重写游戏逻辑，也没有升级依赖。页面入口仍是根目录 `index.html`，GitHub Pages 仍可从仓库根目录部署。

## 按功能找代码

| 想改什么 | 入口 |
| --- | --- |
| 房间结构、场景组合、镜头、灯光与渲染 | [scene/index.js](../src/scene/index.js) |
| 阳台、卫浴、洗漱台、洗衣机模型 | [balcony/index.js](../src/balcony/index.js) |
| 洗衣流程道具：桶里的脏衣服、洗衣液瓶、内桶衣物、晾衣杆与挂衣 | [balcony/laundry.js](../src/balcony/laundry.js) |
| 下凹蹲厕、可开盖洗衣机、镜柜与牙具、水桶 | [balcony/fixtures.js](../src/balcony/fixtures.js) |
| 阳台尺寸、门与固定设施的碰撞规则 | [balcony/layout.js](../src/balcony/layout.js) |
| 桌椅、台阶等家具 | [furniture/furniture.js](../src/furniture/furniture.js) |
| 上铺、床帘、床上用品 | [furniture/beds.js](../src/furniture/beds.js) |
| 柜门和抽屉 | [furniture/storage.js](../src/furniture/storage.js) |
| 台灯和开关模型 | [furniture/room-fixtures.js](../src/furniture/room-fixtures.js) |
| 电脑、作业本模型与屏幕贴图 | [desktop/desk-model.js](../src/desktop/desk-model.js) |
| 真实操作系统、镜像加载与保存 | [desktop/desk-os.js](../src/desktop/desk-os.js) |
| 按键、走动、碰撞、交互与动画状态 | [interaction/index.js](../src/interaction/index.js) |
| 公共模型工具与材质 | [shared/parts.js](../src/shared/parts.js)、[shared/materials.js](../src/shared/materials.js) |
| 动态加载的资源地址 | [shared/paths.js](../src/shared/paths.js) |
| 页面样式、系统配置 | [main.css](../assets/styles/main.css)、[os-config.json](../config/os-config.json) |

交互状态统一留在 `interaction/index.js`，避免为了分目录而同时改动键盘、碰撞和动画逻辑。以后需要拆分时可单独进行并补交互测试。书桌灯等仍与其他家具一起管理；电脑显示、操作系统链路则放到 `desktop/`。

## 老文件搬到了哪里

| 整理前 | 整理后 |
| --- | --- |
| `src/scene.js` | `src/scene/index.js` |
| `src/furniture.js` | `src/furniture/furniture.js`；其中电脑与作业本部分原样提取到 `src/desktop/desk-model.js` |
| `src/beds.js`、`src/storage.js`、`src/room-fixtures.js` | `src/furniture/` 下同名文件 |
| `src/desk-os.js` | `src/desktop/desk-os.js` |
| `src/parts.js`、`src/materials.js` | `src/shared/` 下同名文件 |
| 根目录 `interaction.js` | 源码在 `src/interaction/index.js`，运行文件在 `dist/interaction.js` |
| 根目录 `scene.js` | `dist/scene.js`（构建生成） |
| 根目录 `style.css` | `assets/styles/main.css` |
| 根目录 `os-config.json` | `config/os-config.json` |
| 根目录 `THREE-LICENSE.txt` | `vendor/three/LICENSE.txt` |
| `vendor/v86/`、`vendor/os/` | 原位置不动，避免不必要地搬动模拟器资源 |

## 哪些路径已经处理

1. 首页改为加载 `assets/styles/main.css`、`dist/scene.js`、`dist/interaction.js`。加载顺序和 `DormScene` 全局接口保留。
2. 模块之间的相对导入同步修改；电脑模型提取后由场景入口直接引用。
3. v86、内置镜像与配置地址集中到 `src/shared/paths.js`。这些地址相对首页，不是相对源码文件或打包结果。
4. 配置中的 `hda` / `state` 地址仍相对首页解析。例如 `windows98.img` 仍指向根目录下的文件，不会变成 `config/windows98.img`。
5. 不使用 `/vendor/...` 这种站点根路径，保留 GitHub Pages `/dorm-prototype/` 子目录的兼容性。文档链接同步修改。

## 后续修改的检查流程

```sh
npm ci
npm run build
npm test
npm start
```

`build` 打包两份入口并检查本地引用；`check` 可以单独运行。`test` 检查资源可访问性、根目录和子目录部署、WASM 类型、镜像分块请求等。测试使用单进程模式，避免在受限环境里创建额外子进程。最后仍需在浏览器里检查场景、按键、家具和电脑启动；自动检查不代表所有交互都已覆盖。

提交源码时同时提交 `dist/`，不要提交 `node_modules/`。普通体验无需安装依赖；完整文件夹里的首页可直接打开，真实系统功能需 HTTP 预览。
