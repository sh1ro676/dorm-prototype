# 宿舍实景重建

这是一个元宇宙课程项目。场景参照真实照片，使用 Three.js 搭建可探索的四人宿舍。两侧各有两个上床下桌床位，同侧床位共用一组储物台阶。场景尺寸按照片比例估算。

## 在线体验

<https://sh1ro676.github.io/dorm-prototype/>

无需下载、无需安装，浏览器直接打开即可。

## 打开方式

1. 完整解压 ZIP，或 `git clone https://github.com/sh1ro676/dorm-prototype.git`。
2. 用 Chrome 或 Microsoft Edge 打开 [index.html](index.html)。
3. 按 `W` 走进宿舍。按 `H` 或点右上角「键位」可查看操作方法。

压缩包已包含浏览器运行所需的文件。体验时无需联网，也无需安装 Node.js。请在解压目录内打开页面。

> 只有在使用「真 Windows 桌面」功能时才需要 `http(s)` 打开页面（浏览器不允许 `file://` 下的 wasm 请求）；其余功能双击 `index.html` 即可。

## 操作键位

| 按键 | 操作 |
| --- | --- |
| `WASD` | 走动、上下台阶 |
| 方向键 | 转头、抬头或低头。也可以按住鼠标左键拖动 |
| `E` | 与准星对准的物件交互。也可直接点击物件 |
| `L` | 开关附近的顶灯或书桌灯。坐在有灯的书桌前也能操作 |
| `F` / `C` | 推拉附近的椅子 / 坐下或起身 |
| `1` / `2` | 坐在左侧电脑桌前时使用电脑 / 写作业 |
| `B` | 坐在床上时整理枕头和被子 |
| `V` / `H` | 切换俯视全景 / 查看键位 |
| `Esc` | 退出电脑、键位面板或全景。台阶侧床帘打开时可下床 |

## 演示路线

1. 在门口开关大门和室内顶灯，点击两侧蓝柜的门。宿舍共有 24 扇可开的柜门和 8 个可拉出的抽屉。台阶柜门从底边向外翻下，关好后可直接走上台阶。
2. 走到左侧电脑桌前，用 `F` 拉出椅子，用 `C` 坐下。试试电脑、作业本和书架灯条旁的开关。右桌台灯可独立开关，四把椅子都能使用。
3. 走到共用台阶最上面两级。打开靠台阶的床帘，点击床铺或按 `C` 上床坐下。过道侧和台阶侧床帘可以分别开合。点击被子或按 `B` 整理被褥，再按 `C` 躺下。按 `C` 坐起，拉开靠台阶的床帘，按 `Esc` 返回原来的台阶。
4. 走到宿舍尽头，对准玻璃门按 `E`，右侧门扇向左滑开后从右半边走到阳台。阳台右侧是长条洗漱台、三联镜柜和上开盖洗衣机；左侧为蹲厕与淋浴共用的卫浴间，对准其门按 `E` 可开关并进入。关闭门前先离开门扇范围。

5. 走近洗衣机，对准盖子点击或按 `E` 掀开/合上，可看到金属内桶和底部波轮。三扇镜柜门也能分别点击或按 `E` 开合，每格放置一套牙刷和牙膏。洗漱台下放了两个空水桶，蹲厕改为下凹便池与两侧防滑踏板。

阳台按参考照片估算尺寸，不含衣物等其他杂物。洗衣机目前支持开盖查看，不模拟洗涤运转；水龙头和淋浴不模拟流水。快速查看阳台入口：<http://127.0.0.1:8099/?demo=balcony>；直接查看镜柜和洗衣机：<http://127.0.0.1:8099/?demo=fixtures>。此版本尚未发布到线上体验地址。

## 目录怎么读

```text
index.html            页面入口
src/                  自己写的功能代码
  scene/              房间、灯光、渲染和场景装配
  furniture/          床位、柜子、椅子、台阶、灯具
  desktop/            电脑模型、屏幕、真实系统接入
  balcony/            阳台建筑、卫浴、洗漱台、洗衣机和门的通行规则
  interaction/        走动、碰撞、按键和交互状态
  shared/             公共几何、材质和资源路径
assets/styles/        页面样式
config/               操作系统镜像配置
vendor/               第三方运行文件、内置系统和许可证
dist/                 浏览器使用的打包结果（不要手改）
scripts/              构建、路径检查和本地预览
tests/                自动检查
docs/                 结构说明和电脑系统使用说明
```

建议从 [index.html](index.html) → [场景入口](src/scene/index.js) → 对应功能目录阅读，再看 [交互入口](src/interaction/index.js)。原文件的新位置和路径规则见 [项目结构说明](docs/project-structure.md)。

## 修改、构建与检查

开发需要 Node.js 22 或更新版本。在项目目录运行：

```sh
npm ci
npm run build
npm test
npm start
```

`npm start` 后打开 <http://127.0.0.1:8099/>，可使用电脑里的真实系统；预览已支持镜像分块请求。普通场景仍可直接双击首页。

构建会更新 [dist/scene.js](dist/scene.js) 和 [dist/interaction.js](dist/interaction.js)，并检查本地路径。以后移动文件，可以单独运行 `npm run check` 检查引用。路径检查不代替浏览器实测：提交前还应检查走动、家具交互和电脑启动。

Three.js 通过 npm 安装并打包，不需要把它的源码复制进业务目录。许可证见 [vendor/three/LICENSE.txt](vendor/three/LICENSE.txt)，其他第三方来源见 [vendor/README.md](vendor/README.md)。

## 电脑里的真 Windows 桌面

左边电脑桌的显示器可以跑一个真实的操作系统（v86 在浏览器里模拟 x86 机器，画面直接贴到显示器上）。按 `1` 打开电脑面板，点「启动真系统」——**不需要准备任何镜像**，默认启动的是内置的 1.4MB 开源系统 KolibriOS，用来演示整条链路。

- 想换成真正的 Windows：自备一份可启动的 `.img`，点「选择 Windows 镜像…」选文件，或拖进页面；也可以在 [config/os-config.json](config/os-config.json) 填地址（适合团队统一配置）
- 原理、镜像来源、配置项、排错和版权说明：见 [docs/windows-desktop.md](docs/windows-desktop.md)
- 演示一键直达：<https://sh1ro676.github.io/dorm-prototype/?demo=desk>
- Windows 镜像**不随仓库分发**（微软版权 + 300MB 起），请自行准备

## 协作方式

仓库是公开的，协作者可以直接向 `main` 推送。

- 仓库地址：<https://github.com/sh1ro676/dorm-prototype>
- 第一次拉取：`git clone https://github.com/sh1ro676/dorm-prototype.git`
- 修改前先 `git pull`，改完 `git add -A && git commit -m "说明" && git push`
- **改了 `src/` 一定要运行 `npm run build` 和 `npm test`，并把生成的 `dist/` 一起提交。** 首次开发或依赖变动先运行 `npm ci`。页面加载的是打包结果，只改源码不提交构建产物，别人和线上看到的还是旧场景。
- 不要提交 `node_modules/` 和任何 Windows 磁盘镜像（`*.img` 已忽略；`vendor/os/kolibri.img` 是唯一的例外，它是开源系统）。
- 提交后 GitHub Pages 会自动重新部署，一两分钟后线上页面即为最新版本。
