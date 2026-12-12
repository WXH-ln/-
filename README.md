# 今晚开锅 · Cook Lab

拖动或点击食材加入菜篮，摇一摇打散食材，再根据手头的食材生成菜谱。菜篮保存在当前浏览器。

[打开 GitHub Pages](https://wxh-ln.github.io/-/)

## AI 设置

网站默认使用内置 Gemini 3.5 Flash-Lite。共享 AI 通过独立后端调用，每 IP 每小时最多 6 次、全站滚动 24 小时最多 60 次。达到上限或调用失败时，自动显示内置家常菜谱。

如需使用个人接口，在「AI 设置」选择「自定义接口」，再填写以下配置（以 Gemini 为例）：

- 接口地址：`https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`
- 模型：`gemini-3.5-flash-lite`
- API Key：从 [Google AI Studio](https://aistudio.google.com/apikey) 获取并填入网页。

密钥仅保存在当前站点的浏览器设置里。GitHub Pages 与 Sites 版本使用不同域名，需要分别设置。其他 OpenAI 兼容服务也可使用自己的接口地址与模型。

## 开发

用静态服务器托管仓库根目录即可。GitHub Pages 从 `main` 分支根目录发布。
