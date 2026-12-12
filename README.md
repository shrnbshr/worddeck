<div align="center">

# 拾词 · Worddeck

**一款中文界面的极简英语闪卡应用。用左右滑动记录回忆结果，让 FSRS 为每个词安排下一次复习。**

[![License MIT](https://img.shields.io/badge/License-MIT-181818?style=flat-square)](LICENSE)
[![FSRS 6](https://img.shields.io/badge/FSRS-6-343434?style=flat-square)](dist/review.mjs)
[![Vanilla JavaScript](https://img.shields.io/badge/Vanilla-JavaScript-505050?style=flat-square)](dist/app.js)
[![Static site](https://img.shields.io/badge/Static-Zero%20build-696969?style=flat-square)](#快速开始)

[快速开始](#快速开始) · [导入词库](#导入词库) · [复习规则](#复习规则) · [部署](#部署) · [作者与致谢](#作者与致谢)

</div>

![拾词桌面首页，包含每日计划、词库入口和作者信息](docs/images/home.jpg)

## 从一个词开始

看到 **recall**，先在脑海里想一遍它的意思。轻点卡片，翻到背面核对「回想起；记起」。想起来了就右滑，没想起来就左滑。划错了，点右上角的撤销即可回到上一张。

| 先回想 | 再核对 | 看本轮结果 |
| :---: | :---: | :---: |
| ![浅色正面，单词 recall 与音标](docs/images/front.jpg) | ![深色背面，显示中文释义](docs/images/back.jpg) | ![五词演示，记得四词，忘了一词](docs/images/summary.jpg) |

以上截图来自仓库示例版。手机视图采用 390 × 760 的浏览器视口，演示数据不含个人学习记录。

## 快速开始

只需 Git、Python 3 和现代浏览器。第三方复习模块、图标和字体已随项目提供，无需安装 npm 依赖。

```bash
git clone https://github.com/shrnbshr/worddeck.git
cd worddeck
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Windows 安装了 Python 启动器时，最后一行可换成以下命令。

```powershell
py -m http.server 8000 --bind 127.0.0.1 --directory dist
```

打开 [http://127.0.0.1:8000](http://127.0.0.1:8000)。把「每日目标」设为 **5 词**，选择「入门示例」，完成五次判断就能看到本轮用时和达标提示。按 Ctrl+C 停止服务。

> 仓库附带 6 个原创示例词，方便直接体验。完整版使用的考试词库、录音索引和音频文件均未打包。示例中显示「暂无真人录音」属于正常情况。

## 操作指南

| 操作 | 触屏或鼠标 | 键盘 |
| --- | --- | --- |
| 查看释义或返回正面 | 轻点卡片或点击翻面按钮 | 空格 |
| 不记得 | 左滑或点击「不记得」 | ← |
| 记得 | 右滑或点击「记得」 | → |
| 撤销 | 点击右上角回转箭头 | — |
| 返回首页 | 点击左上角关闭按钮 | — |

- **专注学习**　学习页保留卡片、进度和判词按钮。长释义可在卡片内滚动。
- **学习设置**　可切换新词与到期复习，选择顺序或乱序，调整主题、提示音和自动发音。触感反馈取决于设备与浏览器支持。
- **深浅外观**　支持跟随系统、浅色和深色。启用系统「减少动态效果」时，翻面和转场动画会简化。

## 导入词库

首页点击「导入词库」，填写名称，粘贴文本或选择 UTF-8 编码的 TXT、CSV、TSV 文件。可以直接使用 [五词示例 signals.csv](examples/signals.csv)。

```csv
word,definition
signal,信号；发信号
amplitude,振幅
frequency,频率
phase,相位；阶段
spectrum,频谱；光谱
```

每行一词，使用英文逗号、中文逗号或制表符分隔单词与释义。表头可省略。重复单词忽略大小写，保留首次出现的释义。请使用简单的两列文本，避免在字段中换行。

| 限制 | 上限 |
| --- | ---: |
| 单个上传文件 | 1,000,000 字节 |
| 每次有效词条 | 5,000 条 |
| 单词 / 释义长度 | 100 / 1,500 个字符 |

## 复习规则

**每天学多少新词，由你决定。旧词何时复习，由每张卡片的记录决定。**

例如今天计划学 30 个新词，已经学了 18 个，还有 7 个到期复习词。修改目标后，首页会重新算出剩余新词数。

| 今日目标 | 还需学习的新词 | 已到期的复习词 |
| ---: | ---: | ---: |
| 30 | 12 | 7 |
| 50 | 32，分为 20 和 12 两轮 | 7 |
| 10 | 已达标，可继续加练 | 7 |

- **每日目标** 默认为 20 词，可自定义 1–999 词。按设备当地日期跨词库累计，每轮最多 20 词。首次判词计入新词数，选择「不记得」也会计入。重复复习不重复计数。
- **记忆调度** 使用 [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) 的 FSRS-6 算法。「不记得」对应 Again，「记得」对应 Good。目标记忆保持率设置为 90%，实际记忆表现因人而异。
- **复习顺序** 先处理已到期的短间隔卡片，再按预计回忆概率从低到高排列。调低新词目标不会延后复习。具体参数见 [review.mjs](dist/review.mjs)。
- **撤销** 恢复上一张卡片原先的调度记录。撤销首次判断时，今日新词数也随之回退。

## 数据与隐私

学习进度、主题偏好、每日目标和导入的词库都保存在当前浏览器的 localStorage 中。应用不要求注册，也没有跨设备同步。更换设备、浏览器或网站域名后，不会自动带入旧进度。

**清除站点数据可能导致进度丢失。** 请保留导入词库的原文件。原文件可以重建词库，无法恢复复习历史。

示例版的应用资源由本站提供。配置可选录音后，手动或自动播放会向 Wikimedia 发起网络请求。请勿把个人词表、浏览器存储、账号凭据或托管配置提交到公开仓库。

## 部署

将 [dist](dist) 目录内的文件原样发布到静态托管服务，保留相对路径。无需构建命令、数据库或 API 密钥。建议使用 HTTPS，便于浏览器使用导入词库所需的安全上下文功能。

| 文件 | 用途 |
| --- | --- |
| [dist/index.html](dist/index.html) · [dist/style.css](dist/style.css) | 首页、学习卡片、布局与动效 |
| [dist/app.js](dist/app.js) | 词库加载、手势、判词、撤销和本地存储 |
| [dist/plan.mjs](dist/plan.mjs) · [dist/review.mjs](dist/review.mjs) | 日期边界、轮次大小和复习调度 |
| [dist/theme.js](dist/theme.js) | 系统主题检测与外观偏好 |
| [dist/data](dist/data) | 词库目录、示例词条与录音索引 |
| [scripts](scripts) | 可选的本地词库与发音索引生成脚本 |

<details>
<summary>为自己的站点添加内置词库或发音索引</summary>

最简单的方式是参照 [demo.json](dist/data/demo.json) 创建新的 JSON 文件。每个词条依次包含英文、音标和释义，音标可以为空字符串。

```json
[
  ["orbit", "", "轨道"],
  ["observe", "", "观察"]
]
```

例如，将文件保存为 dist/data/space.json，再把下面的对象追加到 [catalog.json](dist/data/catalog.json) 的数组中。id 与文件名对应，count 与实际词条数一致。已发布的词库应保持 id 稳定，以便匹配本地记录。

```json
{"id":"space","name":"天文英语","tag":"SPACE","description":"天文基础词汇","count":2}
```

批量处理外部数据前，请先阅读 [第三方声明](THIRD_PARTY.md)。以下脚本只处理本地输入，不负责下载。请在独立工作副本中运行，避免覆盖示例目录和录音索引。

1. 将 CETVocabulary 的 reranked.json、ECDICT 的 ec.csv、cet-license.txt 和 ecdict-license.txt 放入同一输入目录。运行 `python3 scripts/build_data.py INPUT_DIR` 生成词库，并覆盖 catalog.json。
2. 如需真人发音，准备 Kaikki 英语词典 JSONL 压缩文件，再运行 `python3 scripts/build_pronunciations.py INPUT.jsonl.gz`。脚本筛选当前词库中的录音路径，不下载音频文件。
3. 发布前检查词条来源、署名和许可证。不要直接把生成的考试数据作为 MIT 代码重新分发。

</details>

<details>
<summary>首页能打开，却无法加载词库怎么办？</summary>

请通过本地 HTTP 服务访问，避免直接双击 index.html。确认服务器对 .mjs 返回 JavaScript MIME 类型，且 data/catalog.json 和对应的词库文件均能访问。部署到子目录时保留 dist 内部的目录结构。

</details>

## 作者与致谢

| 角色 | 贡献 |
| --- | --- |
| 项目作者 · [@shrnbshr](https://github.com/shrnbshr) | 提出产品构想，确定学习流程与视觉方向，实际试用并持续反馈 |
| AI 协作 · [ChatGPT（OpenAI）](https://chatgpt.com/) | 协助交互设计、代码实现、FSRS 接入、测试与文档撰写 |

## 开源项目与数据来源

感谢以下项目及其贡献者。仓库随附的代码、字体和图标可以在本地直接使用，点击许可名称可查看对应的版权与许可原文。

| 随仓库提供的项目 | 在拾词中的用途 | 许可 |
| --- | --- | --- |
| [ts-fsrs 5.2.3](https://github.com/open-spaced-repetition/ts-fsrs) | 根据每次回忆结果更新记忆状态，安排下次复习 | [MIT](dist/vendor/ts-fsrs-LICENSE.txt) |
| [Google Material Symbols Rounded](https://github.com/google/material-design-icons) | 翻面、撤销、发音和设置等操作图标 | [Apache 2.0](dist/icons/LICENSE.txt) |
| [Lora](https://github.com/cyrealtype/Lora-Cyrillic) · [Fontsource](https://fontsource.org/fonts/lora) | 卡片上的英文单词，使用 Latin 600 字重 | [SIL OFL 1.1](dist/fonts/lora-license.txt) |
| [Noto Serif CJK SC](https://github.com/notofonts/noto-cjk) | 中文释义，按词库提取字形并转换为 WOFF2 | [SIL OFL 1.1](dist/fonts/noto-license.txt) |

### 完整版使用的外部资源

公开仓库提供生成脚本，未打包下列词库、录音索引或音频文件。

| 来源 | 用途与处理 | 使用条件 |
| --- | --- | --- |
| [exam-data/CETVocabulary](https://github.com/exam-data/CETVocabulary) | 提取单词、英式音标和释义，按星标拆分四级基础词和六级新增词 | [CC BY-NC-SA 4.0](dist/data/cet-license.txt) · 署名、非商业性使用、相同方式共享 |
| [ECDICT](https://github.com/skywind3000/ECDICT) | 按考试标签和词频筛选考研、雅思、托福及日常词汇 | [MIT](dist/data/ecdict-license.txt) |
| [英语维基词典贡献者](https://en.wiktionary.org/wiki/Wiktionary:Copyrights) · [Kaikki](https://kaikki.org/dictionary/English/) | 筛选发音元数据，整理口音标签和录音路径 | 整理后的索引按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 分享 |
| [Wikimedia Commons](https://commons.wikimedia.org/) | 提供真人录音，播放时可打开对应文件页 | 每段录音的作者和许可请查阅各自的文件页 |

**许可范围**　[拾词的 MIT 许可证](LICENSE) 适用于原创代码和示例。分发第三方资源时，请按各自条款保留版权、许可和必要的修改说明。详见 [第三方声明](THIRD_PARTY.md)。

[`flashcards`](https://github.com/topics/flashcards) · [`spaced-repetition`](https://github.com/topics/spaced-repetition) · [`fsrs`](https://github.com/topics/fsrs) · [`vocabulary`](https://github.com/topics/vocabulary) · [`english-learning`](https://github.com/topics/english-learning) · [`vanilla-js`](https://github.com/topics/vanilla-js) · [`self-hosted`](https://github.com/topics/self-hosted)
