# 青島八大關 · 海濱漫遊

從花石樓外的海濱步道出發，沿著石牆繞進銀杏樹下，再穿過公主樓的庭園，走到第二海水浴場。四個景點位於同一個 Three.js 場景，可以一路步行，也能升高視角從海上回望。

**直接體驗**　用支援 WebGL 2 的現代瀏覽器開啟離線版 `Badaguan.html`。這個檔案已包含程式、模型、材質、字型與授權資料。若瀏覽器無法建立 WebGL 2 畫面，請確認已啟用硬體加速。

## 建議路線

1. 在花石樓前開啟右上角的環境音。走近石階看圓塔、拱窗與門廊，再轉身看太平灣的帆船倒影。
2. 按 `2` 前往居庸關路，沿銀杏大道往前。按 `M` 可在示意圖上查看所在位置和方向，也可直接點選公主樓。
3. 在右上角選擇「黃昏」，再按 `4` 前往第二海水浴場，視角會朝向落日。走近水線旁的海鷗，牠們會振翅飛往另一段沙灘。
4. 切到「入夜」，按 `1` 回到花石樓，按 `P` 儲存一張沒有介面的夜景。

單獨切換時段會保留你原本的視角。若已在沙灘上，切換至黃昏後按 `R` 也能面向落日。

## 操作

| 動作 | 操作方式 |
| --- | --- |
| 前後左右移動 | `W`、`A`、`S`、`D`。按住 `Shift` 加速 |
| 環視與俯仰 | 滑鼠左鍵拖曳或方向鍵 |
| 降低、升高視角 | `Q`、`E` 或按住滑鼠中鍵上下拖曳 |
| 步行、平移 | 點擊地面、滾動滾輪，或按住滑鼠右鍵拖曳 |
| 地圖與景點 | `M` 開啟地圖，`1` 到 `4` 前往景點，`R` 回到當前景點的觀景位置 |
| 朝北 | 點擊右下角的指南針 |
| 拍照 | 按 `P` 或點選相機，預覽後按「儲存照片」下載 PNG |
| 畫面與說明 | `H` 切換介面，`?` 查看操作說明，`Esc` 關閉視窗或恢復介面 |

**觸控**　左側拖曳移動，右側拖曳環視，雙指在右側上下滑動可調整高度。輕點地面即可走向該處。點選左下方箭頭或導覽地圖可切換景點。

環境音預設關閉，開啟後會依照距離調整海浪與林間聲響。網頁會配合系統的「減少動態效果」設定暫停環境動畫，仍可自行移動與切換時段。

## 景觀取材

本作選取深秋時節的紅瓦、花崗岩牆、金黃銀杏和沿岸礁石。建築輪廓與景點取材自[青島市公布的八大關建築資料](https://www.qingdao.gov.cn/zwgk/xxgk/whly/gkml/gzxx/202601/t20260126_10481040.shtml)，街道植栽參考[居庸關路秋景](https://news.qingdaonews.com/wap/2024-11/06/content_23618006.htm)，沙灘和石堤則參考[第二海水浴場資料](https://www.qingdao.gov.cn/zwgk/xxgk/whly/gkml/gzxx/202606/t20260616_10636451.shtml)與[海灣照片](https://you.ctrip.com/sight/qingdao5/5086.html)。

這是可漫遊的戶外景觀重建。為方便短程步行，街廓、建物位置和海岸線有調整，景點距離經過壓縮。時段、日照、潮水與聲音均為模擬。建築開放至外部門廊，地圖僅供場景內導覽。

## 開發與封裝

使用 Node.js 24 或 22.12 以上的 22.x 版本及 npm。若使用 nvm，可在專案根目錄執行 `nvm use`。所有執行時資產均在專案內，初次安裝依賴後即可在本機開發。

```sh
npm ci
npm run dev
```

開啟終端機顯示的本機網址。開發與預覽伺服器預設只在 `127.0.0.1` 監聽。

| 指令 | 產出 |
| --- | --- |
| `npm run build` | 在 `dist/` 建立靜態網站，將整個目錄的內容放到同一網站目錄即可，支援子路徑 |
| `npm run preview` | 以本機 HTTP 伺服器預覽 `dist/` |
| `npm run offline` | 重新建置靜態網站，並將所有資產內嵌至 `release/Badaguan.html` |
| `npm test` | 測試地形、碰撞、景點視角、地圖、海面反射、幾何資料與海鷗行為 |

直接從檔案系統開啟時請使用 `release/Badaguan.html`。原始碼與 `dist/` 內的 `index.html` 透過開發伺服器或靜態網站伺服器提供。

### 瀏覽器驗證

檢查使用 Playwright Chromium。可執行 `npx playwright install chromium` 安裝相符的版本，或以 `CHROME_BIN` 指定本機 Chromium 的絕對路徑。先執行 `npm run offline`，再依序執行下列指令。在這台共用主機上，每次啟動瀏覽器都需透過 heavy-gate，請把目錄改成實際絕對路徑。

```sh
cd /absolute/project && ~/.codex/bin/heavy-gate -l bd-controls -- npm run check
cd /absolute/project && ~/.codex/bin/heavy-gate -l bd-touch -- npm run touch
cd /absolute/project && ~/.codex/bin/heavy-gate -l bd-release -- npm run check:release
```

各檢查只使用一個瀏覽器，結束時會關閉瀏覽器和臨時本機伺服器。截圖儲存在 `.checks/`。第三項檢查包含靜態子路徑、繪圖環境恢復、無網路開啟單檔、儲存照片與缺少 WebGL 2 時的提示。若已修改初始視角或景物，可透過同樣的 heavy-gate 指令執行 `npm run covers`，重新拍攝橫直版載入背景，然後重新封裝。

## 程式與素材

- `src/plan.js` 定義海岸線、石堤、地形及觀景位置。移動碰撞和地圖共用這些座標。
- `src/architecture.js`、`src/furniture.js`、`src/trees.js`、`src/land.js`、`src/headland.js` 與 `src/beach.js` 建立建築、街景、植栽與海岸。
- `src/light.js`、`src/sky.js`、`src/reflection.js` 和 `src/composer.js` 處理日照、陰影、海霧、波浪、倒影及靜止時的畫面快取。
- `src/walk.js`、`src/ui.js` 和 `src/audio.js` 處理漫遊、操作介面和環境音。

Three.js 採 MIT 授權，Noto 中文字型子集採 SIL OFL 1.1 授權。部分地表、礁石和天空素材來自 [Poly Haven 的 CC0 素材庫](https://polyhaven.com/license)。完整作者、素材網址及相關授權檔案列於 [public/credits.txt](public/credits.txt)。
