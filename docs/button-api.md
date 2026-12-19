# fabui.Button API

`fabui.Button` 是 FabUI core 內建的 pure JavaScript 按鈕元件。視覺與主要 options 參考 jQuery EasyUI LinkButton，但不依賴 jQuery 或 EasyUI runtime。和 LinkButton 相同，host 一律使用 `<a>`。

## 建立 Button

```html
<a id="saveButton" href="javascript:void(0)">儲存</a>
```

```js
var saveButton = new fabui.Button('#saveButton', {
  text: '儲存',
  iconCls: 'icon-save',
  onClick: function(sender, args) {
    console.log(sender.options.text, args.originalEvent);
  }
});
```

Anchor 仍保留原本連結行為：

```html
<a id="helpButton" href="./help.html">說明</a>
```

```js
new fabui.Button('#helpButton', {
  iconCls: 'icon-help'
});
```

## Options

| Option | 預設值 | 說明 |
| --- | ---: | --- |
| `width` / `height` | `null` / `null` | number 轉為 px，也接受 `80%` 等 CSS 尺寸。 |
| `id` | `null` | host 的 `id`。 |
| `disabled` | `false` | 停用 click、連結導覽與鍵盤操作。 |
| `toggle` | `false` | click 時切換 selected 狀態。 |
| `selected` | `false` | 初始 selected 狀態。 |
| `group` | `null` | Toggle group 名稱；同組只保留一個 selected Button。 |
| `customStyle` | `false` | 設為 `true` 時，沿用外層連結的背景、邊框、圓角、字型、文字色彩、文字陰影與滑鼠移入樣式。 |
| `plain` | `false` | 使用透明背景。水平排列的 small plain 按鈕在一般狀態以 1px 內距預留滑入框線。 |
| `outline` | `false` | 只顯示外框的 Button。 |
| `text` | `''` | 顯示文字，使用 `textContent` 安全寫入。 |
| `iconCls` | `null` | 16×16 icon class，統一使用 `icon-xxx`。 |
| `iconAlign` | `left` | `left`、`right`、`top`、`bottom`。 |
| `size` | `small` | `small` 或 `large`。橫排 small Button 的圖文間距為 4px，左右內距各 6px，一般及 plain 模式預設高度均為 30px。 |
| `fit` | `false` | 寬高填滿 parent。 |
| `cls` | `''` | 額外套用到 host 的 class。 |
| `theme` | `inherit` | 相容用 theme metadata；實際配色由外部 Theme CSS 決定。 |
| `onClick` | `null` | click callback；回傳 `false` 可阻止 anchor 導覽。 |

## 沿用連結外觀

用 `new fabui.Button(element, { customStyle: true })` 或在既有的 `data-options` 中加入 `customStyle:true`。原有 class 可以直接使用，無須再傳 `cls`。

啟用後，外部樣式控制一般、Hover 及選取外觀，優先於 `plain`、`outline` 和主題配色。FabUI 繼續控制內距、圖文排列、焦點框及停用狀態。外部的 `:hover` 規則在停用時仍可匹配，按鈕會降低透明度並阻擋操作。

## Properties

| 名稱 | 說明 |
| --- | --- |
| `options` | 目前 options 與 selected／disabled 狀態。 |
| `hostElement` | 原始 `<a>`。 |
| `theme` | 目前解析後的 FabUI theme。 |

## Methods

所有 setter 與狀態 methods 都回傳 Button instance。

| Method | 說明 |
| --- | --- |
| `resize({ width, height })` | 動態調整尺寸。 |
| `disable()` / `enable()` | 停用或啟用。 |
| `select()` / `unselect()` | 設定 selected；group Button 不可直接 unselect，需選取同組另一項。 |
| `setText(text)` | 更新安全純文字。 |
| `setIcon(iconCls, iconAlign?)` | 更新 icon 與可選的排列方向。 |
| `setTheme(theme)` | 更新相容 theme 狀態，不載入或切換 CSS。 |
| `on(name, listener)` / `off(name, listener?)` | 訂閱或解除事件。 |
| `destroy()` / `dispose()` | 解除 listeners、Control registry，並還原 host 原始 DOM、class、style 與 ARIA。 |

## Events

Constructor callback 使用 `onClick`、`onSelect`、`onUnselect`、`onResize`；`on()` 使用小寫名稱。

| Event | Detail |
| --- | --- |
| `click` | `{ button, originalEvent, selected }` |
| `select` / `unselect` | `{ button, selected }` |
| `resize` | `{ button, width, height }` |

Toggle Button 會維護 `aria-pressed`，disabled Button 會維護 `aria-disabled` 並移出 Tab 順序。Anchor 保留原生 Enter 行為，另支援 Space 啟用；未提供 `href` 時會自動補上無導覽作用的 LinkButton href。
