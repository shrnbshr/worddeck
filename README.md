<div align="center">

# 拾词 · Worddeck

**一款中文界面的极简英语闪卡应用。用左右滑动记录回忆结果，让 FSRS 为每个词安排下一次复习。**

[![License MIT](https://img.shields.io/badge/License-MIT-181818?style=flat-square)](LICENSE)
[![FSRS 6](https://img.shields.io/badge/FSRS-6-343434?style=flat-square)](dist/review.mjs)
[![Vanilla JavaScript](https://img.shields.io/badge/Vanilla-JavaScript-505050?style=flat-square)](dist/app.js)
[![Static site](https://img.shields.io/badge/Static-Zero%20build-696969?style=flat-square)](#快速开始)

[操作演示](#操作演示) · [快速开始](#快速开始) · [导入词库](#导入词库) · [复习规则](#复习规则) · [部署](#部署) · [作者与致谢](#作者与致谢)

</div>

## 操作演示

![翻面与滑卡动画示意：recall 右滑记为记得，focus 左滑记为不记得](docs/images/swipe.svg)

看到 **recall**，先试着说出它的意思，再轻点卡片核对。想到了「回想起」，就往右滑。下一张 **focus** 如果想不起来，就往左滑，拾词会根据这次判断安排复习。

### 跟着示例背 5 个词

[在本地启动拾词](#快速开始)后，就可以用内置词库试一轮。

1. **设定目标。** 首次使用时，在首页把「每日目标」从 20 词改为 5 词，选择「入门示例」。词库里有 6 个词，这一轮只会出现 5 个。
2. **尝试翻面。** 轻点卡片或按空格查看释义，再点一次回到正面。翻面不计入进度，可以反复核对。
3. **试一次撤销。** 右滑第一张卡片，剩余词数从 5 变成 4。点右上角的撤销箭头，原词会回到屏幕上，剩余词数恢复为 5。此时可以重新判断。

| 先回想 | 再核对 | 看本轮结果 |
| :---: | :---: | :---: |
| ![浅色正面，单词 recall 与音标](docs/images/front.jpg) | ![深色背面，显示中文释义](docs/images/back.jpg) | ![五词演示，记得四词，忘了一词](docs/images/summary.jpg) |

**记得 4 个，为什么显示 5/5？** 今日目标统计首次学习的新词数。这一轮看过并判断了 5 个新词，其中 1 个标为「不记得」，它仍会进入复习队列。选择「加练新词」可以学完示例库里的第 6 个词。

### 首页与到期复习

![拾词桌面首页，包含每日计划、词库入口和作者信息](docs/images/home.jpg)

首页分别显示今日新词进度和所选词库的累计进度。到复习时间后，点击「到期复习」即可开始。也可以在卡片右上角的「学习设置」里切换到复习。

<details>
<summary>中途修改目标，今天还要背多少词？</summary>

假设今天已学 18 个新词，另有 7 个词到期。修改每日目标只会改变新词计划。

| 每日目标 | 接下来的新词安排 | 到期复习 |
| ---: | --- | ---: |
| 30 词 | 还差 12 词 | 7 词 |
| 调高到 50 词 | 还差 32 词，分成 20 词和 12 词两轮 | 7 词 |
| 调低到 10 词 | 已达标，可自选加练 | 7 词 |

</details>

## 快速开始

准备好 Git、Python 3 和浏览器即可运行，无需安装 npm 依赖。

```bash
git clone https://github.com/shrnbshr/worddeck.git
cd worddeck
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Windows 安装了 Python 启动器时，最后一行可换成以下命令。

```powershell
py -m http.server 8000 --bind 127.0.0.1 --directory dist
```

打开 [http://127.0.0.1:8000](http://127.0.0.1:8000)。选择「入门示例」开始学习。按 Ctrl+C 停止服务。

> 示例词库不含真人录音。自建站点可按[部署说明](#部署)配置录音索引。

## 操作速查

| 操作 | 触屏或鼠标 | 键盘 |
| --- | --- | --- |
| 查看释义或返回正面 | 轻点卡片或点击翻面按钮 | 空格 |
| 不记得 | 左滑或点击「不记得」 | ← |
| 记得 | 右滑或点击「记得」 | → |
| 撤销 | 点击右上角回转箭头 | — |
| 返回首页 | 点击左上角关闭按钮 | — |

长释义可在卡片内滚动。右上角的「学习设置」可切换新词与到期复习、调整新词顺序，或设置主题、提示音和自动发音。触感反馈取决于设备和浏览器支持。启用系统「减少动态效果」后，翻面和转场动画会简化。

## 导入词库

想把课程里的生词做成卡片？以「信号与系统」为例。

1. 在首页点击「导入词库」，填写词库名称「信号与系统」。
2. 粘贴下方文本，或选择下载好的 [signals.csv](examples/signals.csv)。
3. 点击「导入并学习」。第一张卡片会显示 **signal**，翻面可见「信号；发信号」。

```csv
word,definition
signal,信号；发信号
amplitude,振幅
frequency,频率
phase,相位；阶段
spectrum,频谱；光谱
```

<details>
<summary>导入格式与大小限制</summary>

文件支持 UTF-8 编码的 TXT、CSV 和 TSV。每行一词，使用英文逗号、中文逗号或制表符分隔单词与释义。表头可省略。重复单词忽略大小写，保留首次出现的释义。请使用简单的两列文本，避免在字段中换行。

| 限制 | 上限 |
| --- | ---: |
| 单个上传文件 | 1,000,000 字节 |
| 每次有效词条 | 5,000 条 |
| 单词 / 释义长度 | 100 / 1,500 个字符 |

</details>

## 复习规则

- **每日目标** 可设为 1–999 词，按设备当地日期跨词库累计。每轮最多 20 词。
- **记忆调度** 使用 [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) 的 FSRS-6 算法。「不记得」对应 Again，「记得」对应 Good。目标记忆保持率设置为 90%，实际记忆表现因人而异。
- **复习顺序** 先处理已到期的短间隔卡片，再按预计回忆概率从低到高排列。调低新词目标不会延后复习。具体参数见 [review.mjs](dist/review.mjs)。
- **撤销** 同时恢复上一张卡片原来的复习时间和记忆状态。

## 数据与隐私

学习进度、主题偏好、每日目标和导入的词库都保存在当前浏览器的 localStorage 中。无需注册，进度不会在不同设备、浏览器或域名之间自动同步。

**清除站点数据可能导致进度丢失。** 请保留导入词库的原文件。原文件可以重建词库，无法恢复复习历史。

启用真人录音后，播放时会向 Wikimedia 请求音频。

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

请通过本地 HTTP 服务访问，避免直接双击 index.html。确认服务器对 .mjs 返回 JavaScript MIME 类型，且 data/catalog.json 和对应的词库文件均能访问。

</details>

## 作者与致谢

| 角色 | 贡献 |
| --- | --- |
| 项目作者 · [@shrnbshr](https://github.com/shrnbshr) | 产品设计、学习流程、视觉设计与体验测试 |
| AI 协作 · [ChatGPT（OpenAI）](https://chatgpt.com/) | 交互设计、代码实现、FSRS 接入、测试与文档协作 |

## 开源项目与数据来源

感谢以下项目及其贡献者。

| 随仓库提供的项目 | 在拾词中的用途 | 许可 |
| --- | --- | --- |
| [ts-fsrs 5.2.3](https://github.com/open-spaced-repetition/ts-fsrs) | 根据每次回忆结果更新记忆状态，安排下次复习 | [MIT](dist/vendor/ts-fsrs-LICENSE.txt) |
| [Google Material Symbols Rounded](https://github.com/google/material-design-icons) | 翻面、撤销、发音和设置等操作图标 | [Apache 2.0](dist/icons/LICENSE.txt) |
| [Lora](https://github.com/cyrealtype/Lora-Cyrillic) · [Fontsource](https://fontsource.org/fonts/lora) | 卡片上的英文单词，使用 Latin 600 字重 | [SIL OFL 1.1](dist/fonts/lora-license.txt) |
| [Noto Serif CJK SC](https://github.com/notofonts/noto-cjk) | 中文释义，按词库提取字形并转换为 WOFF2 | [SIL OFL 1.1](dist/fonts/noto-license.txt) |

### 可选词库与真人发音

词库与发音索引的生成方法见[部署](#部署)。

| 来源 | 用途与处理 | 使用条件 |
| --- | --- | --- |
| [exam-data/CETVocabulary](https://github.com/exam-data/CETVocabulary) | 提取单词、英式音标和释义，按星标拆分四级基础词和六级新增词 | [CC BY-NC-SA 4.0](dist/data/cet-license.txt) · 署名、非商业性使用、相同方式共享 |
| [ECDICT](https://github.com/skywind3000/ECDICT) | 按考试标签和词频筛选考研、雅思、托福及日常词汇 | [MIT](dist/data/ecdict-license.txt) |
| [英语维基词典贡献者](https://en.wiktionary.org/wiki/Wiktionary:Copyrights) · [Kaikki](https://kaikki.org/dictionary/English/) | 筛选发音元数据，整理口音标签和录音路径 | 整理后的索引按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 分享 |
| [Wikimedia Commons](https://commons.wikimedia.org/) | 提供真人录音，播放时可打开对应文件页 | 每段录音的作者和许可请查阅各自的文件页 |

**许可范围**　[拾词的 MIT 许可证](LICENSE) 适用于原创代码和示例。分发第三方资源时，请按各自条款保留版权、许可和必要的修改说明。详见 [第三方声明](THIRD_PARTY.md)。
