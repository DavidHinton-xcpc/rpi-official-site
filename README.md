# rpi 官网设计预览 · Engineering Edition

本仓库通过 GitHub Pages 托管 rpi 官网的静态设计预览：

👉 **https://davidhinton-xcpc.github.io/rpi-official-site/**

- 风格：参照 Zed 官网的工程制图简约风（暖纸白 `#f5f4f3`、1px 细描边、刻度尺与十字准星节点）。
- 字体：自托管 Zed 同款 IBM Plex Serif（含 Italic）/ IBM Plex Sans + Lilex Mono，中文配 IBM 同源 IBM Plex Sans SC（按全站用字子集压缩，0 缺字）。
- 背景：真实 20° 压力角渐开线齿轮（中心距相切、齿顶对齿槽精确啮合），疏密成簇分布。
- 配色：网页界面黑白灰，截图与代码块保留自然彩色和语法高亮。
- 多入口板块：三段式（顶部导航标签 → 中间真实大图 → 底部文字与命令说明）。
- GitHub Pages 纯静态托管，扩展目录自动读取 `data/packages.json` 快照。

## 本地预览

```bash
python3 -m http.server 8080
```
