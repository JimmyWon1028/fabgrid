# fabui.Layout API

`fabui.Layout` 是以 `fabui.Panel` 組成的五區 pure JavaScript 版面容器。支援 north、south、east、west、center、拖曳 Splitter、收合區域、隱藏區域、動態加入／移除與巢狀 Layout，不依賴 jQuery 或 EasyUI runtime。

Layout 的 Splitter、拖曳 active 色、collapsed bar、border、文字與箭頭 sprite 會分別對應既有 16 組 EasyUI `layout.css`／`layout_arrows.png` 視覺；`mono` 沿用 Default 結構並套用單色 SVG icon。收合與展開 icon 不顯示滑鼠 hover 效果，鍵盤 `focus-visible` 提示只在未 hover 時顯示。正式 source 與 build 使用 `src/theme/<theme>/images/`，不依賴本機參考用的 `res/`。

## 建立

```html
<div id="layout" style="width:900px;height:600px">
  <div data-region="north" title="North"></div>
  <div data-region="west" title="West"></div>
  <div data-region="center" title="Center"></div>
</div>
```

```js
var layout = new fabui.Layout('#layout', {
  regions: {
    north: { height: 80, split: true },
    west: { width: 220, split: true },
    center: { border: true }
  }
});
```

`center` 是必要區域；其餘四個 edge regions 為選用。每一區都可透過 `layout.panel(region)` 取得 `fabui.Panel` instance。

中央區在一般顯示及區域收合動畫期間不建立獨立的 stacking context，讓具足夠 `z-index` 的 `position: fixed` 全螢幕內容能覆蓋四邊區域。拖曳分隔線期間暫時隔離中央區，結束後解除。其他祖先若另建 stacking context，仍受該祖先的堆疊順序限制。

## Layout options

| Option | 預設 | 說明 |
| --- | --- | --- |
| `width` / `height` | `null` | Layout CSS 尺寸。 |
| `fit` | `false` | 填滿父容器；host 是 `body` 時自動填滿。 |
| `bodyPadding` | `null` | 所有區域共用的 Panel 內容內距。數字為 px，亦接受 CSS padding 字串。 |
| `cls` | `''` | 加到 Layout host 的自訂 class。 |
| `splitSize` | `5` | Splitter 厚度。 |
| `includeSplitSize` | `false` | 設為 `true` 時，west／east 的 width 和 north／south 的 height 包含分隔線。可在 regions 個別覆寫。例 `width: 400, split: true, splitSize: 5` 對應 395px 面板與 5px 分隔線。收合、隱藏或關閉分隔線時不扣除。 |
| `collapseDelay` | `100` | Float region 離開後自動收起的延遲毫秒數。 |
| `animate` | `true` | 收起／展開 edge region 時是否顯示過渡動畫。 |
| `animationDuration` | `180` | 收起／展開動畫時間，單位為毫秒。 |
| `regions` | `null` | 五區 options map。 |
| `theme` | `'inherit'` | 相容用 theme metadata；實際配色由外部 Theme CSS 決定。 |
| `locale` | `'en'` | `en`、`zh-TW`、`zh-CN`。 |
| `messages` | `null` | 覆寫目前 locale 的文字。 |

啟用 `includeSplitSize` 的區域會在初始化後交由 Layout 控制大小。原始元素的行內寬高用作對應方向的初始值，`regions` 設定優先。五區的 Panel body 隨外框伸縮，內層百分比尺寸以扣除標題、頁尾、邊框和 padding 後的內容區為準。`dispose()` 會還原原始行內樣式。

## Region options

Region options 會傳給共用的 `fabui.Panel`，並增加以下 Layout 設定：

| Option | 預設 | 說明 |
| --- | --- | --- |
| `region` | — | `north`、`south`、`east`、`west`、`center`。 |
| `bodyPadding` | 繼承 Layout | 覆寫此區域的內距。HTML 行內指定的各邊仍優先。 |
| `width` / `height` | — | east／west 使用 width；north／south 使用 height。 |
| `split` | `false` | 顯示可拖曳與鍵盤操作的 Splitter。 |
| `collapsible` | `true` | Edge region 是否可收合。 |
| `collapsed` | `false` | 初始化是否收合。 |
| `hidden` | `false` | 初始化是否完全隱藏 edge region；隱藏時不保留 collapsed bar 或版面空間。 |
| `minWidth` / `minHeight` | `10` | Splitter 最小尺寸。 |
| `maxWidth` / `maxHeight` | `10000` | Splitter 最大尺寸。 |
| `expandMode` | `'float'` | 收合 bar 點擊行為：`float`、`dock` 或 `null`。 |
| `collapsedSize` | `28` | 收合 bar 尺寸。 |
| `hideExpandTool` | `false` | 隱藏收合 bar 的展開按鈕。 |
| `hideCollapsedContent` | `true` | 隱藏收合 bar 標題。 |
| `collapsedContent` | `''` | 收合 bar 的文字或 `(title) => string`。 |

其餘 `title`、`iconCls`、`border`、`href`、`loader`、`cache`、`tools`、`content` 與 lifecycle options 沿用 [Panel API](./panel-api.md)。

## Methods

| Method | 說明 |
| --- | --- |
| `resize({ width?, height? })` | 更新 Layout 尺寸與五區幾何。 |
| `getRegionSize(region)` | 讀回四邊展開時的設定尺寸。center 或不存在的區域回傳 `null`。 |
| `setRegionSize(region, size, { silent }?)` | 指定有限數字，單位 px。回傳 Layout。無效、非邊區或限制後未改變時不動作。 |
| `panel(region)` | 取得指定 `fabui.Panel`，不存在時回傳 `null`。 |
| `collapse(region)` / `expand(region)` | 收合或 dock 展開 edge region。 |
| `hide(region)` / `show(region)` | 完全隱藏或顯示 edge region，不改變原本的 collapsed 狀態。 |
| `isVisible(region)` | 區域存在且未隱藏時回傳 `true`。 |
| `add(options)` | 動態加入 region，回傳該 Panel。 |
| `remove(region)` | 移除 edge region。 |
| `split(region)` / `unsplit(region)` | 開啟或關閉 Splitter。 |
| `stopCollapsing()` | 收起目前 float 展開的 region。 |
| `setTheme(theme)` / `setLocale(locale, messages?)` | 更新相容 theme 狀態或語系；`setTheme()` 不切換 CSS。 |
| `on(name, handler)` / `off(name, handler?)` | 管理 lifecycle listener。 |
| `destroy()` / `dispose()` | 銷毀 Layout 並還原 region hosts。 |

Splitter 支援 pointer drag；拖曳期間只移動 active Splitter 預覽，Panel 與內容保持原尺寸，pointer up 後才一次提交 region 尺寸並發出 `RegionResize`，pointer cancel 不套用變更。Focus Splitter 後可用方向鍵每次立即調整 10px。Document pointer listeners 只在拖曳期間綁定，結束、取消或 dispose 時立即解除。

隱藏與收合是不同狀態。`hide(region)` 會同時移除 Panel、Splitter、collapsed bar 及該區域占用的版面空間；`show(region)` 會依隱藏前保留的尺寸與 collapsed 狀態恢復。`center` 是必要區域，因此 `hide('center')` 與 `show('center')` 不做任何變更。

收起／展開會同步動畫 edge region、center、Splitter 與 collapsed bar。當作業系統啟用「減少動態效果」時，Layout 會自動停用動畫並立即完成狀態切換。

## Events

Constructor callbacks 使用 `(layout, eventArgs)`：

- `onCollapse` / `onExpand`
- `onHide` / `onShow`
- `onAdd` / `onRemove`
- `onResize`
- `onRegionResize`
- `onDestroy`

對應的 native event names 為 `collapse`、`expand`、`hide`、`show`、`add`、`remove`、`resize`、`regionresize`、`destroy`。

## 保留內容並調整單一區域

```html
<div style="width:1168px;height:566px">
  <div id="container"><div id="workspace"></div></div>
</div>
<script>
  const outer = new fabui.Panel('#container', {
    fit: true, noheader: true, border: false, bodyPadding: 0
  });
  const layout = new fabui.Layout('#workspace', {
    fit: true, includeSplitSize: true, splitSize: 5, bodyPadding: 0,
    regions: {
      west: { width: 400, minWidth: 180, maxWidth: 500, split: true, noheader: true, border: false },
      north: { height: 314, minHeight: 80, maxHeight: 380, split: true, noheader: true, border: false },
      center: { bodyPadding: '15px 0', noheader: true, border: false }
    },
    onRegionResize(sender, e) {
      console.log(e.region, e.size, e.width, e.height);
    }
  });
  const west = layout.getRegionSize('west');
  layout.setRegionSize('west', 450).setRegionSize('north', 350);
  layout.setRegionSize('west', west, { silent: true });
  layout.setRegionSize('north', 314, { silent: true });
</script>
```

west／east 使用寬度和 minWidth、maxWidth。north／south 使用高度和 minHeight、maxHeight。程式、拖曳、鍵盤共用同一組限制。讀取值是展開時的設定，收合或隱藏時仍可讀寫，展開或顯示時套用。容器空間不足時，畫面實際尺寸可能小於設定。

| 設定 400，splitSize 為 5，空間足夠 | Panel 外框 | 區域含分隔線 | getRegionSize |
| --- | ---: | ---: | ---: |
| `includeSplitSize:true` | 395 | 400 | 400 |
| `includeSplitSize:false` | 400 | 405 | 400 |

只在展開且有分隔線時依實際厚度計算。程式變更尺寸會先重排，再發出 `onResize` 和 `onRegionResize(layout, e)`。`e.layout` 是 Layout，`e.region` 是區名，`e.size` 可直接存回設定，`e.width`、`e.height` 為當時 Panel 外框的實測值。`silent:true` 略過此 Layout 本次兩個通知，巢狀控制項仍正常調整。相同尺寸不重排或通知。銷毀時依序執行 `layout.dispose()`、`outer.dispose()`。
