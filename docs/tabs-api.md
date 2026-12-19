# fabui.Tabs API

`fabui.Tabs` 是 FabUI core 內建的 pure JavaScript 頁籤元件。API 與 Default 視覺參考 jQuery EasyUI Tabs，但不依賴 jQuery 或 EasyUI runtime。它一次只顯示一個 tab panel，支援動態新增／關閉、tab tools、header tools、頁籤拖曳排序、四方向排列、overflow scroller、遠端內容、鍵盤與 17 組 FabUI theme。

## 建立 Tabs

```html
<div id="tabs">
  <div title="首頁">首頁內容</div>
  <div title="報表" data-closable="true" data-icon-cls="icon-excel">
    報表內容
  </div>
</div>

<script>
  var tabs = new fabui.Tabs('#tabs', {
    width: 700,
    height: 300,
    onSelect: function(title, index) {
      console.log(title, index);
    }
  });
</script>
```

Markup 可使用 `title`、`closable`／`data-closable`、`disabled`／`data-disabled`、`selected`／`data-selected`、`iconCls`／`data-icon-cls`、`href`／`data-href` 與 `tools`／`data-tools`。

## Options

| Option | 預設值 | 說明 |
| --- | --- | --- |
| `width` / `height` | `'auto'` / `'auto'` | 數字使用 px，也可傳 CSS 尺寸字串。 |
| `fit` | `false` | 填滿父容器。 |
| `border` | `true` | 顯示 header 與 panels 外框。 |
| `plain` | `false` | 移除 header 背景容器。 |
| `scrollIncrement` | `100` | 每次點擊 scroller 移動的 px。 |
| `scrollDuration` | `400` | 大於 `0` 時使用平滑捲動。 |
| `tools` | `[]` | Header 工具 descriptor array 或外部容器 selector。 |
| `toolPosition` | `'right'` | `left`、`right`、`top`、`bottom`。 |
| `tabPosition` | `'top'` | `top`、`bottom`、`left`、`right`。 |
| `headerWidth` | `150` | 左／右排列時的 header 寬度。 |
| `tabWidth` | `'auto'` | 全部 tab strip 的預設寬度。 |
| `tabHeight` | `32` | 單一標籤高度，含上下各 1px 邊框。預設行高 30px，標籤列放在上方或下方時總高 35px。 |
| `selected` | `0` | 初始選取 index。 |
| `showHeader` | `true` | 是否顯示 header。 |
| `justified` | `false` | 所有 tab 平均填滿 header。 |
| `narrow` | `false` | 移除 tab 間距。 |
| `pill` | `false` | 使用 pill 樣式。 |
| `draggable` | `false` | 允許拖曳 `top`／`bottom` 頁籤排序。只有標題文字是 drag handle；其他位置不會觸發拖曳。 |
| `dragGroup` | `null` | 兩組都啟用拖曳且共用相同非空字串時才允許跨組。 |
| `locale` | `'en'` | `en`、`zh-TW`、`zh-CN`。 |
| `theme` | `'inherit'` | 相容用 theme metadata；實際配色由外部 Theme CSS 決定。 |
| `cls` | `''` | Tabs host 自訂 class。 |
| `tabs` | `[]` | 以 options 動態建立的初始 tab panels。 |

拖曳時會顯示半透明 drag image 與插入線，原位置 Tab 保持不變。`left`／`right` 位置不啟用水平拖曳。

## Tab panel options

| Option | 預設值 | 說明 |
| --- | --- | --- |
| `title` | locale 未命名文字 | Tab 標題，可使用可信任的 HTML 字串。 |
| `content` | `null` | HTML 字串或 DOM element。 |
| `href` | `''` | 第一次選取時載入遠端內容。 |
| `cache` | `true` | `false` 時每次選取重新載入。 |
| `method` | `'GET'` | 遠端請求方法。 |
| `iconCls` | `''` | 統一使用 `.icon-xxx` class。 |
| `closable` | `false` | 顯示關閉按鈕。 |
| `selected` | `false` | 新增後是否選取；`add()` 預設選取。 |
| `pinned` | `false` | 固定排序位置，禁止拖曳和跨越。可用 `data-pinned` 或 `update()` 設定。是否允許關閉仍由 `closable` 和 `onBeforeClose` 控制。 |
| `draggable` | `true` | 單頁設為 `false` 禁止從這一頁拖出，仍可在它前後插入。支援 `data-draggable`。 |
| `tooltip` | `''` | 頁籤標題的原生純文字提示。支援 `data-tooltip`。 |
| `hidden` | `false` | 隱藏標題及內容，保留索引、DOM 和 disabled 狀態。也支援 `data-hidden`。 |
| `disabled` | `false` | 停用頁籤。 |
| `index` | 最後 | 插入位置。 |
| `tabWidth` | `null` | 覆寫該頁籤寬度。 |
| `tools` | `[]` | Tab strip mini tools array 或 selector。 |
| `style` | `null` | 套用到 tab panel 的 inline style object。 |

Tabs 會保留 `title` 的原始 HTML 字串供 API 與事件使用，並將標籤渲染在
頁籤標題中。例如舊 ERP 表單可直接使用：

```js
{
  title: '<span data-i18n="主資料"></span>'
}
```

`title` 會以 HTML 插入頁面，只能傳入應用程式控制的可信任內容；關閉按鈕的
無障礙名稱則使用渲染後的純文字。

Header tool 與 tab tool descriptor 使用 `{ iconCls, text, title, ariaLabel, handler }` 或 `onClick`。Icon class 必須在 `src/fabui.icon.css` 定義。

## Methods

| Method | 說明 |
| --- | --- |
| `options()` | 取得目前 Tabs options。 |
| `tabs()` / `getTabs()` | 取得全部 tab panel elements。 |
| `resize({ width, height })` | 調整尺寸並重算 overflow。也相容 `resize(width, height)`。 |
| `add(options)` | 新增 tab panel，回傳 panel element。 |
| `moveTab(which, targetIndex)` | 移至排序後的零基索引，保留選取。成功回傳 true。越界、位置不變、移動隱藏或固定頁籤、跨越固定頁籤時回傳 false。 |
| `setTabTooltip(which, text)` | 設定單頁提示。傳入空字串或 `null` 移除，回傳 Tabs。 |
| `hideTab(which)` / `showTab(which)` | 隱藏或恢復，回傳 Tabs。隱藏目前頁籤會改選其他可用頁籤。顯示後可再呼叫 select。 |
| `isTabVisible(which)` | 標題未隱藏時為 true，找不到時為 false。 |
| `close(which)` | 依 title、index 或 panel 關閉，成功回傳 `true`。 |
| `getTab(which)` | 依 title 或 index 取得 panel element。 |
| `getTabOptions(which)` | 取得指定 tab 的 options。 |
| `getTabIndex(tab)` | 取得 panel index。 |
| `getSelected()` | 取得目前 panel；未選取時為 `null`。 |
| `select(which)` | 選取有效 tab。 |
| `unselect(which)` | 取消目前選取。 |
| `exists(which)` | 檢查 title、index 或 panel 是否存在。 |
| `update(which, options)` | 更新 tab header／content／href。 |
| `update({ tab, type, options })` | EasyUI-compatible update 形式；`type` 保留作為相容欄位。 |
| `enableTab(which)` / `disableTab(which)` | 啟用或停用頁籤。 |
| `showHeader()` / `hideHeader()` | 顯示或隱藏 header。 |
| `showTool()` / `hideTool()` | 顯示或隱藏 header tools。 |
| `scrollBy(deltaX)` | 捲動 header；正數向左，負數向右。 |
| `setOptions(options)` | 更新 Tabs options 並重繪。 |
| `setLocale(locale, messages?)` | 切換三語系或覆寫文字。 |
| `setTheme(theme)` | 更新相容 theme 狀態，不載入或切換 CSS。 |
| `on(name, listener)` / `off(name, listener?)` | 訂閱或解除事件。 |
| `destroy()` / `dispose()` | 解除事件、Control registry 並還原剩餘 panels。 |

所有 setter methods 都回傳 Tabs instance。Tabs 建立後可用 `fabui.Control.getControl(host)` 或 `fabui.Tabs.getControl(host)` 取得 instance。

## Events

Options callbacks 使用 EasyUI 的主要參數順序：

| Callback | 參數 |
| --- | --- |
| `onBeforeSelect` | `title, index, panel`；回傳 `false` 取消。 |
| `onSelect` / `onUnselect` | `title, index, panel`。 |
| `onBeforeClose` | `title, index, panel`；回傳 `false` 取消。 |
| `onClose` | `title, index`。 |
| `onAdd` / `onUpdate` | `title, index, panel`。 |
| `onLoad` | `panel, title`。 |
| `onContextMenu` | `event, title, index`。 |
| `onReorder` | `title, fromIndex, toIndex, panel`，程式移動和拖曳共用。 |
| `onDblClick` | `e` 含 `tabs, panel, title, index, originalEvent`。關閉鈕及工具鈕不觸發。 |

`on(name, listener)` 對應 `select`、`unselect`、`close`、`add`、`update`、`load`、`contextmenu` 與 `reorder`，listener 會收到包含 `title`、`index`、`tab`、`fromIndex`、`toIndex` 等欄位的 event args。

## 鍵盤

焦點位於 tab strip 時：

- `ArrowLeft`／`ArrowRight`／`ArrowUp`／`ArrowDown`：移至下一個有效頁籤。
- `Home`／`End`：移至第一個／最後一個有效頁籤。
- `Delete`：關閉目前可關閉的頁籤。


## 程式移動及切換顯示

```js
const tabs = fabui.Tabs.getControl('#tabMainarea');
tabs.update(0, { pinned: true });
const panel = tabs.getSelected();
const index = tabs.getTabIndex(panel);
tabs.moveTab(panel, index + 1);
tabs.hideTab(panel);
tabs.showTab(panel).select(panel);
```

`which` 支援索引、標題、panel 或頁籤元素。目標索引包含隱藏頁籤，向右移一格使用 `index + 1`。只有滑鼠拖曳需啟用 `draggable`。移動保留選取，不觸發關閉及重新載入。鍵盤導覽跳過隱藏或停用頁籤。關閉目前頁籤時，通過 `onBeforeClose` 後依序取消選取、改選可用頁籤及通知 `onClose`。新選取仍受 `onBeforeSelect` 控制，成功時觸發一次 `onSelect`。若 `onBeforeClose` 已經切換頁籤，不會重複改選。

## 跨群組拖放與應用端排序

從可拖動的標題文字按住滑鼠，拖到目標標題左半、右半或標題列空白處即可放開。跨組時 Tabs 會在有效的原生 `dragenter` 允許放置，收到原生 `drop` 才依放開位置決定插入點。即使最後一步才進入目標，也不必再移動或等待提示。瀏覽器沒有送出 `drop` 時，`dragend` 只結束手勢，不會提交移動。

兩組都設 `draggable: true` 與相同的非空 `dragGroup`。拖曳標題時，以目標標題中點區分前後，可放到標題列空白處或空群組的內容區。未設定群組時沿用原來的同組方向排序。只支援 `top`、`bottom`。固定、隱藏、停用或單頁 `draggable:false` 都不能拖出。若允許在某頁前後插入，但不讓使用者拖動該頁，請用 `draggable:false`。`pinned:true` 會進一步禁止移動導致該頁索引改變。

下例由應用端持有排序資料。每次完成拖放後可在 `onDrop` 同步設計資料與復原紀錄，再重建預覽。若要由 Tabs 自動搬移原 panel，移除範例的 `onBeforeDrop`、`onDrop`，保留其他設定即可。

```html
<div id="upper"></div>
<div id="lower"></div>
<script>
  const model = {
    upper: [{ title: '主表', draggable: false }, { title: '明細 A' }, { title: '明細 B' }],
    lower: []
  };
  const undo = [];
  const groups = new Map();

  function render() {
    for (const tabs of groups.keys()) tabs.dispose();
    groups.clear();
    for (const id of ['upper', 'lower']) {
      const tabs = new fabui.Tabs(document.getElementById(id), {
        height: 160,
        tabPosition: id === 'upper' ? 'top' : 'bottom',
        draggable: true,
        dragGroup: 'designer',
        tabs: model[id],
        onBeforeDrop(e) {
          e.move = false;
        },
        onDrop(e) {
          const from = model[groups.get(e.sourceTabs)];
          const to = model[groups.get(e.targetTabs)];
          undo.push(structuredClone(model));
          const [item] = from.splice(e.sourceIndex, 1);
          to.splice(e.toIndex, 0, item);
          queueMicrotask(render);
        },
        onDblClick(e) {
          console.log(e.title, e.index, e.panel);
        }
      });
      groups.set(tabs, id);
      for (const panel of tabs.getTabs()) {
        const page = tabs.getTabOptions(panel);
        tabs.setTabTooltip(panel, page.draggable ? '拖曳以排序' : '不可拖曳');
      }
    }
  }
  render();
</script>
```

### 事件與順序

1. 來源 `onBeforeDrag(e)` 可回傳 `false` 或設 `e.cancel = true` 拒絕開始，此時不發後續拖曳事件。通過後觸發來源 `onDragStart(e)`。
2. 可接收的位置會觸發目標 `onDragOver(e)`，回傳 `false` 或設 `e.cancel = true` 可拒絕該位置。放開時會重新核對目標群組、頁籤及插入位置。已判定過的相同位置沿用最近一次結果，不重複通知。若沒有相符的原生 `dragover`，會先呼叫一次 `onDragOver(e)`，此時 `e.originalEvent.type` 是 `drop`，仍可取消。
3. 目標 `onBeforeDrop(e)` 可回傳 `false` 或設 `e.cancel = true` 取消。設 `e.move = false` 仍會通知 `onDrop`，元件不修改順序或選取。
4. 預設同組移動先觸發 `onReorder(title, fromIndex, toIndex, panel)`。預設跨組移動保留原 panel，來源若移走選取頁會嘗試選取鄰頁，目標有選取時維持，否則嘗試選取移入頁。選取仍受 `onBeforeSelect` 限制。跨組不發 `onClose`、`onAdd` 或 `onReorder`。
5. 成功時依序觸發目標 `onDrop(e)` 和來源 `onDragEnd(e)`。開始後取消或未放在可接收位置時，來源依序觸發 `onDragCancel(e)` 和 `onDragEnd(e)`。重建畫面可排在這些同步事件後。

也可用 `tabs.on('beforedrop', handler)` 等小寫事件，或用 `tabs.off('beforedrop', handler)` 解除。拖曳參數如下。

| 欄位 | 含義 |
| --- | --- |
| `sourceTabs, sourcePanel, sourceIndex, title` | 來源實例、原內容元素、起始索引與標題。 |
| `targetTabs, targetPanel, targetIndex` | 目標實例與滑鼠指向的原頁籤。空白處的 panel 為 null、索引為 -1。開始時尚無目標。 |
| `position` | `before`、`after`、`append`。尚無目標時為 null。 |
| `insertIndex, toIndex` | 前者是移除前的插入位置，後者是移除來源後的最終索引。同組往右移時後者已減一，直接用於 splice。索引從 0 起算並包含隱藏頁。空群組兩者皆為 0。 |
| `originalEvent, cancel, move, moved` | 原生事件、取消旗標、是否讓元件搬移、元件是否已完成搬移。 |
| `cancelled` | 取消與結束通知時提供。由應用端成功接手時為 false，此時 moved 也是 false。 |

動態調整單頁可用 `tabs.update(panel, { draggable: false, tooltip: '鎖定' })`。雙擊可用 `tabs.on('dblclick', e => console.log(e.panel, e.title, e.index))`。

原生拖曳結束、視窗失焦、游標離開視窗或釋放來源時會清理提示及暫時監聽器。瀏覽器原生 Esc 取消由 dragend 處理，頁面收到 Escape 時也會取消。
