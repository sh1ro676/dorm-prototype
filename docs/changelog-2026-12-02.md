# 修改说明（2026-12-02）

本次基于 `b0d957e` 对全屏真系统、阳台洗衣流程、书桌交互体验、场景渲染性能及项目文档进行了集中修复与完善。

## 一、全屏真系统（v86）修复

1. **修复全屏视图在开机 / DOS 文本模式下黑屏**
   - **原因**：[desk-os.js](../src/desktop/desk-os.js) 中用于 3D 贴图的 `paint()` 支持渲染 v86 的文本层 `textScreen`，但全屏绘制函数 `paintScreen()` 只绘制图形 `<canvas>`，未处理文本模式。
   - **修复**：抽象公共文本绘制函数 `paintTextTo()`，在图形画布仍处于默认小尺寸（`<= 320×200`）时优先将 `textScreen` 按屏宽自适应绘制到全屏画布；同时在 `dispose()` 中一并清理 `textScreen` 引用，避免重启后残留已移除的 DOM 引用。
2. **修复 v86 离屏缓冲区 CSS 选择器拼写错误**
   - **原因**：[desk-os.js](../src/desktop/desk-os.js) 给离屏容器设置的类名为 `desk-os-buffer`，而 [main.css](../assets/styles/main.css) 中写成了 `.desktop-os-buffer`，导致离屏隐藏样式未命中。
   - **修复**：将 CSS 选择器更正为 `.desk-os-buffer`。
3. **修复任意位置拖入系统镜像强行进入全屏电脑界面**
   - **原因**：[interaction/index.js](../src/interaction/index.js) 的 `acceptImage()` 保存镜像后无条件调用 `startDesktop()` 并进入全屏电脑模式，玩家站在门口或阳台时也会被强行切进电脑界面。
   - **修复**：仅当玩家正坐在左侧电脑桌前（或已打开电脑界面）时自动启动；否则保存镜像后给出提示，引导玩家回电脑桌按 `1` 启动。

## 二、阳台洗衣状态机与手持物品互斥修复

1. **洗涤运转中禁止掀开洗衣机盖**
   - **修复**：在 [interaction/index.js](../src/interaction/index.js) 的 `toggleFixture()` 中校验 `state.laundry.washStart !== null`，洗涤期间尝试开盖会拦截并提示「洗衣机正在洗涤，等洗完再开盖」。
2. **盖子合着时禁止隔空倒洗衣液**
   - **修复**：在 `pourDetergent()` 中增加 `state.washerOpen === 0` 校验，合盖状态下对准控制面板按 `E` 会提示先开盖再倒洗衣液。
3. **支持放回手持物与重复洗衣闭环**
   - **修复**：
     - 取出洗好的衣服时将 `laundry.detergent` 复位为 `0`，确保新一轮洗衣需重新倒洗衣液；
     - 手持脏衣服时对准红桶按 `E` 可放回红桶；手持洗衣液时对准洗漱台原位按 `E` 可放回台面；
     - 收下晾干的衣服后，对准红桶按 `E` 可完成收衣并重置红桶脏衣服，支持无限次重复演示。
4. **打通洗衣手持物与 3 号桌相机、坐椅、上床的互斥关系**
   - **修复**：在 [interaction/index.js](../src/interaction/index.js) 与 [desk-activities.js](../src/interaction/desk-activities.js) 之间传入 `isHandsBusy` 状态；手持脏衣服/洗好衣服/洗衣液时禁止拿起相机、坐下或上床；手持相机时禁止拿取脏衣服、洗衣液、洗衣机内衣物或收衣。

## 三、书桌交互体验优化

1. **3 号桌拍立得相机支持站立直接放回**
   - **修复**：在 [desk-activities.js](../src/interaction/desk-activities.js) 中保留 `cameraSpot` 目标点并动态切换文案（「拿起相机」/「放回相机」），站立靠近 3 号桌或坐下时均可按 `1` 或点击放回相机，并同步更新了 [index.html](../index.html) 键位说明与底部 HUD 提示。
2. **拍立得照片支持本地持久化**
   - **修复**：在 [desk-activities.js](../src/interaction/desk-activities.js) 中新增 `dorm-polaroid-photos-v1` 的 `localStorage` 读写（带隐私模式与容量超限容错），刷新页面后已拍摄的照片墙内容自动恢复。
3. **统一 `L` 键站立开关逻辑**
   - **修复**：在 [desk-activities.js](../src/interaction/desk-activities.js) 新增 `toggleNearby(eye)` 与站立交互目标，站立靠近 1 号桌小风扇或 3 号桌加湿器时按 `L` 或点击均可直接开关，与 0/2 号桌灯具体验一致。

## 四、场景渲染性能优化

1. **避免洗衣机运转期间每帧重建全场景阴影**
   - **原因**：[scene/index.js](../src/scene/index.js) 将连续变化的 `state.laundry.wash` 放入了 `shadowPose`，导致 9 秒洗涤期内 3 盏投影灯每帧重建阴影贴图。
   - **修复**：将 `state.laundry.wash` 从 `shadowPose` 移至普通 `frame` 脏检查数组，保留内桶衣物翻滚动画的同时避免无效阴影重绘。
2. **远离阳台时关闭镜柜实时反射渲染**
   - **修复**：[scene/index.js](../src/scene/index.js) 向 [balcony/index.js](../src/balcony/index.js) 与 [balcony/fixtures.js](../src/balcony/fixtures.js) 传入相机位置 `eye`，当玩家位于宿舍前半区域（`eye.z >= -4.5`）时自动隐藏 3 面 `Reflector` 反射平面，避免室内活动时每帧多跑 3 次整场景反射 Pass。

## 五、测试与文档补齐

- 在 [tests/balcony.test.mjs](../tests/balcony.test.mjs) 补充了回归测试：验证合盖禁倒洗衣液、洗涤中禁开盖、手持物放回、多轮洗衣状态复位，以及远离阳台时关闭镜面反射。
- 补齐 [README.md](../README.md)，补充了四张书桌的完整主题与按键说明、`P` 键拍照、洗衣流程与 `启动预览.bat` 使用方式。
- 重新执行 `npm run build` 更新 `dist/scene.js` 与 `dist/interaction.js`，并通过 `npm run check` 与 `npm test`。
