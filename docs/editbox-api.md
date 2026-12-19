# fabui.EditBox API

`fabui.EditBox` 是 FabUI core 內建的 pure JavaScript 編輯控件，以單一 class 取代原本分散的 TextBox、NumberBox、TimeBox、DateBox、ComboBox 公開入口。各模式共用 TextBox 視覺基準，日期時間模式由完整版 EditBox 提供。

EditBox 隨 `dist/fabui.*` 主 bundle 發佈，不需要也不再產生獨立的 `dist/editbox.*` 檔案。

Date EditBox 與 FabGrid 的日期 editor／Search Row 共用同一個內部 DatePopup。Calendar DOM、月份選單、鍵盤導覽、`Escape`、點擊外部關閉與 `.fui-calendar-*` 樣式皆以 EditBox 視覺為基準；DatePopup 不另外公開為 `fabui` API。Calendar 的 theme 色彩契約取自 `res/themes/*/calendar.css`，但 source、Demo 與 build 不依賴 `res/`。

Combo EditBox 與 FabGrid 的清單 editor／Search Row 共用同一個內部 ComboPopup。Option、group、active／selected 狀態、鍵盤導覽、寬度量測、`Escape`、點擊外部關閉與 `.fui-combobox-*` 樣式皆以 EditBox 視覺為基準；ComboPopup 不另外公開為 `fabui` API。資料載入、local／remote 過濾、多選與 Grid 值提交仍由各自的 editor adapter 管理。

Color EditBox 與 FabGrid 的顏色 editor／Search Row 也共用同一個內部 ColorPopup。色票、HSV、Alpha、pointer drag、`Escape`、點擊外部關閉與 `.fui-colorbox-*` 樣式皆以 EditBox 視覺為基準；ColorPopup 不另外公開為 `fabui` API。

## 載入方式

Browser global：

```html
<link rel="stylesheet" href="./dist/fabui.css">
<input id="amount">
<script src="./dist/fabui.min.js"></script>
<script>
  var amount = new fabui.EditBox('#amount', {
    editor: 'number',
    precision: 2
  });
</script>
```

Source mode：

```js
import fabui from './src/fabui.js';

var editBox = new fabui.EditBox('#name', {
  editor: 'text',
  charcase: 'upper'
});
```

## Editor 類型

`editor` 可設定：

- `text`：文字或多行文字。
- `number`：數字、最小值／最大值、精度、前後綴、千分位與可選的左右 Spinner。
- `time`：`99:99` 或 `99:99:99` 時間遮罩、標準 24 小時驗證與依游標段落調整的 Spinner。
- `datetime` 支援日期和 24 小時制時間，詳見下方 DateTimeBox 範例。
- `date`：日期；`mask: '9999/99'` 或 `'9999-99'` 時自動使用年月選擇模式。
- `combo`：本機或遠端選項、單選或多選。
- `color`：文字輸入支援 hex 與標準 CSS 顏色名稱；右側色塊按鈕開啟常用色盤，CSS 色名會保留原始文字。

未設定 `editor` 時，`select` 自動使用 `combo`，`input[type="number"]` 使用 `number`，`input[type="date"]`／`input[type="month"]` 使用 `date`，`input[type="color"]` 使用 `color`，其餘使用 `text`。時間模式請明確設定 `editor: 'time'`。

`text`、`combo`、`color` editor 的 `charcase: 'upper'`／`'lower'` 只轉換 ASCII 英文字母，中文、數字、空白及符號維持原值；`date`、`time`、`number` 不套用。

舊名稱保留為相容別名：

- `textbox` → `text`
- `numberbox`、`numeric` → `number`
- `timebox` → `time`
- `datebox`、`calendar` → `date`
- `datetimebox` → `datetime`
- `combobox`、`select`、`dropdown` → `combo`
- `colour`、`colorbox`、`colourbox` → `color`

所有模式都可使用 `icons`，而且與 FabGrid cell editor、Search Row 使用同一套 icon descriptor 語法：

```js
icons: [{
  iconCls: 'icon-refwin',
  title: '選擇參照',
  ariaLabel: '選擇參照',
  text: '',
  width: 28,
  align: 'right',
  keepFocus: true,
  onClick: function(args) {
    // Handle the icon click.
  }
}]
```

公開標準欄位為 `iconCls`、`title`、`ariaLabel`、`text`、`width`、`align`、`keepFocus` 與 `onClick`。`align` 預設為 `right`；EditBox 可用 `left` 將 icon 放到輸入框左側，FabGrid cell editor 與 Search Row 維持右側排列。舊 `className`／`iconClass`／`icon`、`label`、`click`／`handler` 只保留為相容別名，內部會先轉成標準欄位。

`iconCls` 可使用外部普通 CSS class 定義 `background` 或 `background-image`，不需要加上 `:root` 或 `!important`。

Color popup 與 FabGrid editor 共用同一個內部 ColorPopup，預設是 63 色加清除色彩的 8×8 精簡色盤，每格 20px。點選色票或清除色彩後會立即關閉 popup。`palette` 可自訂色票，空字串項目代表清除色彩，`colors` 保留為相容別名。自訂色票若使用標準 CSS 顏色名稱，選取後會保留原始名稱，不會強制轉成 hex。

所有 editor 類型的 `autoUnmask` 預設為 `false`。日期或年月預設保留遮罩字面值，例如 `2026/07/17` 與 `2026/07`；只有明確設定 `autoUnmask: true` 時，複製內容才會分別移除為 `20260717` 與 `202607`。

## 共用 options

| Option | 預設值 | 說明 |
| --- | ---: | --- |
| `editor` | 自動判斷 | `text`、`number`、`time`、`date`、`datetime`、`combo`、`combogrid`、`color` 或相容別名。 |
| `width` | `200` | 接受數字或 CSS 尺寸字串。百分比依父容器的可用寬度計算，圖示與下拉按鈕包含在總寬內。 |
| `height` | `30` | 控件高度；接受 number 或 CSS 尺寸字串。 |
| `value` | 原 element 值 | 初始值。 |
| `autoUnmask` | `false` | 所有 editor 類型預設保留遮罩字面值；明確設為 `true` 時移除遮罩。 |
| `charcase` | `''` | `text`、`combo`、`color` 可設為 `upper` 或 `lower`；只轉換 ASCII 英文字母，其他字元不變。`date`、`time`、`number` 不套用。 |
| `prompt` | element placeholder | 輸入提示文字。 |
| `cls` | `''` | 加在控件外層的自訂 class。 |
| `label` | `''` | 控件標籤。 |
| `labelWidth` | `80` | 標籤寬度。 |
| `labelPosition` | `before` | `before`、`after`、`top`。 |
| `labelAlign` | `left` | `left`、`center`、`right`。 |
| `multiline` | `false` | 使用多行輸入。 |
| `focusable` | `true` | 所有 editor 共用。設為 `false` 時，滑鼠操作保留原焦點，Tab 與 Shift+Tab 跳過欄位、附加按鈕與面板。呼叫 `focus()` 仍回傳 EditBox，但不移動焦點。 |
| `editable` | `true` | 是否允許鍵盤輸入；設為 `false` 仍可由 API 或下拉 panel 選值。 |
| `disabled` | `false` | 停用控件。 |
| `readonly` | `false` | 唯讀底色預設為 `#E2E2E2`，聚焦時維持原色，仍可選取及複製文字。 |
| `required` | `false` | 同步原始 element 的 required 狀態。 |
| `icons` | `[]` | Icon descriptor 陣列。單行 TextBox 右側功能圖示全部為 `icon-editor-f` 或設定 `overlay: true` 時，文字區延伸到圖示下方。混合一般功能圖示時仍為整組保留空間。 |
| `iconWidth` | `26` | 一般圖示置中，個別圖示的 `width` 優先。ComboBox、ComboGrid、DateBox 與 DateTimeBox 的觸發鈕預設寬 26px。數字與時間 Spinner 及 ColorBox 觸發鈕維持 28px。 |
| `buttonText` / `buttonIcon` | `''` | 輸入框旁的按鈕文字與 icon class。 |
| `buttonAlign` | `right` | 按鈕位置：`left` 或 `right`。 |
| `clearButton` | `false`，ComboGrid 為 `true` | 在右側圖示群最左端顯示 8×8px 清除圖示。ComboBox 清除鈕與箭頭同寬並置中，其他類型寬 18px。以絕對定位疊在輸入區末端，顯示與隱藏不改變文字區寬度。單行按鈕與輸入區等高。多行文字欄位的清除鈕與右側編輯圖示高 22px，中心距上框與標準單行欄位一致。文字超高時，浮動圖示向左讓出最右側捲軸的操作空間。一般文字清除圖案靠右，旁邊有其他圖示時留 1px，單獨顯示時留 4px。空值、唯讀、停用時隱藏，恢復可操作且有值時顯示，其他圖示的位置和索引不變。ComboBox 沿用 `clear()` 清空選值及原始欄位。預設會在清除後聚焦本欄。設定 `clearButton: { keepFocus: false }` 或 `focusable: false` 時，滑鼠清除保留原焦點。 |
| `clearButtonVisible` | `true` | 控制已建立的清除鈕是否允許顯示。設為 `false` 時，即使有值也隱藏。 |
| `onChange` | `null` | 值改變 callback。 |
| `onResize` | `null` | 尺寸改變 callback。 |
| `onClickIcon` | `null` | 點擊 icon callback。 |
| `onClickButton` | `null` | 點擊按鈕 callback。 |

右側圖示與 FabGrid 儲存格 editor、搜尋列使用相同方式疊在輸入底色上。一般透明度為 0.6，可操作的圖示在滑鼠移入時為 1，移開後即使面板仍開啟也會恢復。日期與清單按鈕保留主題底色，清除與一般自訂圖示的背景透明。

自訂功能圖示可逐一設定 `allowWhenReadonly: true`。預設唯讀時所有圖示不可用。停用時即使有此設定也不可操作。`editable: false` 只限制直接輸入，仍能下拉選值和清除。

```js
const reference = new fabui.EditBox('#reference', {
  editor: 'text',
  clearButton: true,
  icons: [{
    iconCls: 'icon-refwin',
    allowWhenReadonly: true,
    keepFocus: false,
    onClick: showDetails
  }]
});
reference.readonly(true);
```

### 動態切換遮罩與英文大小寫

```js
const input = document.querySelector('#code');
new fabui.EditBox(input, { editor: 'text', clearButton: true });
const box = fabui.EditBox.getControl(input);
box.setMask('9999/99/99', true).setValue('20261216');
console.log(box.getText(), box.getValue());
box.setMask('9999-99-99', false);
console.log(box.getValue());

const name = new fabui.EditBox('#name', { editor: 'text' });
name.setCharCase('upper').setText('abc123中文-xyz');
console.log(name.getValue());
name.setCharCase('lower');
name.setCharCase('').setValue('AbCd');
```

兩個方法均回傳原 instance，更新 `options()` 並保留焦點與選取範圍。單純調整設定不觸發 `change` 或 `onChange`。不適用的 editor 保持原狀。

日期、年月、日期時間及數字欄用鍵盤清空時，`options().value` 會在失焦前同步為空字串。提交時的 `onChange` 仍以最後提交值為舊值。清單、下拉表格及色彩欄位設定或清除後也會同步 `options().value`。多選清單使用與 `getValues()` 相同的鍵值陣列，清空時為 `[]`。

| editor | `setMask(mask, autoUnmask?)` | `getValue()` |
| --- | --- | --- |
| `text` | 也能初始化時給 `mask`。`9` 為數字、`A` 為 ASCII 字母、`*` 為英數，其他為字面值。日期與時間格式不會新增選擇面板。 | `true` 移除字面值，`false` 保留。複製選取範圍也遵循此設定。 |
| `date` | `9999/99/99`、`9999/99` 或對應連字號格式。年月會切換月份面板，切回日期時恢復原 `calendarMode`。 | 日期預設為 `yyyy-MM-dd`，`autoUnmask: true` 時為 `yyyyMMdd`。年月固定為 `yyyyMM`。 |
| `time` | `99:99` 或 `99:99:99`。完整時分轉為含秒時補零。 | `autoUnmask` 控制值與複製內容是否移除冒號。 |

省略第二個參數會保留原設定。`setMask(null)` 讓文字欄保留目前資料值並移除遮罩，日期與時間則分別恢復 `9999/99/99`、`99:99`。文字欄的部分輸入會保留，未填完整、無效日期或時間無法通過表單驗證。空值依 `required` 判定。

若遮罩無法容納目前內容，例如已有完整日期要改為年月，或 TimeBox 有非零秒數要改為時分，會拋出 `RangeError`，原值與設定均不變。DateBox 在有值時不可直接切換年月與日的精度。呼叫端可提示使用者先修正資料，再切換。中文組字完成後再切換文字遮罩。

`setCharCase('upper' | 'lower' | '')` 支援 `text`、`combo` 和 `color`。只轉換 ASCII 英文字母，組字完成後才處理輸入。清除設定只停止後續轉換。ComboBox 已選資料保留 `valueField`、原始列與選取關係，轉換顯示文字。可自由輸入的本機單選欄位也會轉換未對應選項的文字值。

### Number options

數字模式的輸入文字預設靠右。

| Option | 預設值 | 說明 |
| --- | ---: | --- |
| `min` / `max` | `null` | 最小值與最大值。 |
| `precision` | `null` | 小數位數；有效範圍為 0 至 20。 |
| `thousandsSeparator` | `false` | 使用千分位；`useThousandsSeparator`、`showThousandsSeparator` 為相容別名。 |
| `decimalSeparator` | `.` | 小數點字元。 |
| `groupSeparator` | `''` | 群組分隔字元；啟用千分位且未指定時使用逗號。 |
| `prefix` / `suffix` | `''` | 顯示於數字前後的文字。 |
| `parser` / `formatter` | `null` | 自訂值解析與顯示格式化 function。 |
| `filter` | `null` | 鍵盤字元過濾 function；回傳 `false` 阻止輸入。 |
| `spinner` | `false` | `true` 或 `'right'` 在右側顯示上下箭頭；`'left'` 顯示於左側。 |
| `increment` | `1` | 每次點擊 Spinner 或按 `ArrowUp`／`ArrowDown` 時增減的數值。 |
| `locale` | `en` | Spinner 的 title 與 ARIA 文字語系：`en`、`zh-TW`、`zh-CN`。 |

以上 Spinner options 同時適用於 FabGrid 的 number cell editor，例如 `editor: { type: 'number', spinner: true, increment: 1 }`。FabGrid Search Row 不顯示 Spinner。

```js
var quantity = new fabui.EditBox('#quantity', {
  editor: 'number',
  spinner: 'right',
  increment: 1,
  min: 0,
  max: 100
});

var offset = new fabui.EditBox('#offset', {
  editor: 'number',
  spinner: 'left'
});
```

### Time options

Time EditBox 的輸入文字預設靠左，只接受數字輸入並會自動補上冒號。時為 `00`–`23`，分與秒為 `00`–`59`；只有完整的 `24:00` 或 `24:00:00` 可作為上限。輸入不完整、`24:00` 以外的 24 時段或其他超出範圍內容時，原始 input 與顯示輸入框都會進入 invalid 狀態。

| Option | 預設值 | 說明 |
| --- | ---: | --- |
| `mask` | `99:99` | 可設為 `99:99` 或 `99:99:99`。 |
| `autoUnmask` | `false` | `getValue()` 與複製內容預設保留冒號；設為 `true` 時移除遮罩。 |
| `spinner` | `false` | `true` 或 `'right'` 在右側顯示上下箭頭；`'left'` 顯示於左側。 |
| `iconWidth` | `28` | Spinner 寬度。 |
| `locale` | `en` | Spinner ARIA 與 invalid 訊息語系：`en`、`zh-TW`、`zh-CN`。 |

Spinner 點擊或按 `ArrowUp`／`ArrowDown` 時，會依游標目前所在的時、分或秒段落增減；每段不超過自身合法範圍，調到 24 時會自動成為完整上限。

```js
var startTime = new fabui.EditBox('#start-time', {
  editor: 'time',
  mask: '99:99:99',
  spinner: true
});
```

### Date options

| Option | 預設值 | 說明 |
| --- | ---: | --- |
| `spinner` | `false` | `true` 或 `'right'` 在右側顯示上下箭頭，`'left'` 放在左側。啟用時取代日曆圖示，預設寬 28px，可透過 `iconWidth` 指定。 |
| `selectOnEnter` | `true` | 日期面板展開時，Enter 預設選取游標日期。設為 `false` 時只收合，保留輸入文字及值，空白仍為空白，方向鍵移動也不會套用日期。 |
| `mask` | `9999/99/99` | 日期遮罩；`9999/99`、`9999-99` 自動切換為年份／月份選擇 popup。 |
| `autoUnmask` | `false` | 預設儲存 `yyyy-MM-dd` 且複製時保留遮罩。明確設為 `true` 時，完整日期的資料值及整欄複製結果皆為 `yyyyMMdd`。 |
| `maskValueIncludesLiterals` | `null` | 未指定 `autoUnmask` 時，`false` 僅移除複製內容的字面值，日期仍儲存 `yyyy-MM-dd`。相容名稱為 `maskIncludesLiterals`、`maskLiteralsInValue`。 |
| `locale` | `en` | `en`、`zh-TW`、`zh-CN`。 |
| `firstDay` | `0` | 每週第一天，`0` 代表星期日。 |
| `showWeek` | `false` | 顯示週次。 |
| `showLunar` | `false` | 在國曆日期下方顯示農曆日期；初一會包含月份，例如 `六月 初一`。 |
| `theme` | `inherit` | 相容用 theme metadata；實際配色由外部 Theme CSS 決定。 |
| `weekNumberHeader` | `''` | 週次欄標題。 |
| `panelWidth` / `panelHeight` | `250` / `auto` | Popup 尺寸。 |
| `formatter` / `parser` | 內建 | Date 與文字的轉換 function。 |
| `validator` | `null` | 判斷日期是否可選的 function。 |
| `buttons` | `null` | 自訂 popup 底部按鈕。 |
| `sharedCalendar` | `null` | 與其他 date EditBox 共用 calendar 的容器 element 或 selector。 |
| `weeks` / `months` | locale | 自訂星期與月份名稱。 |
| `openCalendarText` | locale | 日期 icon 的輔助文字。 |
| `currentText` / `closeText` / `okText` | locale | 自訂 popup 按鈕文字。 |
| `yearText` / `previousYearText` / `nextYearText` | locale | 自訂年份選擇 popup 文字。 |
| `onSelect` / `onShowPanel` / `onHidePanel` | `null` | 日期選取與 popup lifecycle callbacks。 |

```js
var dateBox = new fabui.EditBox('#date', {
  editor: 'date',
  locale: 'zh-TW',
  showLunar: true
});
```

#### Enter 與表單跳欄

```js
const day = new fabui.EditBox(input, { editor: 'datebox', selectOnEnter: false });
```

`editor: 'date'` 與 `'datebox'` 都支援此設定。設為 `false` 且面板展開時，Enter 會呼叫 `hidePanel()`，觸發一次 `onHidePanel` 與 `hidePanel`，不觸發 `onSelect`、`select`、`onChange` 或 `change`。元件阻止表單預設送出，仍讓 `keydown` 冒泡給表單處理跳欄。面板已收合時，Enter 仍執行 `fix()`。滑鼠選日、Esc 及離焦驗證維持原行為。

#### 完整日期的顯示與儲存

```js
const day = new fabui.EditBox(input, { editor: 'date', autoUnmask: true });
day.setValue('2026-12-17', true);
console.log(day.getText(), day.getValue(), input.value); // 2026/12/17 20261217 20261217
day.setMask('9999/99/99', false);
console.log(day.getText(), day.getValue(), input.value); // 2026/12/17 2026-12-17 2026-12-17
```

日期可傳入八碼字串、連字號或斜線格式，以及本地 `Date` 物件。顯示由 `mask` 或 `formatter` 決定。完整日期的 `getValue()`、`options().value`、原始輸入欄位及表單序列化一致，唯讀欄位也會送出。清除後資料值為空字串。停用欄位依 HTML 表單規則略過。

`onChange(newValue, oldValue)` 使用目前的資料格式。`Form.load()`、`setValue(value, true)` 及 `setMask()` 均靜默更新。即使遮罩未變，`setMask(mask, true)` 也會更新資料格式。省略第二參數會沿用目前設定。

#### 年月微調器

```js
const month = new fabui.EditBox(input, {
  editor: 'date',
  mask: '9999/99',
  autoUnmask: true,
  spinner: true,
  clearButton: true,
  required: true,
  onChange(value, previous) {
    console.log(previous, value);
  }
});

month.setValue('202612', true);
console.log(month.getText(), month.getValue());
month.setValue('2027/01');
```

- `getText()` 顯示 `2026/12`，`getValue()` 回傳 `202612`。`autoUnmask` 只控制複製字面值，`setValue(value, true)` 靜默寫入。
- 點選年或月後，按上下鍵或點擊箭頭調整該段。年份調整保留月份，十二月再加一進入下一年一月。空白時第一次操作填入本機當月。按住 400 毫秒後每 100 毫秒微調一次，放開時不再多加一次。
- 左右鍵沿用瀏覽器游標移動。Enter 或離開欄位提交輸入，Tab 與 Shift+Tab 保留原有焦點順序。箭頭本身不加入 Tab 順序。F4、Alt+下鍵及 `showPanel()` 仍可開啟選擇面板。
- 月份須為 01 至 12。部分或無效輸入保留在欄位中，`Form.validate()` 回傳 `false`。選填欄位可留白。唯讀、停用時禁止微調。`clearButton: { keepFocus: false }` 可讓滑鼠清除保留原焦點。
- `spinner: false` 保留原日曆。日期遮罩 `9999/99/99` 也可按年、月、日微調，跨月遇到不存在的日期會取月底。動態 `setMask()` 沿用前述資料相容規則。`editor: 'datetime'` 仍使用原本的日曆及時間面板。

`setTheme(theme)` 保留相容狀態，但不會載入或切換 Theme CSS。完整規則請見 [Theme API](./theme-api.md)。

### 使用滑鼠選值時保留原欄位焦點

```js
new fabui.EditBox('#cmbSystype', {
  editor: 'combo',
  editable: false,
  focusable: false,
  selectOnNavigation: true
});
```

`focusable` 在建立時設定。上例點擊文字或箭頭可開關清單，滑鼠選取會照常更新原欄位、觸發選取與變更事件。焦點與文字選取範圍留在原本的欄位，清單不接管該欄位的鍵盤輸入，也不顯示 EditBox 聚焦底色與外框。

`editable` 控制文字是否可編輯，`readonly`、`disabled` 仍依各自規則限制操作。圖示的 `keepFocus` 保留原有用途，但在 `focusable: false` 時不會將焦點帶回 EditBox。需要鍵盤操作的欄位請保留預設值 `true`。

可在應用程式或 Theme CSS 設定 `--fui-control-focus-bg` 調整輸入框取得焦點時的背景色；預設為 `transparent`，不改變既有外觀。

也可透過全域設定立即改變既有與後續 EditBox input 的焦點背景色：

```js
fabui.setConfig({
  input: {
    focusBackgroundColor: '#BEFCFF'
  }
});
```

EditBox 各類型（含 ComboBox、ComboGrid、日期及年月）與 FabGrid 儲存格編輯器、搜尋列的焦點底色均延伸至右側圖示下方。

`input.focusBackgroundColor` 預設為空字串，傳入空字串或 `null` 可清除設定；離焦後恢復原有背景色。`--fui-control-focus-bg` 仍優先於此全域設定。FabGrid cell editor 與搜尋列 input 也套用同一設定，未設定時保留原有背景色。

### DateTimeBox

完整版 EditBox 在同一面板內提供日曆與時間微調器。預設 `showSeconds: true` 使用 `yyyy/MM/dd HH:mm:ss`，設為 `false` 時使用 `yyyy/MM/dd HH:mm`。輸入可用斜線或連字號，`format` 決定顯示與回傳的分隔符。時間範圍為 00:00:00 至 23:59:59。無效文字保留供修正，`Form.validate()` 回傳 `false`。

按 F4 或 Alt+↓ 展開，方向鍵選日期，Tab 移到時間欄。將游標放在時、分或秒後按 ↑ 或 ↓ 調整。按確定或 Enter 寫回，Escape、關閉或點擊外部捨棄面板暫選。純手動輸入可用 Enter 或離焦提交。聚焦底色和 DateBox 一樣延伸到圖示下方。

```html
<form id="record"><input id="stamp" name="stamp" required></form>
```

```js
const stamp = new fabui.EditBox('#stamp', {
  editor: 'datetime',
  showSeconds: true,
  format: 'yyyy/MM/dd HH:mm:ss',
  clearButton: true,
  onChange(value, oldValue) { console.log(value, oldValue); }
});
const form = new fabui.Form('#record');
stamp.initValue('2026/12/16 08:00:00');
stamp.setValue('2026-12-16 15:30:45');
stamp.getValue();
stamp.getDate();
stamp.showPanel().hidePanel();
stamp.readonly(true).readonly(false);
stamp.disable().enable();
stamp.clear();
form.load({ stamp: '2026-12-16 09:30:00' });
form.validate();
form.clear();
form.reset();
stamp.dispose();
form.dispose();
```

`setValue(value, true)` 和 `Form.load()` 靜默寫入。重複提交相同值不觸發 `onChange`。既有系統需要連字號輸出時設 `format: 'yyyy-MM-dd HH:mm:ss'`。

### Combo options

| Option | 預設值 | 說明 |
| --- | ---: | --- |
| `data` | `null` | 本機資料 Array；也可直接由 `<select>` options 建立。 |
| `valueField` / `textField` | `value` / `text` | 選項值與顯示文字欄位。 |
| `groupField` | `null` | 選項分組欄位。 |
| `groupPosition` | `static` | 分組標題位置。 |
| `groupFormatter` | `null` | 分組標題格式化 function。 |
| `mode` | `local` | `local` 或 `remote`。 |
| `url` / `method` | `null` / `post` | 遠端資料端點與 GET／POST method。 |
| `loader` | `null` | 自訂 loader，簽名為 `(params, success, error)`；也可回傳 Promise。 |
| `queryParams` | `{}` | 遠端載入附加參數。 |
| `loadFilter` | identity | 將回應轉為 Array 或 `{ rows }` 的 function。 |
| `panelWidth` / `panelHeight` | `null` / `300` | 面板預設跟隨 EditBox 外寬，數字為像素，百分比相對欄位寬度，`auto` 可隨內容加寬。 |
| `panelMinWidth` / `panelMaxWidth` | `null` | Popup 最小／最大寬度。 |
| `panelMinHeight` / `panelMaxHeight` | `null` | Popup 最小／最大高度。 |
| `panelAlign` / `panelValign` | `left` / `auto` | Popup 水平與垂直定位。 |
| `fitContent` | `false` | 啟用時，選項內容較寬會自動加寬 Popup，仍受 `panelMaxWidth` 與 viewport 限制。 |
| `multiple` | `false` | 啟用多選。 |
| `separator` | `,` | 多選文字分隔字元。 |
| `hasDownArrow` | `true` | 顯示右側下拉 icon。 |
| `selectOnNavigation` | `false` | 預設只預覽，按 Enter 確認。設為 `true` 時，鍵盤導覽會同步選取。 |
| `showItemIcon` | `false` | 顯示資料列的 icon。 |
| `showValueInList` | `false` | 在選項文字旁顯示原始 value。 |
| `limitToList` | `false` | 限制輸入內容必須存在於清單。 |
| `delay` | `200` | 搜尋或遠端查詢 debounce 毫秒數。 |
| `locale` / `openListText` | `en` / locale | 語系與下拉 icon 的輔助文字。 |
| `filter` / `formatter` | 內建 | 本機篩選與選項顯示 function。 |
| `onBeforeLoad` / `onLoadSuccess` / `onLoadError` | `null` | 遠端載入 callbacks。 |
| `onSelect` / `onUnselect` / `onClick` | `null` | 選項互動 callbacks。 |

#### ComboBox 滑鼠與方向鍵

`editable: false` 時，點擊文字區或箭頭可切換下拉面板。`readonly: true` 或 `disabled: true` 時無法展開。展開時以 `valueField` 判斷選取項目，只有顯示文字相同不會選中該列，也不會自動反白首列。

不可編輯的單選 ComboBox 設定 `selectOnNavigation: true` 時，面板關閉按 ↑ 或 ↓ 不會開啟或改值。可按 F4 或 Alt+↓ 展開。面板開啟後，方向鍵從目前導覽列或滑鼠移入的列繼續，否則從有效選取列開始。沒有起點時，↓ 選第一個可用項目，↑ 選最後一個。導覽會跳過停用列並在首尾循環。選取後重繪清單，滑鼠停在原處不會拉回導覽位置。

鍵盤導覽或滑鼠移入有效列時，只在該列顯示主題的滑鼠移入色。滑鼠移動不改變選取值與 `aria-selected`，移出項目後恢復選取底色。

按 Esc 收合後，下次展開會恢復當時的導覽列。即使 `onHidePanel` 呼叫 `setValue(getText(), { silentSelection: true })` 回填顯示文字，也能從原列繼續導覽。恢復位置不會改寫值或觸發選取事件。Enter、滑鼠點選或其他收合方式不保留導覽列。重新載入資料、清空、改成其他值或切換為可編輯、唯讀、停用時，會清除記住的位置。

### Color options

| Option | 預設值 | 說明 |
| --- | ---: | --- |
| `palette` | 63 色＋清除 | 8 欄 Popup 色票；空字串項目代表清除色彩，`colors` 為相容別名。 |
| `panelWidth` | `162` | Popup 寬度。 |
| `locale` | `en` | `en`、`zh-TW`、`zh-CN`。 |
| `openColorText` | locale | 色盤 icon 的輔助文字。 |
| `clearColorText` | locale | 清除色彩色票的輔助文字。 |
| `onSelect` / `onShowPanel` / `onHidePanel` | `null` | 顏色選取與 popup lifecycle callbacks。 |

Date、Combo、Color popup 都支援 `Escape` 與點擊控件外部關閉；點擊 popup 內部或右側 trigger 不會誤關閉。同一頁同時開啟多個 EditBox popup 時，點進其中一個會關閉其餘 popup。

六種 EditBox 都會在焦點離開控件時呼叫 `fix()`，驗證並提交目前輸入值。焦點移入該 EditBox 的 Date／Combo／Color popup 仍屬於同一次編輯，不會提前提交；從 popup 再移到控件外才提交。

## 共用 methods

- `getEditorType()`：取得目前 editor 類型。
- `getDefinition(name?)`：取得目前或指定類型的共用 editor definition。
- `options()`、`textbox()`、`button()`、`getIcon(index)`。
- `getText()`、`setText(value)`。
- `getValue()`、`setValue(value, silent?)`、`initValue(value)`。
- `clear()`、`reset()`、`focus()`、`fix()`、`resize(width, height)`。
- `disable()`、`enable()`、`readonly(mode)`、`setEditable(mode)`。
- `setMask(mask, autoUnmask?)` 動態設定文字、日期或時間遮罩，`null` 恢復預設。
- `setCharCase(mode)` 設定文字、清單及顏色 editor 的 ASCII 英文字母大小寫。
- `setClearButtonVisible(visible)` 控制已啟用的內建清除鈕，回傳 EditBox。恢復顯示仍受空值、唯讀、停用條件限制。切換時保留選值、焦點和下拉內容，不觸發 change。
- `on(name, listener)`、`off(name, listener)`。
- `destroy()`／`dispose()`。

除 getter、`destroy()` 與 `dispose()` 外，共用 methods 皆回傳 `fabui.EditBox` instance，可串接呼叫。

## Events

使用 `editBox.on(name, listener)` 訂閱，使用 `off(name, listener)` 解除：

| Event | 適用類型 | Event detail |
| --- | --- | --- |
| `change` | 全部 | `{ value, oldValue }` |
| `resize` | 全部 | `{ width, height }` |
| `iconClick` | 全部 | `{ index, icon }` |
| `buttonClick` | 全部 | `{ button }` |
| `select` / `unselect` | `combo` | `{ record }` |
| `select` | `date` / `datetime` / `color` | `{ date }` 或 `{ value }` |
| `click` | `combo` | `{ record }` |
| `loadSuccess` / `loadError` | `combo` | `{ data }` 或 `{ error }` |
| `showPanel` / `hidePanel` | `date` / `datetime` / `combo` / `color` | `{ panel }` |

## 類型專用 methods

- NumberBox：`getNumber()`。
- TimeBox：`getTime()`；`getTime()` 回傳 `{ hour, minute, second }`，無效或不完整時回傳 `null`。
- 共用：`setLocale(locale, messages?)`；Date／Combo／Color 會立即更新 popup 與 trigger 的輔助文字。
- DateBox：`getDate()`、`setDate(date)`、`setTheme(theme)`、`calendar()`、`panel()`、`showPanel()`、`hidePanel()`、`togglePanel()`、`cloneFrom(from)`。
- ComboBox：`getData()`、`loadData(data)`、`reload()`、`getValues()`、`setValues(values)`、`select(value)`、`unselect(value)`、`scrollTo(value)`、`panel()`、`showPanel()`、`hidePanel()`、`togglePanel()`。
- Color：`panel()`、`showPanel()`、`hidePanel()`、`togglePanel()`；支援 `palette`／`colors`。

## 靜態 API

- `fabui.EditBox.editorTypes`：目前公開的六種 editor 類型。
- `fabui.EditBox.editorDefinitions`：與 FabGrid 共用的完整 editor definitions。
- `fabui.EditBox.getEditorDefinition(name)`：依名稱取得 definition。
- `fabui.EditBox.getControl(elementOrSelector)`：由原始 input／textarea／select 取得 `fabui.EditBox` instance；找不到時回傳 `null`。

Core 只建立一份共用 definitions，因此 `fabui.EditBox.editorDefinitions === fabui.editorDefinitions`。

API 命名以 EasyUI TextBox 的共用 value、state、event methods 為基準，DateBox 與 ComboBox 只補最常用的 panel、calendar、data 與 selection methods，不追求完整 EasyUI plugin 相容層。

## Demo

- [Source-mode 開發版](../demo/dev-editbox.html)
- [Build-mode 正式版](../demo/editbox.html)


## ComboGrid (core and Lite)

Use `new fabui.EditBox(element, { type: 'combogrid', data, columns, valueField, textField })`.
`columns` accepts FabGrid column definitions, including `binding`, `header`, `width`,
`align`, and `dataType`. The popup is a real virtualized FabGrid with headers and
the same frame, header and cell borders as a regular FabGrid, driven by the active
external FabUI Theme CSS. The popup adds no solid separator overrides or second frame.

The selected `valueField` is returned as a string by `getValue()` and stored in the
original form input; `getText()` returns the selected record's `textField`.
`getValues()` contains at most one value. `setValue()`, `setValues()`, `setText()`,
`getData()`, `loadData()`, `select()`, `unselect()`, `clear()`, `reset()`, `on()`/`off()`,
`showPanel()`/`hidePanel()`, and `destroy()`/`dispose()` follow the existing ComboBox
facade. `setText()` resolves an exact display label; an unknown label clears the
selection. Unknown keys passed to `setValue()` are rejected, leaving blank.

Defaults: `editable: false`, `clearButton: true`, `panelWidth: 520`,
`panelHeight: 300`, `fitContent: false`. The dropdown arrow is the rightmost button;
the optional clear button is immediately to its left. The popup supports the
existing panel width/height, min/max width/height, alignment, and external themes.
`multiple`, `multiline`, and `selectOnNavigation` remain false; `limitToList` remains
true. `onChange(newValue, oldValue)`, `onSelect(record)`, `onShowPanel()`, and
`onHidePanel()` retain the ComboBox callback conventions.

Up/Down preview enabled rows without wrapping. Alt+Down/F4 opens the popup;
Home/End preview the first/last enabled row; Enter confirms. Escape or an outside
pointer closes without committing a preview. Tab closes and retains native focus
navigation. Delete/Backspace, the clear icon, and `clear()` produce `''` for both
value and text. Dropdown keyboard events do not bubble to background forms.

Lite exposes `fabui.EditBox.editorTypes` as `['text', 'combo', 'combogrid']`; it does
not publish separate `fabui.ComboBox` or `fabui.ComboGrid` constructors. The full
source entry keeps the other existing EditBox types. Existing Grid combo cell
editors and Search Row retain their original `combo` type and ComboPopup. Grid now
also supports the formal `editor.type: 'combogrid'` cell editor through the same
ComboGridPopup; see [Grid API](./fabgrid-api.md#combogrid-cell-editor). The Grid
overlay-icon padding is scoped to actual `.fg-editor` inputs, preserving the
standalone 100px input width without reserving addon space twice.

Source demo: [ComboGrid](../demo/dev-combogrid.html). Browser regression checks:
start `npm run serve`, then run `node build/smoke-combogrid.cjs` (source, Lite and
minified Lite, including all 17 theme separators; does not rebuild bundles).

### ComboBox 的靜默同步

`setValue(value, true)` 保留既有的選取及取消選取通知，只略過 change。若需要同時略過選取事件，可用 `setValue(value, { silentSelection: true })`。PropertyGrid 以 `updateRow({ index, row, silent:true })` 同步目前 ComboBox 的值時使用此方式。
