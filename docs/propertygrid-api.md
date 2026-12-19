# fabui.PropertyGrid API 操作手冊

`fabui.PropertyGrid` 是 FabUI core 內建的 pure JavaScript 屬性編輯表。API 與 Default 視覺參考 jQuery EasyUI PropertyGrid，但不依賴 jQuery 或 EasyUI runtime；文字、數字、日期、清單與顏色欄位直接重用 `fabui.EditBox`。

## 建立

```html
<div id="properties"></div>
<script>
  var propertyGrid = new fabui.PropertyGrid('#properties', {
    width: 420,
    showGroup: true,
    data: [{
      name: 'Name',
      value: 'Bill Smith',
      group: 'ID Settings',
      editor: 'text'
    }, {
      name: 'Age',
      value: 40,
      group: 'ID Settings',
      editor: {
        type: 'number',
        options: { min: 0, max: 120 }
      }
    }]
  });
</script>
```

同一個 host 重複建立時會回傳既有 instance。也可用 `fabui.PropertyGrid.getControl(host)` 或 `fabui.Control.getControl(host)` 取得 instance。

## 資料格式

可傳入 row array，或 DataGrid 相容的 `{ total, rows }`：

| 欄位 | 說明 |
| --- | --- |
| `name` | 屬性名稱；可由 `nameField` 改名。 |
| `value` | 屬性值；可由 `valueField` 改名。 |
| `group` | 群組名稱；可由 `groupField` 改名。 |
| `editor` | editor 名稱，或 `{ type, options }`。省略時為唯讀列。 |

Editor 支援 `text`、`number`、`date`、`combo`、`color`、`boolean`；舊名 `textbox`、`numberbox`、`datebox`、`combobox`、`colorbox`、`checkbox` 會自動轉成公開名稱。

## Options

| Option | 預設 | 說明 |
| --- | --- | --- |
| `width`／`height` | `'auto'` | 元件尺寸，接受 number 或 CSS size。 |
| `fit` | `false` | 填滿 host 可用空間。 |
| `border` | `true` | 顯示外框。 |
| `showHeader` | `true` | 顯示 Name／Value 標題列。 |
| `showGroup` | `false` | 依 `groupField` 顯示可收合群組。 |
| `groupField` | `'group'` | 群組欄位。 |
| `nameField`／`valueField` | `'name'`／`'value'` | 名稱與值欄位。 |
| `rowHeight` | `28` | 資料列高度，最小 24px。 |
| `striped` | `false` | 交替列背景。 |
| `editable` | `true` | 是否允許進入 row editor。 |
| `columns` | `null` | 兩欄設定；相容 EasyUI 的 `[[column, column]]`。 |
| `data` | `[]` | 本機 row array 或 `{ total, rows }`。 |
| `url`／`method`／`queryParams` | `null`／`'get'`／`{}` | 遠端 JSON 載入設定。 |
| `loader(params)` | `null` | 回傳資料或 Promise 的自訂 loader。 |
| `loadFilter(data)` | `null` | 資料進入元件前的轉換函式。 |
| `groupFormatter(group, rows)` | `null` | 回傳群組列 HTML；第二參數是該群組 rows。 |
| `locale` | `'en'` | `en`、`zh-TW`、`zh-CN`。 |
| `theme` | `'inherit'` | 相容用 theme metadata；實際配色由外部 Theme CSS 決定。 |
| `ariaLabel` | `''` | 覆寫 PropertyGrid host 的 accessible name。 |

Column 支援 `field`、`title`、`width`、`align`、`sortable`、`resizable`、`formatter(value, row, index)` 與 `styler(value, row, index)`。`formatter` 回傳值會視為 HTML。

## Methods

| Method | 說明 |
| --- | --- |
| `options()` | 取得目前 options 副本。 |
| `loadData(data)`／`reload(params?)` | 載入本機／遠端資料。 |
| `getRows()`／`getSelected()`／`selectRow(index)` | 取得與變更目前資料／選取列。 |
| `beginEdit(index)`／`endEdit(index?)`／`cancelEdit(index?)` | 控制 inline editor。 |
| `validateRow(index?)`／`getEditor(index?)` | 驗證或取得目前 editor。 |
| `appendRow(row)`／`insertRow({ index, row })` | 新增資料列。 |
| `updateRow({ index, row })`／`deleteRow(index)`／`refreshRow(index)` | 更新、刪除或重畫資料列。 |
| `getChanges(type?)` | 取得 `inserted`、`updated`、`deleted` 或全部異動。 |
| `acceptChanges()`／`rejectChanges()` | 接受目前版本或還原到最近接受版本。 |
| `groups()` | 取得 `{ value, rows, startIndex, collapsed }` 群組陣列。 |
| `expandGroup(index?)`／`collapseGroup(index?)` | 展開／收合指定群組；省略 index 時套用全部。 |
| `showGroup()`／`hideGroup()` | 顯示／隱藏群組列。 |
| `showHeader()`／`hideHeader()` | 顯示／隱藏標題列。 |
| `setOptions(options)`／`resize(width?, height?)` | 更新設定或尺寸。 |
| `setLocale(locale, messages?)`／`setTheme(theme)` | 更新語系或相容 theme 狀態；`setTheme()` 不切換 CSS。 |
| `destroy()`／`dispose()` | 移除 listener、Control registry 與 editor，還原原始 host。 |

## Events

每個 `onXxx` option 都有對應的小寫 native emitter event，可用 `propertyGrid.on(name, listener)`／`off()` 監聽。

- 載入：`onBeforeLoad`、`onLoadSuccess`、`onLoadError`
- 選取：`onBeforeSelect`、`onSelect`、`onUnselect`
- 滑鼠：`onClickRow`、`onDblClickRow`、`onClickCell`、`onDblClickCell`
- 編輯：`onBeforeEdit`、`onBeginEdit`、`onAfterEdit`、`onCancelEdit`、`onChange`
- 群組與排序 emitter：`groupexpand`、`groupcollapse`、`sort`

`onBeforeLoad`、`onBeforeSelect`、`onBeforeEdit` 回傳 `false` 可取消操作；對應 native event 也可呼叫 `preventDefault()`。

## 鍵盤與可及性

- `↑`／`↓`：移動選取列。
- `Enter`：開始或提交編輯。
- `Escape`：取消目前編輯。
- 群組按鈕提供 `aria-expanded`，host 使用 `role="grid"`，列與儲存格提供對應 ARIA role。

Source-mode Demo：[`demo/dev-propertygrid.html`](../demo/dev-propertygrid.html)
Build-mode Demo：[`demo/propertygrid.html`](../demo/propertygrid.html)

## 設計器編輯與局部更新

```html
<div style="width:420px;height:300px">
  <div id="propertyEditor"></div>
</div>
<script>
  const grid = new fabui.PropertyGrid('#propertyEditor', {
    fit: true,
    fitColumns: true,
    showGroup: true,
    showHeader: true,
    singleSelect: true,
    toggleBooleanOnDblClick: true,
    columns: [[
      { field: 'name', title: '屬性', width: 100, resizable: true },
      { field: 'value', title: '值', width: 180, resizable: true }
    ]],
    data: [
      { group: '外觀', name: '標籤', value: '品名', editor: 'textbox' },
      { group: '外觀', name: '寬度', value: 160,
        editor: { type: 'numberbox', options: { min: 1, max: 800, precision: 0, required: true } } },
      { group: '設定', name: '可見', value: true, editor: 'boolean' },
      { group: '設定', name: '對齊', value: 'l',
        editor: { type: 'combobox', options: {
          valueField: 'id', textField: 'text', editable: false,
          data: [{ id: 'l', text: '靠左' }, { id: 'r', text: '靠右' }]
        } } },
      { group: '設定', name: '備註', value: '', editor: 'multiline' }
    ],
    onBeforeEdit(index, row) { return !row.locked; },
    onBeginEdit(index) { this.getEditor(index).select(); },
    onAfterEdit(index, row, changes) { console.log(index, changes); },
    onCollapseGroup(index, value) { console.log(index, value, true); },
    onExpandGroup(index, value) { console.log(index, value, false); }
  });
  grid.beginEdit(0);
  const editor = grid.getEditor({ index: 0, field: 'value' });
  editor.setValue('暫存文字');
  grid.updateRow({ index: 1, row: { value: 200 }, silent: true });
  console.log(grid.getEditingIndex(), editor.getText(), grid.getRows()[0].value);
  if (grid.validateRow(0)) grid.endEdit(0);
</script>
```

### 設定與資料

- `fitColumns:true` 依兩欄相對寬度分配可用空間。拖動第一欄右邊界後，兩欄會按新比例一起縮放。`fitColumns:false` 可用數字或 px 指定固定欄寬。省略時保留原有表格寬度模式，明確設 `resizable:true` 可啟用拖曳。`onResizeColumn(field, width)` 回傳完成時的像素寬度。
- `singleSelect` 預設 true。設為 false 時選取多列可用 `getSelections()` 和 `unselectRow(index)`，`getSelected()` 取得目前列。一次仍只編輯一列。
- `rowStyler(index, row)` 可回傳 CSS 字串，欄位的 `formatter`、`styler` 保持原有參數。formatter 回傳的 HTML 應來自可信內容。
- `groups()` 回傳的 `value` 和 `collapsed` 可保存群組狀態。相同群組名稱在 `loadData()` 後保留原收合狀態。`onCollapseGroup(index, value, rows)` 和 `onExpandGroup(index, value, rows)` 只通知狀態改變的群組，原有 `groupcollapse` 和 `groupexpand` 事件保留。
- `updateRow({ index, row, silent:true })` 和 `refreshRow(index)` 不會提交其他列。若明確改動編輯中的同列 value，會同步更新編輯器和取消時的基準。靜默同步仍保留異動追蹤。變更群組歸屬時重排群組。`loadData` 是整批替換，會取消原編輯。
- `loading()` 暫停使用者操作並關閉選單。`loaded()` 恢復操作。非同步工作請在 `finally` 呼叫 `loaded()`。視窗暫時關閉時可在 `onClose` 呼叫 `grid.cancelEdit()`，永久移除時呼叫 `grid.dispose()`。
- `editor: 'multiline'` 及 `{type:'textbox', options:{multiline:true, height:80}}` 都可使用。`readonly`、`disabled`、`required` 放在 editor 的 `options`。布林值使用 EditBox 下拉選擇，提交為 boolean。數字可指定 `min`、`max`、`precision`。

### 事件順序與尚未提交的值

點擊值儲存格會先選取，再觸發 `onClickRow(index,row)`、`onClickCell(index,field,value)`、`onBeforeEdit(index,row)`、`onBeginEdit(index,row)`。`onBeforeEdit` 回傳 false 會停止。提交有異動時觸發 `onChange(index,row,value,oldValue)`，接著是 `onEndEdit`、`onAfterEdit`，兩者均接收 `(index,row,changes)`。取消時只走 `onCancelEdit(index,row)`。多行 Enter 保留換行，輸入法組字期間不提交。

原生雙擊包含兩次 click。接著觸發 `onDblClickRow(index,row)`、`onDblClickCell(index,field,value)`。`toggleBooleanOnDblClick:true` 可切換 boolean 及非空選項正好為 true、false 的 ComboBox，經正常編輯流程提交一次。預設 false。已有切換回呼時可保留原設定，或移除應用端切換邏輯後啟用此選項。

```js
const index = grid.getEditingIndex();
if (index >= 0) {
  const current = grid.getEditor(index);
  const draft = { text: current.getText(), value: current.getValue() };
  current.focus().select();
  if (current.type === 'combo') {
    const options = current.options();
    const items = current.getData();
    current.hidePanel();
    console.log(options.valueField, items);
  }
  current.clear();
  current.setValue(draft.value, true);
}
```

`getEditor()`、`getEditor(index)` 和 `getEditor({index,field:'value'})` 都可用，沒有對應編輯器時回傳 null。`getEditingIndex()` 沒有編輯時回傳 -1。`control` 和 `actions` 都指向真正的 EditBox。`target` 保留舊的編輯元素，布林列保留 select 來源。`current.select()` 全選文字，`current.control.select(value)` 選取下拉項目。`getText()` 取得正在輸入的文字，`getValue()` 對數字回傳 number 或 null，對 ComboBox 回傳選項值或目前輸入值。`getRows()` 讀取已寫回的資料。
