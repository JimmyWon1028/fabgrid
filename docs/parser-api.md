# FabUI Parser

完整版的 `fabui.Parser` 只在呼叫時初始化指定容器和其子元素。原生標記使用 `data-fabui` 或 `fabui-*` class。控制項沿用各自的公開建構函式和 `getControl(element)`。不需要 jQuery。

```html
<div id="area">
  <div data-fabui="layout" style="width:720px;height:360px">
    <div data-options="region:'west',width:180,split:true"></div>
    <div data-region="center">
      <div class="fabui-tabs" data-options="fit:true">
        <div title="首頁" data-options="pinned:true">
          <input name="created" data-fabui="datetimebox" data-options="showSeconds:true">
        </div>
        <div title="說明" data-options="closable:true">說明文字</div>
      </div>
    </div>
  </div>
</div>
```

```js
const area = document.querySelector('#area');
const report = fabui.Parser.parse(area, {
  easyui: true,
  onError({ element, name, error }) {
    console.error(name, element, error);
  },
  onComplete({ created, skipped, errors }) {
    console.log(created.length, skipped.length, errors.length);
  }
});
const field = area.querySelector('[name="created"]');
const editor = fabui.EditBox.getControl(field);
console.log(editor.getValue());
```

## 公開方法

| 方法 | 行為 |
| --- | --- |
| `parse(container, settings = {})` | 同步初始化，容器可傳 DOM、Document 或 selector。回傳 `{container, created, skipped, errors}`。新增 HTML 後可以再呼叫。 |
| `parseOptions(element, settings = {})` | 只讀取設定。支援元素或 selector。語法錯誤會拋出含位置的 SyntaxError。 |
| `getPlugins()` | 回傳可用名稱陣列副本。 |
| `register(name, factory)` | 註冊或替換同步工廠，回傳 Parser。工廠接收 `(element, options, context)`，須回傳實例。 |
| `dispose(container)` | 依建立順序反向釋放 Parser 建立的實例，包含已移至頁面層的 Window 和 Menu。回傳釋放筆數。於移除容器前呼叫。 |

`created` 和 `skipped` 各筆提供 `element`、`name`、`control`。遇到設定或初始化錯誤時記入 `errors`，並以 `{ element, name, error }` 呼叫 `onError`。完成一輪後呼叫一次 `onComplete(report)`。遠端載入仍由各控制項的載入事件通知。手動建立的元件由原呼叫者管理。

```js
fabui.Parser.register('partcode', (element, options) =>
  new fabui.EditBox(element, { ...options, editor: 'text' })
);
area.insertAdjacentHTML('beforeend', '<input data-fabui="partcode">');
fabui.Parser.parse(area);
fabui.Parser.dispose(area);
```

## 標記和相容範圍

- 內建 `layout`、`panel`、`tabs`、`window`、`button`、`menubutton`、`splitbutton`、`switchbutton`、`form`、`tooltip`、`menu`。
- `editbox`、`textbox`、`numberbox`、`combobox`、`datebox`、`datetimebox`、`timebox`、`combogrid` 使用 EditBox。Button 系列使用 `<a>`。MenuButton 和 SplitButton 的 `menu` 指向同一容器內的選單。SwitchButton 使用 input，釋放後還原原來的 type。
- 設定 `easyui:true` 才辨識對應的 `easyui-*` class，含 `easyui-linkbutton`、`easyui-dialog` 別名。`easyui-layout` 預設包含分隔線尺寸，可明確設定 `includeSplitSize:false`。未知的 class 會略過，未知的 `data-fabui` 名稱會回報錯誤。
- 常用 HTML 屬性、`data-*`、行內寬高和 `data-options` 可合用，後者優先。字串使用單或雙引號。支援數值、布林、null、陣列和巢狀物件，可省略最外層大括號。禁止表達式、函式、全域變數和原型鍵。事件請在應用程式的可信程式碼中綁定。

## 設計器預覽

```js
const preview = document.querySelector('#preview');
fabui.Parser.dispose(preview);
preview.replaceChildren();
fabui.Parser.parse(preview, {
  safe: true,
  easyui: true,
  html: templateSource,
  onError: ({ error }) => console.error(error)
});
```

`safe:true` 會清理容器內的來源標記，略過來源回呼、移除行內事件、腳本及部分主動內容，限制遠端載入與工具設定。搭配 `html` 時先在惰性的 template 處理字串，再加入預覽容器，避免來源事件在插入時先執行。只傳已掛載 DOM 無法撤回先前執行的事件。預覽請用獨立容器。此模式針對表單範本，仍信任應用程式註冊的工廠，無法取代針對不可信 HTML 的完整消毒或隔離。

## 宣告滿版 Panel、Layout 與拖曳群組

```html
<div id="previewArea" style="width:900px;height:520px">
  <div data-fabui="panel" data-body-padding="0" data-options="fit:true,noheader:true,border:false">
    <div data-fabui="layout" data-options="fit:true,bodyPadding:0">
      <div data-region="west" data-options="width:240,border:false,noheader:true">
        <div data-fabui="tabs" data-drag-group="preview" data-options="draggable:true,fit:true">
          <div title="固定來源" data-draggable="false">A</div>
          <div title="明細" data-tooltip="可以拖曳">B</div>
        </div>
      </div>
      <div data-region="center" data-body-padding="15px 0">
        <div data-fabui="tabs" data-drag-group="preview"
             data-options="draggable:true,tabPosition:'bottom',fit:true"></div>
      </div>
    </div>
  </div>
</div>
<script>
  fabui.Parser.parse('#previewArea');
</script>
```

`data-body-padding` 的純數字轉為 px，其他字串沿用 CSS padding 語法。原始行內樣式指定的邊優先。區域設定優先於 Layout 共用值。事件請在解析後透過 `fabui.Tabs.getControl(element).on('beforedrop', handler)` 註冊。實際跨組移動後，Parser 建立的內容會隨目標群組釋放。預覽結束時呼叫 `fabui.Parser.dispose('#previewArea')`。
