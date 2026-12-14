# 科林集团 · 圣诞四果汤盲盒

Streamlit 网页拉霸小游戏，单屏自适应，配方与右下角四果汤插画联动，配有 172 BPM 圣诞音乐、逐步增强的揭晓音效和大奖庆祝效果。

| 轮盘 | 随机小料 |
| --- | --- |
| 第一格 · 花果 | 玫瑰花碎、山楂碎 |
| 第二格 · 绵甜 | 红豆、椰果 |
| 第三格 · 趣味 | 葡萄干、爆爆珠、芋圆 |
| 第四格 · 水果 | 芒果、哈密瓜、菠萝 |
| 第五格 | 好运祝福 |

直接拉霸，不设配料库存，不区分试抽，无需后台配置。每次独立有25%概率获得徽章，长期平均约4次中1次；不保证每连续3至5次必中奖。中奖显示五个同款图案，未中奖保证不会五同款。**徽章不设数量上限**，不再采用原来的20枚限制。

## Streamlit Community Cloud

选择此仓库的 main 分支，入口文件填写 `streamlit_app.py`。Python依赖见 requirements.txt。预先打包的 frontend/app.js 已提交，部署时无需 Node 构建。

更新后如仍显示旧版，在管理应用菜单执行 Reboot app，再刷新浏览器。程序按源文件版本加载抽取服务，按前端资源哈希更新组件地址，并校验结果菜单，避免旧缓存混用。

无需设置 Secrets 即可启动。默认使用本机 SQLite 存储抽取记录；Community Cloud 重启或重新部署后，本地记录可能重置。如需跨重启保留记录，可选配置 `DATABASE_URL` 为 PostgreSQL 连接串，`EVENT_KEY` 为活动标识，参考 `.streamlit/secrets.toml.example`。不要提交真实密码或连接串。旧记录保留，旧库存、暂停和奖品限额配置自动失效。

## 本地运行

```sh
pip install -r requirements.txt
streamlit run streamlit_app.py
```

点击音乐按钮或首次拉霸后播放音频（浏览器要求用户先交互）。音量面板可分别调整音乐与中奖音效。

## 修改前端与验证

```sh
npm ci
npm run build:web
python -m unittest discover -s tests -p 'test_*.py'
node tests/test_bridge.cjs
npx esbuild tests/theme.tsx --bundle --platform=node --jsx=automatic --outfile=/tmp/clinico-theme.cjs
node /tmp/clinico-theme.cjs
```
