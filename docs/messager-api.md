# fabui.Messager API

`fabui.Messager` 是 FabUI core 內建的 pure JavaScript singleton 訊息服務。API 與 Default 視覺參考 [jQuery EasyUI Messager](https://www.jeasyui.com/documentation/messager.php)，但不依賴 jQuery 或 EasyUI runtime；Alert／Confirm／Prompt／Progress 直接共用 `fabui.Window`，動作按鈕共用 `fabui.Button`。

Messager 不需要 `new`：

```js
fabui.Messager.alert('提示', '資料已儲存', 'info');
```

## Alert

```js
fabui.Messager.alert(
  '警告',
  '請先完成必填欄位',
  'warning',
  function() {
    console.log('OK');
  }
);
```

支援 `error`、`question`、`info`、`warning`。也可傳入設定物件：

```js
var alertWindow = fabui.Messager.alert({
  title: '提示',
  msg: '處理完成',
  icon: 'info',
  locale: 'zh-TW',
  fn: function() {}
});
```

## Confirm

```js
fabui.Messager.confirm('確認', '確定要刪除嗎？', function(result) {
  if (result) {
    // Confirmed
  }
});
```

OK 回傳 `true`，Cancel、Escape 或右上角關閉回傳 `false`。

### 自訂確認按鈕

`confirm(options)` 的 `buttons` 為非空陣列時，依序建立 FabUI Button，取代內建的確定及取消。省略或傳入空陣列時沿用原有雙按鈕。`alert` 和未啟用 `fields` 的 `prompt` 不使用此選項。

```js
const dialog = fabui.Messager.confirm({
  title: '選擇顯示方式',
  msg: '要以哪種幣別顯示？',
  closable: false,
  buttons: [{
    text: '原幣', width: 70, iconCls: 'icon-ok',
    onClick() {
      console.log('原幣');
      fabui.Messager.close(dialog);
    }
  }, {
    text: '本幣', width: 70, disabled: true,
    onClick() {
      console.log('本幣');
      fabui.Messager.close(dialog);
    }
  }, {
    text: '取消', width: 70,
    onClick() { fabui.Messager.close(dialog); }
  }]
});
```

| 按鈕設定 | 行為 |
| --- | --- |
| `text` / `iconCls` | 顯示指定文字及圖示類別。切換語系時保留自訂文字。 |
| `width` | 沿用 Button 寬度格式，數字單位為 px。可小於預設按鈕最小寬度。 |
| `disabled` | 預設 `false`。設為 `true` 時跳過鍵盤焦點，滑鼠和鍵盤均無法啟動。 |
| `onClick(button, e)` | 沿用 Button 回呼，`this` 指向按鈕元素。可自行處理動作並保持視窗開啟。 |

初始焦點在第一個可用按鈕。全部停用時焦點留在視窗。Tab 和 Shift+Tab 沿用 Window 的焦點循環。Enter 和空白鍵啟動聚焦的按鈕，Enter 不直接送出肯定結果。

按鈕本身不會自動關閉或執行 `fn`。`fabui.Messager.close(dialog)` 沿用 `fn(false)`，明確傳入 `close(dialog, true)` 才回報 `fn(true)`。可在各自的 `onClick` 區分多種動作。Escape、右上角關閉和 `closeAll()` 沿用取消流程，不會觸發自訂按鈕。`onClose(dialog)` 在關閉時執行一次。直接 `dialog.dispose()` 僅釋放資源。

## Prompt

```js
fabui.Messager.prompt({
  title: '輸入',
  msg: '請輸入名稱：',
  value: 'FabUI',
  selectOnOpen: true,
  placeholder: '名稱',
  fn: function(value) {
    console.log(value);
  }
});
```

OK 回傳輸入文字；Cancel、Escape 或關閉回傳 `null`。

`selectOnOpen` 預設 false。設為 true 時會在設定 value、完成視窗配置及聚焦後全選一次。文字可直接輸入取代。Enter 確認，`closeOnEscape:true` 時 Esc 取消。

### 使用 EditBox 欄位

使用 `icon: 'question'` 時，單一無標籤的 EditBox 在輸入列水平置中，隨視窗及欄位寬度調整。適用於在原生輸入框上初始化的 EditBox，以及只有一欄的 `fields`。多欄、帶標籤的欄位和其他圖示保留原排版。

傳入非空的 `fields` 陣列後，Prompt 會依序建立並管理每個 EditBox。每欄的 `name` 必須是非空白且不重複的字串。其餘設定沿用 [EditBox](./editbox-api.md)，例如 `editor`、`label`、`labelWidth`、`width`、`height`、`value`、`charcase`、`mask`、`autoUnmask`、`readonly`、`required` 及 `multiline`。欄位逐列排列，標籤和輸入框放不下時會換行。多欄建議搭配 `height: 'auto'`。

```js
const dialog = fabui.Messager.prompt({
  title: '對話框',
  msg: '選擇字型',
  icon: 'question',
  border: 'thin',
  width: 300,
  height: 'auto',
  fields: [{
    name: 'font',
    editor: 'combo',
    width: 200,
    editable: false,
    required: true,
    valueField: 'id',
    textField: 'text',
    data: [{ id: 'a', text: '字型一' }, { id: 'b', text: '字型二' }]
  }],
  fn(values) {
    if (values !== null) console.log(values.font);
  }
});
```

- 確定時，`fn` 收到以各欄 `name` 為鍵、`getValue()` 為值的物件。單一欄位也回傳物件。取消、Esc 或關閉回傳 `null`。省略 `fields` 或傳入空陣列仍回傳原本的字串或 `null`。
- `fields` 的文字欄位設為 `multiline: true` 時，初始值、`setValue()`、輸入和貼上的換行及連續空白行均保留。`getText()`、`getValue()` 和送出結果使用瀏覽器 textarea 的換行格式 `\n`。
- 預設按鈕下，單行輸入按 Enter 會驗證送出。已展開的日期或下拉面板先處理按鍵，多行欄位保留 Enter 換行。驗證不通過時保留視窗和輸入內容，聚焦第一個錯誤欄位。唯讀及停用欄位保留資料值，略過驗證。
- 自訂 `buttons` 沿用確認視窗的按鈕規格。此時輸入欄的 Enter 不會自動送出。由按鈕 `onClick` 呼叫 `fabui.Messager.close(dialog, true)` 驗證送出，或 `fabui.Messager.close(dialog, false)` 取消。
- 建立前呼叫 `onBeforeOpen(options)`，回傳 `false` 時不建立視窗且 `prompt` 回傳 `null`。初始排版和聚焦完成後呼叫 `onOpen(dialog)`。一般關閉時先呼叫 `fn`，再呼叫 `onClose(dialog)`，最後釋放內建欄位。直接 `dispose()` 只釋放資源。自行建立的外部 EditBox 仍由呼叫端負責釋放。

## Toast

```js
var toast = fabui.Messager.show({
  title: '通知',
  msg: '四秒後自動關閉',
  showType: 'slide',
  timeout: 4000
});
```

| Option | 預設值 | 說明 |
| --- | ---: | --- |
| `showType` | `slide` | `slide`、`fade`、`show`。 |
| `showSpeed` | `600` | 顯示動畫時間，毫秒。 |
| `width` / `height` | `250` / `100` | Toast 尺寸。 |
| `title` / `msg` | `''` / `''` | 標題與訊息。 |
| `timeout` | `4000` | 自動關閉時間；`0` 表示不自動關閉。 |
| `style` | `{ right:16, bottom:16 }` | `left`、`right`、`top`、`bottom` CSS 位置。 |
| `gap` | `10` | 多個預設位置 Toast 的垂直間距。 |
| `closable` | `true` | 顯示右上角關閉。 |
| `html` | `false` | 預設使用安全純文字；明確為 `true` 才解析 HTML。 |

預設 Toast 位於右下角，多個 Toast 會自動向上堆疊。Viewport resize listener 只在 Toast 存在期間綁定。

## Progress

```js
fabui.Messager.progress({
  title: '請稍候',
  msg: '正在載入資料…',
  value: 0,
  interval: 0
});

var bar = fabui.Messager.progress('bar');
bar.setValue(50).setText('50 / 100');

fabui.Messager.progress('close');
```

`interval` 預設為 `300`，會依間隔自動增加 10%，超過 100% 後回到 0；設為 `0` 可停用自動更新並自行操作 bar。`value` 預設為 `0`，設為 `null` 時使用 indeterminate 動畫；數值會限制在 `0` 到 `100`。`bar` 提供 `getValue()`、`setValue(value)`、`setText(text)`。

## 共用 Dialog options

| Option | 預設值 | 說明 |
| --- | ---: | --- |
| `ok` / `cancel` | `Ok` / `Cancel` | 動作按鈕文字；未覆寫時會依 locale 顯示。 |
| `width` / `height` | 提示框與標準確認框 `'auto'` / `'auto'`，其他 `360` / `180` | 提示框與標準確認框可分別指定寬高。其他對話框的高度也可指定 `'auto'`。 |
| `border` | `true` | 直接傳給 Window，支援 true、false、'thin'。 |
| `closeOnEscape` | `true` | Esc 取消，與控制右上角按鈕的 closable 分開。 |
| `restoreFocus` | 跟隨 modal | 沿用 Window 的關閉焦點設定。 |
| `modal` | `true` | 是否顯示 modal mask。 |
| `draggable` | `true` | 是否允許拖曳。 |
| `resizable` | `false` | 是否允許縮放。 |
| `closable` | `true` | 是否顯示關閉按鈕。 |
| `animate` | `true` | 沿用 Window 動畫開關。 |
| `theme` | `inherit` | 相容用 theme metadata；實際配色由外部 Theme CSS 決定。 |
| `locale` | `en` | `en`、`zh-TW`、`zh-CN`。 |
| `html` | `false` | 訊息預設以 `textContent` 顯示。 |
| `windowIconCls` | `''` | Window 左上角 icon，統一使用 `icon-xxx`。 |
| `okIconCls` / `cancelIconCls` | `icon-ok` / `icon-cancel` | Footer Button icon。 |

## 提示框與標準確認框的自動寬高

`alert` 和使用內建確定及取消按鈕的 `confirm`（包含 `buttons: []`）會量測標題、圖文與按鈕所需寬度，再依換行結果計算高度。預設最小尺寸為 240 × 130px，外框受可視範圍限制。明確指定的寬、高只固定該方向，另一方向仍可自動調整。若已變更 `Messager.defaults.width` 或 `Messager.defaults.height`，省略該項時沿用設定，傳入 `'auto'` 可改回自動量測。

## 自動高度

```js
fabui.Messager.confirm({
  title: '對話框',
  msg: '第一行<br>第二行<br>第三行<br>第四行',
  html: true,
  height: 'auto',
  border: 'thin',
  closable: false,
  closeOnEscape: true,
  fn: accepted => console.log(accepted)
});
```

Alert、Confirm 和 Prompt 的 `height:'auto'` 依實際排版量測含標題、圖示、換行、輸入框及底列的外框，沿用 minHeight，限制於 viewport 中並置中。內容超高時本文可捲動。純文字保留換行，HTML 請只傳可信內容。Prompt 及自訂按鈕的 Confirm 未指定高度時保留 180px。

## 管理方法

| Method | 說明 |
| --- | --- |
| `setTheme(theme)` | 更新預設與目前 Messager 的相容 theme 狀態，不切換 CSS。 |
| `setLocale(locale)` | 設定後續 Messager 的預設語系。 |
| `close(handle, result?)` | 關閉回傳的 Window handle；Confirm 可用 `result` 指定結果。 |
| `closeAll()` | 關閉全部 Dialog、Toast 與 Progress。 |
| `activeDialogs()` | 取得目前 Alert／Confirm／Prompt Window 陣列。 |
| `activeToasts()` | 取得目前 Toast Window 陣列。 |

所有建立方法都會回傳共用的 `fabui.Window` instance，可使用 `window()`、`body()`、`setTheme()`、`isOpen()` 等既有 Window API。回傳 handle 另提供 `messager` 狀態與 `closeMessage(result)`。

## Keyboard 與 accessibility

- Dialog 建立後會聚焦第一個動作按鈕；Prompt 聚焦輸入框。
- `Enter` 執行 OK。
- `Escape` 預設可在 `closable:false` 時取消。要禁止 Esc，請另設 `closeOnEscape:false`。
- `Tab`／`Shift+Tab` 將焦點保留在 modal Dialog 內。
- Dialog 沿用 Window 的 `role="dialog"`、`aria-modal`、標題與 modal mask。
- 訊息 icon 使用集中在 `src/fabui.icon.css` 的 `icon-info`、`icon-warning`、`icon-question`、`icon-error`。
