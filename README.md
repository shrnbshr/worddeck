# 拾词 · Worddeck

简体中文界面的静态英语闪卡应用。点击翻面，左滑标记「不记得」，右滑标记「记得」。支持深浅主题、撤销、每日新词计划和 FSRS 间隔复习。

## 本地运行

在仓库根目录运行以下命令，使用浏览器打开 [本地页面](http://127.0.0.1:8000/)。

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

无构建步骤。部署时将 dist 作为站点根目录，并确保服务器使用 JavaScript MIME 类型提供 .mjs 文件。

## 词库与复习

仓库只含六个原创示例词，录音索引初始为空。首页可导入 UTF-8 文本，每行一个单词与释义，用逗号或制表符分隔。

```text
orbit,轨道
observe,观察
```

每日目标按设备当地日期跨词库累计新词。每轮最多 20 词。复习另计，调整目标不会改写已有 FSRS 记录。键盘可用空格翻面、左右键判词。

## 数据与隐私

设置、导入词库和学习进度保存在当前浏览器的 localStorage 中，无账号或同步后端。清除站点数据会丢失进度。配置可选录音后，播放会向 Wikimedia 发出网络请求。请勿提交个人词表、进度、浏览器存储、令牌或部署配置。

## 可选构建脚本

仅处理已有的本地数据文件，无自动下载。先核实来源及许可，在单独的工作副本运行。脚本会覆盖 dist/data 下的目录或索引文件，不应将产物随框架提交。

- scripts/build_data.py 接收一个目录，内含 CETVocabulary 的 reranked.json、ECDICT 的 ec.csv 及对应的 cet-license.txt 和 ecdict-license.txt。
- scripts/build_pronunciations.py 接收 Kaikki 英语词典的 JSONL gzip 文件，按词库筛选 Wikimedia 录音路径。

## 许可

[原创代码和示例采用 MIT](LICENSE)。第三方资源和可选数据各自授权，详见 [第三方声明](THIRD_PARTY.md)。

作者 [@shrnbshr](https://github.com/shrnbshr)
