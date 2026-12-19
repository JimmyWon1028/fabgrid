# FabUI 拖曳、放置及縮放

完整版公開 `fabui.Draggable`、`fabui.Droppable`、`fabui.Resizable`。建構子接受元素或 CSS selector 和設定物件。同一元素可同時有三種角色，並保有原有的 FabUI 控制項。每種角色用各自的 `getControl(element)` 取得。重複建立同一角色會更新原實例。

## 可直接執行的範例

將下列內容放在能載入 FabUI 完整版的頁面。可在清單內調整順序，也可拖到移除區，輸入框只在右側 5px 調整寬度。

```html
<div id="fields">
  <div class="field"><span class="handle">A</span></div>
  <div class="field"><span class="handle">B</span></div>
</div>
<div id="remove">拖到這裡移除</div>
<input id="amount" style="width:150px;padding:3px 8px">
<script>
  const roles = [];
  for (const row of document.querySelectorAll('#fields .field')) {
    roles.push(new fabui.Draggable(row, {
      handle: '.handle',
      distance: 6,
      delay: 0,
      cursor: 'move',
      proxy: 'clone',
      revert: true,
      onBeforeDrag() {
        return !this.hasAttribute('data-locked');
      }
    }));
    roles.push(new fabui.Droppable(row, {
      accept(source) {
        return source.matches('.field') && source.parentNode === this.parentNode;
      },
      onDrop(e, source) {
        const rect = this.getBoundingClientRect();
        if (e.clientY < rect.top + rect.height / 2) this.before(source);
        else this.after(source);
      }
    }));
  }
  roles.push(new fabui.Droppable('#remove', {
    accept: '.field',
    onDrop(e, source) {
      fabui.Draggable.getControl(source).dispose();
      fabui.Droppable.getControl(source).dispose();
      source.remove();
    }
  }));
  const resize = new fabui.Resizable('#amount', {
    handles: 'e',
    edge: 5,
    minWidth: 80,
    maxWidth: 420,
    onStartResize(e) { console.log(e.startWidth); },
    onResize(e) { console.log(e.width, e.deltaX); },
    onStopResize(e) { console.log(e.width); },
    onCancelResize(e) { console.log(e.startWidth); }
  });
  roles.push(resize);
  function disposePreview() {
    roles.forEach(role => role.dispose());
  }
</script>
```

若要以欄位文字作為代理，`proxy` 可回傳一個可丟棄的原生元素。元件負責掛載、定位及移除。`deltaX` 和 `deltaY` 為代理左上角相對游標的偏移量。省略時保留按下位置。

```js
const field = new fabui.Draggable('#amount', {
  edge: 0,
  revert: true,
  deltaX: 12,
  deltaY: 12,
  proxy(source) {
    const badge = document.createElement('div');
    badge.textContent = source.name || source.id;
    return badge;
  }
});
roles.push(field);
```

## 公開介面

| 設定或方法 | 行為 |
| --- | --- |
| `Type.getControl(host)` | 回傳對應類別的實例，沒有時回傳 null。 |
| `options()`、`setOptions(options)` | 讀取設定副本或更新設定。變更設定會先取消進行中的操作。 |
| `disabled`、`enable()`、`disable()` | 預設可操作。停用期間不啟動或接收放置。 |
| `cancel()` | 拖曳及縮放來源取消手勢並還原。放置目標退出目前接收狀態。 |
| `dispose()` | 移除自身事件與登記，可重複呼叫。重建預覽前可統一釋放。 |
| `Draggable.handle` | CSS selector 或把手元素。預設整個來源。 |
| `Draggable.distance` | 預設 `0`。以 CSS 像素計算游標與按下位置的直線距離 `Math.hypot(dx, dy)`。設為 `6` 時，位移至少 6px 且 `delay` 已滿才開始拖曳。縮放把手不受此限制。 |
| `delay`、`edge`、`cursor` | 預設 0 毫秒、0px、`move`。拖曳 edge 表示排除的來源邊緣。 |
| `proxy`、`revert` | 預設直接移動來源。`'clone'` 或函式建立代理。`revert:true` 讓來源留在原位，由 drop 決定重新排序或移除。 |
| `Droppable.accept` | selector 或 `function(source, originalEvent)`。省略表示接受所有來源。 |
| `Resizable.handles` | 預設 `'all'`，可用 `'e'`、`'w'`、`'s'`、`'se'` 等八方向，逗號分隔。 |
| `edge`、`minWidth`、`maxWidth`、`minHeight`、`maxHeight` | 縮放邊緣預設 5px，寬高預設下限 1px，上限無限制。尺寸包含 border 和 padding。 |
| `autoSize` | 預設 true。設為 false 只計算尺寸並發事件，由接收端配置實際外框。 |

## 事件

尚未達到門檻時，不建立代理，也不觸發拖曳或放置回呼。直接放開保留點擊、雙擊和聚焦。按 Escape、收到 `pointercancel`、視窗失焦、停用或釋放元件都會取消等待。開始後的位移仍以原始按下點為準，回到門檻內不會重新開始。可用 `drag.setOptions({ distance: 6 })` 更新現有實例。

- 拖曳依序執行 `onBeforeDrag`、`onStartDrag`、`onDrag`，最後執行 `onStopDrag` 或 `onCancelDrag`。
- 目標使用 `onDragEnter`、`onDragOver`、`onDragLeave`、`onDrop`。放下時只通知游標下最內層可接受的目標，然後通知仍存在的來源停止拖曳。放置處理與離開處理均應清除自己的業務提示。
- 縮放依序執行 `onBeforeResize`、`onStartResize`、`onResize`，最後執行 `onStopResize` 或 `onCancelResize`。同一來源的有效縮放邊緣優先於拖曳。
- `onBeforeDrag` 或 `onBeforeResize` 回傳 false 或指定 `e.cancel = true` 時停止啟動。開始後可按 Esc、切換視窗、呼叫 `cancel()` 或 `dispose()` 取消。`onStopResize` 回傳 false 可還原此次尺寸。
- 回呼的 `this` 是該角色的 host。參數為 `(e, source)`。`e.control` 為角色實例，`e.source`、`e.target`、`e.proxy` 分別是來源、目前放置目標與代理元素。`e.originalEvent` 提供原生事件。
- `startX/startY` 與 `clientX/clientY` 是視窗座標，`startPageX/startPageY` 與 `pageX/pageY` 是頁面座標，`deltaX/deltaY` 是本次手勢的位移。`handle` 是縮放方向。`startWidth/startHeight` 與 `width/height` 是起始與目前外框尺寸，單位 px。
- 尺寸以起始外框與總位移計算。`content-box` 寫入 CSS 寬高前扣除該軸 padding 和 border，`border-box` 直接使用外框尺寸。

## 表單設計器遷移對照

| EasyUI 用法 | FabUI 用法 |
| --- | --- |
| `row.draggable(options).droppable(dropOptions)` | 對原生元素各建立一次 Draggable 和 Droppable。 |
| `proxy: function(source)` 回傳 jQuery 物件 | 回傳原生 HTMLElement，無須自行掛到 body。 |
| `droppable({ disabled: true })` | `fabui.Droppable.getControl(element).disable()`。可見性與捲動裁切由命中測試處理。 |
| `input.resizable({ handles:'e', edge:5 })` | `new fabui.Resizable(input, { handles:'e', edge:5 })` |
| `e.data.startWidth`、`e.data.width` | `e.startWidth`、`e.width` |
| 清除全域 resizable 事件和旗標 | `resize.cancel()`，在 `onCancelResize` 復原應用資料與寬度提示。 |
| `.tabs()` 標題拖放 | [Tabs 跨群組拖放](./tabs-api.md#跨群組拖放與應用端排序) |
| `$.messager.prompt` 後搜尋 input 並全選 | [Messager.prompt](./messager-api.md#prompt) 的 `selectOnOpen:true` |
| `.propertygrid('options').editIndex` | [PropertyGrid](./propertygrid-api.md#設計器編輯與局部更新) 的 `getEditingIndex()`，沒有編輯時為 -1。 |
| `editor.actions.getValue(editor.target)` | `editor.getValue()` 讀目前值，`editor.getText()` 讀未提交文字。 |

應用端只需保留欄位可移動條件、資料排序、目標業務檢查、編輯歷程與重建預覽。使用 `onBeforeDrag` 驗證開始條件，`onDrop` 驗證目標及資料版本。若要在操作結束後重建，先更新資料，再用 `queueMicrotask` 排入重建工作。
