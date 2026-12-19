# fabui.Window API

`fabui.Window` 是 FabUI core 內建的 pure JavaScript 浮動視窗元件。API 與視覺參考 jQuery EasyUI Window／Default theme，但不依賴 jQuery、EasyUI、draggable 或 resizable runtime。

Window 與 Panel 共用各 theme 的工具圖示。內建狀態 icon 不顯示 hover 效果，但保留鍵盤 `focus-visible` 提示。

正式 source 與 build 不依賴本機參考用的 `res/`。

Window 摺疊後只保留標題列。`border: 'thin'` 且有標題列時，摺疊高度依實際標題列高度、上下內距與邊框計算，預設為 32 + 1 + 1 = 34px。一般邊框、無框與無標題列維持 38px 的摺疊最小高度。展開時恢復原本設定的高度。

## 建立 Window

```html
<div id="customerWindow">
  Window content
</div>
```

```js
var win = new fabui.Window('#customerWindow', {
  title: '客戶資料',
  iconCls: 'icon-window',
  width: 600,
  height: 400,
  modal: true,
  constrain: true,
  locale: 'zh-TW'
});
```

Window 會保留原本 host element 作為 body。`destroy()`／`dispose()` 後，host 會回到原本 DOM 位置並還原原始 class 與 inline style。

## Options

| Option | 預設值 | 說明 |
| --- | ---: | --- |
| `title` | `New Window` | 標題文字。 |
| `width` / `height` | `600` / `400` | Window 外框尺寸。可使用數字像素或百分比字串，例如 `width: "60%", height: "50%"`。高度也接受 `'auto'`。 |
| `customBody` | `false` | 設為 `true` 時保留內容區本身的 display、overflow、內距、背景與文字顏色。Window 仍管理外框、內容邊框、標題、工具、遮罩和頁尾。 |
| `left` / `top` | `null` / `null` | 初始位置；未指定時置中。 |
| `minWidth` / `minHeight` | `200` / `100` | 縮放下限。 |
| `zIndex` | `9000` | 初始堆疊基準；點擊或開啟時自動提高。 |
| `draggable` | `true` | 可拖曳標題列移動。 |
| `resizable` | `true` | 可從四邊與四角縮放。設為 `false` 時不建立縮放把手，邊緣沿用下方元素的游標與滑鼠操作。 |
| `shadow` | `true` | 顯示陰影。 |
| `modal` | `false` | 顯示遮罩並阻擋背景操作。 |
| `restoreFocus` | `null` | 預設跟隨 modal。true 會在關閉或釋放時將焦點還給開啟前的元素，false 關閉此功能。 |
| `border` | `true` | `true`、`false` 或 `thin`。薄框標題列高 32px，標題行高 20px，下方有 1px 分隔線。Material Blue 的一般框視窗含標準操作列時，展開的標題列高 47px，標題行高 40px，視窗外框高度不變。 |
| `inline` | `false` | `true` 時留在原本 parent；否則移至 `document.body`。 |
| `fixed` | `false` | 使用 fixed positioning。 |
| `constrain` | `false` | 將移動與縮放限制在 viewport 或 inline parent 內。 |
| `collapsible` | `false` | 顯示收合工具。啟用後收合／展開會使用過渡動畫。 |
| `minimizable` | `false` | 顯示最小化工具。啟用後預設縮成約 220×38px 並停靠可用範圍左下角，工具會切換成還原。 |
| `minimizeTarget` | `null` | 可傳入 Element、selector、`{ left, top, width, height }` 或回傳其中任一值的 function；設定後最小化與還原動畫會精確對應該目標矩形。 |
| `maximizable` | `true` | 顯示最大化／還原工具。 |
| `closable` | `true` | 顯示關閉工具。 |
| `closed` | `false` | 建立後保持關閉。 |
| `noheader` | `false` | 隱藏標題列。 |
| `iconCls` | `''` | 左上角標題 icon class，統一使用 `icon-xxx`，例如 `icon-window`。 |
| `cls` | `''` | 加到 Window 外框的自訂 class。 |
| `animate` | `true` | 最大化／還原、最小化／重新開啟與收合／展開是否使用過渡動畫。 |
| `animationDuration` | `180` | 狀態過渡時間，單位為毫秒。系統偏好減少動態效果時自動停用。 |
| `tools` | `null` | 自訂 `{ iconCls, text, title, ariaLabel, onClick }` 工具陣列。 |
| `footer` | `null` | Footer element 或純文字。一般框與薄框的標準按鈕列預設靠右，間距 5px。單列 30px 按鈕在一般框占 42px，薄框占 44px。一般框使用 5px 內距，上框與內容下框重合。標準列使用不帶屬性的 div，直接放入已初始化的 FabUI Button。有標題的一般框視窗使用各主題的操作列配色，保留 customStyle、plain、outline、selected 按鈕的原有外觀。自訂排列、混合內容、無框、Dialog 與 Messager 保留原有配置。省略 footer 時不佔空間。 |
| `theme` | `inherit` | 相容用 theme metadata；實際配色由外部 Theme CSS 決定。 |
| `locale` | `en` | `en`、`zh-TW`、`zh-CN`。 |
| `messages` | `null` | 覆寫工具按鈕的多語系文字。 |

## 尺寸與百分比

明確設定 `height: 'auto'` 時，視窗依內容、標題、頁尾、邊框及內距決定高度，支援換行與非同步內容增減。最低高度沿用 `minHeight`，最高以 viewport 或 inline 父容器的可用高度為限。超高時內容區可捲動，`customBody: true` 的自訂 overflow 優先。自動高度以實際像素寫入 `options.height`，內容造成外框高度改變時，下一次畫面更新會以最新尺寸觸發一次 `onResize`，避免回呼改動內容而造成觀察迴圈。關閉與釋放時取消待發通知。

只調寬度、重新開啟或還原都會保留自動高度。手動拖曳改變高度會改用像素，`resize({ height: 'auto' })` 可恢復自動高度。

固定 `height` 已包含外框、標題與底列。底列按鈕翻譯或換行時，可用內容高度隨底列調整，外框維持指定高度。`center()` 依外框尺寸置中。

原始元素的行內寬高可提供初始尺寸，建構選項優先。Window 接管寬度後，body 會填滿扣除外框邊線與 padding 的空間。百分比可用在行內樣式、建構選項和 `resize()`，一般視窗以瀏覽器可用寬高為基準，`inline: true` 以父元素的 `clientWidth` 和 `clientHeight` 為基準。百分比換算後四捨五入，沿用 `minWidth`、`minHeight` 與 `constrain`。`options.width`、`options.height` 和 `onResize` 仍提供像素值。

```js
const win = new fabui.Window('#customerWindow', { width: '60%', height: '50%' });
win.resize({ width: '75%' });
win.resize(480, 320);
```

`maximize()` 會讓固定像素和百分比視窗都從 `(0, 0)` 填滿可用區，並追蹤瀏覽器尺寸。`inline: true` 改為追蹤父容器，父容器應提供定位基準，例如 `position: relative`。實際寬高變化時，`onResize(sender, e)` 回報新的 `e.width` 和 `e.height`。最小化後第一次 `restore()` 返回當前可用區，從最大化還原時才回到原本的位置與大小。關閉或釋放會停止追蹤。

百分比視窗在開啟期間會跟隨可用空間調整，關閉後再次開啟或還原時會重新換算。拖曳調整大小或改用像素時，只有變更的方向會改為固定尺寸。手動移動視窗後保留指定位置，呼叫 `center()` 可恢復置中。

## Properties 與 DOM getters

| 名稱 | 說明 |
| --- | --- |
| `options` | 目前完整 options 與 `closed`、`collapsed`、`minimized`、`maximized` 狀態。 |
| `hostElement` | 原始內容 element。 |
| `window()` / `panel()` | Window 外框 element。 |
| `header()` / `body()` / `footer()` | 對應 DOM element。 |
| `isOpen()` | Window 可見且未最小化時回傳 `true`。 |

## Methods

所有 setter 與操作 methods 都回傳 Window instance。

| Method | 說明 |
| --- | --- |
| `open(force?)` / `close(force?)` | 開啟或關閉；`force === true` 略過 before callback。 |
| `destroy(force?)` / `dispose()` | 解除 listeners、registry、mask 與 DOM wrapper，並還原 host。 |
| `move({ left, top })` | 移動 Window。 |
| `resize(width, height)` / `resize({ width, height })` | 調整尺寸。 |
| `center()` / `hcenter()` / `vcenter()` | 完整、水平或垂直置中。 |
| `collapse()` / `expand()` | 收合或展開內容。 |
| `minimize()` / `maximize()` / `restore()` | 最小化至 `minimizeTarget` 或預設左下角、最大化，或還原最小化／最大化前的尺寸與位置。 |
| `bringToFront()` | 提高 Window 與 modal mask 的 z-index。 |
| `setTitle(title)` | 更新標題。 |
| `setIcon(iconCls)` | 更新左上角標題 icon；傳入 `''` 可移除。 |
| `setContent(content)` | 寫入純文字或 DOM Node。 |
| `setTheme(theme)` | 更新相容 theme 狀態，不載入或切換 CSS。 |
| `setLocale(locale, messages?)` | 切換工具按鈕語系。 |
| `on(name, listener)` / `off(name, listener?)` | 訂閱或解除 Window event。 |

## Events

Constructor callback 使用 `onBeforeOpen`、`onOpen` 形式；`on()` 使用小寫名稱，例如 `win.on('move', handler)`。

| Event | Detail |
| --- | --- |
| `beforeopen` / `open` | Window 開啟。 |
| `beforeclose` / `close` | Window 關閉。 |
| `beforedestroy` / `destroy` | Window 銷毀。 |
| `beforecollapse` / `collapse` | 收合。 |
| `beforeexpand` / `expand` | 展開。 |
| `move` | `{ left, top, window }` |
| `resize` | `{ width, height, window }` |
| `minimize` / `maximize` / `restore` | 對應狀態完成。 |

所有 `before*` callback 或 listener 回傳 `false` 都會取消該次操作。縮放期間只更新虛線預覽框，不改變實際 Window 或內容尺寸；`pointerup` 才一次提交新位置與尺寸並觸發 `Resize`，`pointercancel` 會放棄預覽。拖曳與縮放所需的 document pointer listeners 只在互動期間綁定，完成、取消或 dispose 時立即解除。

## 焦點與鍵盤

```js
const dialog = new fabui.Window('#help', {
  closed: true,
  modal: true,
  restoreFocus: true
});
dialog.open();
dialog.close();
```

首次開啟和關閉後重開時保存原焦點。重複 open、最大化、最小化、收合及還原保留原紀錄。最上層 modal 的 Tab、Shift+Tab 在視窗內循環，沒有可用項目時焦點停留在外框。close、destroy 和 dispose 均支援多層返回，優先保留回呼選定的其他焦點或後開的視窗。原元素已移除、隱藏或停用時略過，恢復時使用 preventScroll。非 modal 預設不改變關閉後焦點。
