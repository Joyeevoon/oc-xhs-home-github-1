# 我的OC小红书主页

一个仿小红书个人主页的网页作品：OC 立绘会眨眼、张嘴、头发摆动，支持下雨、流星雨、星星名字等特效，所有内容都可以在页面里编辑。上传立绘后会用内置的 YOLOv8 模型离线识别头部与眼睛，再按眼睛位置找嘴巴，全程不联网。

## 打开方式

直接部署为静态网站即可，无需服务器或构建步骤。

- **GitHub Pages**：仓库 Settings → Pages → Source 选 `main` 分支、根目录（`/`），保存后访问给出的地址。
- **本地预览**：在本目录运行 `python3 -m http.server 8000`，然后打开 http://localhost:8000 。
  Service Worker 需要 https 或 localhost 才会生效，直接双击 `index.html` 也能看，只是不会离线缓存。

## 目录

| 路径 | 说明 |
| --- | --- |
| `index.html` | 入口页面（已加入 Neta 启动画面） |
| `style.css` | 样式 |
| `js/` | 页面脚本；`p5.min.js` 为 p5.js 特效库；`headnet*`/`eyenet*` 为离线识别模型，`headrig.js` 负责把识别结果接到五官绑定 |
| `img/` | 笔记配图、头像、立绘示例 |
| `vendor/bgr/` | 离线抠图模型（isnet_quint8，约 54 MB，分块存放） |
| `vendor/imgly.bundle.mjs` | 抠图运行库，与 `vendor/bgr/` 配套使用 |
| `sw.js` | 离线缓存脚本 |

## 说明

- 全部功能离线可用：抠图模型随页面一起提供，不需要联网下载。
- 页面里的头像、笔记和个人资料都保存在浏览器本地（localStorage / IndexedDB），清除浏览器数据会恢复成默认内容。
- `vendor/` 中第三方库的许可证以各自文件为准，公开发布前请确认是否符合你的使用场景。

