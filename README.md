# 🧺 摇一摇 · 今天做什么菜

拖食材进菜篮子，摇一摇手机，AI 帮你想家常菜谱。纯静态网页，只有一个 `index.html`。

## 发布到 GitHub Pages
1. 在 GitHub 新建一个公开仓库（如 `what-to-cook`）。
2. 上传 `index.html` 和本文件。
3. 仓库 **Settings → Pages**，Source 选 `Deploy from a branch`，分支选 `main`、目录选 `/ (root)`，保存。
4. 等一两分钟，访问 `https://你的用户名.github.io/what-to-cook/`。

> 陀螺仪需要 **HTTPS**，GitHub Pages 默认就是，手机用该网址打开即可。

## AI 说明
- 默认调用免费的 Pollinations 接口（无需 Key）。
- 访客可在页面左上角 **⚙️ AI 设置** 里换成任何 OpenAI 兼容接口（DeepSeek、通义千问、OpenAI 等），Key 只存在访客自己的浏览器里。
- AI 连不上时，会自动使用内置的几道家常菜谱兜底。
- 想改默认接口，修改 `index.html` 里的 `CFG_DEF`。**不要把你自己的 Key 写进去**，公开仓库里任何人都能看到。
