# 星光相册 · Starlight Christmas Tree

一棵可以旋转的圣诞树，上面挂着 6 张海边拍立得、4 张贺卡和 4 个玩具。点亮树顶的星星，雪夜里的树会变成一颗爱心。打开信封，可以读到泰戈尔《飞鸟集》节选。

<p align="center"><img src="preview.jpg" width="300" alt="金色星星下的圣诞树，挂着海边照片、花环、热可可杯、礼盒和相机"></p>

## 打开相册

下载 [index.html](https://github.com/concealme/starlight-christmas-tree/raw/refs/heads/main/index.html)，用支持 WebGL 的浏览器打开。图片和脚本已内嵌，桌面和手机共用同一份文件，可离线浏览。公开版无背景音乐。

| 操作 | 效果 |
| --- | --- |
| 左右拖动、上下拖动 | 旋转圣诞树、调整俯仰角 |
| 双指缩放或滚动鼠标滚轮 | 拉近或拉远画面 |
| 轻点树身空隙 | 散开粒子，点「还原圣诞树」复原 |
| 点拍立得 | 放大查看，左右滑动切换，下滑关闭 |
| 点贺卡，再点卡面 | 翻面、展开或合上 |
| 点花环、热可可杯 | 玩具轻轻摇摆 |
| 点礼盒或相机 | 放大后再次点击，打开礼盒或触发闪光 |
| 点树顶星星，再点信封 | 打开爱心和信件 |

## 修改和构建

使用 Node.js，已在 v24 上验证。无需安装依赖。在仓库根目录执行以下命令。

```sh
node build.mjs
node check-cards.cjs
```

构建会更新根目录的 index.html，并生成手机版及 iPhone 模拟预览页。后两份为本地预览文件，无需提交。每次重新加载都会随机安排挂点。

- **换照片**　替换 [demo-src/photos](demo-src/photos) 中的 01.jpg 至 06.jpg，并在 [framing.json](demo-src/photos/framing.json) 调整裁切中心。横纵坐标均按图像宽高的比例填写。
- **换卡片**　按 [cards.json](demo-src/card/cards.json) 中的目录与格式替换对应图片。保留原有 ID 和数量，避免影响布局和交互。
- **换玩具**　替换 [demo-src/toys](demo-src/toys) 中的透明 PNG，保持文件名不变。
- **换信件**　编辑 [letter.txt](demo-src/letter.txt)。首段为标题，末段为署名，段间空一行，段内换行会保留。
- **检查公开内容**　修改后检查源码和生成的 HTML。即使删除源图片，旧 HTML 内仍可能有图片副本，请重新构建再分享。

## 素材说明

海边照片来自 [Pinterest「旅行海边」搜索结果](https://www.pinterest.com/search/pins/?q=%E6%97%85%E8%A1%8C%E6%B5%B7%E8%BE%B9&rs=typed)。信件为泰戈尔 [Stray Birds](https://www.gutenberg.org/files/6524/6524-h/6524-h.htm) 第 1、48、113、124、142 首的中文译写。

示例照片、卡片和玩具图像的权利归各自权利人所有。第三方图片的公开分发及再使用授权尚未核实，使用时请自行确认授权或替换为自己的素材。
