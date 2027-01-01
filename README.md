# rpi 官网重设计预览 · Iron & Brush（铁骨墨韵）

本仓库通过 GitHub Pages 托管 rpi 官网的静态重设计预览版本：

👉 **https://davidhinton-xcpc.github.io/rpi-official-site/**

- 视觉：黑白灰 + 齿轮纹底、志莽/马善政行书标题、Fruktur 哥特斜体、文楷注释。
- 字体全部自托管子集化（`fonts/`），不依赖 Google Fonts。
- GitHub Pages 为纯静态托管（无 `/api/*` 后端），扩展目录与插件详情会自动回退到内置的 `data/packages.json` 快照（发布时从线上 `rpi.bigfisharc.cn/api/packages` 导出的 64 个包数据）。

## 本地预览

```bash
python3 -m http.server 8080
# 打开 http://localhost:8080
```
