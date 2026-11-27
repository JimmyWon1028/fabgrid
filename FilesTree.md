# FabGrid 專案結構

> 結構快照：2026-08-16。以下以原始碼與維護用途為主；`node_modules/`、`res/`、`dist/`、圖片及重複的 Demo／測試檔案只列到有助理解的層級。

## 專案概覽

FabGrid 是 FabUI 中以效能為優先的純 JavaScript Data Grid。核心採水平與垂直虛擬化，並與 FabUI 的表單、導覽、視窗、Chart、Pivot、Diagram、Gantt、Scheduler、HtmlEditor 等元件共用控制項、主題與語系架構。

- 公開原始碼入口：`src/fabui.js`、`src/fabui.css`
- Grid 核心：`src/grid/`
- 獨立擴充元件：`src/diagram/`、`src/gantt/`、`src/scheduler/`、`src/htmleditor/`
- 建置系統：`build/`，以 esbuild 產生 browser-global 發佈檔
- 開發／正式範例：`demo/dev-*.html`、`demo/*.html`
- API 文件：`docs/`
- 自動測試：`test/`，使用 Node.js 內建 test runner
- 發佈輸出：`dist/`
- Vue 2／jQuery wrapper：`packages/`

## 目錄樹

```text
fabgrid/
├── .github/
│   └── workflows/
│       └── pages.yml                  # GitHub Pages 發佈流程
├── .vscode/
│   └── settings.json                  # 專案編輯器設定
├── .codegraph/                        # 本機程式碼索引資料
├── assets/
│   └── fabgrid-logo.png               # README 使用的專案 Logo
├── build/                             # 建置與 smoke 驗證腳本
│   ├── build.cjs                      # FabUI core 建置
│   ├── build-lite.cjs                 # FabUI Lite 建置
│   ├── build-diagram.cjs              # Diagram 獨立 bundle
│   ├── build-gantt.cjs                # Gantt 獨立 bundle
│   ├── build-scheduler.cjs            # Scheduler 獨立 bundle
│   ├── build-htmleditor.cjs           # HtmlEditor 獨立 bundle
│   ├── build-loader.cjs               # fabLoader／fabDom 合併或獨立建置
│   ├── build-theme.cjs                # 17 組 Theme 建置
│   ├── theme-builder.cjs              # Theme 共用建置邏輯
│   ├── build-locale.cjs               # 語系檔建置
│   ├── build-vue.cjs                  # Vue 2 wrapper 建置
│   ├── build-jquery.cjs               # FabGrid jQuery wrapper 建置
│   ├── build-fabui-jquery.cjs         # FabUI jQuery wrapper 建置
│   ├── build-clear.cjs                # 清除 dist
│   ├── smoke.cjs                      # Core smoke 驗證
│   ├── smoke-grid-performance.cjs     # Grid 效能 smoke 驗證
│   ├── smoke-loader.cjs               # Loader smoke 驗證
│   ├── smoke-gantt.cjs                # Gantt smoke 驗證
│   └── smoke-scheduler.cjs            # Scheduler smoke 驗證
├── demo/                              # 主要元件 Demo
│   ├── dev.html                       # Source-mode Demo 索引
│   ├── index.html                     # Dist-mode Demo 索引
│   ├── dev-grid.html                  # Grid 開發版主 Demo（載入 src）
│   ├── grid.html                      # Grid 正式版主 Demo（載入 dist）
│   ├── dev-grid-remote.html           # 遠端資料 Grid Demo
│   ├── dev-grid-remote-server.mjs     # 遠端 Demo 本機伺服器
│   ├── dev-grid-treegrid.html         # TreeGrid 開發版 Demo
│   ├── treegrid.html                  # TreeGrid 正式版 Demo
│   ├── dev-pivot*.html                # Pivot 開發版 Demo 群組
│   ├── pivot*.html                    # Pivot 正式版 Demo 群組
│   ├── dev-{component}.html           # 各元件 source-mode Demo
│   ├── {component}.html               # 各元件 dist-mode Demo
│   ├── css/
│   │   └── gantt-demo.css             # Gantt Demo 專用樣式
│   ├── data/                          # Demo JSON／HTML 範例資料
│   ├── images/                        # Demo 圖片與 icon 資產
│   ├── js/
│   │   ├── demo-controls.js           # Demo 控制項共用補強
│   │   ├── dev-controls.js            # 開發版注入 src FabUI
│   │   ├── dist-controls.js           # 正式版注入 dist FabUI
│   │   ├── grid.js                    # Grid 主 Demo 行為
│   │   ├── grid-data.js               # Grid 範例資料
│   │   ├── grid-toolbar.js            # Grid 工具列
│   │   ├── grid-locales.js            # Grid Demo 語系
│   │   ├── treegrid*.js               # TreeGrid Demo 邏輯與資料
│   │   ├── pivot-locales.js           # Pivot Demo 語系
│   │   ├── theme-loader.js            # 外部 Theme 切換與重載
│   │   └── *-demo.js                  # 各 FabUI 元件 Demo 行為
│   └── style/                         # Demo 頁面排版樣式
├── demo2/                             # fabLoader／模組載入整合 Demo
│   ├── index.html
│   ├── runtime.config.js
│   ├── systemjs.config.js
│   ├── assets/                        # Loader Demo helper 與資產
│   ├── components/                    # Vue／React 範例元件
│   ├── fragments/                     # 動態載入的 HTML 片段
│   ├── styles/                        # Demo 樣式
│   └── vendor/                        # Demo 使用的前端 runtime 與授權
├── dist/                              # 編譯後發佈檔
│   ├── fabui.{js,min.js,css,min.css}  # FabUI core
│   ├── fabui.lite.*                   # Lite bundle
│   ├── fabui.diagram.*                # Diagram bundle
│   ├── fabui.gantt.*                  # Gantt bundle
│   ├── fabui.scheduler.*              # Scheduler bundle
│   ├── fabui.htmleditor.*             # HtmlEditor bundle
│   ├── fabLoader.{js,min.js}          # Loader 發佈檔
│   ├── locales/                       # en／zh-TW／zh-CN 語系輸出
│   ├── theme/                         # 17 組 Theme CSS 與圖片資產
│   └── wrapper/                       # Wrapper 發佈輸出
├── docs/                              # Markdown API 文件
│   ├── README.md                      # 文件索引
│   ├── fabgrid-api.md                 # FabGrid API
│   ├── control-api.md                 # Control 基礎 API
│   ├── collection-view-api.md         # CollectionView API
│   ├── fabloader-api.md               # fabLoader API
│   ├── theme-api.md                   # Theme API
│   ├── vue-api.md                     # Vue wrapper API
│   ├── jquery-api.md                  # FabGrid jQuery API
│   ├── fabui-jquery-api.md            # FabUI jQuery API
│   └── *-api.md                       # 各元件 API 文件
├── packages/                          # Framework／jQuery wrapper 套件
│   ├── fabgrid-vue/
│   │   ├── src/fabgrid-vue.js
│   │   ├── dist/fabgrid-vue2.min.js
│   │   ├── index.d.ts
│   │   └── package.json
│   ├── fabgrid-jquery/
│   │   ├── src/fabgrid-jquery.js
│   │   ├── dist/fabgrid-jquery{,.min}.js
│   │   ├── index.d.ts
│   │   └── package.json
│   └── fabui-jquery/
│       ├── src/fabui-jquery.js
│       ├── dist/fabui-jquery{,.min}.js
│       ├── index.d.ts
│       └── package.json
├── res/                               # 本機參考資源，不參與 build／Demo
│   ├── TreeGrid/                      # TreeGrid 參考實作
│   ├── jquery-easyui/                 # EasyUI 參考檔
│   ├── themes/                        # Theme 參考素材
│   ├── icons/                         # 參考 icon
│   └── images/                        # 參考圖片
├── scripts/
│   └── benchmark-grid.mjs             # 20,000 × 50 Grid benchmark
├── src/                               # 主要原始碼
│   ├── fabui.js                       # FabUI browser-global JavaScript 入口
│   ├── fabui.css                      # FabUI core CSS 入口
│   ├── fabui.icon.css                 # FabUI 內建 icon 定義
│   ├── fabui.gantt.js                 # Gantt 獨立入口
│   ├── fabui.scheduler.{js,css}        # Scheduler 獨立入口
│   ├── fabui.htmleditor.{js,css}       # HtmlEditor 獨立入口
│   ├── core/
│   │   ├── control.js                 # Control 基類與生命週期
│   │   ├── config.js                  # 全域設定
│   │   ├── locale.js                  # 語系管理
│   │   ├── clipboard.js               # Clipboard API
│   │   └── native-controls.css        # 原生控制項樣式隔離
│   ├── collections/
│   │   └── collection-view.js         # CollectionView 資料檢視
│   ├── grid/
│   │   ├── fabgrid.js                 # FabGrid 建構、設定與主流程
│   │   ├── fabgrid-types.js           # Row／Column／Range 等型別
│   │   ├── fabgrid-data.js            # 資料、排序、篩選與聚合
│   │   ├── fabgrid-view.js            # Layout、虛擬化與 DOM render
│   │   ├── fabgrid-selection.js       # 選取、鍵盤、捲動與 clipboard
│   │   ├── fabgrid-editor.js          # 編輯公開流程
│   │   ├── fabgrid-editor-runtime.js  # Editor runtime 整合
│   │   ├── fabgrid-filter-ui.js       # Filter popup／Search Row UI
│   │   ├── fabgrid-drag.js            # Column／Row drag-and-drop
│   │   ├── fabgrid-tree.js            # TreeGrid 與 grouping
│   │   ├── fabgrid-export.js          # JSON／CSV／XLSX 匯出
│   │   └── fabgrid.css                # Grid 樣式
│   ├── editbox/                       # Text／Number／Date／Time／Combo／Color editor
│   │   ├── editbox.js
│   │   ├── editbox-definitions.js
│   │   ├── editor-icons.js
│   │   ├── *-editbox.js
│   │   ├── *-popup.js
│   │   └── *.css
│   ├── editor/
│   │   └── editor-definitions.js      # Grid／EditBox 共用 editor 定義
│   ├── pivot/
│   │   ├── pivot-engine.js            # Pivot 運算核心
│   │   ├── pivot-grid.{js,css}
│   │   ├── pivot-chart.{js,css}
│   │   ├── pivot-panel.{js,css}
│   │   ├── pivot-slicer.{js,css}
│   │   ├── pivot-workspace.{js,css}
│   │   └── pivot-utils.js
│   ├── diagram/                       # Diagram 獨立元件
│   ├── gantt/                         # Gantt 獨立元件
│   ├── scheduler/                     # Scheduler 獨立元件
│   ├── htmleditor/                    # HtmlEditor 獨立元件
│   ├── fabloader/
│   │   └── fabLoader.js               # 無相依資源載入器
│   ├── fabdom/
│   │   └── fabDom.js                  # 輕量 DOM helper
│   ├── locales/
│   │   ├── fabui-locale.en.js
│   │   ├── fabui-locale.zh-TW.js
│   │   └── fabui-locale.zh-CN.js
│   ├── theme/
│   │   ├── fabgrid.{theme}.css         # 各 Theme 的 Grid 樣式來源
│   │   ├── default/
│   │   ├── black/
│   │   ├── bootstrap/
│   │   ├── cupertino/
│   │   ├── dark-hive/
│   │   ├── material{,-blue,-teal}/
│   │   ├── metro{,-blue,-gray,-green,-orange,-red}/
│   │   ├── mono/
│   │   ├── pepper-grinder/
│   │   └── sunny/
│   ├── accordion/                     # 下列一般元件均含 JS／CSS
│   ├── button/
│   ├── calendar/
│   ├── chart/
│   ├── checkbox/
│   ├── checkgroup/
│   ├── filebox/
│   ├── form/
│   ├── layout/
│   ├── menu/
│   ├── menubutton/
│   ├── messager/
│   ├── panel/
│   ├── propertygrid/
│   ├── radiobutton/
│   ├── radiogroup/
│   ├── splitbutton/
│   ├── switchbutton/
│   ├── tabs/
│   ├── tooltip/
│   ├── tree/
│   └── window/
├── test/                              # Node test 與瀏覽器 smoke fixture
│   ├── grid-api.test.js               # Grid 公開 API 主測試
│   ├── grid-performance-smoke.html    # Grid 瀏覽器效能 smoke
│   ├── lite-build.test.js             # Lite build 契約
│   ├── build-scope.test.js            # 各 build scope 契約
│   ├── public-types.test.js            # 公開型別／namespace 契約
│   ├── collection-view.test.js        # CollectionView 測試
│   ├── treegrid-utils.test.js         # TreeGrid 測試
│   ├── row-drag.test.js               # Row drag-and-drop 測試
│   ├── pivot-*.test.js                # Pivot 測試群組
│   ├── *-wrapper.test.js              # Vue／jQuery wrapper 測試
│   ├── {component}.test.js            # 各元件單元測試
│   ├── *-source.html                  # Source-mode 瀏覽器測試頁
│   ├── *-smoke.html                   # 元件 smoke 頁
│   └── fixtures/                      # 測試固定資料
├── tools/                             # 預留工具目錄（目前無檔案）
├── worklogs/                          # 按日期保存的完成進度
├── node_modules/                      # npm 相依套件（不納入 Git）
├── .gitignore
├── AGENTS.md                          # 專案協作、API 與 build 契約
├── README.md                          # 英文專案說明
├── README.zh-TW.md                    # 繁體中文專案說明
├── TODO.md                            # 待辦事項
├── package.json                       # npm scripts 與相依版本
└── package-lock.json                  # npm 鎖定檔
```

## 核心資料流

```text
使用者設定／itemsSource
        │
        ▼
src/fabui.js ──► src/grid/fabgrid.js
                       │
          ┌────────────┼─────────────┐
          ▼            ▼             ▼
   fabgrid-data   fabgrid-view   fabgrid-selection
   資料與查詢      虛擬化渲染       選取與鍵盤
          │            │             │
          └────────────┼─────────────┘
                       ▼
                 瀏覽器 Grid DOM
```

建置腳本從 `src/` 組合各自的 browser-global JavaScript／CSS，輸出到 `dist/`；`demo/dev-*.html` 直接驗證原始碼，對應的正式 Demo 則載入 `dist/`。`packages/` 的 wrapper 保持獨立建置，不併入 FabUI core。
