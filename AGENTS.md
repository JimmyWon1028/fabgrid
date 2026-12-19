# FabGrid 專案筆記

## 語言與風格

- 回覆使用者時一律使用繁體中文。
- 回答保持簡短，只回答使用者本次提出的問題，不延伸或重複先前問題。
- 代碼註釋必須使用英文。
- 代碼縮排一律使用兩個空白，不使用 tab。

## Git 與 GitHub 工作規則

- 可以依任務需要建立本地 commit，但不要主動推送到 GitHub。
- 只有在使用者明確要求「上傳」、「推送」、「同步到 GitHub」或同等意思時，才執行 `git push` 或 GitHub 遠端操作。
- 除非使用者明確要求建立或切換分支，否則不得自行建立分支或切換離開目前分支；`build`、`push`、發佈或一般開發要求都不代表授權建立新分支。
- 不得只根據受限沙箱內一般文字格式的 `gh auth status` 輸出判定 GitHub token 失效；DNS 解析失敗、無法連線 `api.github.com` 或其他網路限制都必須先視為環境問題。應先以 `gh auth status --hostname github.com --json hosts` 檢查結構化錯誤，並在允許網路的環境重試 GitHub／Git 操作；只有在網路可用且 GitHub 明確回覆認證失敗時，才可告知使用者 token 失效或要求重新登入。

## 改進原則

1. 任何改進都不得破壞既有的正常行為。
2. 必須完整保留所有原有功能。
3. 若無法排除改壞既有功能或正常行為的風險，就不進行修改。

## 開發工作流程

- 修改範圍、需求意圖或既有行為是否應保留，只要有任何不確定，必須先向使用者確認清楚再修改；不得自行擴大需求、移除未被要求移除的功能或改變未被要求改變的行為。
- 回答 FabGrid／FabUI 的預設值、API 契約、相容別名或實際行為（例如 `autoUnmask`）前，必須先查閱目前原始碼與相關測試，必要時再對照文件；不得只憑記憶、舊工作紀錄、文件或推測回答。若原始碼、測試與文件不一致，必須明確指出差異，不得自行斷言。
- `res/` 位於專案根目錄，只存放本機參考檔案；build、Demo 與正式 source 不得依賴，Git/GitHub 必須忽略。
- 日常修改不要每次都編譯到 `dist`。
- 除非使用者明確要求「編譯」、「build」、「重建 dist」、「產生 dist」或同等意思，否則不要主動執行會更新 `dist` 的指令，例如 `npm run build` 或 `npm run smoke`。
- fabLoader 是上述規則的唯一例外：只要修改 fabLoader 或 fabDom 原始碼，或修改其共用 build 邏輯，完成後必須自動執行 `npm run build:fabloader`，而且只允許更新 `dist/fabLoader.js` 與 `dist/fabLoader.min.js`；不得連帶執行其他 build、產生獨立 fabDom dist 或改寫其他 `dist/` 輸出。
- Build 命令固定依照以下範圍執行：
  - `build`／`build fabui`：執行 `npm run build`，只編譯 `fabui.*`，不包含 Diagram、`fabui.lite.*`、`fabui.gantt.*`、`fabui.scheduler.*` 與 `fabui.htmleditor.*`；`dist/fabui.*` 不得包含 Diagram 或 HtmlEditor JavaScript／CSS。
  - `build lite`：執行 `npm run build:lite`，只編譯 `fabui.lite.*`。
  - `build diagram`：只編譯獨立 Diagram，產生 `dist/fabui.diagram.js`、`dist/fabui.diagram.min.js`、`dist/fabui.diagram.css` 與 `dist/fabui.diagram.min.css`，不得重新編譯或寫入 `dist/fabui.*`。
  - `build gantt`：執行 `npm run build:gantt`，只編譯 `fabui.gantt.*`。
  - `build scheduler`：執行 `npm run build:scheduler`，只編譯 `fabui.scheduler.*`。
  - `build htmleditor`：執行 `npm run build:htmleditor`，只編譯獨立 HtmlEditor，產生 `dist/fabui.htmleditor.js`、`dist/fabui.htmleditor.min.js`、`dist/fabui.htmleditor.css` 與 `dist/fabui.htmleditor.min.css`，不得重新編譯或寫入 `dist/fabui.*`。
  - `build fabloader`：執行 `npm run build:fabloader`，將 `src/fabdom/fabDom.js` 與 `src/fabloader/fabLoader.js` 合併，產生 `dist/fabLoader.js` 與 `dist/fabLoader.min.js`；`build fabloader min`：執行 `npm run build:fabloader -- min`，只產生並保留含 fabDom 的 `dist/fabLoader.min.js`。
  - `build loader`：執行 `npm run build:loader`，只編譯 `src/fabloader/fabLoader.js`，不包含 fabDom，產生 `dist/fabLoader.js` 與 `dist/fabLoader.min.js`；`build loader min`：執行 `npm run build:loader -- min`，只產生並保留不含 fabDom 的 `dist/fabLoader.min.js`。fabLoader 與 loader scope 都不屬於 `fabui.*`，不納入 `build all` 或逗號 scope，也不得產生 ESM。
  - `build theme`：執行 `npm run build:theme`，只編譯 `dist/theme/` 下完整 17 組 theme CSS 與圖片依賴，包含 `fabui.default.css` 與 `fabui.default.min.css`，不得重新編譯或刪除其他 `dist/` 輸出；`build theme min` 執行 `npm run build:theme -- min`，只保留 17 組 `.min.css`，包含 `fabui.default.min.css`。
  - `build locale`：執行 `npm run build:locale`，只編譯 `dist/locales/` 下的 `fabui-locale.en.{js,min.js}`、`fabui-locale.zh-TW.{js,min.js}` 與 `fabui-locale.zh-CN.{js,min.js}`，不得重新編譯或刪除其他 `dist/` 輸出；`build locale min` 執行 `npm run build:locale -- min`，只保留三個 `.min.js` 語言檔。
  - `build clear`：只清除 `dist/` 下的所有檔案與資料夾並保留 `dist/` 目錄本身，不得執行任何編譯。
  - `build all`：依序執行 `npm run build`、`npm run build:lite`、`build diagram`、`npm run build:gantt`、`npm run build:scheduler`、`npm run build:htmleditor`、`npm run build:locale`、`npm run build:vue`、`npm run build:jquery`、`npm run build:fabui-jquery`，編譯以上全部發佈輸出與三個 wrapper；一般 `build` 已包含 theme，因此不重複執行 `build theme`，也不得額外執行 `build clear`。
  - 可用半形逗號一次指定多個編譯範圍，格式固定為 `build <scope>,<scope> [min]`，逗號左右不得有空白；例如 `build fabui,htmleditor min` 必須依序編譯 FabUI core 與 HtmlEditor，並對兩個範圍都套用 `min`。可組合的 scope 為 `fabui`、`lite`、`diagram`、`gantt`、`scheduler`、`htmleditor`、`theme`、`locale`，依使用者列出的順序各執行一次；重複 scope 只執行第一次。`all` 與 `clear` 必須單獨使用，不得放入逗號清單，也不得和其他 scope 組合。
  - 所有編譯命令都可在尾端加上 `min`，包含 `build min`、`build lite min`、`build diagram min`、`build gantt min`、`build scheduler min`、`build htmleditor min`、`build fabloader min`、`build loader min`、`build theme min`、`build locale min` 與 `build all min`。加上 `min` 時，只產生並保留該範圍內檔名含 `.min.` 的壓縮版 JS／CSS，不得產生或保留同範圍的非壓縮輸出；`build htmleditor min` 只產生並保留 `dist/fabui.htmleditor.min.js` 與 `dist/fabui.htmleditor.min.css`，`build fabloader min` 與 `build loader min` 都只產生並保留各自模式的 `dist/fabLoader.min.js`；theme 所需圖片依賴仍須保留。`build clear` 不適用 `min`。
- 所有 build 命令一律不得產生 `.esm.js`、`.esm.min.js` 或其他 ESM 發佈檔；只輸出 browser global JavaScript、壓縮 JavaScript、CSS、壓縮 CSS 與必要 theme／圖片資產。
- FabUI 完整版 `fabui.js`／`fabui.min.js` 必須包含 Lite 版的所有功能；完整版 `fabui.css`／`fabui.min.css` 必須包含 Lite 版的所有樣式。修改 Lite 版時必須同步修改完整版，保持功能與樣式完整涵蓋。
- Diagram、Gantt、Scheduler、HtmlEditor、Vue 2、FabGrid jQuery 與 FabUI jQuery 必須保持獨立 bundle，不得併入 `fabui.*` core。一般 `build` 不編譯 wrapper；`build all` 必須在 locale 之後依序執行 `npm run build:vue`、`npm run build:jquery` 與 `npm run build:fabui-jquery`。三個 wrapper 仍可使用各自的獨立 build 命令。
- 修改確認完成後，預設啟動開發伺服器，提供本機網址讓使用者自行測試。
- 所有 `demo/*.html`、共用 Demo 設定與動態產生的 theme selector 都必須以 `default` 作為初始主題；選擇其他 theme 時必須更換外部 Theme CSS 並重新載入頁面，不得以 runtime theme class 動態切換。
- 若任務需要驗證但使用者沒有要求編譯，優先使用不會改寫 `dist` 的檢查方式；如果現有驗證只能透過 build/smoke 完成，先回報限制並等待使用者指示。
- FabUI CSS 必須使用自己的 namespace（FabUI 用 `fui-*`、FabGrid 用 `fg-*`），涵蓋核心、Lite、獨立附加元件與全部 17 套主題。樣式只控制元件自身的結構，使用者放入的 HTML、模板、formatter、報表、第三方套件和巢狀元件各自保有樣式。外層有 namespace 仍不足以隔離內容，禁止使用 `.fui-tabs *` 這類規則重設全部後代或偽元素的 `box-sizing`、字型、行高、間距、邊框、顯示及溢位等屬性。
- 容器狀態優先用直接子元素、明確的結構 class 或元件自有標記限定作用範圍。不得全域覆蓋 `html`、`body`、原生標籤或共用 class，不得用另一條全域規則、`!important` 或針對特定 ERP、表單、第三方套件的例外修補。逐條確認用途和相依關係，禁止批次刪除所有 `*` 規則。樣式隔離異動要比對外部內容放入前後的 computed style 與實際尺寸，回歸巢狀元件、17 套主題及原有 API、事件與操作。
- FabUI 使用的 icon 定義統一放在 `src/fabui.icon.css`，例如 `icon-datebox`、`icon-refwin`，不要在核心 CSS 直接硬編圖檔路徑。保留 `iconCls` 自訂 class，內建 `.icon-*` 及主題覆寫以 `:where(...)` 限定在 FabUI／FabGrid 自身的圖示元素，獨立使用內建圖示可在同一元素加 `fui-icon`。分頁圖示只作用於 Grid 自身的圖示元素。外部普通 icon class 必須能覆蓋 FabUI 子元素 reset，不得要求外部加上 `:root` 或 `!important`。`src/core/native-controls.css` 子元素 reset 維持低權重 `:where(...)`，對外圖示維持單一 class 的優先權，讓後載入的同名 class 可直接覆蓋。
- FabUI core 內部使用的原生 `button`、`input`、`label`、`select`、`textarea` 與 `<a>` 必須具有固定 component class，並由 `src/core/native-controls.css` 與 component selector 隔離一般 tag selector；17 組 theme、built-in icon、selected／disabled／readonly 狀態的覆寫權重必須保持有效。此契約目前只涵蓋 FabUI core，不自動擴及 Diagram、Gantt、Scheduler 與 HtmlEditor 等獨立附加元件。
- 開發測試優先使用 source-mode `demo/dev-grid.html`，直接引用公開入口 `src/fabui.js` 與 `src/fabui.css`；build-mode 主 Demo 固定為 `demo/grid.html`。兩者的功能、控制項、預設值與互動必須保持一致，只允許 source／dist 載入方式及必要的 locale 載入差異。內部模組仍放在各自目錄。修改 source 或共用 Demo script 後要同步更新兩頁的 query version，避免瀏覽器快取造成誤判。
- `demo/dev-grid.html` 與 `demo/grid.html` 的 `editMode` 預設為 `false`；工具列勾選「編輯」只將 `allowEditing` 設為 `true`，`editOnSelect` 維持 `false`，因此單擊只選取 cell，雙擊、Enter 或 F2 才進入編輯。
- 除 Demo 索引 `demo/dev.html` 與 `demo/index.html` 外，所有 Demo 畫面上的按鈕、下拉、輸入、checkbox、radio 與 file 欄位都必須優先使用對應 FabUI 元件；共用補強集中於 `demo/js/demo-controls.js`，`dev-*.html` 由 `demo/js/dev-controls.js` 注入 `src/` FabUI，非 `dev-*.html` 由 `demo/js/dist-controls.js` 注入 `dist/` FabUI，不得在個別 Demo 以硬編 CSS 仿造元件。Demo CSS 只負責頁面排版，不得以通用 `button`／`select`／`input` selector 覆蓋 `.fui-*` 的框線、背景、padding、icon、字型或互動狀態。`demo/dev.html` 必須以一般文字 `<a>` 連結並列開發版與正式版，只有第一欄 Demo 項目可由 `demo/js/dev-index.js` 原生上下拖曳調整當次顯示順序；開發版與正式版連結不可拖曳，滑鼠移入時必須維持一般箭頭指標。`demo/index.html` 只列正式版，排列順序必須跟隨 `demo/dev.html` 中具有正式版連結的項目。兩個索引不得載入 FabUI CSS／JavaScript，也不得將連結轉成 FabUI Button。
- FabUI core 與獨立附加元件只內建英文；`en`、繁中與簡中語言檔集中於 `src/locales/fabui-locale.en.js`、`src/locales/fabui-locale.zh-TW.js`、`src/locales/fabui-locale.zh-CN.js`，需要時才載入。未載入任何語言檔時預設英文；英文語言檔用於明確切回內建英文。語言包載入後必須自動設為全域顯示語言並更新既有控件；指定未載入語言時必須回退英文。新增任何核心 UI 文字時，必須同步補齊 `en`、`zh-TW`、`zh-CN` locale key；三組 locale pack 的 key 必須一致，且 `zh-Hant`／`zh_Hant_TW` 要正規化為 `zh-TW`、`zh-Hans`／`zh_CN` 要正規化為 `zh-CN`。demo-only 文字若會隨語言切換，也要放進 demo locale pack，不要寫死單一語言。
- 所有支援 theme 的公開元件都必須公開相同的 17 組 `themes` metadata；第 17 組為 `mono`，使用 Metro Gray 的版面色調與 `src/theme/mono/images/` 的單色 SVG。Mono theme 的 PNG sprite 必須拆成相對應的獨立 SVG，CSS 不得引用 PNG／GIF。Build 必須另外輸出同名檔案到 `dist/theme/mono/` 並讓正式 Mono CSS 引用該資料夾。`fabui.css`、`fabui.min.css` 與 Lite CSS 只內建 Default 配色；其他 16 組 Theme CSS 必須使用相同固定 selector，載入於所有 FabUI／附加元件 CSS 之後直接覆蓋 Default，不得依賴 `fg-theme-*` class。Chart 與其他核心視覺不得硬編只適用淺色主題的文字、背景或線條顏色，應沿用共用 theme variables。
- popup menu 樣式要維持一致：左側 icon 欄、icon 後分隔線、緊湊列高與清楚 hover/active 狀態；後續新增 popup menu 時沿用目前 filter menu 的視覺規則。
- 所有既有與未來新增的 popup 都必須支援按 `Escape` 與點擊 popup 外部關閉；點擊 popup 內部或其 trigger 不得誤關閉。關閉只負責收起 popup，不得隱含套用、清除或提交尚未確認的內容；同時開啟多個 popup 時，點進其中一個也必須關閉其餘 popup。Popup 所需的 document／window listener 只在開啟期間綁定，關閉或 dispose 時必須立即解除。掛載到頁面層的 popup 必須動態高於 Grid 所在視窗的 stacking level，不得硬編特定外部視窗套件的 z-index。
- 工作進度記錄放在 `worklogs/YYYY-MM-DD.md`，固定使用 `## 完成進度` 標題，只記錄實際完成的功能、行為修正與問題處理結果。工作日誌不得記錄 README／AGENTS 更新、重新執行任何 `npm run build*`，或測試、benchmark、smoke、瀏覽器操作等驗證過程與結果；功能契約改動時仍須同步更新 README 與本文件，但此同步動作本身不寫入工作日誌。
- Excel 預設匯出完整欄位集合，隱藏欄位必須保留資料並在工作表標記為 hidden；只有明確傳入 `visibleOnly === true` 時才只匯出可見欄位。
- FabGrid `getExcelBlob()`／`exportExcel()` 的第二參數支援 `{ sheetName, visibleOnly }`，並保留舊 boolean 寫法；`fabui.Excel.getBlob()`／`fabui.Excel.export()` 以 `sheets: [{ name, grid, visibleOnly }]` 將多個 Grid 匯出為同一 XLSX 的多個工作表。工作表名稱必須處理 Excel 禁用字元與 31 字元上限，重複名稱依序加上數字後綴。
- FabGrid 欄位顯示切換統一使用 `setColumnVisible(column, visible)`；`column` 只接受 `grid.columns` 的 index 或該 Grid 的 column object。依 `binding` 操作時必須先用 `getColumn(binding)` 取得 column object，不得直接把 binding 字串傳入 `setColumnVisible()`；也不得只修改 `grid.columns[index].visible` 而略過 layout、選取狀態與畫面更新。
- FabGrid 所有公開方法的數字欄位參數統一使用完整 `grid.columns` index 並計入隱藏欄位，十進位整數字串視為相同 index；Column `binding`／`name`／`header` 必須以字母開頭，避免和數字字串衝突。此規則包含 `getColumn()`、`getCellData()`、`setCellData()`、`toggleSort()`、`select()`、`selectRange()`、`selectRow()`、`scrollIntoView()`、兩種 `startEditing()`、欄位篩選與欄位顯示 API；需要畫面 cell 的方法指定隱藏欄位時回傳 `false`，資料讀寫則仍可操作隱藏欄位。Grid 內部可繼續使用 `visibleColumns` index，但不得直接傳入上述公開方法。
- FabGrid Column 的 `allowSorting` 預設為 `true`；設為 `false` 時，滑鼠與程式呼叫都不得改變該欄排序狀態、觸發 `sortingColumn`／`sortedColumn` 或送出遠端排序查詢。`sortingColumn` option 必須由排序流程直接呼叫，回傳 `false` 時仍須讓已註冊的 `sortingColumn` event handlers 收到 `e.cancel === true`，但必須取消該次排序與遠端查詢；event handler 回傳 `false` 也必須取消。兩種禁止方式都不受 `remote` 值影響。Grid 全域 `allowSorting` 仍控制所有欄位是否允許以 Header 操作排序。
- FabGrid Column `allowResizing` 預設為 `true`；設為 `false` 時不得顯示該欄 resize 操作區，滑鼠拖曳、雙擊 AutoFit 與 `autoSizeColumn()` 都不得改變欄寬或觸發 resize／AutoFit 事件。Grid 全域 `allowResizing` 仍只控制使用者操作，不得改變既有程式呼叫 `autoSizeColumn()` 的行為。
- FabGrid Column `width` 支援固定數字與正數十進位星號權重（`'*'` 等同 `'1*'`，並支援 `'0.5*'`）；可見星號欄共用扣除固定欄、列號、勾選欄與捲軸占位後的空間，左右凍結欄也參與同一次分配，隱藏欄不占空間。`width` 保留設定，`_width` 保存像素，唯讀 `renderWidth` 回傳實際寬度（隱藏欄為 `0`）。星號欄以下限 `columnMinWidth` 分配，不足時沿用水平捲動，不壓縮固定欄；容器／視窗 resize 必須重新計算，但純 scroll render 沿用 layout。手動拖曳／AutoFit 成功後只將目標欄改為固定像素，取消操作須保留原設定；`allowResizing: false` 不阻止容器自動分配。無效星號字串與既有非星號值沿用原 fallback，不新增 Column `minWidth`／`maxWidth`。
- FabGrid `allowMultiSorting` 預設為 `true`；設為 `false` 時，Header 的 `Shift + 點擊` 與程式呼叫 `toggleSort(colIndex, true)` 都必須退回單欄排序，只保留目前操作欄位，`sortingColumn`／`sortedColumn` 的 `e.multiSort` 也必須為 `false`。此規則同時適用本機與遠端排序。
- FabGrid `columns` 可用巢狀 `columns` 定義多層合併 Header；群組節點只提供 `header`、`align` 與子 `columns`，`grid.columns`／`visibleColumns` 仍保持扁平葉欄位集合。未群組的葉欄位要縱向合併到最深 Header 列，Search Row 位於所有 Header 列下方；隱藏子欄時群組寬度依剩餘可見葉欄重算，全部隱藏時不渲染群組。群組 Header 不得觸發排序、篩選或 resize；Column drag 只能在相同直屬群組內重排。`hitTest()` 對群組與縱向合併 Header 必須回傳 `mergedRange`。
- FabGrid Column `cssClass` 預設為 `null`；字串可包含一個或多個 CSS class，必須套用到該欄所有 body 資料 cell，但不得套用到 Header。初始化前可直接在 Column definition 設定。
- FabGrid `FabGrid.CellMaker.makeLink(options)` 必須回傳可直接指定給 Column `cellTemplate` 的 function，建立 `<a class="fg-cell-maker">`；`text`、`href`、`title` 支援 template string 或 callback，`click(event, ctx)` 執行前取消預設導覽。連結預設使用 `--fg-link-text`，選取 cell 時繼承選取文字色。
- FabGrid body cell 內容未超過可用寬度時必須保留正常左右 padding；實際內容被截斷時只移除右側 padding，左側 padding 與未超長 cell 對齊不得改變。CellMaker link 與 TreeGrid 內容也必須依實際內容寬度判斷。
- FabGrid Row hover 必須直接切換既有 body、凍結欄、Row Header 與 selection cell 的 `fg-row-hovered` class；跨列或離開 Grid 不得因此呼叫 `renderVisibleRows()` 重建可視 DOM。
- FabGrid Header 文字與既有 Filter icon 空間本身不足時，才將左右外側間距縮為 `2px`，文字可延伸顯示於 Filter icon 下方且不得影響其點擊功能，靠右標題須盡量貼近 Filter icon 左側並保留運算符所需空間，優先利用左側空間避開圖示，左側空間不足時才允許重疊；若兩者原本放得下，切換排序前後必須維持原左側間距。啟用 filter 時 Filter icon 必須持續顯示，切換排序前後不得改變其位置；未啟用 filter 時不得保留其位置，文字可以使用該空間。Sort icon 預設緊接文字右側，加入 Sort icon 後寬度不足且同時顯示 Filter icon 時必須移到 Filter icon 下方，不得覆蓋文字。
- FabGrid `clearSort()` 必須一次清除所有單欄／多欄排序；目前沒有排序時回傳 `false` 且不重新套用 view。成功時回傳 `true`，本機與 CollectionView 立即恢復原始順序；遠端模式回到第 1 頁並只重新載入一次。
- FabGrid `getSortState()` 必須回傳可安全修改而不影響 Grid 的排序快照，包含 `active` 與 `sortStates`；每筆排序包含原始／可視欄位 index、binding、數字 direction、`asc`／`desc` order 與多欄排序順序。`getFilterState()` 必須回傳完整篩選快照，包含 active mode、`filterPredicateActive`、Quick Search、有效 filter rules、Search Row 值／運算符與 Excel-like filters；不得直接暴露 predicate 函式，所有物件與陣列也不得暴露可直接修改的內部狀態。
- FabGrid `filterMode: false` 時，Grid 右鍵選單不得顯示「清除篩選」；只要至少啟用一個 filter mode，該項目仍須顯示。列號、匯出與全螢幕等其他選單項目不受影響。
- FabGrid 單行文字 editor 預設在有值時顯示共用清除圖示，`editor.clearButton: false` 可關閉。清除只改變編輯中的文字並保留焦點，不得改動自訂圖示索引、驗證、提交與取消流程。
- FabGrid Search Row input 聚焦時底色延伸至右側圖示下方。搜尋列內建清除按鈕 `×`，只有 input 有內容時顯示；不得改動自訂 `search.icons`／`searchIcons` 的 index 或 callback。點擊後必須取消待執行搜尋，沿用 `setColumnSearch(column, '')` 立即重新套用篩選並恢復 input 焦點，只清除該欄值；該欄運算符偏好、其他欄條件、全域搜尋與 predicate 均保留。遠端模式只送出一次不含該欄條件的更新查詢；該 input 的日期／下拉／顏色 popup 必須一併關閉。
- Excel-like 篩選 popup 輸入候選值搜尋文字後按「套用」，必須只將符合搜尋文字且保持勾選的候選值寫入 filter；未符合而隱藏的候選值不得因先前預設全選而保留。搜尋文字清空時維持完整候選值的既有勾選狀態。
- Excel-like 篩選 popup 的空白候選值必須顯示在清單最前面，其餘候選值維持原本順序。
- 本機模式開啟 Excel-like 篩選 popup 時，候選值必須套用其他欄位目前的 Excel-like 篩選，但忽略目標欄位本身的條件；重新開啟同一欄位時仍須保留該欄完整候選值集合。
- FabGrid `showRowHeaderMenu` 預設為 `false`；只有設為 `true` 時，Header cell 右鍵選單才顯示「列號」子選單。隱藏此項目不得改變目前 `showRowHeaders` 狀態或 `setShowRowHeaders()` API，清除篩選、匯出與全螢幕等其他選單項目不受影響。
- FabGrid 設定 `rowGroups` 時，Header cell 右鍵選單必須在匯出 Excel 前顯示單一「全部疊合／全部展開」狀態項目；只要目前仍有可視的展開群組便顯示「全部疊合」，全部疊合後切換為「全部展開」。此項目不得依賴 `showRowHeaderMenu`，也不得放進「列號」子選單。
- FabGrid `showFullscreenMenu` 預設為 `false`；只有設為 `true` 時，Header cell 右鍵選單才顯示 Grid 全螢幕／離開全螢幕項目。此設定不得影響 `toggleFullscreen()` API，清除篩選、列號與匯出等其他選單項目不受影響。
- FabGrid 唯讀 `selectedRow` 必須回傳目前 active cell 所在列的 `Row`／`GroupRow` instance，沒有可用列時回傳 `null`；列索引與資料分別由 `.index` 與 `.dataItem` 取得。此屬性跟隨 active cell，不等同 `selectedRows` 的列選取狀態，`unselectRow()` 清除列選取後仍可保留目前 active row。
- FabGrid 多選模式的 `selectedItems` 必須包含目前篩選與分頁範圍內已勾選的明細，群組折疊後仍可取得；不得回傳群組標題或群組 Footer，也不得因巢狀群組而重複加入明細。
- FabGrid `unselectRow(row?)` 必須同時支援單選與多選。單選時只能取消目前 selected row，成功後 `selectedRows`／`selectedItems` 為空、列選取背景消失，且排序、篩選與 refresh 後保持未選取；active cell 不屬於此 API 的行為契約。省略 `row` 時使用目前 selected row；無 selected row 或指定其他列時回傳 `false`。
- FabGrid `select(row, col?)` 的 `col` 必須對應完整 `grid.columns` index 並計入隱藏欄位；指定隱藏欄位，或 Row／Column index 不在目前可用範圍時，必須回傳 `false` 且不做任何動作。不得將負數、超出範圍或非整數 index clamp 成第 0 列或最後一列，也不得改變 active cell、selected row、事件或畫面。
- FabGrid 所有公開事件參數中的 `e.col`、`e.col2`、`e.activeCol` 與 `e.anchorCol` 必須對應完整 `grid.columns` index 並計入隱藏欄位；內部可見欄 index 不得直接暴露為上述欄位，需要公開時使用 `e.viewCol`、`e.viewCol2`、`e.viewActiveCol`、`e.viewAnchorCol` 或 `e.viewRange`。`formatItem`、選取、剪貼簿與編輯事件必須遵循同一契約。
- FabGrid `selectionChanging`／`selectionChanged` 必須固定包含完整 active、anchor、range 與 `view*` 座標，另包含 `changedRow`、`selected`、`allRows`；一般 cell 選取時前兩者為 `null`、`allRows` 為 `false`，列勾選／取消時以 `changedRow` 與 `selected` 表示變更列，全部列操作使用 `allRows: true`。
- FabGrid 在 `Cell` 與 `CellRange` 模式點擊 RowHeader 都必須建立整列選取；RowHeader 保持原本外觀並設定 `aria-selected="true"`，資料 cell 顯示完整整列範圍。`Ctrl/Cmd + C`、`getSelectedText()` 與 `getClipString()` 必須依畫面順序複製該列所有可見欄位，不含標題與隱藏欄位；點擊一般 cell 後清除 RowHeader 整列選取，editor 開啟時仍只複製 editor 選取文字。
- FabGrid 事件表只允許公開實際會由目前程式流程觸發的正式事件；尚未實作的相容事件不得先建立 Event object。所有動作前／開始事件都必須實際支援 `e.cancel = true` 或 handler 回傳 `false`，包含 `updatingLayout` 與 `excelExporting`，取消後不得執行對應動作或完成事件。
- FabGrid 同一動作的前置與完成事件必須使用不同的 event args object；不得因後續 `emit()` 改寫 handler 已保留的前置事件 `e.type`、`e.grid` 或其他欄位。同一事件派送內的 handler 仍共用該次 args，以保留 `e.value`、`e.width` 與 `e.cancel` 等可修改契約。
- FabGrid `selectedRowChanged` 是不可取消的公開事件，必須支援 constructor option 與 Wijmo-compatible `addHandler()`。selected row 因滑鼠、鍵盤或 API 改變／取消時以 `reason: 'selection'` 觸發；`setItemsSource()`、遠端資料回傳或 `observeItemsSource` mutation 更新資料來源時，即使 row index 相同也以 `reason: 'itemsSource'` 觸發。只改變同一 row 的 active column 不得觸發；更新資料來源前後都沒有 selected row 時也不得觸發。參數必須包含 `row`、`rowIndex`、`dataItem`、`previousRowIndex` 與 `previousDataItem`。
- FabGrid `selectRowOnCellClick` 預設為 `true`，支援 constructor option 與 runtime property；設為 `false` 時只在 `multiSelectRows: true` 下讓 body cell 點擊、凍結欄觸控與點擊進入編輯只移動 active cell，不改變列勾選；checkbox、RowHeader、鍵盤與程式列選取 API 維持既有行為。
- FabGrid 多選欄的單列 checkbox 勾選／取消不得移動 active cell；左上角全選／取消全選只更新列勾選與底色，不得觸發單列 `selectedRowChanged`，但仍須保留帶有 `allRows: true` 的可取消 selection／row-selection 事件與完成事件。點擊一般資料 cell 維持原有移動 active cell 的行為。
- FabGrid `reload()` 重新整理同一遠端頁面時必須保留捲動位置；資料縮短時僅限制至新的可捲動底端。刪除目前列後選取同一索引的下一筆，無下一筆時選上一筆，空資料不回傳 selected row；新查詢、換頁、排序與篩選沿用既有重設行為。
- FabGrid 每次有效的遠端成功回應套用新 rows 後，都必須以 `{ rows, remote: true }` 觸發 `itemsSourceChanged`，包含初次載入、換頁、排序、篩選與 `reload()`；事件順序為 `itemsSourceChanged`、`selectedRowChanged`、`loadSuccess`，換頁成功時再觸發 `pageChanged`。失敗、取消或被較新請求取代的過期 response 不得觸發 `itemsSourceChanged`。
- FabGrid 使用內建 `url`／Fetch 載入遠端資料時，新的有效 load 開始前必須以 `AbortController` 中止上一個尚未完成的內建 request，`dispose()` 也必須立即中止；被中止、過期或 dispose 後才完成的 response 不得觸發 `itemsSourceChanged`、`selectedRowChanged`、`loadSuccess` 或 `loadError`。自訂 `loader` 的取消能力仍由使用者實作，不得強迫套用內建 AbortSignal。
- FabGrid nested binding path 必須使用有上限的共用解析快取，同時保留 `__proto__`、`prototype`、`constructor` 等危險 path 拒絕規則；Chart 的 nested binding 也必須使用有上限的 path cache。不得在每次 cell render、搜尋或 sort comparator 內重複 `split('.')`。
- FabGrid 本機、CollectionView 與 TreeGrid 多欄排序必須先為每列準備各欄排序值，再進入 comparator；不得在 comparator 的每次比較中重複讀取 binding、轉換 Date、number 或 lowercase 字串。`dataType: 'number'` 的字串值若含半形千位逗號或空白，必須移除群組符號後依實際數值排序，不得退回文字順序；排序結果、null 順序與其他既有 data type 語意必須保持相容。
- FabGrid `dataType: 'number'` 的有限數值字串必須在 Grid 內部統一正規化，供 cell 顯示、排序、Search Row／Excel-like 篩選、aggregate 與 XLSX 匯出使用；不得修改 `itemsSource`，未格式化的 `getCellData()` 仍回傳原值。無效文字維持原樣顯示但排除於數值運算，number editor 提交後則寫入 Number。
- FabGrid 點擊 Header 或呼叫 `toggleSort()` 排序後可以將垂直捲動回到第一列。直接呼叫 `toggleSort()` 必須保留 `bodyScroll.scrollLeft`；點擊 Header 時，已完整可見的非凍結欄也必須保留水平位置，只有該欄部分被凍結區或右側邊界遮住時，才可做最小幅度的水平調整讓整欄可見，不得跳回水平起點。
- FabGrid `frozenColumns` 與 `frozenRightColumns` 必須依完整欄位順序決定左右凍結範圍；`visible: false` 的 hidden 欄位仍計入指定數量，但不產生可見凍結 cell，也不得讓凍結範圍向後多吃可見欄位。欄位總寬不足容器寬度時，右凍結欄必須緊接前方欄位，不得在中間留白；水平溢出時維持固定於右側，Header、資料列、Footer 與 editor 必須對齊。
- FabGrid scroll render 必須重用已完成的 layout；只有水平可視欄位 range 改變時才重建 Header／Footer，純垂直捲動不得重建 Header、Footer 或 Pager。Row Header、selection 與 body virtualization 仍須跟隨目前 row range 更新，不得因最佳化留下舊 cell。
- FabGrid `autoRowHeights` 預設為 `false`，關閉時保留單行顯示、固定 `rowHeight` 與原有捲動流程；啟用時沿用 Megatower 的可視列量測與快取，只量測進入 viewport 的資料列，`rowHeight` 作為最低列高。欄位未設 `wordWrap` 或設為 `true` 使用 `pre-wrap`，`false` 使用 `pre`，保留 formatter 指定的 `whiteSpace`；寬度、可見欄與字型改變時重建量測快取，排序／篩選依 item 保留可用量測。凍結欄、列號、勾選欄、捲軸、editor、PageUp／PageDown 與 Pivot 合併列頭須跟隨量測 offsets；首次捲入未量測列可立即 render，已快取列沿用既有排程。Runtime `autoRowHeights` 切換與 dispose 必須清理快取。
- `autoRowHeights` 已整合至 Grid／Pivot 原始碼並隨 bundle 統一壓縮，不再以 Megatower 檔尾補丁方式提供。`scrollIntoView()` 首次定位也使用已量測列高與 offsets，維持最小捲動；render 後仍保留新量測造成位置改變時的可視修正。2026-11-27 與原 Megatower 補丁版比對：各 27 項功能檢查通過，25 組列高、位置、捲動與快取快照相同；此結果只涵蓋該組測試，不代表所有情境的全面等價。原補丁版因含未壓縮擴充而較大；同日後續核對，本機 Megatower 副本已與專案 Lite 的大小及 SHA-256 完全相同。
- FabGrid `syncScrollRender` 預設為 `false`，同一 animation frame 內的連續 scroll event 必須合併為一次 scroll-only render；凍結欄、右凍結欄、Row Header、selection pane 與自訂 scrollbar thumb 必須在 render 前先跟隨目前原生 scroll 位置。設為 `true` 時才在 scroll event 內同步 render。
- FabGrid Footer aggregate 必須依目前 `dataView` 世代快取；`applyView()`、cell 編輯寫值、`setCellData()` 與 `invalidate()` 後使快取失效並標記 dirty，下一次 render 必須只額外重畫 Footer，不得因純垂直 render 漏掉更新或連帶重建 Header。公式直接更新其他 cell（包含 `isReadOnly` 欄位）後呼叫 `invalidate()` 也必須重算所有 Footer aggregate。一般資料未變更的 render／selection 沿用快取；`refreshFooter()` 清除快取並重畫 Footer，供依賴外部狀態的自訂 aggregate 手動更新。`column.footer` function／固定值不納入 aggregate 快取。
- FabGrid `footerRows` 定義多列 Footer，`footerHeight` 是每列高度；未設定時必須維持既有單列 `footerLabel`、`column.footer` 與 `aggregate` 行為。Footer API 與 `columnFooters`／`bottomLeftCells` panel 必須同時支援列 index 或 `key`；`formatItem.e.row`、hitTest、AutoFit 與 Excel 匯出都必須保留實際 Footer 列 index。Footer 的有限數字值預設靠右並顯示千位分隔，明確的 `footerFormatter` 仍優先。
- FabGrid 群組列與群組 Footer 的數字 aggregate 預設顯示千位分隔，明確的 `footerFormatter`／`formatter` 仍優先，且不得修改 Column 本身的 `thousandsSeparator` 設定。
- TreeGrid 收合狀態必須讓既有 collapsed item 陣列與 object-item `WeakSet` 索引保持同步；單筆展開／收合、指定層級收合、全部展開與重建 tree state 後都必須同步更新，不得只更新其中一邊。
- FabGrid `treeColumn` 的數字與十進位整數字串統一使用完整 `grid.columns` index，包含隱藏欄位；指定隱藏欄時不顯示階層箭頭，也可使用以字母開頭的 binding／name／header 或該 Grid 的 Column object。
- FabGrid `treeSearchVisibility` 預設為 `'ancestors'`；設為 `'children'` 時，全域搜尋若符合父節點必須保留其完整子樹，符合子節點仍保留必要祖先，其他 predicate、Search Row 與 Excel-like 篩選仍須限制節點。`treeLevelColors` 只接受 `$RRGGBB` 陣列，由 TreeGrid renderer 依 level 畫出循環色帶，不得要求外部以 `formatItem` 建立色帶 DOM；`treeLevelColorOpacities` 以 `0` 至 `1` 的陣列分別控制色帶透明度，未設定時完全不透明。使用階層色帶時，展開箭頭必須置中於目前階層色塊，cell 的 underline／line-through 只能套用內容，不得延伸到箭頭。
- FabGrid `rowDropHandler(args)` 可同步或以 Promise 回傳 `false`、`{ action: 'move' }` 或 `{ action: 'copy', item }`；Promise pending 期間來源與目標 Grid 不得再開始 Row drag。失敗、dispose 後完成或被較新 drop 取代的結果不得改動資料；有效失敗觸發 `rowDropFailed`，copy 不移除來源資料。
- FabGrid XLSX 匯出的 Footer cell 必須使用 `#EFEFEF` 灰色背景與黑色文字。數字欄位與 Footer 有限數字值必須保留數值型別與 Column 的千分位／`precision` 格式；明確的 `footerFormatter` 仍保留其文字輸出。啟用千分位但未指定 `precision` 時，整數 cell 使用不含小數點的格式，實際含小數的 cell 才使用可選小數位格式；不得讓整數顯示尾端小數點。
- 修改 Grid 資料熱路徑、排序、搜尋或 virtualization 後，必須執行 `npm run benchmark:grid`。此命令固定使用 20,000×50、共 100 萬資料格，量測 binding scan、全域搜尋、雙欄排序與渲染 cell 上限；時間必須在相同機器與環境比較，虛擬化結果必須遠低於完整資料格數。Benchmark 不得重建 `dist`。
- Excel 匯出使用目前 grid `view`。群組啟用時必須保留 group row、群組 aggregate 顯示格式與收合狀態。
- Excel 匯出的標題列必須跟隨目前 `headerDisplayMode`；畫面顯示 binding 時匯出 binding，顯示 header 時匯出 header。

## 產品方向

FabGrid 是一個以效能為優先的 data grid，核心使用 pure JavaScript 建置。

目標不是複製 Wijmo FlexGrid 的所有功能。第一版應該先提供一般資料表常見且實用的能力，同時保持渲染引擎快速、簡單、可擴充。

優先順序：

1. 效能。
2. 穩定的核心 API。
3. 基本 grid 功能。
4. 額外功能與 Vue wrapper。

## 技術方向

- fabLoader 佇列式 `style()`、`script()`、`module()`、`vue()` 與 `react()` 的載入錯誤只輸出至 `console.error` 並繼續後續步驟；直接載入方法仍維持 Promise reject，佇列 `catch()` 只處理 `run()`／`done()` callback 例外。
- `build fabloader` 的 fabLoader／fabDom 合併契約：`dist/fabLoader.{js,min.js}` 必須內建 `src/fabdom/fabDom.js` 並公開 `fabLoader.dom()`；`build loader` 的同名輸出只包含 `src/fabloader/fabLoader.js`，不得內建 fabDom。頁面沒有 jQuery 且 `$` 尚未被使用時，只有合併版會安全提供 `$` 別名，既有 jQuery 或其他 `$` 不得覆蓋。`useDom()` 必須優先回傳有效的 `global.jQuery`，其次回傳可用的 `global.fabDom`；兩者皆無時拋出錯誤，不得修改或搶占目前全域 `$`。`dom(target).load(url, options?, callback?)` 採 jQuery-like collection 語法並回傳原 collection，實際請求、快取、timeout 與片段 script 執行只可橋接既有 `mountHtml()`。不得產生獨立 `dist/fabDom.{js,min.js}`；Demo2 使用合併版，未來整合 FabUI 時公開名稱固定為 `fabui.loader` 與 `fabui.dom`。
- `fabLoader` 是獨立 browser global，原始碼位於 `src/fabloader/fabLoader.js`，不依賴其他套件，也不附加到 `fabui`。提供 script、CSS、圖片預載、共用文字／HTML／XML 原文快取，以及 HTML 掛載並依序執行 script；`setConfig()` 在使用前集中設定 `script`／`css`／`image`／`text` 四個桶，未設定時都使用 30 秒 timeout，文字 credentials 預設 `'same-origin'`，已完成的文字快取以 `maxEntries: 100` 執行 LRU 淘汰，`0` 表示不保留完成紀錄，`getConfig()` 必須回傳獨立副本。會影響資源身份的 options 必須納入快取鍵，所有失敗、逾時與取消路徑都必須清除該筆快取；`cancel(bucket?, url?)` 可取消單一 URL、單桶或全部 pending 載入。`clearResourceCache(bucket?, url?)` 只清除已完成的 Script／CSS／圖片去重紀錄並回傳筆數，不取消 pending、不移除既有 DOM，文字仍只用 `clearTextCache()`。`preloadImage(url)` 共用網路預載但每次回傳不同 `<img>`；`preloadImage([url, ...])` 平行預載並回傳真正的 Array，`preloadImage({ name: url })` 平行預載並保留名稱；兩種集合的索引或名稱都必須是可重複讀取的 getter，每次讀取回傳來源相同但 DOM identity 不同的 `<img>`，讓同一 `myImages[index]` 或 `myImage.name` 可直接 append 到不同位置。`loadText()` 非同步載入並保存文字，`getText()` 只同步讀取已完成快取；`loadHtml(url)` 是共用相同快取的 HTML 相容名稱，並比照 `preloadImage()` 支援 `loadHtml([url, ...])` 平行回傳文字陣列及 `loadHtml({ name: url })` 平行回傳同名文字物件，`getHtml()` 維持單一 URL 的同步快取讀取。公開文字快取清理 API 統一為 `clearTextCache()`，不得保留 `clearHtmlCache()`；`loadXml()` 每次由快取原文解析並回傳新的 `XMLDocument`，格式錯誤時 reject 並清除該筆文字快取。`mountHtml()` 必須以最終 response URL 改寫 `src`／`href`／`action`／`poster`／`srcset`／`formaction`／`object[data]` 與 inline style `url()`；下載及外部 script／module 載入失敗會 reject 且已插入 DOM 保留，inline classic script runtime error 交由瀏覽器錯誤機制處理，不保證進入 Loader Promise／queue `.catch()`。從頂層 `style()`、`script()`、`module()`、`vue()`、`react()`、`run()` 或其相容別名 `wait()` 開始時會自動建立獨立的內部 Promise 佇列，後續可鏈接 `done()` 與 `catch()`，不強制先寫 `queue()`；頂層與鏈式 `wait(callback)` 都必須是 `run(callback)` 的同一函數別名。`style(url)` 載入單一 CSS，`style([url, ...])` 平行載入一組 CSS。`script(url)` 是循序步驟，`script([url, ...])` 會平行載入陣列內互不依賴的 scripts，並在全部完成後才繼續下一步；陣列內執行順序不保證。`vue(url)` 是選用的 Vue 2 SFC 佇列步驟，只有呼叫時才檢查 `System.import()`、Vue 2 完整版與 template compiler；`react(url)` 是選用的 React JSX 佇列步驟，只有呼叫時才檢查 `System.import()`、React 與提供 `createRoot()` 的 ReactDOM Client，再將 JSX 交給頁面既有的 SystemJS loader。fabLoader 不內建或自動下載 Vue、React 或 SystemJS，未使用 `.vue()`／`.react()` 時維持零外部依賴。Demo2 的 `systemjs.config.js` 必須保留為 Vue 設定，React JSX 設定獨立放在 `runtime.config.js` 並以 `// for react` 標記。舊 `.styles()` 不保留。`queue()` 只保留為明確建立空佇列的選用 API。先由正式版 Diagram Demo 與獨立 `demo2/` 試用，方向確認前不得併入 FabUI core。
- FabUI 語言檔採 EasyUI locale 的覆蓋模式：載入時除了註冊語言資料，也直接覆蓋已載入元件的英文預設訊息並自動切換既有控件，不需要再呼叫切換 API。fabLoader 必須保持獨立，不得辨識 FabUI 語言檔名或加入 FabUI 專用快取例外。
- `fabDom` 是位於 `src/fabdom/fabDom.js` 的零依賴 DOM helper 原始碼，只由 `build fabloader` 組合發佈，不提供獨立 build 或 dist；`build loader` 不得讀取或內建此檔案。若頁面沒有 `jQuery` 且 `$` 尚未定義，載入 fabloader 合併版時自動令 `$ === fabLoader.dom`，既有 jQuery 或其他 `$` 一律不得覆蓋。公開 jQuery-like 子集固定包含 collection `each()`／`get()`／`eq()`／`first()`／`last()`，內容與插入 `html()`／`text()`／`val()`／`append()`／`prepend()`／`before()`／`after()`／`load()`，attribute／property `attr()`／`removeAttr()`／`prop()`，CSS class `css()`／`addClass()`／`removeClass()`／`toggleClass()`／`hasClass()`，直接與 selector 委派事件 `on()`／`off()`，以及 `empty()`／`remove()`／`find()`／`closest()`／`parent()`／`children()`／`is()`。`append()`／`prepend()`／`before()`／`after()` 必須同時接受 HTML 字串、DOM Node、fabDom collection 與 NodeList；DOM Node 不得被字串化，多目標插入時前面的目標使用深層複本、最後一個目標使用原始節點。不得加入動畫、完整 Ajax、event namespace、trigger、custom event system、plugin 或完整 jQuery 相容層；`load()` 只橋接 fabLoader。HTML 字串不做 sanitization，只能直接使用固定或可信任內容。Demo2 只載入 fabloader 合併版，本機 jQuery 4 slim 保留為選用測試；jQuery 不得成為 FabUI 或 fabLoader 依賴。修改 fabDom 後必須自動執行 `npm run build:fabloader`，只輸出 `dist/fabLoader.js` 與 `dist/fabLoader.min.js`。
- `fabui` 是最上層 UI namespace，Browser global 發佈入口目前輸出 FabGrid、`fabui.collections`、`fabui.chart` 與其必要定義。
- `fabui.setConfig(options)` 與 `fabui.getConfig()` 提供可擴充的全域設定入口；目前 `request.credentials` 預設為 `'same-origin'`，支援 `'include'` 與 `'omit'`。此設定套用於之後建立之 FabGrid 的內建 `url` 請求，單一 Grid 明確傳入的 `credentials` 優先；自訂 loader 不套用。另支援 `input.focusBackgroundColor` 設定 EditBox input、FabGrid cell editor 與搜尋列 input 的焦點背景色，預設空字串保留既有外觀，設定後立即套用既有與後續控件；空字串或 `null` 清除設定，離焦恢復原背景，Theme 的 `--fui-control-focus-bg` 優先；Grid editor 未設定時保留 `#BEFCFF`，驗證錯誤時仍使用原本的粉紅底色。`getConfig()` 必須回傳獨立副本，不得暴露可直接修改的內部設定物件。
- `fabui.Clipboard.copy(str)` 將文字複製到系統剪貼簿並回傳 `Promise<boolean>`；優先使用 `navigator.clipboard.writeText()`，不可用或失敗時使用暫時 textarea 備援。
- Browser global 以 `fabui.version` 公開 `YYYY.M.D` 格式的發佈日期版本，每次 build 依本機當天日期自動產生。
- FabGrid 與 `fabui.EditBox` 共用的 editor 定義位於 `src/editbox/editbox-definitions.js`，由 core bundle 的 `fabui.editorDefinitions` 與 `fabui.EditBox.editorDefinitions` 公開；不可在 Grid 內維護多套數字／時間／日期清理、格式化或 editor class。`src/editor/editor-definitions.js` 只保留舊 import path 相容入口。
- `fabui.EditBox` 全部 editor 的 `focusable` 預設為 `true`。設為 `false` 時，點擊輸入框、附加按鈕及下拉項目需保留原焦點，Tab／Shift+Tab 跳過元件，`focus()` 不聚焦且不顯示聚焦底色或外框。保留滑鼠操作、選值、事件及回填，與 `editable`、`readonly`、`disabled`、`keepFocus` 各自獨立。
- `fabui.EditBox` 與 `fabui.FileBox` 的百分比寬度依父容器的可用寬度計算，按鈕與圖示包含在總寬內，不額外撐大自動欄寬表格。固定像素沿用原有尺寸。
- `fabui.EditBox` 一般圖示預設置中且寬 26px，個別 `width` 優先於 `iconWidth`，ComboBox、ComboGrid、DateBox 及 DateTimeBox 的觸發鈕預設為 26px，Spinner 與 ColorBox 維持 28px。內建 `clearButton` 使用 `icon-clear-combo`，位於右側圖示群最左端，不改變圖示索引及事件順序。清除鈕覆蓋輸入區末端，不占排版寬度。ComboBox 清除鈕與箭頭同寬並置中，其他類型維持 18px。使用 setClearButtonVisible(false) 可暫時隱藏內建清除鈕，恢復後仍依值及讀寫狀態判斷。clearButton: { keepFocus: false } 讓滑鼠清除時保留原焦點。單行 TextBox 的右側功能圖示全為 `icon-editor-f` 或設有 `overlay: true` 時採用覆蓋排列。一般參考圖示及 NumberBox 自訂圖示依外框寬度保留空間。單行按鈕等高，多行文字欄位的清除鈕與右側自訂圖示高 22px，中心距上框與標準單行欄位一致。內容超高時捲軸在最右側，浮動圖示讓出捲軸空間，聚焦及失焦時都可操作捲軸。EditBox 各類型（含 ComboBox、ComboGrid、日期及年月）與 FabGrid 儲存格編輯器的焦點底色均延伸至右側圖示下方。ComboBox 清除鈕沿用 `clear()` 並同步清空原始選值。`readonly: true` 的預設底色為 `#E2E2E2`，聚焦時維持原色，仍可選取與複製。單獨設定 `editable: false` 時保留焦點底色及下拉選值。EditBox、Grid 儲存格 editor 與 Search Row 的圖示一般透明度為 0.6，滑鼠移入可用圖示時為 1。日曆與下拉按鈕保留主題底色，展開後移出按鈕須回復半透明。清除與一般自訂圖示的背景保持透明。空值、readonly 或 disabled 時隱藏清除鈕並禁止點擊，其他圖示位置及輸入區寬度不變。EditBox 自訂圖示可逐一設定 `allowWhenReadonly: true`，disabled 時一律不可操作。
- `fabui.EditBox.setMask(mask, autoUnmask?)` 適用 text、date、time。省略第二參數保留設定，null 遮罩恢復 editor 預設。無法容納原值時拋出 RangeError 並保留原值與設定。EditBox 日期資料值預設為 yyyy-MM-dd，明確指定 `autoUnmask: true` 時資料值、原始欄位、表單送出與 change 新舊值都使用本地日期 yyyyMMdd。年月仍為 yyyyMM，舊的日期遮罩字面值參數只控制複製。`setCharCase(mode)` 支援 text、combo、color 並保留清單選取鍵值。兩者均回傳原 instance 且設定時不觸發 change。
- FabGrid 與 `fabui.EditBox` 共用 `charcase` 定義；FabGrid 以 Column `charcase` 設定，`editor` 維持字串或 object 兩種寫法，EditBox 以頂層 option `charcase` 設定。`charcase` 套用於 `text`、`combo`、`color`，不得套用於 `date`、`time`、`number`；`upper`／`lower` 只轉換 ASCII 英文字母，中文、數字、空白與符號必須維持原值。FabGrid Column 未指定 editor 時，字串欄位預設使用 `text`。
- `fabui.EditBox` 的 `text`、`number`、`time`、`date`、`combo`、`color` 必須都公開可用的 `fix()`，並在焦點離開該控件時統一驗證及提交目前值。焦點移入該 EditBox 自己的 Date／Combo／Color popup 仍屬於同一次編輯，不得提前提交；從 popup 再移到控件外時才提交。
- `fabui.EditBox` 的 `date`／`datebox` 使用 `selectOnEnter`，預設 `true`。設為 `false` 且面板展開時，Enter 只觸發原有收合流程，保留文字與值，不選日、不觸發變更，保留冒泡並阻止表單預設送出。面板收合時沿用 `fix()`，共用 DatePopup 的選日行為不變。
- 完整版 `fabui.EditBox` 另支援 `editor: 'datetime'`（別名 `datetimebox`），沿用 DateBox 外觀與焦點底色，底色延伸到右側圖示下方。共用 DatePopup 與 TimeBox，選日後按確定或 Enter 才寫回，Escape 和外部點擊捨棄面板暫選。預設 `yyyy/MM/dd HH:mm:ss`，可用連字號格式及 `showSeconds: false`，小時限 00 至 23。保留單獨 date、time 與 Grid 原有契約。
- FabGrid 與 `fabui.EditBox` 的日期 popup 共用 `src/editbox/date-popup.js`；Calendar DOM、月份選單、鍵盤導覽、outside click、`Escape` lifecycle 與 `.fui-calendar-*` 樣式以 EditBox 視覺為唯一基準。Grid 只保留 cell／Search Row 的日期寫回邏輯，不得另建 `fg-datebox-*` renderer 或 CSS。
- 共用 DatePopup 的 `showLunar` 預設為 `false`；設為 `true` 時在國曆日期下方顯示農曆日期，FabGrid cell editor、Search Row 與 `fabui.EditBox` 必須沿用同一個 option、轉換與 DOM／CSS，不得各自實作農曆 renderer。
- 農民曆依國曆年月日及內建月界換算，支援西元 1–9999 年，1901–2100 年對照香港天文台，其餘為固定推算。獨立 Calendar 的西元 1–99 年建構與導覽不套用 JavaScript 的 1900 年偏移，與 `showLunar` 開關無關。共用編輯器的國曆輸入與資料格式維持原契約。
- 獨立 `fabui.Calendar` 的 `holidays` 預設為 `null`。陣列模式依本地日期比對 `{ dt: 'YYYYMMDD', rem }`，同日取最後一筆，空備註仍標色，純文字靠上置中換行，不推定週末為假日。`[]` 只清空資料，`null` 還原原有排版。陣列模式的 `onNavigate` 僅於初次顯示與年月改變時觸發，重繪、切換農民曆與更新假日不得重設選取或重複請求。`showPreviousWeek` 預設為 `false`，啟用且當月 1 日等於每週首日時才補前一週。兩項設定均不得改變 EditBox 或 Grid 的日期面板。
- 獨立 Calendar 日期模式的 `moveTo(date)` 僅在有效日期通過 validator 後收合年月選單，沿用原本一次重繪與事件順序。不得由一般 render、refresh、更新 holidays 或切換 showLunar 收合，也不得改變月份模式或其他日期面板。
- 共用 DatePopup 的 Calendar theme 樣式以本機 `res/themes/*/calendar.css` 為視覺參考，但 source、Demo 與 build 不得依賴 `res/`。Date EditBox、FabGrid popup 與其他附加到 `body` 的 popup 都必須使用固定 component selector，並由頁面最後載入的 Theme CSS 統一決定配色；既有 `theme`／`setTheme(theme)` 僅保留 API 相容，不得再作為配色載入或切換機制。
- ComboGrid 透過 `fabui.EditBox({ type: 'combogrid' })` 公開，沿用 ComboBox 資料／值 API 與 ComboPopup lifecycle，下拉內容必須重用 FabGrid。`data`／`columns`／`valueField`／`textField` 由外部提供；只支援單選，預設 `editable: false`、`clearButton: true`，下拉箭頭固定最右側、清除鈕在其左側；內容為空時隱藏清除鈕，選取非空值後恢復，箭頭位置保持不變。方向鍵只預覽、Enter 確認、Escape／外部點擊不套用預覽，`clear()`／清除鈕／Delete／Backspace 可留白。下拉外框、表頭與資料格框線必須直接沿用 FabGrid 的原生樣式及外部主題，不得額外改成實線或疊加第二層外框，也不得寫死業務欄位。Lite 透過共用 EditBox facade 只納入 text、combo、combogrid 與必要依賴，不公開頂層 ComboBox／ComboGrid class，並正式支援 FabGrid 的 `editor.type: 'combogrid'`。Cell editor 必須沿用 Grid 原生輸入框、事件、驗證、提交／取消與定位生命週期，重用 ComboGridPopup，不得以 cellTemplate 或常駐控件替代。Grid 的按鈕 padding 只可套用 `.fg-editor`，不得讓獨立 EditBox 重複預留 addon 空間；100px 寬下的 010／040 與清除、下拉按鈕都須完整可見。
- FabGrid 與 `fabui.EditBox` 的清單 popup 共用 `src/editbox/combo-popup.js`；option、group、active／selected 狀態、鍵盤導覽、寬度量測、outside click、`Escape` lifecycle 與 `.fui-combobox-*` 樣式以 EditBox 視覺為唯一基準。Combo EditBox 的 `fitContent` 預設為 `false`，未指定 `panelWidth` 時跟隨欄位外框。百分比以欄位外框為基準，`fitContent: true` 或 `panelWidth: 'auto'` 依內容加寬，受 `panelMaxWidth` 與 viewport 限制。ComboBox 在輸入框、內部按鈕或面板之間轉移焦點時，不得因先前的失焦回呼關閉新展開的選單。Grid 只保留 cell／Search Row 的資料過濾、驗證與值寫回邏輯，不得另建 `fg-combobox-*` popup renderer 或 CSS。
- Grid cell editor、Search Row 與 Combo EditBox 的下拉熱鍵必須共用 ComboPopup：`Alt+Down`／`F4` 展開，`Up`／`Down` 跳過 disabled，除下一條的單選模式外首尾不循環，popup 開啟時 `Home`／`End` 移到首尾有效項目，`Enter` 確認，`Escape` 關閉且不套用反白項目，`Tab`／`Shift+Tab` 關閉並沿用宿主既有焦點／提交流程。Grid combo active cell 尚未編輯時也可用 `Alt+Down`／`F4` 進入編輯並展開。Combo EditBox `selectOnNavigation` 預設為 `false`，明確設定 `true` 時保留導覽即選取的相容行為；IME composition 按鍵不得被下拉熱鍵攔截。
- ComboBox 的 `editable: false` 允許點擊文字區切換面板，唯讀與停用時不可切換。初次展開找不到對應鍵值時不預先反白。不可編輯單選且 `selectOnNavigation: true` 時，面板關閉按上下鍵不開啟也不改值，開啟時從滑鼠或鍵盤所在列、其次從已選列開始循環導覽。沒有起點時下鍵從首列、上鍵從末列開始。清單重繪後靜止游標不重設鍵盤位置。此模式只高亮目前導覽的有效列，滑鼠移出後恢復選取底色。僅 Esc 收合時記住原資料列，允許 silentSelection 回填顯示文字後繼續導覽。重開不得改值、改寫 ARIA 選取或觸發選取事件。重新載入、清空或改成其他值後不沿用舊位置。
- FabGrid 與 `fabui.EditBox` 的顏色 popup 共用 `src/editbox/color-popup.js`；預設採 8×8、每格 20px 的固定色盤，包含 63 色與右上角清除色彩，outside click、`Escape` lifecycle 與 `.fui-colorbox-*` 樣式以 EditBox 視覺為唯一基準。Grid `color` cell editor 與 Color EditBox 點選色票或清除色彩後必須立即關閉 popup；Color cell 只以色塊顯示顏色，色碼文字必須使用一般 cell 文字色。Grid 只保留 cell／Search Row 的顏色寫回邏輯與顏色名稱原樣保存契約，不得另建 `fg-color-*` popup renderer 或 CSS。
- FabGrid 的 `mask`、`autoUnmask` 與遮罩字面值設定統一屬於 Column option，即使省略 `editor` 也必須有效；舊版 editor 層設定只在初始化時正規化到 Column，核心遮罩流程不得維護兩套設定來源。FabGrid 年月編輯統一使用 `date`；當 mask 為 `9999/99` 或 `9999-99` 時，popup 固定使用年份／月份選擇模式，不另外定義年月專用 editor。FabGrid 與 `fabui.EditBox` 的所有 editor 類型 `autoUnmask` 預設皆為 `false`，複製與資料輸出時必須保留遮罩字面值；只有明確設定 `autoUnmask: true` 時才移除遮罩。
- FabGrid 日期、時間欄未指定遮罩且 `autoUnmask: true` 時，編輯提交、`setCellData()` 與整格複製對有效日期及時分分別使用 yyyyMMdd 與 HHmm。日期遮罩套用到 Date 物件時取本地年月日。EditBox 清空日期、年月、日期時間及數字時，`options().value` 須立即同步，保留原有提交時機與事件舊值。清單、下拉表格及色彩欄位設定與清除後亦須同步。
- 完整版 `fabui.EditBox` 的 date editor 可用 `spinner: true`／`'right'`／`'left'` 以微調箭頭取代日曆圖示，預設 false。年月遮罩 `9999/99` 顯示 yyyy/MM、取值 yyyyMM。空白首次微調填入當月，後續依年或月增減並保留選取。未完整輸入或無效年月保留原文並阻擋表單驗證。放開、移出、失焦、停用、唯讀或銷毀時停止連發。
- `fabui.EditBox` 與 FabGrid number cell editor 都以 `spinner` 控制數值增減箭頭：`true`／`'right'` 顯示於右側，`'left'` 顯示於左側，預設 `false`；Spinner 預設寬度為 28px，使用主題觸發鈕的背景與圖示色，每次依 `increment` 增減並沿用 `min`、`max`、`precision`、disabled、readonly 與 change／cell edit event 契約，公開 option 名稱統一為 `spinner`。FabGrid 啟用 Spinner 時，`ArrowUp`／`ArrowDown` 增減數值且不移動 cell；Search Row 不顯示 Spinner。
- FabGrid 位於 `fabui.FabGrid`；`src/fabui.js` 是入口，`src/grid/fabgrid.js` 是 Grid 子模組。
- `fabui.collections.CollectionView` 位於 `src/collections/collection-view.js`；FabGrid 與 Chart 的 `itemsSource` 同時接受 Array 與 CollectionView。共用 CollectionView 時，一般本機 FabGrid 的內建排序與篩選更新其 `items`，Chart 監聽 `collectionChanged` 依相同順序自動重繪；Grid row 與 Chart point 透過 `currentItem`、`currentPosition`、`currentChanged` 雙向同步，不得保留或重新加入 Chart `selectionSource`。FabGrid 初始化期間必須等 root DOM、view 與可見欄位都可用後才依 CollectionView `currentItem` 同步選取，不得在 DOM 建立前提前 render。Remote Grid 與 TreeGrid 維持各自既有排序流程，不得假設會改寫共用 CollectionView 的排序。
- FabGrid root 必須完整跟隨 host element 高度，不得強制固定最小高度；固定 px、百分比、Flex 與 Layout 容器縮放後都必須能正確顯示最後一列。
- FabGrid 的 `activeCellBorder` 預設為 `1`，active cell 與 cell editor 必須共用此邊框寬度；設為 `0` 時隱藏邊框。
- FabGrid Combo cell editor 在編輯中且有內容時顯示 8px 淡灰色平面清空圖示，位於下拉箭頭左側；清空只更新 pending value，沿用原本提交／取消流程。`editable` 預設為 `true`；只有明確設定 `editor: { type: 'combo', editable: false }` 才禁止文字輸入、貼上、剪下、IME 與刪除，仍可使用下拉清單與既有鍵盤操作選值。共享 editor 切換至其他欄位時必須恢復原本可輸入狀態；此設定只涵蓋 cell editor，Search Row 維持既有行為。
- FabGrid 同一時間只能有一個 active cell，cell editor 必須與該 active cell 使用相同座標；滑鼠單純離開 edit cell 時必須維持編輯不變，點擊其他 cell 時必須先提交目前 editor 值再切換，程式選取其他 cell 時仍取消目前編輯且不提交未完成值。
- Layout 的 center 在一般及區域收合動畫期間不建立獨立堆疊環境，讓高層級 fixed 全螢幕內容能覆蓋四邊區域。拖曳 Splitter 時維持遮罩，浮動區域須能覆蓋一般資料及編輯層。
- Window 僅在明確指定 `height: 'auto'` 時追蹤內容高度，保留像素事件與尺寸、可用高度上限和內容捲動。只改寬度保留自動高度，手動調高或指定其他高度則切換模式。`customBody` 預設為 `false`，設為 `true` 保留內容區自訂版面、內距、背景、文字顏色及捲動設定。
- Layout 的 `includeSplitSize` 預設為 `false`，可由個別區域覆寫。開啟時四邊展開區域的指定尺寸包含實際分隔線，拖曳與鍵盤調整使用相同單位。啟用時各區域原始行內寬高只供初始化，Panel body 跟隨可用空間，dispose 時還原原始行內樣式。
- Layout 的 `hide(region)`／`show(region)` 必須與 collapse／expand 分離：隱藏 edge region 時 Panel、Splitter、collapsed bar 與版面空間都必須移除，但不得改變原本的 collapsed 狀態、尺寸或 Panel instance；再次顯示時依原狀恢復。`center` 是必要區域，不得隱藏。
- Chart 公開 API 統一放在 `fabui.chart` namespace；`fabui.chart.Chart` 使用 pure JavaScript SVG rendering 提供直條圖、橫條圖與折線圖，`fabui.chart.Pie` 提供圓餅圖，並公開 `ChartType`、`Position`、`SelectionMode` 與包含 `ChartAnimation`、`AnimationMode`、`Easing` 的 `animation`。不得在 `fabui` 頂層重複公開 `Chart` 或 `Pie`。原始碼位於 `src/chart/` 並納入主 bundle。
- PivotChart 位於 `fabui.pivot.PivotChart`；直接監聽共用 PivotEngine 的 `updatedView`，只負責將 Pivot view 轉成既有 `fabui.chart.Chart` 的 categories／series，不得重新彙總原始資料或複製 Chart renderer。
- `fabui.EditBox` 與 FabGrid 的公開 editor 名稱統一為 `text`、`number`、`time`、`date`、`combo`、`combogrid`、`color`。FabGrid 的時間欄固定使用 `dataType: 'string'` 搭配 `editor: 'time'`；`time` 是 editor type，不是 `dataType`。`editor: 'date'` 必須同時支援 `dataType: 'string'` 與 `dataType: 'date'`；字串日期必須明確設定 editor，Date 值可由 `dataType: 'date'` 自動選擇，也可明確設定 `editor: 'date'`。舊 `textbox`、`numberbox`、`timebox`、`datebox`、`combobox` 僅保留為相容別名，CSS class 名稱不必跟著改。Time EditBox 與 FabGrid time cell editor 預設 `mask: '99:99'`、`autoUnmask: false`、`spinner: false`，也支援 `99:99:99`；採一般 24 小時規則，分秒只接受 `00`–`59`，只有完整 `24:00`／`24:00:00` 可作為上限，Spinner 依游標所在時／分／秒段落調整。`fabui.EditBox` 是各 Box 實作的單一公開替代 class；內部原始碼統一放在 `src/editbox/`，不得再建立分散的 `src/*box/` 目錄，也不得在 `fabui` 頂層公開個別 Box class。`fabui.EditBox` 必須納入 `src/fabui.js`、`src/fabui.css`、`build/build.cjs` 與 `dist/fabui.*`，不得另行輸出 `dist/editbox.*`。
- FabGrid cell editor、Search Row 與 `fabui.EditBox` 的 icon descriptor 公開標準欄位統一為 `iconCls`、`title`、`ariaLabel`、`text`、`width`、`align`、`keepFocus`、`onClick`，並由 `src/editbox/editor-icons.js` 單次正規化；`className`／`iconClass`／`icon`、`label`、`click`／`handler` 只保留舊寫法相容，renderer 不得各自重複解析別名。`keepFocus` 未設定時行為等同 `true`；設為 `false` 時，`onClick` 同步交給外部 popup 的焦點不得觸發背景 Grid editor 提交、必填驗證搶焦點或重新聚焦，callback 結束後的後續失焦仍依原契約提交與驗證。
- `fabui.Button` 的 `customStyle` 預設為 `false`。僅明確設定 `customStyle: true` 的按鈕沿用外部背景、邊框、圓角、字型、文字色彩、文字陰影與 Hover 外觀。保留圖文排列、焦點框、停用及事件行為。不得降低其他按鈕或共用原生控制項的樣式優先權。
- `fabui.Button` 已由 FabUI core 公開，原始碼位於 `src/button/`；API 與視覺參考 jQuery EasyUI LinkButton／Default theme，host 一律使用 `<a>`，支援尺寸、disabled、plain、outline、toggle、group、四方向 `iconCls`、theme、Control registry 與 dispose 還原，icon 預設位於文字左側，統一使用 `icon-xxx` 並由 `src/fabui.icon.css` 定義。`fabui.Calendar` 位於 `src/calendar/`，API 與視覺參考 jQuery EasyUI Calendar／Default theme；必須以嵌入模式共用 `src/editbox/date-popup.js` 的 renderer、月份選單、農民曆與 `.fui-calendar-*` 樣式，不得維護第二套 Calendar DOM，`showLunar` 預設為 `false`。`fabui.Tabs` 位於 `src/tabs/`，API 與視覺參考 jQuery EasyUI Tabs／Default theme，支援 markup／programmatic panels、動態新增／插入／更新／關閉、tab tools、header tools、四方向、overflow、遠端內容、keyboard、theme、locale、Control registry 與 dispose；所有 icon 一律使用 `iconCls: 'icon-xxx'` 並由 `src/fabui.icon.css` 定義。`fabui.Panel` 已由 FabUI core 公開，原始碼位於 `src/panel/`；提供 header／body／footer、custom tools、狀態、遠端 lazy load、cache、theme、locale、Control registry 與可取消 lifecycle；最大化／還原、收合／展開預設使用 180ms 過渡動畫，支援關閉動畫並遵守 `prefers-reduced-motion`。`fabui.Window` 位於 `src/window/`，另提供浮動定位、拖曳、八方向縮放、modal mask 與置中；八方向 pointer 縮放期間只更新獨立虛線 proxy，不得改變 Window options、實際 geometry 或觸發內容重排，pointer up 才一次提交位置／尺寸並發出 `Resize`，pointer cancel 必須放棄預覽；右上角預設只顯示最大化／還原與關閉，狀態切換使用可關閉的過渡動畫，疊合後只保留約 38px 高的標題列，展開時恢復原高度；最小化預設保留約 220×38px 標題列並停靠可用範圍左下角，也可用 `minimizeTarget` 指定 Element、selector、rect 或 function，讓最小化／還原動畫精確對準單一目標矩形；最小化工具切換為還原，點擊後回復原位置與尺寸，viewport resize listener 只在最小化期間綁定；左上角標題 icon 統一使用 `iconCls: 'icon-xxx'` 並由 `src/fabui.icon.css` 定義。Panel 與 Window 的收合、展開、最小化、最大化、還原與關閉 icon 必須使用各 theme 對應的 `src/theme/<theme>/images/panel_tools.png`，sprite 定義集中於 `src/fabui.icon.css`；Panel 的收合／展開 icon 與 Window 這六種內建 icon 不得顯示滑鼠 hover 背景或透明度變化，但必須保留鍵盤 `focus-visible` 提示；既有 16 組 header、body、footer、frame、gradient、shadow、mask 與其他 tool hover 樣式必須逐一對應本機 `res/themes/<theme>/panel.css`／`window.css`，正式 source、Demo 與 build 不得依賴 `res/`。`fabui.Layout` 位於 `src/layout/`，north／south／east／west／center 五區必須重用 `fabui.Panel`，Layout 只維護 dock geometry、collapsed bar、float／dock expand、pointer／keyboard Splitter、動態 add／remove、split／unsplit、巢狀 resize 與 lifecycle，不得複製 Panel renderer；edge region 收起／展開必須同步動畫 center、Splitter 與 collapsed bar，預設啟用並遵守 `prefers-reduced-motion`。Layout 收合／展開 icon 不得顯示滑鼠 hover 背景或透明度變化；Splitter hover 不得變色，拖曳時只允許目前操作的單一分隔線使用 active 色。Pointer 拖曳期間只能移動 Splitter 預覽，不得更新 region options、Panel geometry 或觸發內容重排；pointer up 才一次提交尺寸與發出 `RegionResize`，pointer cancel 必須放棄預覽。Layout 的既有 16 組 Splitter、active proxy、collapsed bar、border、文字與箭頭 sprite 必須逐一對應本機 `res/themes/<theme>/layout.css`／`images/layout_arrows.png`，箭頭定義集中於 `src/fabui.icon.css` 並使用 `src/theme/<theme>/images/` 資產，正式 source、Demo 與 build 不得依賴 `res/`。這些元件不得加入 jQuery／EasyUI runtime 依賴。
- `fabui.Accordion` 位於 `src/accordion/`，API 與視覺參考 jQuery EasyUI Accordion；每個 pane 必須直接建立既有 `fabui.Panel`，Accordion 只維護單一／多重展開、collection API、三方向排列、尺寸、鍵盤、ARIA、theme、locale、Control registry 與 dispose，不得複製 Panel renderer、遠端 loader 或 lifecycle。Header 箭頭使用各 theme 對應的 `src/theme/<theme>/images/accordion_arrows.png`，定義集中於 `src/fabui.icon.css`；收合狀態必須顯示 expand 箭頭，展開狀態必須顯示 collapse 箭頭。展開／收合預設使用 180ms 的 Panel 尺寸、Accordion flex 比例、內容透明度與 header 色彩過渡動畫，並遵守 `prefers-reduced-motion`；既有 16 組容器、一般 header、selected header、文字與箭頭樣式必須逐一對應本機 `res/themes/<theme>/accordion.css`，正式 source、Demo 與 build 不得依賴 `res/`。
- `fabui.Scheduler` 是獨立附加元件，原始碼位於 `src/scheduler/`，source 入口為 `src/fabui.scheduler.js`／`src/fabui.scheduler.css`，輸出固定為 `dist/fabui.scheduler.js`、`.min.js`、`.css`、`.min.css`。原本 `src/fabui.js`、`src/fabui.css` 與 `dist/fabui.*` 不得匯入或公開 Scheduler；Browser global 必須先載入 `fabui.*` 再載入 `fabui.scheduler.*`，獨立 bundle 只附加 `fabui.Scheduler`，不得建立第二份 `fabui`。Scheduler 切換月份／年份時將月底與閏日限制在目標月份的有效日期。Scheduler 使用 pure JavaScript，支援 Day／Work Week／Week／Month／Year／Agenda／Timeline、本機行程 CRUD、全天行程、resource color、拖曳移動、調整結束時間、鍵盤、三語系、17 組 theme、Control registry 與 dispose；工具列與編輯器必須重用既有 `fabui.Button`、`fabui.Window`、`fabui.EditBox`、`fabui.CheckBox`，不得複製這些 renderer。Document pointer listener 只在拖曳／調整期間綁定，pointer up、pointer cancel 或 dispose 時立即解除，pointer cancel 不得提交變更。
- `fabui.HtmlEditor` 是獨立附加元件，原始碼位於 `src/htmleditor/`，source 入口為 `src/fabui.htmleditor.js`／`src/fabui.htmleditor.css`，輸出固定為 `dist/fabui.htmleditor.js`、`.min.js`、`.css`、`.min.css`。FabUI core 不得匯入或公開 HtmlEditor；Browser global 必須先載入 `fabui.*` 再載入 `fabui.htmleditor.*`，獨立 bundle 只附加 `fabui.HtmlEditor`。HtmlEditor 使用 pure JavaScript，畫面與預設工具列規格參考 Summernote，支援文字／段落／字型、獨立文字顏色與文字底色色票、清單、表格、連結、Data URL／外部網址圖片、影片、水平線、undo／redo、全螢幕、HTML 原始碼、拖曳高度、自訂工具列、textarea 表單同步、三語系、17 組 theme、Control registry 與 dispose；不得依賴 Summernote、jQuery 或 Bootstrap。預設 `color` group 依序提供 `color` 與 `backcolor` action，分別執行 `foreColor` 與 `backColor`。工具列與對話框必須重用既有 `fabui.Button`、`fabui.Window`、`fabui.EditBox`、`fabui.CheckBox` 與 `fabui.FileBox`。Popup document／window listener 只在開啟期間綁定；resize pointer listener 只在拖曳期間綁定，關閉、pointer up、pointer cancel 或 dispose 時立即解除。
- `fabui.CheckBox` 位於 `src/checkbox/`，API 與視覺參考 jQuery EasyUI CheckBox／Default theme；必須保留原生 `<input type="checkbox">` 的表單 name/value、label、鍵盤、disabled 與 reset 語意，label position 預設為 `after`，支援尺寸、checked、三種 label position、label alignment、runtime state API、三語系 ARIA、17 組 theme、Control registry 與 dispose 還原；不得以自製 div 取代原生 input。
- `fabui.CheckGroup` 位於 `src/checkgroup/`，API 與視覺參考 jQuery EasyUI CheckGroup／Default theme；每個 data 項目必須直接建立既有 `fabui.CheckBox` 與原生 `<input type="checkbox">`，不得複製 CheckBox renderer。項目 label position 預設為 `after`，並支援 name／value／data、水平／垂直排列、itemStyle、label 設定、整組與單項 disabled、原生 FormData／reset、三語系、17 組 theme、Control registry 與 dispose 還原。
- `fabui.SwitchButton` 位於 `src/switchbutton/`，API、滑動方式與視覺參考 jQuery EasyUI SwitchButton 1.11.5；必須直接包裝原生 `<input type="checkbox">`，保留 name/value、FormData、label、鍵盤、disabled 與 reset 語意，支援 ON／OFF／handle text、尺寸、handleWidth、checked、readonly、reversed、runtime state API、三語系 ARIA、17 組 theme、Control registry 與 dispose 還原。各主題顏色、圓角與字級必須逐一對應本機 `res/themes/<theme>/switchbutton.css`，但正式 source、Demo 與 build 不得依賴 `res/`。
- `fabui.RadioButton` 位於 `src/radiobutton/`，API 與視覺參考 jQuery EasyUI RadioButton；必須保留原生 `<input type="radio">` 的 name/value、同名互斥、label、鍵盤、disabled、FormData 與 reset 語意，label position 預設為 `after`，支援尺寸、checked、三種 label position、label alignment、runtime state API、三語系 ARIA、17 組 theme、Control registry 與 dispose 還原；不得以自製 div 取代原生 input。
- `fabui.RadioGroup` 位於 `src/radiogroup/`，API 與視覺參考 jQuery EasyUI RadioGroup；每個 data 項目必須直接建立既有 `fabui.RadioButton` 與原生 `<input type="radio">`，不得複製 RadioButton renderer。項目 label position 預設為 `after`，並支援單一 name／value、data、水平／垂直排列、itemStyle、label 設定、整組與單項 disabled、原生 FormData／reset、三語系、17 組 theme、Control registry 與 dispose 還原。
- `fabui.FileBox` 位於 `src/filebox/`，API 與視覺參考 jQuery EasyUI FileBox／Default theme；必須直接組合既有 `fabui.EditBox` 與原生 `<input type="file">`，不得複製 TextBox renderer。必須保留 input 的 name、FileList、表單送出／reset、accept、multiple、capture、required 與 disabled 語意；受瀏覽器安全限制，`setValue()` 只允許空值清除，不得模擬或寫入非空本機路徑。支援三語系、17 組 theme、Control registry 與 dispose 還原。
- `fabui.Form` 位於 `src/form/`，API 參考 jQuery EasyUI Form；必須管理既有 `<form>`、原生欄位與已建立的 FabUI 控件，不得建立第二套欄位 renderer。支援 Ajax／一般 submit、queryParams、upload progress、dirty-only、本機／遠端 load、clear、reset、HTML constraint validation、enable／disable／reset validation、resetDirty、theme、Control registry 與 dispose；validation 紅框只標記實際控制框，不得把 EditBox label 一起框入，並依 `locale`／`ValidityState` 使用 `en`、`zh-TW`、`zh-CN` 訊息顯示 EasyUI 風格的箭頭提示，不得依賴瀏覽器介面語言，`setCustomValidity()` 自訂訊息則保留原文。提示必須跟隨 Form theme，開啟期間才綁定外部點擊、Escape 與 viewport listener。成功 load 與 Ajax submit 後必須更新 dirty 基準，file input 不得載入非空本機路徑。
- `fabui.Tooltip` 位於 `src/tooltip/`，API 與視覺參考 jQuery EasyUI Tooltip／Default theme；支援四方向、HTML／function content、滑鼠追蹤、顯示／隱藏延遲、viewport 翻轉、Escape、外部點擊、互斥 popup、theme、Control registry 與 dispose 還原。Tooltip 顯示期間只綁定必要的 document／window listener，隱藏或 dispose 時必須立即解除。
- Tooltip 僅在提示目標包住 ComboBox 且提示本體或箭頭實際重疊下拉清單時，暫時依清單層級退到下方。分開或任一方收合後還原，不改全域層級、點擊行為、其他 Tooltip、ComboGrid 或 Grid 編輯器。
- Menu 解析 HTML 標籤時依 DOM 順序保留文字節點與翻譯後的多個、巢狀 span，排除子選單與自訂內容區塊。
- `fabui.Menu` 位於 `src/menu/`，API 與視覺參考 jQuery EasyUI Menu／Default theme；支援 context／inline menu、巢狀 submenu、自訂內容、`iconCls: 'icon-xxx'`、separator、disabled、runtime item API、三語系 ARIA、鍵盤、viewport 翻轉、theme、Control registry 與 dispose 還原。Menu 未指定 `width` 時保留行內寬度。未指定寬度或指定 `width: 'auto'` 的 Popup 預設最小寬度為 150px，依最寬可見文字加上 28px 圖示區與 40px 保留空間決定外框寬度。指定固定寬度及 inline 選單沿用 120px 最小寬度，明確傳入 `minWidth` 優先。滑鼠移入停用項目或分隔線時清除上一項高亮，保留鍵盤焦點及已展開的子選單父項目樣式。Menu 必須沿用固定左側 icon 欄、icon 後分隔線與約 32px 列高；非 inline Menu 開啟期間才綁定 document／window listener，點擊外部、`Escape`、外部捲動或 viewport 改變時關閉。長彈出選單與各層子選單依可用高度獨立捲動，不得撐開頁面或裁切子選單。選單內捲動不得關閉整個選單，父項目捲出可見區域時收起該分支。
- 完整版 `fabui.Parser` 依容器初始化 `data-fabui` 與 `fabui-*` 標記，僅在 `easyui:true` 時接受舊 class。設定限資料字面值，安全預覽不執行來源事件。重複解析須沿用既有實例，dispose 只釋放 Parser 所建立的控制項。
- `fabui.Tabs.moveTab(which, targetIndex)` 以移動後索引為準，與拖曳共用固定位置限制和 onReorder。hideTab／showTab 保留內容、索引與停用狀態。切換或關閉時正常通知選取事件。
- Tabs 只有啟用 `draggable` 且共用非空 `dragGroup` 的 top／bottom 群組可跨組拖放。單頁 `draggable:false` 限制拖出，`pinned` 固定索引。`onBeforeDrop(e)` 設 `e.move=false` 仍通知 drop，回傳 false 則取消。跨組收到原生 `drop` 時依放開位置核對插入點，缺少相符的 `dragover` 時仍須通過可取消的 `onDragOver`。未收到原生 `drop` 不提交。實際跨組移動要保留 panel 與 Parser 子元件的歸屬。支援 `onDblClick` 與 `setTabTooltip`。
- Layout 的 `getRegionSize` 與 `setRegionSize` 使用展開時的設定尺寸，與 `onRegionResize` 的 `size` 同單位。分隔線只在配置外框時按 `includeSplitSize` 計算一次。`silent:true` 不發出本次 Layout 的 resize 和 regionresize。
- Panel 與 Layout 支援 `bodyPadding`。行內 padding 各邊優先於區域與 Layout 共用設定，未指定時維持預設內距，釋放時還原行內樣式。
- `fabui.Window` 的 restoreFocus 預設跟隨 modal。最上層 modal 處理 Tab 循環，關閉或釋放時尊重回呼指定的焦點與新視窗。
- `fabui.Messager` 的 alert、confirm、prompt 支援 `height:'auto'`、Window 邊框及獨立的 closeOnEscape。alert 與標準 confirm 省略寬或高時依內容自動量測該尺寸，先限制寬度再依換行計算高度，保留指定尺寸及自訂的全域預設。prompt 及自訂按鈕 confirm 仍預設 360 × 180px。closable 只控制關閉按鈕。`confirm({ buttons })` 的非空陣列取代預設按鈕，使用 FabUI Button 並跳過停用項目。自訂按鈕由 onClick 決定是否關閉，Enter 不直接確認。
- `fabui.Window` 接管原始行內寬度，body 依外框內側可用寬度伸縮，dispose 還原行內樣式。外框寬高可用百分比，一般視窗以 viewport、inline 以父容器為基準，options 和 resize 事件提供像素值。最大化時兩種尺寸都追蹤可用空間，還原時保留原位置與尺寸設定。
- `fabui.Window` 的一般邊框只為無自訂樣式、僅含 FabUI Button 的標準操作列套用靠右排列與 5px 間距。單列 30px 按鈕的 Footer 高 42px，分隔線與內容區下框共用 1px。一般框標準操作列的主題配色只套用到直接子按鈕，保留 customStyle、plain、outline、selected。Material Blue 在有標準操作列的一般框視窗展開時，標題列高 47px，標題文字行高 40px。保留 Dialog、Messager、無框與自訂、混合內容的原有配置。
- `fabui.Window` 使用 `border: 'thin'` 時標題列為 32px，單列 30px 按鈕的底列為 44px，未設定 footer 時不佔位。薄框且有標題列時，摺疊動畫終點與完成高度須依實際標題列、上下內距與邊框計算，預設共 34px。保留一般邊框、無框、無標題列及最小化的原有高度。
- 水平排列的 small Button 在一般與 plain 模式的圖文間距為 4px，內容左右內距各 6px。MenuButton 與 SplitButton 的 16px 箭頭區使自動寬度增加 14px，關閉 MenuButton 箭頭時與同內容 Button 同寬。
- `fabui.MenuButton` 位於 `src/menubutton/`，API 與視覺參考 jQuery EasyUI MenuButton／Default theme；必須直接組合既有 `fabui.Button` 與 `fabui.Menu`，不得複製 Button renderer 或 Menu popup lifecycle。支援 selector／element／既有 Menu、hover／click、`menuAlign`、`hasDownArrow`、disabled、ArrowDown／Escape、ARIA、theme、Control registry 與 dispose 還原；Button 與 Menu icon 一律使用 `iconCls: 'icon-xxx'`。MenuButton 的 icon、文字與下拉箭頭之間不得顯示分隔線；只有 SplitButton 在滑鼠移入時顯示主操作區與箭頭區的分隔線。Trigger 與 popup 的 hover 交接必須使用同一 mouse／pointer event family，移入 popup 時取消隱藏計時，不得在使用者選擇項目前誤關閉。
- `fabui.SplitButton` 位於 `src/splitbutton/`，API 與視覺參考 jQuery EasyUI SplitButton／Default theme；必須直接組合既有 `fabui.MenuButton`，主區域 click 只執行主動作，右側箭頭區 hover 顯示 Menu，`arrowClickAction` 預設 `'menu'` 切換選單，設為 `'main'` 時點擊箭頭執行一次主動作，不得複製 Button、Menu 或 popup lifecycle。支援 `menuAlign`、`duration`、disabled、ArrowDown／Escape、ARIA、theme、Control registry 與 dispose 還原；所有 icon 一律使用 `iconCls: 'icon-xxx'`。主操作區與箭頭區的分隔線預設透明，只在滑鼠移入整個 SplitButton 時顯示。
- `fabui.Messager` 位於 `src/messager/`，API 與視覺參考 jQuery EasyUI Messager／Default theme；以 singleton 提供 `show`、`alert`、`confirm`、`prompt`、`progress`。Alert／Confirm／Prompt／Progress 必須重用 `fabui.Window`，Footer 動作必須重用 `fabui.Button`，不得另建 dialog／button renderer；Toast resize listener 只在 Toast 存在期間綁定。支援三語系、17 組 theme、Enter／Escape／focus trap、ARIA、Toast 堆疊、Progress bar handle 與集中於 `src/fabui.icon.css` 的 `icon-info`／`icon-warning`／`icon-question`／`icon-error`。
- `fabui.Tabs` 的 `tabHeight` 預設為 32px，四個方向的文字行高均扣除上下各 1px 邊框。預設上、下分頁列含 2px 內距及 1px 外框，總高 35px。自訂 `tabHeight` 時，行高及內容區尺寸須跟隨調整。
- `fabui.Tabs` 的 `draggable` 預設為 `false`，此時滑鼠位於 Tab 上必須使用一般箭頭游標；設為 `true` 時只有標題文字是 drag handle，icon、Tab 留白、tools 與關閉按鈕不得觸發拖曳，並允許 `top`／`bottom` 頁籤以滑鼠左右拖曳排序，必須保留目前選取 panel 與 DOM 對應。跟隨游標的 drag image 使用 50% 透明背景、文字與 icon，保留目前 theme 的清楚外框與陰影，原位置 Tab 保持原樣且目的地仍可透視；未設定 `dragGroup` 時，往左拖時在目標 Tab 左側顯示 55% 半透明垂直線並插到左方，往右拖時在目標 Tab 右側顯示垂直線並插到右方。設定 `dragGroup` 時以目標頁籤中點判斷前後，空群組可直接接收。提示不顯示箭頭、不得被 Tab 的 overflow 裁切，顏色由各 theme 的主色補色變數定義。`left`／`right` 位置不得啟用水平拖曳。
- `fabui.Tree` 位於 `src/tree/`，API 與視覺參考 jQuery EasyUI Tree／Default theme；支援 nested markup／data、展開收合、checkbox cascade、lines、`iconCls: 'icon-xxx'`、動態節點 API、右鍵事件、拖放、inline edit、filter、callback／Promise lazy loader、鍵盤、ARIA、三語系、17 組 theme、Control registry 與 dispose 還原。不同分支的 lazy load 可同時完成；被重載取代、`loadData()` 或 dispose 取消的載入 Promise 回傳 `false`，並清除 loading 狀態。展開／收合、階層線、資料夾、檔案、checkbox 與 loading icon 必須使用各自 theme 的 `src/theme/<theme>/images/tree_icons.png`／`loading.gif`；hover／selected 的背景與文字色、editor 邊框及主題字級也必須逐一對應 `res/themes/<theme>/tree.css`，不得只套用共用近似色，且正式 source 不得直接依賴本機參考用 `res/`。Tree 拖放的 before／after 插入線必須使用 55% 半透明；核心不得依賴 jQuery／EasyUI。
- `fabui.PropertyGrid` 位於 `src/propertygrid/`，API 與視覺參考 jQuery EasyUI PropertyGrid／Default theme；支援兩欄 property data、`showGroup`／`groupField`／`groupFormatter(group, rows)`、自訂 columns、排序、inline editor、變更追蹤、遠端 loader、鍵盤、ARIA、三語系、17 組 theme、Control registry 與 dispose 還原。文字、數字、日期、清單與顏色 editor 必須重用 `fabui.EditBox`，不得另建重複 editor。
- PropertyGrid 的 `updateRow`、`refreshRow` 不可提交或移除其他列的編輯器。`getEditingIndex()` 無編輯時回傳 -1。`getEditor` 保留 actions、target 並提供 control 與未提交值。`fitColumns:true` 依比例調整欄寬，布林雙擊切換須明確啟用。ComboBox 原有 silent 布林值保留選取事件，PropertyGrid 靜默同步同列時可明確略過選取事件。
- 完整版的 Draggable、Droppable、Resizable 各自登記於元素，不得覆寫主要 Control。Draggable 的 `distance` 預設 0 CSS 像素，起點直線距離和 `delay` 均達門檻後才建立代理並觸發拖曳。縮放邊緣優先，按 Esc、失焦、移除來源或 dispose 時釋放操作中的事件與代理，還原未完成的尺寸。Tabs 原生拖曳也須清理離開視窗或失焦的拖曳狀態。
- Messager.prompt 設 `selectOnOpen:true` 時，完成初始值設定與聚焦後全選一次。預設 false。
- MenuButton／SplitButton 選取可用末層項目時，仍在彈出選單內的焦點須先交回觸發按鈕，保留項目回呼、Click、MenuClick、Hide 順序，回呼取得的新焦點不得被搶回。
- Esc 在有觸發按鈕的彈出選單內收合時，焦點回到原按鈕。外部點擊、獨立及 inline Menu 不適用。Messager.prompt 的 multiline 欄位使用 textarea 保存多行資料。問號模式只置中單一無標籤的 EditBox，包含後掛 EditBox 與單欄 fields。
- Messager.prompt 僅在 `fields` 為非空陣列時建立並釋放具唯一 name 的 EditBox，啟用 onBeforeOpen、onOpen 及自訂 buttons。驗證成功以 name 對應 getValue() 回傳物件，取消回傳 null。驗證失敗須保留內容並聚焦錯誤欄位。預設 Enter 尊重多行輸入與已開啟的面板，自訂按鈕由 onClick 呼叫 Messager.close(dialog, true) 驗證送出。舊單欄維持字串或 null。有圖示的 prompt 輸入區須跨完整下一列，橘色問號及 Material Blue 加高標題限定於對應 prompt。
- `fabui.Diagram` 位於 `src/diagram/`，介面參考 DevExtreme Diagram Overview，但以 pure JavaScript SVG 自行實作且不得依賴 DevExtreme／jQuery；支援 47 種一般、流程圖、DFD 與組織圖工具箱圖形及搜尋、DFD Data Flow 二次貝茲弧線與 S Curve 三次貝茲弧線 connector 工具、置中紙張、node／connector、框選與多選、群組移動／刪除、每個圖形六個連接點拖曳連線、可拖曳 connector 與弧度控制、node／connector 雙擊就地文字編輯、拖曳、八方向縮放、格線／snap、連線模式、屬性區、zoom／fit／fullscreen、undo／redo、JSON 匯入匯出、SVG／PNG 匯出、列印、鍵盤、ARIA、三語系、17 組 theme、Control registry 與 dispose 還原。紙張小於 viewport 時必須水平與垂直置中；放大超過 viewport 時自動 margin 必須退回 0，保留正常左上起點與捲動。Connector 拖曳必須沿用 interaction 期間才綁定的 document pointer lifecycle，並以 `controlX`／`controlY` 保存控制點；直線形成折點、直角線移動中段、`curved` 改變二次貝茲曲線弧度、`sCurve` 改變三次貝茲曲線中心，且必須支援 JSON 與 undo／redo。`fitToPage()` 必須依目前 viewport 與紙張寬高縮放到整頁可見，且 Demo 初次開啟、還原範例及切換紙張後都要呼叫此元件方法，不得在 Demo 硬編固定 zoom。畫布空白處單擊必須清除圖形／連線選取，並在屬性面板以重用 `fabui.EditBox` 的欄位顯示紙張尺寸、方向與最小 5px 的吸附間距；變更後立即套用，空白處雙擊不得再開啟 modal 視窗。紙張預設 A4 橫向，支援 A3／A4／A5／Letter／Legal 與直向／橫向。公開 API 使用 `getPaper()`／`setPaper(size, orientation, gridSize?)`，`getData()`／`setData()` 與 JSON 匯入匯出必須透過 `page` 欄位保留尺寸、方向、寬高、底色及 `gridSize`；套用吸附間距後必須同步更新格線與 node／connector snap。工具箱的「一般／流程圖／DFD／組織圖」分類標題必須重用 `fabui.Button`，可各自疊合與展開並在切換語系／搜尋時保留狀態；47 種圖形預覽必須重用 Diagram SVG shape renderer，一般、流程圖與 DFD 維持空心輪廓，組織圖的人像預留區依圖形顯示在左側、右側或上方，不得以另一套 CSS 圖形取代。三種組織圖人員卡片必須保留一般 node 的拖曳、縮放、六點連線、屬性與圖形內文字編輯。DFD 提供 Entity、Process、Data Store 節點，以及 Data Flow 與 S Curve 工具；Entity、Process、Data Store 必須保留一般 node 的雙擊圖形內文字編輯；兩種連線工具都必須建立帶箭頭的 connector，不得建立成可縮放的箭頭 node。Connector 使用 `fromPoint`／`toPoint` 保存指定連接點；指定或自動端點都必須沿連線方向投影到實際圖形輪廓，不得停在外接矩形的空白區。Node 與 Connector 的就地文字輸入必須共用 `fabui.EditBox` 與相同提交／取消 lifecycle；Node 必須使用透明多行 EditBox 疊在圖形內並自動全選，不得顯示為圖形外的獨立輸入框。Diagram 內建操作按鈕必須重用 `fabui.Button`，搜尋與屬性 editor 必須重用 `fabui.EditBox`，做圖區右鍵匯出 PNG／SVG 與列印選單必須重用 `fabui.Menu` 並沿用 theme、Escape、外部點擊及 dispose lifecycle；工具箱與屬性區不得觸發此選單，不得複製 Button／EditBox／Menu renderer。
- DFD Process 必須使用圓形原型；生產製造流程 Demo 的開立製令、倉庫領料、生產工序與完工入庫都必須使用等寬高的 `dfdProcess`，不得改回一般圓角方形。
- Diagram 的 JavaScript 與 CSS 必須保持獨立發佈；一般 `build` 與 `dist/fabui.*` 不得包含 Diagram。`build diagram` 固定產生 `dist/fabui.diagram.js`、`dist/fabui.diagram.min.js`、`dist/fabui.diagram.css`、`dist/fabui.diagram.min.css`，`build diagram min` 則只產生後兩個壓縮檔。
- `fabui.Gantt` 位於 `src/gantt/`，以 pure JavaScript TreeList＋Timeline 重新設計 Kendo UI Gantt 的資訊架構，不得依賴或複製 Kendo／jQuery runtime。支援階層 Task、可調 Splitter、day／week／month／year View、進度、摘要、里程碑、FS／FF／SS／SF 相依線、選取、鍵盤、Task bar 拖曳／開始與結束縮放／進度調整、三語系、17 組 theme、Control registry 與 dispose。Task editor 與 toolbar 必須重用 `fabui.Window`、`fabui.EditBox`、`fabui.Button`。Gantt source、CSS 與 browser global 保持獨立；build 產生四個 `dist/fabui.gantt.*`，`dist/fabui.*` 不得包含 Gantt。Browser global 必須先載入 `fabui.*` 再載入 `fabui.gantt.*`，反向載入要拋出明確 dependency error。
- Diagram node 公開 `hyperlink` 與 `hyperlinkTrigger: 'click' | 'dblclick'`；選取 node 後，屬性區必須在「文字」正下方顯示重用 `fabui.EditBox` 的三語系「超連結」欄位，下一列以 Combo 顯示「單擊觸發／雙擊觸發」，預設為 `click`，並由既有 property lifecycle 保存 JSON 及支援 undo／redo。有效連結文字必須顯示底線與手形指標，且只有符合 `hyperlinkTrigger` 的單擊或雙擊才能觸發；圖形不必預先選取，第一次直接點文字就必須觸發，不得要求先選圖形再點文字。HTTP／HTTPS、mailto、tel、相對網址與頁內錨點使用 `window.open(url, '_blank', 'noopener,noreferrer')` 開啟，`javascript:` 則以 `window.location.href` 在目前 Diagram 頁面執行，兩者都必須觸發 `HyperlinkClick`。觸發超連結的單擊／雙擊不得進入文字編輯模式；圖形內文字以外區域仍可雙擊編輯。未指定協定時補上 HTTPS，其他協定不得啟用；`javascript:` 可執行任意頁面程式，只能使用可信任的 Diagram JSON 與超連結內容。
- Diagram 的刪除、復原／重做、方向鍵移動與 Escape 等全域鍵盤捷徑，只能在事件焦點不位於屬性 EditBox、工具箱搜尋、就地文字編輯或其他 input／textarea／select／button／link／contenteditable 互動控件時執行；互動控件必須保留 Backspace、Delete、方向鍵與組合鍵的原生行為，不得因此刪除或移動圖形／連線。
- Diagram 在可編輯模式下點選 SVG 圖形、連線或畫布時必須將焦點留在 Diagram host，讓選取後直接按 `Delete`／`Backspace`、方向鍵或復原／重做快捷鍵即可操作，不得要求使用者再點外框；進入屬性或就地 EditBox 後仍由互動控件取得焦點並保留原生按鍵。
- Diagram 繪圖 viewport 必須以非 passive `wheel` listener 支援滾輪縮放：向上放大、向下縮小，以滑鼠所在位置為縮放錨點並限制於 `minZoom`／`maxZoom`；只攔截 viewport 的垂直滾輪，工具箱與屬性區仍維持一般捲動，唯讀模式仍可使用縮放。
- Diagram connector 公開 `arrowDirection: 'none' | 'end' | 'start' | 'both'`，預設為 `end`；選取線條後，屬性區必須以共用 `fabui.EditBox` Combo 提供三語系選項，SVG 使用 `marker-start`／`marker-end` 呈現，並透過既有 property change lifecycle 保存 JSON 與支援 undo／redo。
- Diagram 工具列連線模式必須讓 viewport 與其中內容顯示十字指標，並優先攔截 node 的 move／resize；使用者可從起點圖形內任意位置拖曳到另一個圖形內任意位置，放開後建立未指定 `fromPoint`／`toPoint` 的 connector，讓元件依兩圖形位置自動選擇最佳端點。空白處、同一圖形或 pointer cancel 不得新增連線。
- Diagram 上方工具列必須提供重用 `fabui.Button` 的「工具箱」toggle；pressed 狀態與 `options.toolbox` 同步。關閉工具箱時必須同時隱藏 toolbox splitter 並讓 viewport 接手空間，重新開啟時保留既有寬度與各分類展開／疊合狀態。
- Diagram 工具箱的每個分類標題右側必須提供重用 `fabui.Button` 與 `icon-drag-vertical` 的專用拖曳把手；只有從把手開始的上下拖曳可調整 `toolboxOrder`，分類標題仍只控制展開／疊合。插入提示使用 55% 半透明線；有效的 `toolboxStateKey` 必須將分類順序與 `_toolboxCollapsed` 一起保存，並相容舊版只有分類布林值的儲存內容。
- Diagram 工具箱最上方 pane header 必須作為整個工具箱的拖曳把手：從停靠狀態往工作區拖曳時改為浮動面板，浮動時可在工作區範圍內移動，拖至左側或右側停靠提示區並放開時重新 dock；若目標側已有屬性面板，兩者必須依 `sameSideDockMode` 使用下方標籤的共用 Tabs，或工具箱在上、屬性在下的同側上下排列，不得改變屬性面板的停靠側。停靠時內側 6px 透明邊緣可調寬，該側必須顯示 1px 面板框線；浮動時左右兩側的 6px 透明邊緣可調寬，上下兩側的 6px 透明邊緣可調高，並維持完整外框，不得顯示額外 splitter 色帶。Document pointer listener 只在面板拖曳或調整尺寸期間綁定，pointer up、pointer cancel 或 dispose 時立即解除，pointer cancel 必須還原開始前的停靠／浮動狀態、停靠側、位置、寬度與高度。分類標題右側 icon 的上下排序行為不得被整體面板拖曳取代。
- Diagram 屬性 pane header 必須作為整個屬性面板的拖曳把手：從停靠狀態往工作區拖曳時改為浮動面板，浮動時可在工作區範圍內移動，拖至左側或右側停靠提示區並放開時重新 dock；若目標側已有工具箱，兩者必須依 `sameSideDockMode` 使用下方標籤的共用 Tabs，或工具箱在上、屬性在下的同側上下排列，不得改變工具箱的停靠側。停靠時內側 6px 透明邊緣可調寬，浮動時左右兩側可調寬、上下兩側可調高；面板內 EditBox 與其他屬性操作不得觸發整體拖曳。Document pointer listener 只在面板拖曳或調整尺寸期間綁定，pointer up、pointer cancel 或 dispose 時立即解除，pointer cancel 必須還原開始前的停靠／浮動狀態、停靠側、位置、寬度與高度。
- Diagram 工具箱與屬性面板同時浮動時，點擊任一面板的標題、內容、控件或尺寸調整邊緣，必須將該面板與所有 resizer 一起提到另一面板上方；切換層級不得改變浮動位置、尺寸或觸發拖曳。
- Diagram `toolboxStateKey` 必須以相容舊版分類布林值與 `order` 的格式，同時保存完整做圖進度，以及工具箱／屬性面板的顯示、浮動、左右停靠側、浮動位置、各自寬度與高度；做圖進度使用 `diagram: getData()` 保存紙張、nodes、connectors，新增、修改、移動、縮放、刪除、清除、`setData()`／JSON 載入、undo 與 redo 後立即更新，下一次建立相同 key 時必須優先於 options 初始資料自動載入。舊版沒有 `diagram` 的內容仍須相容。工具列開關、任一面板尺寸調整、浮動移動、重新停靠、切換同側排列模式或 tab 完成後也要立即更新，重新載入時完整恢復。兩個 docked 面板可以同在左側或右側；`sameSideDockMode: 'tabs'` 必須重用 `fabui.Tabs`，工具箱／屬性標籤固定顯示於下方，只顯示作用中面板；`sameSideDockMode: 'stacked'` 必須在單一側欄讓工具箱置於上方、屬性置於下方並同時顯示。排列模式、作用中 tab，以及紙張尺寸、方向、寬高、底色與 `gridSize` 都必須保存；紙張設定套用或載入含 `page` 的 JSON 後立即更新記憶。
- Diagram 紙張放大超過 viewport 可視範圍後，左鍵從沒有 node、connector 或控制點的空白處拖曳必須以 `scrollLeft`／`scrollTop` 平移做圖區，並顯示 grab／grabbing 游標；pointer listener 只在拖曳期間綁定，`pointercancel` 必須還原起始捲動位置。紙張未超出範圍時仍保留原本 marquee；超出時按住 `Shift`／`Ctrl`／`Cmd` 拖曳也必須改為 marquee，點到圖形、線條與控制點的既有操作不得改變。
- Diagram 拖曳單一或多個 node 時，若未自訂控制點的相連 orthogonal connector 端點只差少量距離即可成為水平或垂直直線，必須在格線吸附後微調整組 node 位置完成對齊；門檻為 `gridSize * 0.75` 並限制在 5 至 16px。兩端都在移動、超過門檻、非 orthogonal 或已有 `controlX`／`controlY` 的 connector 不得套用此自動對齊。
- Diagram node 屬性面板的 `X`／`Y` 必須並排於同一列，`width`／`height` 必須並排於下一列；每個欄位仍使用獨立 `fabui.EditBox`，不得合併資料寫回或改變既有 property undo／redo lifecycle。
- Diagram `print()` 必須使用目前頁面的隱藏 iframe 列印紙張 SVG，不得以 `window.open()` 開啟新分頁或新視窗；列印專用 SVG 副本必須移除 grid pattern 並將 page fill 還原為目前 `pageColor`，不得改變做圖區或 SVG／PNG 匯出的網格契約。列印文件的 `@page size` 必須同時使用目前 `paperSize` 與 `paperOrientation`，讓列印預覽方向與做圖紙張一致。`@page` 實體 margin 必須為 0，以預設排除瀏覽器 header／footer，原本 12mm 留白改由 border-box body padding 提供。SVG 必須以 `!important` 覆蓋匯出內容的固定 inline 寬高，同時限制在可列印寬度與高度內、保持比例置中且不得產生空白第二頁；列印完成後必須移除暫存 iframe。
- Diagram 必須提供兩種不同的全螢幕：右下角檢視工具列以 `icon-fullscreen` 的 icon-only Button 執行 `toggleFullscreen()`，以完整 Diagram host 為 target，包含主工具列、工具箱、屬性區、做圖 viewport 與下方檢視工具列；做圖區右鍵 `fabui.Menu` 必須顯示「投影片展示／離開投影片展示」，其 `togglePresentationFullscreen()` 只以 viewport 為 target，不包含其他編輯介面。兩種模式都要在 fullscreen layout 生效後以 24px 留白重新 `fitToPage()`，並只在全螢幕期間以 `ResizeObserver` 跟隨最終 viewport 尺寸；observer 必須比較 viewport border box，手動縮放造成的捲軸或 content box 變化不得重新執行 `fitToPage()`、限制使用者在 `minZoom` 至 `maxZoom` 間縮放。離開後立即解除 observer 並還原原本 zoom 與 scroll。右鍵選單必須在兩種 fullscreen top layer 內保持可見與可操作。
- Diagram 工具箱分類的疊合／展開箭頭固定使用清楚的 20px 尺寸；預設只展開第一個「一般」分類，其餘分類疊合，並可用 `toolboxStateKey` 將最後分類狀態安全保存至 `localStorage`。工具箱預設／最小／最大寬度為 260／140／420px，屬性面板為 230／180／420px；浮動高度預設／最小／最大值皆為 520／180／720px。左右透明邊緣支援 pointer 拖曳與左右方向鍵，上下透明邊緣只在浮動時顯示並支援 pointer 拖曳與上下方向鍵。Document pointer listener 只在實際拖曳期間綁定，pointer up、pointer cancel 或 dispose 時立即解除；pointer cancel 必須還原拖曳前寬度、高度與浮動位置。
- Diagram 上方工具列必須提供三語系「清除頁面」，使用既有 `icon-clear` 與 `fabui.Button`；`clearPage()` 只清除所有 node／connector，保留紙張尺寸、方向與底色，空白頁面時停用，且必須寫入既有 history 以支援 undo／redo。
- Diagram 上方工具列必須提供三語系「唯讀」toggle，呼叫 `setReadOnly()` 控制作圖區並同步 pressed 狀態；狀態改變時觸發 `ReadOnlyChanged`。唯讀時主工具列必須維持可見以便解除唯讀；復原、重做、刪除、清除、載入、連線、工具箱與屬性等編輯操作停用，工具箱與屬性區隱藏，但縮放、符合、格線、全螢幕、下載、右鍵匯出與投影片展示等檢視操作保留。
- Diagram 上方工具列必須提供三語系「下載／載入」FabUI Button；下載使用既有 `export('fabui-diagram.json')` 保存包含 `page`、nodes 與 connectors 的完整 JSON，載入使用隱藏且只接受 `.json`／`application/json` 的原生 file input，讀取後必須透過既有 `import()`／`setData()`，不得建立另一套資料轉換。有效檔案完成後觸發 `JsonLoaded` 並 `fitToPage()`；讀取失敗或 JSON 無效時觸發 `LoadError` 且不得改變目前圖面；FileReader callback 在 dispose 後不得再操作元件。
- Diagram 上方工具列與做圖區右鍵選單都必須提供三語系「匯出 PNG」、「匯出 SVG」與「列印」；兩處直接共用既有 `exportPng()`、`exportSvg()` 與 `print()`，右鍵功能必須保留。上方工具列由左至右固定分為「下載／載入」、「匯出 PNG／匯出 SVG／列印」、「復原／重做／刪除／清除頁面」、「直線／直角線／弧線／S 線／連線」、「工具箱／屬性／唯讀」五組，組間使用垂直分隔線；「連線」右側必須保留分隔線。四顆連線類型按鈕必須是重用 `fabui.Button` 的 icon-only toggle，使用 `src/fabui.icon.css` 圖示與三語系 title／ARIA；圖示只能呈現線型，不得包含箭頭。四者互斥顯示目前 `_connectType`，預設選取直角線；類型按鈕只切換連線類型，文字「連線」按鈕獨立開關連線模式。實際 connector 的 `arrowDirection` 預設仍為 `end`，由左向右連接時顯示向右箭頭。
- Diagram 右下角檢視工具列必須可從縮放百分比或空白處拖曳，並限制在 Diagram host 範圍內；「投影片展示」與「全螢幕」必須是相鄰的 icon-only `fabui.Button`，分別使用 `icon-projector-screen` 與 `icon-fullscreen`。Projector screen 圖像以 `res/projector-screen.png` 為來源並納入正式 source 資產，正式 source／build 不得依賴 `res/`。兩顆按鈕的 tooltip 與 ARIA 必須依目前狀態顯示進入／離開文字；投影片展示與做圖區右鍵選單共用 `togglePresentationFullscreen()`，右鍵選單仍保留文字。檢視工具列「符合內容」文字縮短為三語系「符合／Fit／适合」。按鈕不得觸發拖曳。Document pointer listener 只在拖曳期間綁定，pointer up、pointer cancel 或 dispose 時立即解除，pointer cancel 必須還原拖曳前位置。有效的 `toolboxStateKey` 必須與既有版面狀態一起保存檢視工具列左／上座標，重新載入時還原，並相容於舊版儲存內容。
- Diagram node／connector 的就地文字 EditBox 定位必須同時納入目前 zoom、viewport scroll 與 SVG 因整頁置中產生的實際 offset；任何縮放比例都必須準確疊在圖形或連線標籤上，不得只以 SVG 內座標換算。
- Diagram connector 的非空 `text` 必須顯示在線條中點上方，不得讓線條穿過文字；renderer 必須在文字後方插入使用目前 `pageColor` 的 SVG 背景遮罩，讓 connector 從標籤下方清楚接續。遮罩不得攔截 pointer，也不得改變 connector 路徑、控制點、JSON 或既有雙擊就地編輯 lifecycle。
- Diagram node／connector 屬性面板必須提供共用的 `fontSize`（8～96）Number EditBox，以及重用 `fabui.Button` 的 `fontBold`、`fontItalic`、`fontUnderline`、`fontStrikethrough` toggle；格式必須立即套用於 SVG 與就地文字 editor、保存於 JSON，並沿用既有 undo／redo。超連結 node 的必要底線必須能與刪除線組合，不得互相覆蓋。
- Diagram 同時選取兩個以上 node 時，必須顯示包含全部選取圖形的共用虛線外框與四個角落縮放控制點；拖曳控制點以群組中心固定並使用單一比例同步縮放每個 node 的 `x`／`y`／`width`／`height`，讓圖形尺寸、中心距離與彼此空白間距一起縮放。整組內具有 `controlX`／`controlY` 的 connector 控制點也要繞同一中心縮放；單次操作只提交一筆 history，pointer cancel 必須還原所有 node 與 connector。多選屬性面板必須提供 `fontSize`、粗體、斜體、底線、刪除線、`width`、`height`、`fill` 與 `stroke` 批次調整；不同值以混合狀態顯示，修改後一次套用全部選取 node 並提交單筆 history。多選不得顯示會覆寫不同內容或造成重疊的 `text`、超連結、`x`、`y` 欄位。
- Diagram connector 未指定 `fromPoint`／`toPoint` 時，必須在每次重繪依兩個圖形目前位置評分自動邊中點，兼顧距離與端點朝向；直角線第一段與最後一段必須符合所選邊的 outward direction，圖形拖曳後自動重選。明確指定的六點連接位置仍須保持，不得被自動選點覆寫。
- 未來發佈任何 standalone 控件時，必須建立獨立 entry、CSS、demo、API 文件與驗證；不得併回 FabGrid core bundle。
- 核心使用不綁定框架的 pure JavaScript。
- 第一版 demo 不需要後端。
- core package 不依賴 Vue。
- 資料來源選項 `remote` 預設為 `false`；本機與 `remote: true` 的 `itemsSource` 都必須接受 Array 或 `fabui.collections.CollectionView`。遠端成功回傳 rows 時，Array 模式更新 Grid 的 Array 資料來源，CollectionView 模式必須更新同一個 instance 的 `sourceCollection`，讓共用 Chart 收到 `collectionChanged`；不得在 CollectionView 上重複套用已由後端處理的 Grid filter／sort。`remote: true` 已支援 GET／POST、Promise loader、遠端分頁、排序、全域搜尋與欄位篩選。
- core 必須能打包成可在其他專案引用的 library 檔案。
- 發佈主檔固定為 `fabui.js`、`fabui.min.js`、`fabui.css`、`fabui.min.css`，不得包含 Diagram，並輸出 `dist/theme/fabui.<theme>.css`、`dist/theme/fabui.<theme>.min.css` 與圖片依賴；`dist/` 不得產生以 `fabgrid.*` 命名的樣式檔。
- Diagram 發佈檔固定為 `fabui.diagram.js`、`fabui.diagram.min.js`、`fabui.diagram.css`、`fabui.diagram.min.css`，不得併入 `dist/fabui.*`。
- 精簡發佈檔固定為 `fabui.lite.js`、`fabui.lite.min.js`、`fabui.lite.css`、`fabui.lite.min.css`；只公開 FabGrid（必須包含 `src/grid/fabgrid-tree.js` 的 TreeGrid 行為）、Chart、`fabui.pivot`、`fabui.Excel` 多工作表匯出、`fabui.EditBox` 的 `text`／`combo`／`combogrid` 與必要的 Control、editor definitions、locale、theme、popup 依賴，不得納入其他 FabUI 控件 factory 或元件 CSS。`npm run build:lite` 只更新這四個 Lite 檔與其必要圖片，不得清除完整 `dist/fabui.*`。
- `dist/fabui.min.js` 必須是可用 `<script>` 直接引用的 browser global 壓縮版本。
- Vue 2、FabGrid jQuery 與 FabUI jQuery wrapper 不列入一般 `build` 或 smoke，但列入 `build all` 發佈輸出，並保留各自的獨立 build 命令。
- Vue 2 Options API wrapper 位於 `packages/fabgrid-vue`，只負責把 props、events、lifecycle 對應到 pure JS core。
- Vue wrapper 使用 `fabgrid-vue` 獨立 build，不可併入 FabUI 主 bundle，也不可讓 Vue 接管 cell rendering。
- jQuery wrapper 位於 `packages/fabgrid-jquery`，使用 `$.fn.fabgrid` 對應 core options、events、methods 與 lifecycle；不得複製 core 行為或讓 jQuery 接管 cell rendering。
- jQuery wrapper 使用獨立 build，不可併入 FabUI 主 bundle；browser bundle 依賴全域 `jQuery` 與 `fabui`。
- FabUI jQuery 相容 Wrapper 位於 `packages/fabui-jquery`，只轉接 FabUI 公開元件 API、EasyUI 風格 plugin、`easyui-*` parser 與 `data-options`；不得複製元件內部行為或以 Wrapper 修補元件 Style。
- 在大資料量情境下，Vue 不應該接管每個 cell 的渲染。

建議套件方向：

```txt
fabgrid-core
fabgrid-vue
fabgrid-jquery
```

## 現行已交付能力

以下是目前 source 與 smoke test 已涵蓋的現行功能契約，優先於後方保留的歷史 V1 規劃：

- 雙向 virtualization、左右凍結欄、固定列高與欄寬；body 凍結分隔線只能由實際渲染的資料列繪製，不得延伸到無資料空白區。
- 本機與 `remote: true` 資料模式，包含分頁、排序、全域搜尋與欄位篩選。
- `filterChanged` 會在 predicate、全域搜尋、Search Row、Excel-like 欄位篩選、模式切換與清除 filter 完成套用後觸發；遠端模式的資料完成事件仍使用 `loadSuccess`。
- 所有公開 FabGrid 事件都必須由單一事件定義建立，並同時支援 constructor option、`grid.on()` 與 Wijmo-compatible `addHandler()`；三種 callback 簽名一律為 `(grid, eventArgs)`。每個 `eventArgs` 固定包含 `grid`、`type`、`cancel`，且 `eventArgs.grid === grid`。只有定義為可取消的事件可透過 `eventArgs.cancel = true` 或回傳 `false` 取消；完成後事件不得取消。相容事件別名必須共用同一 Event object，不得因別名重複派送同一次操作。
- FabGrid `gotFocus` 與 `lostFocus` 必須支援 constructor option 與 Wijmo-compatible `addHandler()`；焦點從 Grid 外進入時觸發 `gotFocus`，從 Grid 內離開時觸發 `lostFocus`，Grid 內部焦點切換不得觸發。
- FabGrid active cell editor 在焦點離開 Grid 時必須呼叫相同提交流程，讓 `text`、`number`、`time`、`date`、`combo`、`color` 都先驗證並寫回目前值；此提交不得把焦點搶回 Grid。焦點移入該 Grid 的 Date／Combo／Color editor popup 時仍屬於同一次編輯，不得提交或觸發 `lostFocus`；從 popup 再移到 Grid 外時才提交並觸發 `lostFocus`。
- FabGrid Column 的公開唯讀狀態只保留 `isReadOnly`，不提供 `readOnly` 相容名稱。只要 `grid.isReadOnly === true` 或 `column.isReadOnly === true`，該 cell 就不得由滑鼠、鍵盤或 `startEditing()` 開始編輯；Grid 可編輯不得覆蓋 Column 唯讀狀態。
- FabGrid Column 的 `isRequired` 預設為 `false`；只有明確設為 `true` 時才啟用內建必填驗證。`null`、`undefined`、空字串與純空白必須產生 `type: 'required'` 的 validation error 並加入 `invalidItems`，數值 `0` 與 boolean `false` 必須視為有效；必填驗證通過後才執行既有 `column.validate`，值修正後必須清除對應錯誤。
- FabGrid `invalidItems` 必須隨資料與欄位生命週期更新：資料列刪除、`setItemsSource()`、CollectionView／遠端資料取代、TreeGrid 刪除與跨 Grid 拖曳移出後，要移除不再屬於該 Grid 的同步及 pending 非同步錯誤；排序、篩選、分頁、列重排、欄位顯示與欄位重排後，所有保留項目的 row／column index 與 number 必須同步。只被篩選、分頁或群組收合隱藏但仍存在資料來源的列不得移除錯誤，僅將目前不可見的 row index 設為 `-1`。
- FabGrid Column `validate(args)` 必須提供本機 `args.isDuplicate(options?)`；它使用目前 binding、新值與完整本機 source，自動排除目前 item。`null`、`undefined`、空字串與純空白永遠允許重複，非空白字串先 trim 後比較且預設區分大小寫，`{ ignoreCase: true }` 時忽略大小寫；必須支援 Array、CollectionView、`observeItemsSource`、巢狀 binding 與 TreeGrid。
- FabGrid Column 的 `multiLine` 預設為 `false`；只有文字型 cell editor 在設為 `true` 時改用可承載換行內容的 `<textarea>`。此設定只允許 editor 保存輸入或貼入的多行值，不得改變目前 `editOnSelect` 的鍵盤契約；未啟用 `autoRowHeights` 時 body cell 仍保持單行顯示與固定列高，單獨設定 `multiLine` 不啟用自動列高。
- FabGrid `hasFocus` 是唯讀 boolean property；目前 `document.activeElement` 位於該 Grid root 內時回傳 `true`，否則回傳 `false`。頁面有多個 Grid 時，同一時間最多只能有一個 Grid 的 `hasFocus` 為 `true`。
- 頁面有多個或巢狀 FabGrid 時，鍵盤事件只能由最後取得 pointer／焦點且為 event target 所屬最近 `.fg-root` 的 instance 處理；作用中 Grid 必須以跨 bundle 共用的 document marker 保存，且 Grid 消化方向鍵、Page、Home 或 End 導覽後必須停止事件冒泡，讓頁面轉送事件或焦點暫時回到頁面層時仍只處理一次，外層或其他 Grid 不得同步移動 selection。
- FabGrid `stopNavigation` 預設為 `false`；設為 `true` 時只封鎖使用者觸發的鍵盤導覽、cell／row 選取、滑鼠滾輪、觸控與捲軸捲動，必須保留目前 selected row 與 viewport。程式呼叫的選取、捲動與資料更新 API 不受限制；設回 `false` 後恢復使用者操作。
- FabGrid 批次更新 API 使用可巢狀的 `beginUpdate()`／`endUpdate(shouldInvalidate?)`、`deferUpdate(callback)` 與唯讀 `isUpdating`。批次期間只延後 View render／refresh／invalidate，不得吞掉資料、排序、篩選或選取等既有事件；只有最外層 `endUpdate()` 可執行一次累積更新，`endUpdate(false)` 不得自動更新，`deferUpdate()` 在 callback 發生例外時仍必須恢復更新並繼續拋出例外。
- 1 至 3 階列群組、aggregate、群組收合狀態與 Excel 群組匯出。
- `childItemsPath` TreeGrid、節點收合／展開、同層排序、篩選祖先路徑、收合／篩選後維持原始列號與階層鍵盤導覽。樹欄所有資料 cell 右鍵都必須顯示單一「全部展開／全部疊合」狀態項目；仍有可視展開節點時顯示全部疊合，全部疊合後交換為全部展開，並由 TreeGrid class 共用既有 Grid popup 容器與關閉規則，不得只實作在 Demo。
- `allowDragging: 'Rows'` 的本機資料列拖曳、跨 Grid move、TreeGrid `before`／`inside`／`after` 節點重排與上下階；循環階層必須被拒絕。欄位拖曳、資料列 `before`／`after`／`inside` 與 PivotPanel 欄位拖曳的插入指示線統一使用 55% 半透明，不得顯示不透明實線；Grid／TreeGrid 資料列插入指示線的右邊界不得超過實際欄位區域或延伸到垂直捲軸。
- 左上角列頭 cell 右鍵功能表，在兩種模式都可用時提供目前篩選模式切換，另提供清除所有篩選、「列號」下層顯示模式、Excel／CSV 匯出與 Grid fullscreen。
- `selectionMode` 支援 `Cell` 與連續矩形 `CellRange`；後者支援滑鼠拖曳、列號點擊／拖曳選取所有可見欄位、`Shift + Click`、`Shift + 方向鍵`與 TSV clipboard copy。CellRange 使用資料列選取背景，active cell 保留一般 cell 背景及與單格選取相同的完整四邊框，範圍四周外框必須共用 `activeCellBorder` 粗細；設為 `0` 時不顯示外框，且不得因 `highlightActiveRow` 額外填滿 active row。Default 與其他 16 組主題都必須明確定義 `--fg-range-selected-bg`、`--fg-range-active-bg`、`--fg-range-border`，分別沿用該主題的列選取背景、cell 背景與選取邊框色。CellRange 雙擊必須由同一資料格的連續 pointer 操作成立，`pointercancel` 不得觸發雙擊，完成 pointer 選取後不得再由 click 重複套用 selection 或 render。`highlightActiveRow` 預設為 `true`，只控制 `Cell` 模式的 active row 背景，不得隱含改變多選列；active cell 邊框預設為 1px，`setRowHeaderWidth(width)` 可在 runtime 調整列號欄寬並自動 refresh。
- FabGrid `autoSearch` 預設為 `false`；設為 `true` 時，可在非編輯狀態對 active column 輸入 500ms 內累積的前綴字串，從目前列往下循環尋找並移動到符合列。首字元從下一列開始，多字元找不到時退回最後輸入字元重新尋找；`caseSensitiveSearch` 預設為 `false`，設為 `true` 才區分大小寫。
- `select(row, col?)` 維持 active cell API，不得改成 `selectRow` 別名；明確傳入的 `col` 對應完整 `grid.columns` index 並計入隱藏欄位，省略時預設選取第一個可見欄。這個公開欄座標必須可直接和 `formatItem` 的 `e.col` 及 `editRange.col` 比較。不論是否傳入 `col`，若目標 row 未完整顯示，必須自動捲動，並盡量將該 row 對齊 Grid 可視區第一列。
- `startEditing()` 必須同時保留 FabGrid 既有 `startEditing(row, col, options?)` 與 Wijmo-compatible `startEditing(fullEdit?, row?, col?, focus?, event?)`。沒有 row／col 時使用目前 active cell；Wijmo overload 明確傳入的數字 `col` 對應完整 `grid.columns` index 並計入隱藏欄位，也接受 Column `name`／`binding`／`header` 字串。隱藏或不存在的目標 cell 回傳 `false`；`focus === false` 時建立 editor 但不得搶走焦點。`fullEdit` 必須傳入編輯狀態與起始事件參數，但 FabGrid 既有鍵盤導覽仍依本專案的 `editOnSelect` 與 Enter／Tab 契約處理。
- 只要 Cell editor 正在編輯，`Enter`／`Shift+Enter` 會向右／向左移至下一個可編輯 cell；列尾接續下一列第一個可編輯 cell，列首則可回到上一列最後一個可編輯 cell，且不受 `editOnSelect` 影響。`editOnSelect: true` 時，`Tab`／`Shift+Tab` 維持可跨列的向右／向左搜尋，`ArrowUp`／`ArrowDown` 維持同欄連續編輯。上述連續移動不得套用公開 `select()` 的首列對齊行為；active editor 超出可視區後每次只捲動所需列數，並保持在可視區頂部或底部邊界。`editOnSelect: false` 且允許編輯時，在 active cell 輸入可用字元必須自動開始編輯並以該字元取代原值；`Tab`／`Shift+Tab` 只提交並結束編輯，未由 Spinner 或已開啟 Popup 接管的上下左右方向鍵保留 editor 的原生字元游標行為。
- FabGrid Column `stayOnInvalid` 預設為 `false`；設為 `true` 時，該欄其他同步／非同步驗證在通過前都不得離開 editor。Column `isRequired: true` 的必填錯誤固定套用相同行為，不受 `stayOnInvalid` 值影響。失敗值不得寫回資料，Enter、Tab、方向鍵、滑鼠點擊其他 cell 與焦點離開 Grid 都必須保留原 editor；仍觸發 `cellEditEnding`，但只有驗證通過並提交時才觸發 `cellEditEnded`。非同步驗證等待期間不寫入資料，輸入改變時忽略舊結果並於下次離開重新驗證，reject 視為驗證失敗；`Escape` 可取消並忽略未完成結果。`stayOnInvalid: false` 時維持非同步提交後驗證。Grid 不提供同名選項。
- FabGrid 唯讀 `editRange` 在編輯中回傳目前 cell 的 `{ row, col, row2, col2 }` 快照，其中 `row2 === row`、`col2 === col`，`col`／`col2` 必須對應 `grid.columns` 的原始 index 並計入隱藏欄位，以便直接和 `formatItem` 的 `e.col` 比較；未編輯時回傳 `null`，修改回傳物件不得影響 Grid 內部編輯狀態。Editor 必須等編輯重繪與定位都成功後才顯示；若 `formatItem` 或定位流程發生例外，必須清除編輯狀態並隱藏 editor 與 icon host，不得留下未定位的原生輸入框破壞 Grid 版面。
- FabGrid Column 不提供 `minWidth`。Column 未設定 `width` 時，初始欄寬使用全域 `columnMinWidth`（預設 `20px`）；明確設定的初始數字 `width` 可小於此值，星號欄以此值向上取整作為像素下限，滑鼠拖曳調寬與 `autoSizeColumn()` 仍以 `columnMinWidth` 為全域下限。
- 頁面使用 Default theme 時只載入 `fabui.css`／`fabui.min.css` 或對應 Lite CSS；使用其他 theme 時，必須再於所有 FabUI／附加元件 CSS 後載入一份 `dist/theme/fabui.<theme>.css` 或 `.min.css`。Theme 由頁面載入的 CSS 決定，不從檔名設定元件 class，也不需要呼叫 `setTheme()`；切換 theme 必須更換 CSS 後重新載入頁面。
- `unselectRow(row)` 用於 `multiSelectRows: true` 取消勾選指定列；若該列未勾選必須不做任何修改，不得如 `toggleRowSelection()` 反向勾選。
- `alternatingRowStep` 預設為 `1`；`false` 關閉交替列背景，正整數依指定列數為一組切換交替色。
- `formatItem.addHandler((g, e) => {})` 使用 `fabui.CellType` 數值列舉與相容 panel；Header、Footer、Data Cell、Row Header 的事件參數必須由單一共用流程建立，不得在各 renderer 重複定義。
- Column `cellTemplate` 使用 Wijmo-compatible `string | function | null` 契約；函式簽名為 `(ctx, cell)`，context 包含 `col`、`row`、`item`、`value`、`text`，回傳 HTML 字串或直接修改 cell 並回傳 `null`。Template 只影響 body cell 顯示，不得改變 editor、clipboard 或 export 的原始資料契約。Function callback 執行前後必須合併 cell inline style：`cell.style = customStyle` 只疊加自訂視覺樣式並保護 Grid 定位／尺寸，`cell.style = null` 還原 callback 前的 Grid 樣式。
- `setHeaderCellStyle(binding, style)` 必須只以欄位實際 `binding` 設定 Header cell 樣式；保留 Grid 原本與 `formatItem` 套用的樣式，同名 CSS property 由傳入 style object 覆蓋。設定必須保存副本並於 Header 重繪後持續生效，傳入 `null` 清除，無效 binding 或 style 回傳 `false`。
- `g.rows` 與 `selectedRows` 回傳 `fabui.FabGrid.Row`／`fabui.FabGrid.GroupRow` instance；`GroupRow` 繼承 `Row`，群組 header 與 group footer 都必須是 `GroupRow`；不得另外公開 `fabui.grid` namespace。
- `fabui.Control.getControl(elementOrSelector)` 由 host element registry 取得 FabGrid instance；FabGrid 建立時登記、`dispose()` 時解除，找不到時回傳 `null`；source mode 的公開入口與 Grid 使用同一份 Control module／registry。
- FabGrid 繼承 `fabui.Control` 的 `addEventListener()`／`removeEventListener()`；managed DOM listeners 必須在 `dispose()` 自動解除。欄位拖曳、欄寬調整、CellRange、捲軸與資料列拖曳所需的 document pointer listener 必須只在互動期間綁定，結束、取消或 dispose 時立即解除，不得讓每個 Grid 常駐全域 pointermove／pointerup listener。`hitTest()` 使用 `fabui.CellType` 與 panel 區分資料 cell、Header、Search Row、列頭與 Footer；Search Row 屬於 `ColumnHeader` 並提供 `isSearchRow: true`。
- 欄位拖曳、欄寬調整、雙擊 header 分隔線 AutoFit、欄位顯示切換、footer aggregate。
- CSV 與 Excel 匯出，以及 Excel hidden columns、格式、凍結窗格與 autoFilter。
- JSON API 使用 `getJson(options)`、`exportJson(filename, options)` 與 `importJson(source)`；預設匯出完整 `itemsSource` 以保留 TreeGrid 階層，只有 `viewOnly === true` 才匯出排除合成群組列的目前 view。
- `text`、`number`、`time`、`date`、`combo`、`color` grid editor；`time` 共用 EditBox definition、遮罩、24 小時驗證與可選 Spinner，`color` 支援 hex 與標準 CSS 顏色名稱，名稱提交後保留原文字；`fabui.EditBox` 由 core bundle 公開。
- 欄位搜尋列遇到 `date`、`combo`、`color` editor 時沿用對應下拉 panel；搜尋輸入只建立 filter，不執行 cell validation。
- Header 漏斗採互斥的兩套欄位篩選，統一由 `filterMode: false | Array<'excel' | 'searchRow'>` 控制；陣列第一項是預設及目前模式，正規化後 `array.length > 1` 時 Header 右鍵功能表才提供篩選方式切換，單一項目只開放該模式且不得顯示切換項目，`false`／空陣列關閉兩者。每次切換目前模式先清除另一套欄位條件，右下角 Quick Search 保留。`showSearchRow` 已移除，不得重新加入；`allowFiltering` 僅保留為舊版相容入口，新程式必須使用 `filterMode`。
- Filterable Header 文字必須垂直置中；寬度足夠時保留既有左側 `6px` 與右側 `24px` 間距，sort icon 緊接文字，Filter icon 位於最右側。內容寬度不足時左右外側間距降為 `2px`，Filter icon 仍固定顯示於右側；有排序時 sort icon 移到 Filter icon 下方；靠右標題優先利用左側空間避開圖示，空間不足時才允許文字延伸至圖示下方。未啟用 filter 時不得建立 Filter icon 或保留其空間，Header 文字與 inline sort icon 可以使用完整欄寬。漏斗圖形在 hit area 內的左側內距為 `2px`；Default 與其他淺色主題切換為運算符 icon 後必須使用一般字重的 `blue`，`black` 與 `dark-hive` 深色主題改用白色。可見 Filter icon 必須維持獨立且高於文字的 hit area，點擊只開啟篩選選單，不得觸發排序或欄位拖曳；Header 右邊界的 resize handle 必須高於 Filter icon，確保拖曳調寬與雙擊 AutoFit 可用。
- Header sort 符號下緣必須與文字行框下緣對齊；一般欄位、關閉 filtering 或寬度足夠時維持緊鄰欄位文字。窄 Filterable Header 的 sort icon 必須位於 Filter icon 下方，多欄排序序號與 sort icon 並排顯示。
- `filterMode` 是 Search Row 與 Excel-like 欄位篩選的唯一狀態來源；預設為 `['excel', 'searchRow']`，陣列第一項為目前模式，重複項目移除、未知項目忽略，全部無效等同 `false`。切換為 `false` 時必須隱藏兩套欄位篩選 UI、清除兩套欄位條件，但保留右下角 Quick Search。FabGrid constructor 的 `filterRules` 接受 `{ field, op, value }[]` 或 JSON 字串；只有 `filterMode` 包含 `'searchRow'` 時才處理，有效且對應 Grid column 的規則必須在第一次本機 view／遠端 request 前轉成 Search Row 狀態，將 `'searchRow'` 移到陣列第一項、填入 input 並顯示 operator 符號，不得要求使用者再逐欄呼叫 setter。FabGrid 初始化時若 Search Row 已啟用，必須在本機初次 render 或遠端初次 load 結束後聚焦第一個可見欄位的搜尋 input；後續 Header 重繪必須保存目前搜尋 input 的焦點與游標範圍。只有 Search Row 顯示時才套用資料列與搜尋列的方向鍵焦點切換：Search input 聚焦時，無 modifier 的 `ArrowDown` 必須將 active cell 切到目前 selected row 與 Search input 所屬的同一 column，但不得移動 selected row 或啟動 cell editor；若目前 active cell／selected row 已被捲出可視範圍，必須先捲動使其出現。input 隨即失焦並把焦點轉到 Grid，下一次方向鍵才開始 Grid 導航。active cell 位於第一列時，無 modifier 的 `ArrowUp` 必須將焦點交回同一 column 的 Search input。Search input 聚焦時的 `ArrowUp` 保留 input 焦點與既有向上選取行為。已開啟的 Date／Combo／Color popup 優先處理方向鍵。
- `filterRules` 不得因目標欄位 `visible: false` 而失效；本機初始化與 `setFilterRules()` 必須比對隱藏欄位，遠端仍須傳送該欄規則。欄位顯示狀態只控制畫面，不得略過既有篩選條件。
- 本機與遠端 `filterRules` 必須接受相同的標準 operator 與相容符號：`..%`、`%..%`、`%..`、`!..%`、`!%..%`、`!%..`、`>=`、`>`、`<=`、`<`、`<>`、`=`，分別正規化為 `starts`、`contains`、`ends`、`not-starts`、`not-contains`、`not-ends`、`gte`、`gt`、`lte`、`lt`、`ne`、`eq`。兩種模式也都支援不分大小寫的 `in` 與陣列／逗號分隔字串值；本機使用該欄既有 `eq` 語意比對任一非空白項目，自訂未知 `op` 仍僅供遠端處理。中文輸入法 composition 期間的 Search Row 方向鍵與 keyCode `229` 必須保留給候選字操作，不得切換 Grid 焦點；composition 結束後才依完成文字套用篩選。
- Search Row input 的 `searchDelay` debounce 預設為 `400ms`，本機與 `remote: true` 共用；每次 input 必須取消前一次 timer 並重新計時，設為 `0` 時才可立即套用。
- Search Row 左側的 RowHeader top cell 與 selection top cell 不得綁定 mouse double-click 動作；雙擊不得清除 Search Row、Quick Search 或觸發遠端查詢。
- `remote: true` 的 Search Row 查詢必須使用非阻擋式背景 loading，等待期間保留目前 rows 並允許操作 Grid 與繼續輸入，只在 Grid 中央顯示小型 loading 提示。新 Search Row 查詢觸發時，內建 Fetch 必須中止上一個 request；自訂 `loader` 無法由核心強制中止時也必須放棄舊回應，只允許最新查詢更新資料與觸發完成事件。初次載入、分頁、排序與其他遠端載入仍使用全 Grid loading mask。
- Search Row input 按 `Enter`／`Tab` 必須移到下一個可見欄位的搜尋 input，`Shift+Enter`／`Shift+Tab` 必須移到上一個；目標 input 已有內容時必須全選，空白時維持一般游標。四者都要阻止外層表單預設提交，但不得取消既有 debounce timer、立即套用篩選或送出 `remote: true` 查詢。輸入內容仍只依 `searchDelay` 套用；到達第一個或最後一個可見欄位時維持目前 input。
- Constructor 收到 `filterRules` 時不得覆寫使用者明確指定的 `filterMode`；若 Search Row 不在可用模式內就忽略規則。遠端 POST 必須將規則 JSON 字串放入 Form Data 的 `filterRules` 欄位，沒有對應顯示 column 的伺服器規則也必須保留。
- Grid 建立後的 `setFilterRules(rules)` 必須一次取代舊規則、同步 Search Row input 與 operator，並自動觸發一次篩選更新；`remote: true` 必須將已知標準 operator 轉成相容符號送出、保留無對應符號的自訂 `op` 原字串、將頁碼重設為第 1 頁，並只重新送出一次 request。傳入空陣列必須清除 runtime rules 與 Search Row 值。
- `getFilterRules()` 必須回傳目前實際生效、下一次會送給後端的 rules 陣列，包含 Search Row 最新 input 值與未對應顯示 column 的伺服器規則；沒有有效規則時必須回傳 `[]`。必須回傳深層副本，外部修改不得影響 Grid。
- `remote: true` 的 constructor `filterRules` 不得拒絕使用者傳入的 `op`；自訂大小寫與符號必須保留供後端處理，本機模式仍只接受 FabGrid 支援的 operator。對應到 Grid column 的相容 `op` 即使 `value` 是空字串，也必須初始化 Search Row operator 與 filter icon；空白 Search input 一律不產生該欄位的篩選規則、不送到後端，輸入內容後才送出，清空後停止篩選。
- `remote: true` 的 Search Row UI 使用既有標準 operator，但 `getFilterRules()` 與 GET／POST request 必須一律送出相容符號：`starts` → `..%`、`contains` → `%..%`、`ends` → `%..`、`not-starts` → `!..%`、`not-contains` → `!%..%`、`not-ends` → `!%..`、`gte` → `>=`、`gt` → `>`、`lte` → `<=`、`lt` → `<`、`ne` → `<>`、`eq` → `=`。傳入相容符號時維持相同符號；沒有對應符號的自訂 `op` 仍原樣送出。`options.filterRules` 可保留輸入格式，但不得讓標準名稱出現在實際 request。
- `remote: true` 送出不分大小寫的 `op: "in"` 時，Search Row 必須顯示 `IN`，`value` 必須是逗號分隔字串而不是 JSON 陣列；例如 `value: ["ZU001", "AV001"]` 必須在 `options.filterRules`、`getFilterRules()` 與 GET／POST request 中正規化為 `value: "ZU001,AV001"`，並保留輸入的 `op` 大小寫。Excel-like filter 的內部選取狀態仍保留陣列。
- Excel-like 篩選 popup 開啟時按 `Escape` 必須只關閉 popup，不可套用或清除尚未提交的篩選草稿。
- Excel-like 篩選 popup 必須以 fixed position 掛載到頁面 popup layer，允許超出 Grid 高度，並依瀏覽器 viewport 的上下可用空間決定高度與開啟方向；`excelFilterMaxValues` 只控制唯一候選值數量，不得拿來限制 popup 高度。Fullscreen 時必須掛到 fullscreen element，viewport resize／page scroll 時維持對齊；關閉或 dispose 時必須解除 viewport listener 並清理移出的 DOM。
- `remote: true` 套用 Excel-like 值篩選後重新開啟同一欄位時，Popup 必須保留套用前的完整候選值集合，只以目前 filter values 決定勾選狀態；不得因遠端回傳已篩選資料而移除未勾選候選值。
- 左上角欄位選擇器 popup 必須支援按 `Escape` 與點擊 popup 外部關閉；點擊 popup 內部或觸發按鈕不得誤關閉。
- 一般 Grid popup 由欄位 Header Row 的右鍵操作開啟，不再由左上角列頭 cell 開啟；Search Row 與一般資料列不觸發此 popup。TreeGrid 樹欄資料 cell 例外，使用同一 popup 容器顯示 TreeGrid 全部展開／全部疊合項目。
- `en`、`zh-TW`、`zh-CN` locale 與多組 theme。
- Pivot 類別與列舉只由 `fabui.pivot` namespace 公開，包含 `PivotEngine`、`PivotField`、`PivotPanel`、`PivotGrid`、`PivotChart`、`PivotWorkspace`、`PivotSlicer`、`PivotAggregate`、`PivotShowAs` 與 `PivotShowTotals`；不得在 `fabui` 頂層重複公開。PivotEngine 支援本機 Array、多階 row／column fields、value／filter fields、Sum／Count／Average／WeightedAverage／Min／Max、calculated field、小計／總計、日期 groupBy、ShowAs、viewDefinition 與 detail keys。同步 `refresh()` 必須保持相容；`refreshAsync({ batchSize })` 分批處理並回報 `progress`，`cancelRefresh()` 或新的非同步工作取消舊工作時不得以部分結果取代既有 `pivotView`。Average 只計入有效數值；Date filter 經 JSON 序列化後仍依日期值比對；`setFields()` 必須依穩定 field key 將四個 View 區域重綁到新的 PivotField instance。
- PivotPanel 沿用 FabGrid theme variables，提供 Fields／Filters／Rows／Columns／Values 區域、欄位勾選與滑鼠／觸控拖放、排序、filter field 多值草稿配置、Rows／Columns 欄位右鍵預設／升冪／降冪排序 popup、數值欄位右鍵 aggregate／ShowAs 設定及 JSON 字串 viewDefinition；所有 popup 必須沿用既有左側 icon 欄、分隔線、緊湊列高、hover／active 與 `Escape`／點擊外部關閉規則。Filters chip 只顯示欄位名稱與操作；內容可由該 chip 的多值篩選 dialog、PivotGrid 左上角或共用同一 Engine 的 PivotSlicer 設定。未按「套用」的 filter 草稿不得寫入 PivotField。Values chip 必須優先清楚顯示欄位名稱，不得放置會壓縮名稱的 inline aggregate select。Filters、Rows、Columns、Values 都不顯示上下移動按鈕；拖到目標欄位上方／下方以插入橫線提示落點，拖到中央則高亮目標並建立 `combineFields` 文字組合欄位。組合欄位一律將來源值轉成文字、以一格半形空白連接，使用穩定 key 並完整寫入 `viewDefinition`。Panel、Grid、Chart 與 Slicer 必須共用同一個 PivotEngine，不得在 Demo 複製彙總邏輯。
- PivotGrid 繼承 FabGrid，固定為唯讀並重用雙向 virtualization、CellRange、clipboard、匯出、Control lifecycle、Grid fullscreen、popup 規則與 theme variables；支援多層欄標頭、固定 row fields、列／欄 subtotal 展開收合、dimension 預設／升冪／降冪三態排序、Pivot 右鍵選單及雙擊明細。Row field 右鍵選單必須以單一「全部展開／全部疊合」狀態項目操作所有列與欄群組，不得顯示單一「展開群組／疊合群組」項目；所有 PivotGrid 右鍵 popup 點擊外部必須立即關閉，點擊 popup 內部不得先關閉而阻斷項目操作，並維持 `Escape` 關閉；Header Cell 右鍵選單必須提供進入／離開 PivotGrid 全螢幕，資料 Cell 選單維持原有功能。列欄位 Header 排序必須依「預設 → 升冪 → 降冪 → 預設」循環，預設狀態保留原始出現順序且不顯示排序符號，從 Grid 變更排序或 aggregate 時必須觸發 `viewDefinitionChanged`。重複的父層 row field 值必須疊合為跨越明細與小計列的單一 cell，展開／收合按鈕放在父層值旁，收合後只保留該群組的小計列。Pivot view 更新、排序或疊合後必須依 row key 與 data-column key 保留邏輯選取，原資料不可見時才 clamp。PivotGrid 預設 Excel 匯出必須保留疊合子欄與明細列資料，並在工作表分別維持 hidden column／hidden row；只有 `visibleOnly === true` 才排除目前不可見欄位，疊合列明細仍須保留為 hidden row。PivotPanel Filters 區的欄位必須依序同步顯示在 PivotGrid 左上角、row field 標頭上方，內容選擇只在 PivotGrid 顯示並寫入同一個 `PivotField.filter`；不得以 `columnFields` 取代 filter field 來源。
- PivotGrid 列／欄 `＋／−` 必須單次滑鼠點擊立即生效，不得先被 CellRange pointer 流程重繪而需要第二次點擊。
- PivotChart 預設只顯示 leaf row／column aggregates，避免 subtotal／grand total 重複計算；`showTotals: true` 才納入目前可見的總計。Column／Bar／Line 可顯示多 series，Pie 由 `selectedSeries` 選擇單一 series；Pie 預設使用 Point selection、在扇形內顯示百分比，點擊後必須沿用 `fabui.chart.Chart` 的旋轉與扇形位移動畫。PivotChart 傳入共用同一個 PivotEngine 的 PivotGrid 作為 `selectionSource` 後，必須監聽 Grid `refreshed`，依目前疊合／展開狀態重建圖表：展開群組顯示 leaf aggregates，疊合群組以可見 subtotal 取代隱藏明細，不得重新彙總原始資料；圖形 point 與 Grid 彙總 cell 必須依 Pivot row key 及 data-column binding 雙向同步選取，Pie 由 Grid 反向選取時同步切換 `selectedSeries`。`maxPoints`／`maxSeries` 只限制 SVG 繪製量，不得修改 PivotEngine view。
- PivotWorkspace 位於 `fabui.pivot.PivotWorkspace`，只負責建立／接收單一 PivotEngine、組合既有 PivotPanel／PivotGrid／PivotChart、Pane 顯示狀態、自適應排列、非同步彙總狀態、theme 傳遞與 Splitter lifecycle；不得複製 Pivot 彙總、Grid renderer 或 Chart renderer。`theme`／`setTheme(theme)` 必須將同一個 theme class 傳到 Workspace 內各個 nested `fg-root`，避免子 Grid／Panel／Chart 退回 default。Workspace 必須顯示非同步進度、取消與錯誤狀態，並以 `refreshAsync()`／`cancelRefresh()` 轉交同一 Engine。預設 Auto layout 依 host 寬度在三欄與三列間切換；Horizontal `chartSize` 接受正數 px、百分比字串或 `fr` 字串，預設 `'40%'`，百分比／`fr` 以扣除可見 Panel 與 Splitter 後的 Grid＋Chart 空間計算，Grid 為隱含 `1fr`，拖曳 Chart Splitter 後轉為固定 px。兩條 Splitter 必須支援 pointer drag 與鍵盤方向鍵，document pointer listener 只在拖曳期間綁定並於結束、取消或 dispose 立即解除。PivotGrid 標題列內建定義區／圖表區顯示切換與完整 Grid Pane 全螢幕按鈕，PivotChart 標題列內建多語系圖形類型選單與完整 Chart Pane 全螢幕按鈕；全螢幕必須包含標題列與內容並支援再次按鈕或 `Escape` 離開，瀏覽器不支援 Fullscreen API 時必須使用固定定位 fallback，Demo 不得重複實作這些控制項。隱藏 Panel／Chart 時相鄰 Splitter 一併隱藏，Grid 必須擴展並 refresh，Chart 必須 resize。Workspace 公開 `engine`、`panel`、`grid`、`chart`。
- 未來恢復 Vue 2 與 FabGrid jQuery wrapper 後，才提供 PivotPanel、PivotGrid、PivotChart、PivotWorkspace、PivotSlicer 的薄層 component／plugin；只負責 options、methods 與 lifecycle，不得複製 PivotEngine、Grid 或 Chart 行為。
- Server-side Pivot／OLAP／SSAS 不列入目前產品範圍。
- PivotGrid source-mode Demo 固定為 `demo/dev-pivot.html`；build-mode 正式 Demo 固定為 `demo/pivot.html`。兩個 Demo 的 PivotGrid 標題列都不得顯示「全部疊合／全部展開」按鈕，全部群組操作保留在列欄位右鍵選單。Source-mode 桌面版顯示 PivotPanel／PivotGrid／PivotChart 三區，提供隱藏／開啟定義與隱藏／開啟圖表；圖表類型選擇的 Column／Bar／Line／Pie 顯示文字必須跟隨 `zh-TW`、`zh-CN`、`en` Demo locale pack。隱藏任一 Panel 時 PivotGrid 必須擴展並 refresh，重新顯示 PivotChart 時必須 resize。Build-mode 在使用者明確要求 build 時同步相同功能；日常 source 修改不得主動更新 `dist`。
- PivotWorkspace source-mode Demo 固定為 `demo/dev-pivot-workspace.html`；build-mode 正式 Demo 固定為 `demo/pivot-workspace.html`。兩者皆使用單一 `100dvh` 工作區且頁面本身不得產生捲軸，工具列皆提供主題、語系、排列方式與 Pivot View 範例切換；正式 Demo 主程式與樣式引用 `dist/fabui.min.js` 與 `dist/fabui.min.css`，日常 source 修改不得主動更新 `dist`。
- 兩個 Pivot Demo 都使用單一 `100dvh` RWD 工作區，文件本身不得產生水平或垂直捲軸，資料捲動留在 PivotPanel／PivotGrid／PivotChart 內部；窄畫面改為上下排列。正式 `demo/pivot.html` 上下左右固定保留 10px，主程式與樣式引用 `dist/fabui.min.js` 與 `dist/fabui.min.css`。
- PivotGrid 的原始資料篩選由 PivotField 在 aggregate 前處理；不得啟用一般 FabGrid Search Row／Excel-like filter 來篩選彙總後的 view。

後方 V1 章節是初始範圍與架構背景，不得用來否定上述已交付能力。新增或修改功能時，以目前 source、API 文件與 smoke test 契約為準。

## Chart 開發規則與經驗

- Chart 公開結構固定為 `fabui.chart.Chart`、`fabui.chart.Pie`、`fabui.chart.ChartType`、`fabui.chart.Position`、`fabui.chart.SelectionMode` 與 `fabui.chart.animation`；animation namespace 固定公開 `ChartAnimation`、`AnimationMode` 與 `Easing`。原始碼位於 `src/chart/chart.js` 與 `src/chart/chart.css`，並納入 FabUI 主 bundle；不要把核心 Chart 行為只寫在 Demo，也不得在 `fabui` 頂層公開 `Chart`／`Pie`。
- `new fabui.chart.animation.ChartAnimation(chart, options?)` 只接受 `fabui.chart.Chart`／`Pie` instance，公開唯讀 `chart`、`animationMode`、`axisAnimation`、`duration`、`easing`、`animate()` 與 Wijmo-style `ended.addHandler()`／`removeHandler()`；建立後附加到該 Chart，refresh 時沿用設定，Chart dispose 時必須解除 timer 與參照。
- Chart 範圍只包含 `Column`、`Bar`、`Line`、`Pie`。資料 API 採 Wijmo FlexChart／FlexPie 常見模式：Cartesian 使用 `itemsSource`、`bindingX`、`series[].binding`；Pie 使用 `itemsSource`、`bindingName`、`binding`。
- 保留舊版 `type`、`title`、`categories`、`colors`、`series[].data` 相容層；新增功能不可無故破壞既有 Chart 呼叫方式。
- 一般本機 Grid 與 Chart 需要同步排序、篩選與選取時必須共用 `fabui.collections.CollectionView`；不要在 Demo 維護第二份資料、監聽排序或 `filterChanged` 手動更新 Chart，或使用已移除的 `selectionSource`。Remote Grid 與 TreeGrid 不適用此排序同步契約。
- Array 仍可直接指定給 Grid 或 Chart `itemsSource`。Chart 預設以 `observeData: true` 偵測 Array 綁定欄位變動；CollectionView 則以 `collectionChanged` 與 `currentChanged` 驅動重繪與選取。
- `selectPoint()` 若收到相同 point，不得重複 refresh。Pie 點擊會先選取 Chart 再反向選取 Grid；重複重繪會立即取代正在旋轉的 SVG，造成動畫中斷。
- Pie selection 使用 `selectedItemPosition`、`selectedItemOffset`、`isAnimated`。旋轉必須從目前角度沿最短路徑平滑移動到目標位置；selected slice 依半徑比例向外位移。
- Pie selection 動畫只做整體旋轉與 selected slice 位移。不可加入 fade in／fade out，旋轉期間所有 slices 必須保持可見，避免消失後再出現。
- Pie 初始化未選取時必須明確處理 `selection == null`，不可把 `null` 當成 index 0；否則角度計算會產生 `NaN` SVG path，導致 Pie 初始化不可見。
- Pie `dataLabel` 支援 `{name}`、`{value}`、`{percent}` 模板或 `content(data)` function，位置支援 `Inside`／`Outside`；未設定時不顯示。
- Chart 預設 palette 使用柔和 RGBA 半透明色，alpha 為 `.72`；明確傳入 `palette` 或 `colors` 時原樣使用自訂色彩。
- selected row 對應的 Column、Bar、Pie mark 使用 1px dashed 描邊；Line Chart selected point 使用 1px solid，折線本身維持實線。
- 動畫、selection、dataLabel、palette 與資料監測都必須實作在 Chart 元件；Demo 只負責建立資料與傳入 options。
- `demo/dev-grid-chart.html` 是 source-mode 開發版，引用 `src/fabui.js`；`demo/grid-chart.html` 是 build-mode ES5 語法範例，主程式與樣式引用 `dist/fabui.min.js` 與 `dist/fabui.min.css`。兩版都要保留並維持 2 x 2 Grid／Column-Bar／Line／Pie 範例。
- 日常 source 修改不要主動 build。只有使用者明確要求 build 時才更新 `dist`；build 後需確認四個主檔存在，ES5 Build Demo 必須可由 browser global 建立 Grid 與 Chart。
- Chart 修改至少執行 `node --check src/chart/chart.js` 與 `npm test`；涉及 SVG 顯示、動畫、selection 或 CSS 時，應再用瀏覽器檢查實際 path、computed style 與互動狀態。

建議輸出檔案：

```txt
dist/
  fabui.js
  fabui.min.js
  fabui.css
  fabui.min.css
  theme/
```

`fabui.min.js` 是 browser global build，能在其他專案中直接引用：

```html
<link rel="stylesheet" href="./fabui.css">
<script src="./fabui.min.js"></script>
<script>
  const grid = new fabui.FabGrid('#grid', {
    itemsSource: rows,
    columns
  });
</script>
```

Source code 使用 ES module 維護，並從 `src/fabui.js` 組合 namespace：

```js
import fabui from './src/fabui.js';

const grid = new fabui.FabGrid('#grid', {
  rowHeight: 32,
  headerHeight: 36,
  overscanRows: 8,
  overscanColumns: 3,
  frozenColumns: 0,
  itemsSource: rows,
  columns,
  allowSorting: true,
  allowEditing: true,
  allowResizing: true
});
```

## 效能要求

FabGrid 從一開始就必須以雙向 virtualization 為核心設計。

- 縱向捲動只渲染可視 rows 加上 buffer rows。
- 橫向捲動只渲染可視 columns 加上 buffer columns。
- 不渲染完整的 cell matrix。
- 不為每個 row-column 組合建立邏輯 cell object。
- cell value 應該依據 row item 與 column binding 即時計算。
- header、body，以及未來可能加入的 footer，必須共用同一套橫向 virtual range。
- 若設定 `frozenColumns`，左側 frozen pane 只渲染凍結 columns，可捲動區域仍維持橫向 virtualization。
- `frozenColumns` 不應造成所有 columns 都被渲染。
- 捲動相關工作應該透過 `requestAnimationFrame` 排程。
- 使用事件委派，避免替大量 cell 個別綁定 listener。
- 避免在 scroll path 中造成 layout thrashing。
- 預設 cell 渲染使用 `textContent`。
- rich HTML 或框架 template 必須是 opt-in，而且使用範圍應受限制。

初始 demo 目標：

```txt
2000 rows x 20 columns
```

未來壓力測試目標：

```txt
20000 rows x 50 columns
```

架構應該能夠朝壓力測試目標擴充，而不需要重寫。

## 歷史 V1 Demo 範圍

第一版 demo 只做純前端。

- 不需要後端。
- 不需要 server-side data source。
- 在前端本地產生 mock data。
- 使用 2000 rows x 20 columns。
- 使用 pure JS、CSS、HTML。
- 正式版 Demo 引用 `dist/fabui.min.js` 與 `dist/fabui.min.css`。附加元件、wrapper、語言檔與非預設主題也使用 `dist/` 的壓縮版。Diagram 與 Demo2 使用 `dist/fabLoader.min.js`，Demo2 需要含 fabDom 的版本。開發版仍使用 `src/`。
- 除非有很強的理由，否則避免第三方依賴。

Demo 應該顯示有助於觀察效能的 runtime stats：

- 總 rows 數。
- 目前可視 row range。
- 目前可視 column range。
- 已渲染 cell 數。

## 歷史 V1 核心功能

優先實作以下功能：

1. 資料顯示
   - `itemsSource` 綁定 array。
   - `columns` 明確定義 grid columns。
   - 支援 `binding`、`header`、`width`、`align`、`dataType`。

2. 雙向 virtualization
   - 預設使用固定 `rowHeight`。
   - 可設定 `overscanRows`。
   - 可設定 `overscanColumns`。
   - 可設定 `frozenColumns`，用來指定左側凍結 columns 數量。
   - 維護 column width offsets，用於橫向 virtualization。
   - 橫向 range 計算使用 binary search 或同等效率的查找方式。
   - 橫向 virtualization 只套用在非凍結 columns 的 scrollable pane。

3. Header
   - Sticky header。
   - Header 與 body 橫向捲動同步。
   - Frozen header cells 與 frozen body cells 必須對齊。
   - 顯示排序狀態。
   - 顯示 resize handle。

4. Frozen columns
   - 支援 `frozenColumns` number option。
   - 預設值為 `0`。
   - 凍結 columns 固定在左側，不受橫向捲動影響。
   - 凍結 columns 仍需跟隨縱向 virtualization。
   - 凍結區與可捲動區應共用同一套 row range。
   - `frozenColumns` 不可大於完整 columns 總數，超過時應 clamp；hidden columns 仍計入指定範圍。

5. 排序
   - 點擊 header 可對單一 column 排序。
   - 排序狀態包含 ascending、descending、none。
   - 支援 string、number、date、boolean 的基本比較。
   - 提供類似 `sortingColumn`、`sortedColumn` 的事件。

6. 篩選
   - 第一版先做簡單全域搜尋。
   - 支援 `setFilter(predicate)` 與 `clearFilter()` 這類 API hook。
   - V1 不做 Excel-style filter menu。

7. Column resizing
   - 拖曳 header 邊緣調整欄寬。
   - 遵守全域 `columnMinWidth`。
   - resize 後重建 column offset cache。
   - 若 resize 的 column 位於 frozen pane，需要同步更新 frozen pane width。

8. 選取
   - 單一 cell selection。
   - 點擊 cell 進行選取。
   - 支援方向鍵導覽。
   - 可將選取 cell 捲動到可視區。
   - `Page Up`／`Page Down` 依 Excel 行為移動一個可視頁面，保持同一欄並 clamp 到資料首尾。
   - 同欄跳到資料首尾：Windows／Linux 使用 `Ctrl + ArrowUp/ArrowDown`；macOS 使用 `Fn + Option + ArrowUp/ArrowDown`，DOM key 對應 `Option + PageUp/PageDown`。
   - 同列跳到左右邊界：Windows／Linux 使用 `Ctrl + ArrowLeft/ArrowRight`；macOS 使用 `Fn + Option + ArrowLeft/ArrowRight`，DOM key 對應 `Option + Home/End`；不可使用會觸發瀏覽器上一頁／下一頁的單純 `Option + ArrowLeft/ArrowRight`。
   - macOS 另支援 `Fn + ArrowLeft/ArrowRight`，DOM key 對應無 modifier 的 `Home/End`；輸入框與 cell editor 編輯狀態不得攔截。
   - V1 不做 range selection 或 multi-selection。

9. 編輯
   - Double click、Enter 或 F2 開始編輯。
   - Enter 提交。
   - Escape 取消。
   - 先從文字輸入開始。
   - number 與 boolean 使用簡單 parser。
   - 提供類似 `cellEditStarting`、`cellEditEnded` 的事件。

10. 格式化
   - 支援 column-level formatter function。
   - 支援 grid-level `formatCell` callback。
   - 預設渲染必須保持輕量。

11. 資料更新 API
   - `setItemsSource(rows)`
   - `setColumns(columns)`
   - `setFrozenColumns(count)`
   - `refresh()`
   - `invalidate()`
   - `getCellData(row, col)`
   - `setCellData(row, col, value)`
   - `dispose()`

12. CSV / Excel 匯出
   - 匯出目前 view。
   - 支援只匯出可見 columns。
   - Excel 支援欄寬、左側 frozen pane、autoFilter、footer、number format、grid style 與 hidden columns。
   - Excel 匯出群組時保留 group row 與 aggregate 顯示格式。

13. Pagination
   - `pagination` 預設為 `false`。
   - 本地資料模式支援 `pageNumber`、`pageSize` 與 `pageList`。
   - `showPageList` 預設為 `false`；pageList 隱藏時，其右側分隔線也必須隱藏。
   - DOM 使用 `.fg-pager > .fg-pagination`，`getPager()` 回傳外層 pager。
   - Pagination 設定優先放在 `pager` 物件內；既有頂層 `pageNumber`、`pageSize`、`pageList`、`showPageList`、`showPageInfo`、`showRefresh` 保留相容性。
   - `pager.showPageInfo` 預設為 `true`；設為 `false` 時不顯示右側資料範圍與總筆數訊息。
   - `pager.showRefresh` 預設為 `true`；設為 `false` 時不顯示重新整理按鈕及其左側分隔線。
   - UI 參考 EasyUI DataGrid pager：每頁筆數、首頁、上一頁、頁碼、下一頁、末頁、重新整理與筆數資訊。
   - `remote: true` 支援 `url + method` 內建請求與自訂 Promise loader；method 限定為 GET 或 POST。內建請求的 `credentials` 預設為 `'same-origin'`，另支援 `'include'` 與 `'omit'`；`'include'` 等同 XHR `withCredentials: true`。自訂 loader 必須自行設定 Fetch credentials。
   - 遠端排序使用 EasyUI 的 `sort`、`order` 參數，排序後回到第 1 頁；多欄排序值以逗號分隔。
   - 遠端全域搜尋使用 `q`，欄位篩選使用 JSON `filterRules`；條件改變後回到第 1 頁。
   - 函式型 `setFilter(predicate)` 無法序列化，僅限 `remote: false`。

## 歷史 V1 當時不做的功能

本節保留初始決策背景，其中 remote data、pagination、grouping、clipboard、Tree grid 等項目後來已交付；現況以「現行已交付能力」、README、API 文件與測試為準。

在 core 經過驗證之前，先避免以下功能：

- Tree grid。
- Merged cells。
- Frozen rows。
- Range selection。
- Clipboard copy/paste。
- Excel-style filter menu。
- Column pinning。
- Row details。
- Custom Vue slot cells。
- Variable row height。
- Auto row height。
- Server-side data source。

## 內部架構

目前已建立並由 `src/grid/fabgrid.js` 使用的 Grid 專用模組邊界：

```txt
src/grid/fabgrid-data.js    binding、資料比較、remote、pagination、grouping、aggregate
src/grid/fabgrid-drag.js    row pointer drag、跨 Grid drop、TreeGrid drop 協調
src/grid/fabgrid-editor.js  grid editor mask、caret 與 validation helpers
src/grid/fabgrid-editor-runtime.js  cell editing、editor panel 與 validation lifecycle
src/grid/fabgrid-combogrid-editor.js  native ComboGrid cell editor adapter sharing ComboGridPopup
src/grid/fabgrid-export.js  CSV、XML 與 Excel 共用序列化工具
src/grid/fabgrid-filter-ui.js  Search Row、Excel-like filter、column chooser 與 popup UI
src/grid/fabgrid-selection.js  selection、keyboard、clipboard、column drag／resize
src/grid/fabgrid-tree.js    TreeGrid 可視列、節點狀態與互動
src/grid/fabgrid-view.js    layout、scrollbar、雙向 virtualization 與 rendering
src/grid/fabgrid.css        FabGrid 核心樣式
src/fabui.icon.css          FabUI icon 樣式入口
```

FabGrid 專用程式統一放在 `src/grid/`；只有確認可由其他 FabUI 元件共用的定義才放在 Grid 目錄外。`src/grid/fabgrid.js` 保留 factory、公共 API、事件、DOM lifecycle 與模組安裝協調，且不得改變公開 API；view、filter UI、selection 與 editor runtime 由各自領域模組負責。

建議模組邊界：

```txt
src/
  fabui.js
  grid/
    fabgrid.js
  core/
    FabGrid.js
    Column.js
    EventEmitter.js
  data/
    DataView.js
  layout/
    LayoutEngine.js
    RowVirtualizer.js
    ColumnVirtualizer.js
  render/
    GridRenderer.js
    HeaderRenderer.js
    BodyRenderer.js
    CellRecycler.js
  features/
    Selection.js
    Editing.js
    Sorting.js
    Filtering.js
    Resizing.js
    ExportCsv.js
  grid/
    fabgrid.css
  fabui.icon.css
  fabui.css
  theme/
    fabgrid.<suffix>.css
    images/
    <suffix>/
      images/
```

建議打包相關檔案：

```txt
package.json
build/
  build.js
dist/
  fabui.js
  fabui.min.js
  fabui.css
  fabui.min.css
```

打包需求：

- Source code 使用 ES6 modules 維護。
- `dist/fabui.js` 提供 browser global 可讀版本。
- `dist/fabui.min.js` 提供 browser global 壓縮版本。
- `dist/fabui.css` 整合所有核心控件、icon 與 Default theme，圖片路徑指向 `dist/theme`，不得包含其他 Theme 配色。
- `dist/fabui.min.css` 提供整合 CSS 壓縮版本。
- `dist/theme/fabui.<theme>.css` 與 `dist/theme/fabui.<theme>.min.css` 提供 Default 以外 16 組固定 selector 覆蓋樣式，不輸出重複的 Default Theme 檔，也不保留 `fabgrid.*.css` 舊檔名。
- `dist/fabui.lite.*` 提供包含 FabGrid、內建 TreeGrid、Pivot、Chart、EditBox 的 text／combo／combogrid 與必要依賴的 browser global、CSS 及壓縮版本。
- Browser global namespace 使用 `fabui.FabGrid`。
- Browser global namespace 使用 `fabui`，FabGrid 由 `fabui.FabGrid` 取得。
- 每次 build 必須先清理 `dist`，主檔之外只保留必要的 `theme` CSS 與圖片依賴。
- 不要把 demo-only code 打包進 library。
- Build script 必須可重複執行。

重要設計規則：

```txt
DataView 負責轉換資料。
Virtualizers 負責計算可視範圍。
Renderers 只負責繪製目前 viewport。
Features 負責協調使用者互動。
```

不要把 sorting、filtering 或 grouping 邏輯放進 renderer。

## DOM 策略

主要 body 避免使用原生完整 table。為了 virtualization，優先使用 div-based grid layout。

建議結構：

```txt
.fg-root
  .fg-header
    .fg-header-frozen
    .fg-header-scroll
      .fg-header-canvas
  .fg-body-scroll
    .fg-size-layer
    .fg-frozen-layer
    .fg-cell-layer
```

命名慣例：

```txt
.fg-root
.fg-header
.fg-body
.fg-row
.fg-cell
```

Size layer 負責建立 scrollbar 尺寸：

```txt
width = totalColumnWidth
height = totalRowCount * rowHeight
```

Size layer 的 inline width 只能使用實際欄位總寬，空間有餘時由 CSS `min-width: 100%` 跟隨垂直捲動軸出現後的即時 client width；不得把捲動軸出現前量到的 viewport width 寫入 inline width，避免欄位放得下時誤產生橫向捲動軸。

Cell layer 只渲染可視 cells，並使用 transform 或 absolute positioning 定位。

若設定 `frozenColumns`，DOM 需要拆成兩個水平區域：

```txt
frozen pane: 渲染左側凍結 columns，不受 scrollLeft 影響。
scroll pane: 渲染剩餘 columns，依 scrollLeft 進行橫向 virtualization。
```

兩個 pane 必須共用同一個 vertical row range，避免縱向捲動時產生錯位。

## Vue Wrapper 筆記

Vue wrapper 已以 Vue 2 Options API 實作於 `packages/fabgrid-vue`，不得為了 wrapper 複製或改寫 FabGrid core 行為。

預期使用方式：

```vue
<FabGrid
  :items-source="rows"
  :columns="columns"
  :allow-sorting="true"
  :allow-editing="true"
  @cell-edit-ended="handleEdit"
  @selection-changed="handleSelection"
/>
```

Wrapper 職責：

- mount 時建立 core grid。
- unmount 前 dispose core grid。
- props watcher 只監聽 root reference，呼叫 core setters；大型 `itemsSource` 與 `columns` 不使用 deep watch。
- Vue 2 大型唯讀資料 Demo 使用 `Object.freeze(rows)` 避免 deep observer；資料更新以替換 root array reference 進行。
- 將 core events 轉成 kebab-case Vue events，handler 必須在 destroy 時解除。
- Vue wrapper 支援 `selectRowOnCellClick` prop 與 runtime watcher，未傳入時保留 `gridOptions` 或 core 預設，明確傳入時 prop 優先；`selectedRowChanged` 必須以 `selected-row-changed` 轉發原始參數物件，並在 destroy 時解除 handler。
- `control` 保持 non-reactive，透過 component ref 公開底層 FabGrid instance。
- `columns` prop 優先於 declarative `FabGridColumn`，兩者不可合併。
- browser wrapper bundle 依賴全域 `Vue` 與 `fabui`。
- Vue wrapper build 只輸出壓縮版 `packages/fabgrid-vue/dist/fabgrid-vue2.min.js`，並將 `vue.min.js` 與 browser global `fabgrid-vue2.min.js` 同步到 `dist/wrapper`；不得產生未壓縮 wrapper、保留舊 `fabgrid-vue.min.js`，或併入 `dist/fabui.*` 主 bundle。
- Vue Demo 固定使用 `demo/grid-vue2.html`，依序載入 `dist/wrapper/vue.min.js`、`dist/fabui.min.js` 與 `dist/wrapper/fabgrid-vue2.min.js` browser global，再由 SystemJS runtime loader 動態載入 `demo/js/grid-vue2.vue`。目前不提供獨立 production HTML；不得恢復已移除的 `demo/vue2-grid-app.html`，除非使用者明確要求新的發布流程。
- Vue Demo 的工具列、欄位 editor、theme、locale、群組、篩選、remote、Popup Grid、匯出與 runtime stats 必須和 `demo/dev-grid.html` 保持同等功能；Vue 只負責 wrapper props、events 與 Demo 狀態，cell rendering 仍由 core 處理。
- Vue Demo 的 Options API、locale、資料處理與 helper 全部直接放在 `demo/js/grid-vue2.vue`；不得再拆出 `demo/js/grid-vue2-options.js` 或透過 `window.createVue2GridDemoOptions` 組裝元件。
- `demo/grid-grid-vue2.html` 是專用雙 Grid 拖曳範例，必須沿用 `demo/grid-vue2.html` 的 SystemJS runtime loader 掛載 `demo/js/grid-grid-vue2.vue`，並載入 Vue、FabUI 與 Vue wrapper browser global bundle；上方按鈕透過 wrapper `allowDragging` prop 同步開啟／關閉兩個 Grid 的資料列拖曳，Vue 管理資料與頁面狀態，Grid cell rendering 仍由 core 負責。
- `demo/grid-treegrid-vue2.html` 必須沿用 `demo/grid-vue2.html` 的 SystemJS runtime loader 掛載 `demo/js/grid-treegrid-vue2.vue`，並使用既有 Vue 2 wrapper 建立 Grid／TreeGrid component；上方按鈕透過 wrapper `allowDragging` prop 同步開啟／關閉 Grid 與 TreeGrid 的資料列拖曳，Vue 管理資料與頁面狀態，cell rendering 與 row drag 仍由 core 負責。
- Pure JS、Vue 2 與 jQuery Demo 的上方工具列 HTML 結構統一由 `demo/js/grid-toolbar.js` 產生；各 Demo 保留自己的狀態、事件與框架綁定，不得複製工具列 markup。

V1 不提供 Vue cell slot、editor slot 或逐 cell component mount，避免 Vue 負責渲染 virtualized cells。

## jQuery Wrapper 筆記

- FabUI jQuery 相容 Wrapper 位於 `packages/fabui-jquery`，公開 Layout、Panel、Tabs、Window／Dialog、Form、EditBox、ValidateBox、FileBox、Button、Menu、MenuButton、Tooltip、Tree、SwitchButton 等 EasyUI 風格 plugin，並在 FabGrid Wrapper 已載入時提供 `datagrid` 相容入口。
- `npm run build:fabui-jquery` 只輸出 `packages/fabui-jquery/dist/fabui-jquery.{js,min.js}` 與 `dist/wrapper/fabui-jquery.min.js`，不得改寫 `dist/fabui.*`；`build:all` 透過此獨立命令納入 FabUI jQuery wrapper。
- `$.parser.parse(context)` 只解析 `easyui-*` class 與安全的 `data-options` 資料，不執行其中的 JavaScript；事件 callback 使用程式式 options。
- jQuery wrapper 位於 `packages/fabgrid-jquery`，公開 `$.fn.fabgrid`，每個 host element 對應一個 `fabui.FabGrid` instance。
- 初始化、setter、無回傳值方法與 `destroy` 保持 jQuery chaining；`instance`、option getter 與有回傳值的 core method 回傳實際結果。
- 重複傳入 options 更新既有 instance，不建立第二個 Grid；具有正式 core setter 的 option 必須優先呼叫 setter。
- core events 轉為小寫 jQuery events，固定使用 `.fabgrid` namespace；包含 `selectedRowChanged`、`rowDropFailed`、`gotFocus`、`lostFocus` 與 `treeContextMenuAction`。動態更新 callback 保留核心 Event object；取消狀態必須回傳 core event args。
- `destroy` 必須解除 wrapper 的 core event handlers、呼叫 `dispose()` 並清除 instance data，不得移除使用者自己的 jQuery events。
- jQuery wrapper build 完整輸出到 `packages/fabgrid-jquery/dist`，browser minified 版本另同步到 `dist/wrapper/fabgrid-jquery.min.js`；不得併入 `dist/fabui.*` 主 bundle。
- `demo/dev-jquery-grid.html` 是 source-mode 開發 Demo；`demo/grid-jquery.html` 是 build-mode browser global Demo，只引用 `dist` core 與 wrapper bundle。日常修改不得為了 jQuery wrapper 主動 build。
- jQuery Demo 必須先載入 `demo/js/grid-jquery.js` adapter，再載入共用 `demo/js/grid.js`；初始化、公開方法與事件必須明確經過 `$.fn.fabgrid` 與 jQuery events，不得只在建立後改用 core instance 操作。
- `demo/js/grid-jquery.js` 只負責 jQuery adapter，不得複製 `demo/js/grid.js` 的資料、Popup、locale、toolbar 或篩選流程；runtime property 可透過 wrapper option／instance getter 讀取，但所有會改變 Grid 狀態的公開操作必須使用 `$host.fabgrid(...)`。
- jQuery Demo 建立 Grid 後必須保留 `data-demo-adapter="jquery"` 標記，供人工檢查與自動驗證確認實際走 wrapper。

## 驗收標準

V1 符合以下條件時可視為成功：

- 2000 x 20 demo 載入快速。
- 縱向捲動體感順暢。
- 橫向捲動體感順暢。
- 已渲染 cell 數受 viewport 大小限制，而不是隨 dataset size 增加。
- Sorting 與 filtering 後仍保留 virtualization。
- Editing 能正確把值寫回 source data。
- Column resizing 能正確更新 layout。
- `frozenColumns` 能固定左側指定數量 columns，且不破壞雙向 virtualization。
- `dist` 產生四個 FabUI 主檔與必要的 `theme` CSS／圖片依賴；FabUI Lite 四個檔案由 `npm run build:lite` 獨立產生。
- 能用 `<script src="./fabui.min.js">` 建立 `fabui.FabGrid` 與其他 FabUI 控件。
- Demo 頁面使用打包後的 dist 檔案運作。
- `dispose()` 會移除 listeners，且不留下明顯的殘留行為。
- 每次使用者明確要求 build 時，依「開發工作流程」定義的 `build`／`build fabui`、`build lite`、`build diagram`、`build gantt`、`build scheduler`、`build htmleditor`、`build fabloader`、`build loader`、`build theme`、`build locale`、`build clear`、`build all`、逗號分隔多範圍或上述命令的 `min` 形式執行對應操作與檢查；逗號左右不得有空白，`min` 必須套用到清單中的每個範圍。Fabloader 與 Loader 都不納入逗號分隔多範圍或 `build all`；`build all` 必須包含 Vue 2、FabGrid jQuery 與 FabUI jQuery wrapper。

<!-- CODEGRAPH_START -->
## CodeGraph

In repositories indexed by CodeGraph (a `.codegraph/` directory exists at the repo root), reach for it BEFORE grep/find or reading files when you need to understand or locate code:

- **MCP tool** (when available): `codegraph_explore` answers most code questions in one call — the relevant symbols' verbatim source plus the call paths between them, including dynamic-dispatch hops grep can't follow. Name a file or symbol in the query to read its current line-numbered source. If it's listed but deferred, load it by name via tool search.
- **Shell** (always works): `codegraph explore "<symbol names or question>"` prints the same output.

If there is no `.codegraph/` directory, skip CodeGraph entirely — indexing is the user's decision.
<!-- CODEGRAPH_END -->
