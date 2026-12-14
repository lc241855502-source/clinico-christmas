# 科林集团 · 圣诞四果汤盲盒 · Streamlit版

保留本地EXE版的游戏画面、五轴拉霸、四果汤效果图、172 BPM圣诞背景音乐和管理后台，改为在Streamlit上运行。

## 在Streamlit Community Cloud部署

在 [Streamlit Community Cloud](https://share.streamlit.io/) 点击 **Create app / Deploy an app**，选择：

| 设置 | 填写内容 |
| --- | --- |
| Repository | `lc241855502-source/clinico-christmas` |
| Branch | `main` |
| Main file path | `streamlit_app.py` |
| Python | `3.12` |

依赖从根目录的 `requirements.txt` 安装；前端已编译，不需要Node.js或Go。无需修改端口或启动额外服务。

### 先试玩

不配置Secrets也能打开界面并使用试抽、背景音乐和“体验大奖特效”。普通试抽同样按20%概率随机中奖；“体验大奖特效”按钮是必中奖演示。两种试抽都不消耗正式物料或徽章，也不占20枚正式奖品名额。

### 开放正式活动

在Streamlit的 **App settings → Secrets** 中填写以下内容，替换为你自己的值：

```toml
ADMIN_PASSWORD = "你自己设置的至少8位管理密码"
DATABASE_URL = "postgresql://用户名:密码@数据库主机:5432/数据库名?sslmode=require"
EVENT_KEY = "clinico-christmas-2026"
```

- `ADMIN_PASSWORD`：后台密码。首次部署也必须由部署者在Secrets设置，防止陌生访客抢先注册管理员。修改密码同样修改Secrets，保存后重启应用。
- `DATABASE_URL`：PostgreSQL连接地址，可使用已有PostgreSQL、Supabase或Neon提供的连接。Streamlit Cloud建议使用能从其运行环境访问的IPv4/连接池地址；使用供应商提供的完整URI并保留SSL参数。密码含特殊字符时应使用供应商生成的转义URI。
- 程序会自动建立 `clinico_event_state` 表，数据库用户需有建表和读写权限。不需要手工录入SQL。
- `EVENT_KEY`：区分不同活动。相同活动必须保持同一个值，修改它会开启独立的新活动和新奖池。
- 密码和数据库地址只能放Secrets，**不要提交真实 `.streamlit/secrets.toml`**。模板见 `.streamlit/secrets.toml.example`。

Streamlit Community Cloud的本地文件不保证长期保留，因此本项目默认不允许用临时本地数据库开展正式抽取，避免重启后奖品数量重置。未配置持久数据库时仍可试玩。

配置好后进入管理后台：填写每项剩余份数 → 保存 → 开放活动 → 开启本机抽奖。开启抽奖会自动退出管理登录，授权在当前Streamlit会话有效12小时；重新连接或刷新导致新会话时，工作人员可能需要重新登录开启。

## 库存与奖品

- 第一个轮盘：玫瑰花碎、山楂碎。
- 第二个轮盘：红豆、椰果。
- 第三个轮盘：葡萄干、爆爆珠。
- 第四个轮盘：芋圆、芒果、哈密瓜、菠萝。
- 第五个轮盘：好运祝福，不消耗物料。
- 每碗从前四个轮盘各选1份。**葡萄干抽完后，只排除葡萄干，爆爆珠继续抽**。
- 从旧版升级会按名称保留红豆、椰果等仍适用的库存，玫瑰碎对应玫瑰花碎。新增配料库存为0，并暂停正式抽取，核对后台库存后即可重新开放。
- 历史配方、领取记录、中奖枚数和徽章余额保持，不会因换菜单补满奖池。
- 单个配料缺货不会暂停游戏；只有某一类全部用完、无合法搭配、总杯数到限或管理员暂停时才不能继续。
- 五同款中奖概率固定 **20%**，不是固定每5次中1次。
- 本场累计最多 **20枚徽章**；已中奖未领取也计入上限，后台不能补出第21枚。徽章发完后继续抽饮品，不再出现五同款。
- 支持配料权重、停用、不兼容搭配、奖品和饮品核销、CSV导出及活动备份。
- 网络重试使用同一个抽取编号；服务器在数据库事务内统一扣库存，防止多页面、并发或重复请求超发。

## 音乐与画面

游戏随浏览器窗口自动缩放，一屏显示完整。右下角四果汤示意图对应抽出的花果、绵甜、趣味、鲜果芋圆四类小料；示意图不是实拍成品。

背景音乐为新合成的《铃儿响叮当》172 BPM快节奏钟琴风格编曲，浏览器首次点击“开启音乐”或拉霸按钮后播放。拉霸声音逐渐加速、升调、增强，中奖时音乐降低并播放更响亮的庆祝旋律。音量可分别调整并记住，支持静音。声音全部在浏览器合成，不依赖音频CDN。

## 本地运行与自建服务器

```bash
python -m pip install -r requirements.txt
streamlit run streamlit_app.py
```

如果运行在你自己的电脑或有持久磁盘的服务器上，可使用本地SQLite：

```toml
ADMIN_PASSWORD = "你自己的至少8位密码"
ALLOW_LOCAL_STORAGE = true
DATA_PATH = "/持久磁盘/clinico/event.sqlite3"
EVENT_KEY = "clinico-christmas-2026"
```

`ALLOW_LOCAL_STORAGE`仅用于有持久磁盘的环境；不要为了省略数据库配置而在Community Cloud开启它。默认SQLite路径是 `.runtime/event.sqlite3`，不提交Git。

本地EXE的 `data` 文件夹不会自动上传或导入云端。如已开展抽取，请先保留原记录，再在新活动中核对剩余配料和徽章数量。

## 开发与验证

```bash
python -m unittest discover -s tests -v
```

验证范围包含配料耗尽后继续、重复请求只扣一次、并发库存及20枚上限、核销不重复扣、后台权限、旧设置覆盖保护、20%概率边界、重启保留、试玩与正式隔离、未配置持久库时禁止正式抽取。

前端源代码在 `frontend/src/`，已编译的 `frontend/app.js` 随源码提交。修改前端后：

```bash
npm ci
npm run build:web
```

浏览器通过Streamlit自定义组件与Python通信，不请求本机EXE的 `/api/game` 服务。PostgreSQL使用行锁事务，SQLite使用 `BEGIN IMMEDIATE`；活动库存和中奖记录均由服务端决定。

第三方许可见 `THIRD_PARTY_LICENSES.txt`。
