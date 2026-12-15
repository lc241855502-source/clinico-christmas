# 科林集团 · 圣诞四果汤盲盒

Streamlit 网页拉霸小游戏，单屏自适应，配方与底部配方票上的四果汤插画联动，配有 172 BPM 圣诞音乐、逐步增强的揭晓音效和大奖庆祝效果。

| 轮盘 | 随机小料 |
| --- | --- |
| 第一格 · 花果 | 玫瑰花碎、山楂碎 |
| 第二格 · 绵甜 | 红豆、椰果 |
| 第三格 · 趣味 | 葡萄干、爆爆珠、芋圆 |
| 第四格 · 水果 | 芒果、哈密瓜、菠萝 |
| 第五格 | 好运祝福 |

五个同款图案会随机开启圣诞拆礼局、驯鹿冲刺赛、雪球打雪怪或极光幸运轮。每局只有一次选择，挑战成功后获得科林纪念徽章。四果汤照常发放，配料和徽章不限量。正式版没有自由试玩入口。

每次开盒独立触发挑战的概率为 30%，四款等概率。服务端预先随机选定五个位置中的一个落空位置，提交选择后才公开。挑战胜率为 80%，完成所有挑战时综合获奖概率为 24%。本版取消原先的 3～5 抽保底。

已发徽章和历史抽取保留。每次开盒和每次挑战结算均在数据库事务内完成，重复的抽取编号不会增加抽取次数，重复选择只返回首次结算结果。关闭未完成的挑战后，在原浏览器选择「继续挑战」即可恢复。

## Streamlit Community Cloud

选择此仓库的 main 分支，入口文件填写 `streamlit_app.py`。Python依赖见 requirements.txt。预先打包的 frontend/app.js 已提交，部署时无需 Node 构建。

更新后如仍显示旧版，在管理应用菜单执行 Reboot app，再刷新浏览器。程序按源文件版本加载抽取服务，按前端资源哈希更新组件地址，并校验结果菜单，避免旧缓存混用。

无需设置 Secrets 即可启动。默认使用本机 SQLite 存储抽取记录；Community Cloud 重启或重新部署后，本地记录可能重置。如需跨重启保留记录，可选配置 `DATABASE_URL` 为 PostgreSQL 连接串，`EVENT_KEY` 为活动标识，参考 `.streamlit/secrets.toml.example`。不要提交真实密码或连接串。旧记录保留，旧库存、暂停和奖品限额配置自动失效。

## 本地运行

```sh
pip install -r requirements.txt
streamlit run streamlit_app.py
```

电脑浏览器打开后，点击右上角的全屏按钮即可投屏展示。点击「玩法」查看完整小料清单和中奖规则。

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
