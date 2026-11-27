# FabGrid TODO

## fabDom

- [ ] API 方向確認穩定後合併到 `fabui`，公開名稱固定為 `fabui.loader` 與 `fabui.dom`；整合時再決定 standalone 相容期。

## Star sizing

狀態：使用者已確認方案，FabGrid Star sizing 已實作並完成 FabUI build；待使用者驗證。FormCtrl7／ERP／插件不在本次修改範圍。

官方規格：[Wijmo FlexGrid Column.width](https://developer.mescius.com/wijmo/api/classes/Wijmo_Grid.Column.html#width)。

### 完整需求

1. 保留目前數字欄寬的行為。
2. 支援 `width: '*'`、`'1*'`、`'2*'`、`'3*'` 等正數權重寫法；`'*'` 等同 `'1*'`。
3. 先扣除固定欄寬與 Grid 內部占用空間，再將剩餘可用寬度依權重分配。例如 `100`、`'*'`、`'3*'`：第一欄固定 `100px`，其餘兩欄分別取得剩餘寬度的 `1/4`、`3/4`。
4. 只有一個 `'*'` 欄位時，該欄填滿剩餘寬度。
5. 容器或視窗大小改變時，自動重新計算。
6. 保留原始 `width` 的星號設定，實際像素寬度另外計算，避免容器／視窗 resize 後失去權重；手動拖曳與 AutoFit 的處理見下方已確認方案。
7. 沿用現有欄寬限制與捲動行為，處理隱藏欄、左右凍結欄、捲軸、空資料及剩餘空間不足的情況。
8. 不修改 ERP 底層或插件，不加入與欄寬無關的功能。

### 已檢查的現有流程

- `src/grid/fabgrid.js` 的 `createColumn()` 保留設定的 `width`；`src/grid/fabgrid-view.js` 將有效星號權重分配為 `_width` 像素，並公開唯讀 `renderWidth`。
- 容器 resize 經由 `ResizeObserver → invalidate() → render()` 更新；沒有 `ResizeObserver` 時使用 window resize listener。
- `src/grid/fabgrid-view.js` 的 `updateLayout()` 以 `_width` 計算欄位 offsets、總寬及左右凍結區寬度；render 與捲軸流程使用實際像素寬度。
- `src/grid/fabgrid-selection.js` 的手動拖曳與 `autoSizeColumn()` 都會同時把 `width`、`_width` 寫成數字；layout 取消時會回復原值。
- 原始碼、測試與文件一致：FabGrid 不提供 Column `minWidth`；全域 `columnMinWidth` 預設為 `20px`，作為未指定欄寬的預設值，以及拖曳／AutoFit 的下限。明確設定的初始數字欄寬可以小於此值。

### 實作位置

- `src/grid/fabgrid.js`：建立欄位時保留原始 `width`，提供唯讀 `renderWidth` 屬性，並於容器／視窗 resize 標記星號 layout 需要重算。
- `src/grid/fabgrid-view.js`：在建立欄位 offsets 前分配星號寬度，再更新凍結區、可視欄位及捲動範圍；沿用 resize 流程，處理捲軸出現／消失後的可用寬度，避免重複扣除 gutter、反覆重排或產生多餘的水平捲軸。
- `src/grid/fabgrid-selection.js`：依已確認的契約處理星號欄位的拖曳與 AutoFit，保留 `allowResizing`、取消事件及回復原設定的行為。
- `test/grid-star-sizing.test.js`、`test/grid-star-sizing.html`：分配、resize、限制、取消與回歸測試，以及 source／dist 瀏覽器驗證頁。
- `README.md`、`docs/fabgrid-api.md`、`AGENTS.md`：同步已確認的公開契約；`worklogs/YYYY-MM-DD.md` 只記錄實際完成的功能。
- `demo/dev-grid.html`、`demo/grid.html`：source 修改後同步更新 query version；若加入共用示範，兩頁功能必須一致。

### 已確認並實作的相容性行為

- [x] 手動拖曳／AutoFit：成功後只將目標星號欄轉為固定像素，其餘星號欄重新分配剩餘空間；容器／視窗縮放保留星號，取消操作保留原設定。
- [x] 星號欄最小寬度：沿用全域 `columnMinWidth`（向上取整為像素）；部分星號欄達下限後，其餘欄位依剩餘權重分配。空間不足時保留下限並水平捲動，不壓縮固定欄，不新增 Column `minWidth`／`maxWidth`。
- [x] 權重格式：接受有限正小數，例如 `'0.5*'`；`'0*'`、負權重與無效字串不視為有效星號規格，沿用現有無效欄寬的 fallback。
- [x] 實際寬度 API：新增唯讀 `column.renderWidth`，回傳實際像素，隱藏欄回傳 `0`；`column.width` 保留設定值。外部若直接拿 `width` 做像素計算，使用星號後應改讀實際寬度；本任務不修改外部 ERP 或插件。
- [x] 相容範圍：只新增 Star sizing，既有數字、未設定值及其他非星號值的處理保持原樣；不順帶更改 `null`／負數語意。
- [x] 分配範圍：隱藏欄不占空間、不參與權重；可見的左右凍結欄與一般欄位參與同一次分配，扣除列號、勾選欄、垂直捲軸占位與固定欄寬，不重複扣除凍結區或捲軸。

### ERP data-options 相容性待辦

- [ ] 導入星號欄寬前，確認 Megatower `/Users/jimmywon/Dropbox/oa-dev/megatower/oa/_js/my.FormCtrl7.fabui.js` 的設定是否經過 `data-options` 重組流程。檢查時第 761 行對 `width` 不加引號，即使輸入 `width:'*'`，解析後重組仍會變成無效的 `width:*`，後續解析可能失敗。
- 該檔案未發現讀取 Grid `column.width` 做像素計算，也沒有讀取 `renderWidth`／`_width`；第 1098、1561、10007 行都是 `column.width = json.width` 的設定。這些直接設定本身沒有讀取像素欄寬的衝突。
- 此問題僅記錄；不得因實作 FabGrid Star sizing 而連帶修改 FormCtrl7、ERP 底層或插件，須另外取得明確授權。

### 驗證與交付

- [x] 單元測試：既有數字欄寬、星號等價、單一星號填滿、不同權重、全域最小寬度、隱藏欄與凍結範圍、捲軸占位、無效規格、拖曳／AutoFit 及取消回復；全套 877 項通過。
- [x] 實際瀏覽器：source／dist 各 18 個案例通過，涵蓋混合固定／星號、不同與小數權重、容器縮放、權重保留、空資料、隱藏欄、捲軸、空間不足、AutoFit、Header pointer 拖曳、容器隱藏後顯示與凍結 Header／Body／Footer 對齊。
- [x] 實際拖動容器縮放確認重新分配；純垂直捲動保留星號設定並重用 Header／Footer DOM。
- [x] `npm run benchmark:grid` 通過；20,000×50 共 100 萬資料格，可視渲染上限仍為 784 格。
- [x] 已依本次授權執行 `npm run build`；只更新 FabUI core 與 theme 輸出，未改寫獨立附加元件及 wrapper 輸出，沒有產生 ESM。
- [ ] 使用者驗證：[編譯版 Star sizing 測試頁](http://127.0.0.1:4173/test/grid-star-sizing.html?dist=1)、[source 測試頁](http://127.0.0.1:4173/test/grid-star-sizing.html)、[Grid 正式 Demo](http://127.0.0.1:4173/demo/grid.html)。
