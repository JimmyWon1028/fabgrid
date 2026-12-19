<p align="center">
  <img src="./assets/fabgrid-logo.png" alt="FabGrid logo" width="520">
</p>

English | [繁體中文](./README.zh-TW.md)

# FabGrid

FabGrid is FabUI's high-performance data grid, built with pure JavaScript and no frontend framework dependencies. Its core uses horizontal and vertical virtualization to render only the visible range, making it suitable for large datasets.

FabUI also provides form, navigation, window, HtmlEditor, Chart, Pivot, Diagram, Gantt, and Scheduler components. **Fab** stands for **Fabulous**, reflecting the project's focus on performance, practicality, and a great developer experience.

## Quick Links

| Type | Links |
| --- | --- |
| Online demos | [FabGrid](https://jimmywon1028.github.io/fabgrid/demo/grid.html) · [TreeGrid](https://jimmywon1028.github.io/fabgrid/demo/treegrid.html) · [Diagram](https://jimmywon1028.github.io/fabgrid/demo/diagram.html) · [Gantt](https://jimmywon1028.github.io/fabgrid/demo/gantt.html) · [All demos](https://jimmywon1028.github.io/fabgrid/demo/index.html) |
| Local demos | [Development index](./demo/dev.html) · [Production index](./demo/index.html) |
| API | [Documentation index](./docs/) · [FabGrid](./docs/fabgrid-api.md) · [HtmlEditor](./docs/htmleditor-api.md) · [Control](./docs/control-api.md) · [Theme](./docs/theme-api.md) · [Diagram](./docs/diagram-api.md) |
| Project | [Work logs](./worklogs/) · [TODO](./TODO.md) |

## Quick Start

### Create a FabGrid

Load the FabUI core CSS and browser-global JavaScript, then create the Grid:

```html
<link rel="stylesheet" href="./dist/fabui.css">

<div id="grid" style="height:260px;"></div>

<script src="./dist/fabui.js"></script>
<script>
  var rows = [
    { id: 1, name: 'Alice', amount: 1280 },
    { id: 2, name: 'Bob', amount: 2560 }
  ];

  var grid = new fabui.FabGrid('#grid', {
    itemsSource: rows,
    columns: [
      { binding: 'id', header: 'ID', width: 80, align: 'center', dataType: 'number', allowResizing: false },
      { binding: 'name', header: 'Name', width: 160 },
      { binding: 'amount', header: 'Amount', width: 120, align: 'right', dataType: 'number', allowSorting: false }
    ],
    frozenColumns: 1,
    allowSorting: true,
    allowMultiSorting: false,
    allowEditing: true,
    allowResizing: true
  });

  var sameGrid = fabui.Control.getControl('#grid');
</script>
```

FabGrid always follows the height of its host element and does not enforce a minimum height. Give the host an explicit usable height directly, through Flexbox, or through Layout.

### Styles inside components

FabUI reserves `fui-*` and FabGrid reserves `fg-*` for their own DOM. Content in panels, tabs, templates and formatters keeps its own box model. Set an explicit box model in your content if it previously relied on the container forcing `border-box`. The normal CSS inheritance of text properties still applies.

Keep using `iconCls: 'icon-search'` or your own icon class. For a standalone built-in icon, use `<span class="fui-icon icon-search"></span>` on a sized element. A bare `icon-*` or `pagination-*` on unrelated markup no longer opts into FabUI styles. HtmlEditor styles its own inserted blocks, images and tables with `fui-html-editor-*` classes. Provide your own styles for imported HTML.

### Load a Theme

The Default theme does not require an additional stylesheet. For any other theme, load its stylesheet after all FabUI and extension stylesheets:

```html
<link rel="stylesheet" href="./dist/fabui.css">
<link rel="stylesheet" href="./dist/fabui.gantt.css">
<link rel="stylesheet" href="./dist/theme/fabui.metro-blue.css">
```

See [Themes and Localization](#themes-and-localization) for the complete loading rules.

### Load a Standalone Extension

Diagram, Gantt, Scheduler, and HtmlEditor are not included in FabUI core. Load files in this order: core CSS, extension CSS, core JavaScript, and extension JavaScript.

```html
<link rel="stylesheet" href="./dist/fabui.css">
<link rel="stylesheet" href="./dist/fabui.scheduler.css">

<div id="scheduler"></div>

<script src="./dist/fabui.min.js"></script>
<script src="./dist/fabui.scheduler.min.js"></script>
<script>
  var scheduler = new fabui.Scheduler('#scheduler', {
    currentView: 'workWeek',
    dataSource: []
  });
</script>
```

## Core FabGrid Capabilities

| Category | Capabilities |
| --- | --- |
| Performance | Two-dimensional virtualization renders only the visible range. Vertical scrolling reuses overlapping body-cell DOM together with the existing layout, Header, Footer, and Pager, while animation-frame scheduling coalesces consecutive scroll renders within the same frame by default. Quick Search caches repeated results and progressively narrows consecutive queries. Local multi-column sorting prepares each row's sort values in advance. |
| Data sources | `itemsSource` accepts an Array or `fabui.collections.CollectionView` in both local and `remote: true` modes. Remote rows replace the Array source or update the same CollectionView instance, keeping shared Charts synchronized. Built-in `url` requests can use `credentials: 'include'`; a newer load or `dispose()` aborts an unfinished older Fetch request. |
| Grid layout | Supports nested `columns` with merged multi-row Headers, multiple keyed Footer rows, left and right frozen column ranges that include hidden columns in their configured counts, row headers, column resizing, column visibility, cached Footer aggregates that recalculate after data view changes, alternating row backgrounds, and fullscreen mode. Right frozen columns immediately follow the preceding columns when the content fits, and stay at the right edge when it overflows; Headers, body cells, Footers, and editors remain aligned. |
| Row height | `autoRowHeights` defaults to `false`, preserving fixed `rowHeight` and single-line cells. Enabling it measures entering viewport rows and caches their heights, using `rowHeight` as the minimum. Multiline content and wrapping follow column widths; `wordWrap: false` preserves explicit line breaks without wrapping. Frozen panes, row headers, checkboxes, scrollbars, editors, page navigation, and Pivot merged row headers use measured offsets. Runtime assignment to `grid.autoRowHeights` clears the cache and refreshes. |
| Column width | `width` accepts fixed pixels or positive decimal star weights (`'*'`, `'1*'`, `'3*'`, `'0.5*'`). Visible star columns share space left after fixed columns, row headers, selection checkboxes, and scrollbar occupancy, including across frozen panes. Container resizing preserves configured weights; read-only `renderWidth` returns resolved pixels (`0` when hidden). Stars use the global `columnMinWidth` minimum and overflow horizontally when necessary; dragging or AutoFit converts the target to fixed pixels. Unspecified widths still default to `columnMinWidth` (`20px`); explicit numeric widths may be smaller, and Column has no `minWidth` property. Column-level `allowResizing: false` blocks dragging and AutoFit while container sizing remains active. |
| Sorting and filtering | Supports single-column sorting, Shift multi-column sorting, `clearSort()`, safe `getSortState()` and `getFilterState()` snapshots, `allowMultiSorting: false`, Column-level `allowSorting: false`, cancellable `sortingColumn`, numeric handling for string values with thousands separators, horizontal scroll preservation while sorting with minimal adjustment for a partially hidden clicked Header, Quick Search, Search Row with built-in per-column clear buttons that immediately reapply filtering while preserving other conditions, Excel-like value filters, and runtime Filter Rules including the same standard and compatibility operators in local and remote modes. |
| Grouping and TreeGrid | Supports one to three grouping levels, subtotals with default thousands separators for numeric aggregates, collapsing, a Header context-menu action that switches between expanding and collapsing all configured row groups, `childItemsPath` TreeGrid data, ancestor-only or full-child-branch Quick Search visibility, and renderer-managed level color bands using `$RRGGBB` values. In multi-select mode, `selectedItems` includes checked details inside collapsed groups within the current filter and page, excluding synthetic group headers and footers. |
| Row drag and drop | Supports reordering within a Grid, moving rows across Grids, TreeGrid hierarchy changes using `before`, `inside`, and `after`, and Promise-based `rowDropHandler` decisions for async move or copy workflows. |
| Selection and clipboard | Supports Cell, CellRange, the read-only `selectedRow` active row, single-selection `unselectRow()`, `select()` with full `grid.columns` indexes, `selectedRowChanged`, multiple row selection, mouse dragging, whole-row range selection through row headers, Shift extension, keyboard navigation, and TSV copy. `selectRowOnCellClick` defaults to `true`; with `multiSelectRows: true`, setting it to `false` makes body-cell clicks (including frozen-pane taps and click-triggered editing) move the active cell without changing checked rows. It supports constructor options and runtime assignment (`grid.selectRowOnCellClick = false`); checkboxes, row headers, keyboard selection, and programmatic row-selection APIs retain their behavior. Multi-select row checkboxes only update checked rows and do not move the active cell; the select-all checkbox also avoids raising a single-row `selectedRowChanged`. With `autoSearch: true`, printable keys search the active column by a 500ms accumulated prefix, wrap through rows, and optionally honor `caseSensitiveSearch`. Clicking a RowHeader selects the whole row while preserving the RowHeader's original appearance; `Ctrl/Cmd + C` copies every visible column in that row. Every public event `e.col` uses the full `grid.columns` index including hidden columns; `e.viewCol` exposes the visible index when needed. CellRange borders use `activeCellBorder`. `stopNavigation` can pause user selection and scrolling while keeping programmatic APIs available. |
| Editing and validation | Includes `text`, `number`, `time`, `date`, `combo`, `combogrid`, and `color` editors with masks and synchronous or asynchronous validation. The `text`, `combo`, and `color` editors support `charcase: 'upper'` or `'lower'`, converting ASCII English letters while preserving all other characters; `date`, `time`, and `number` are excluded. Grid and EditBox share this definition. Grid Combo editors default to editable text; `editor: { type: 'combo', editable: false, data: [...] }` disables text typing, paste, cut, composition input, and deletion while retaining dropdown selection and its keyboard controls. Switching to another editor restores its normal text input. This option applies to the cell editor; Search Row retains its existing behavior. Combo popups share keyboard rules across Grid editors, Search Row, and Combo EditBox: Alt+Down or F4 opens the list; Up/Down skips disabled items and normally stops at the ends; Home/End goes to the first/last enabled item while open; Enter accepts the highlighted item; Escape closes without accepting it; Tab/Shift+Tab closes and follows the host control's existing focus/commit flow. Grid combo cells also accept Alt+Down/F4 before editing starts. Combo EditBox `selectOnNavigation` now defaults to `false`; explicitly setting it to `true` retains immediate selection while navigating. IME composition keys are left to the input method. The read-only `editRange` reports the currently edited cell or `null`. While a cell is editing, Enter/Shift+Enter moves right/left through editable cells and wraps to the next row's first or previous row's last editable cell, regardless of `editOnSelect`. With `editOnSelect: true`, Tab/Shift+Tab may also continue across rows and vertical arrows continue across rows. With `editOnSelect: false`, typing an accepted character on the active editable cell starts editing and replaces the original value; Tab/Shift+Tab commit and end editing, while unclaimed arrow keys keep their native editor caret behavior. Column `multiLine: true` gives text editors a `<textarea>` that can hold multiline values; cells remain single-line unless `autoRowHeights` is enabled. Column `isReadOnly: true` prevents editing even while the Grid is editable. Column `isRequired` defaults to `false`; when enabled, empty values create a required entry in `invalidItems` and keep the editor active. Column `stayOnInvalid: true` keeps that column's other synchronous and asynchronous validation in the editor until it passes or is canceled with Escape; stale Promise results are ignored after input changes or cancellation. With `stayOnInvalid: false`, asynchronous validation keeps its post-commit behavior. Deleting rows or replacing the data source removes their stale synchronous and asynchronous errors, while row and column layout changes update every retained error index. The editor always stays on the only active cell; moving the pointer outside the edit cell keeps editing unchanged, clicking another cell commits the current value before changing selection, while programmatically selecting another cell still cancels the current edit. A keyboard focus transition out of the Grid also commits the editor, and every EditBox commits when focus leaves the control. Grid and EditBox share the compact 8×8 color palette with 63 colors and a clear-color swatch; selecting either immediately closes the popup. Color cells show the swatch while keeping the value text at the normal cell text color. During continuous editing, moving beyond the visible range scrolls one row at a time and keeps the active editor at the top or bottom boundary. |
| Display customization | Provides Column `cssClass`, formatters, `formatItem`, `cellTemplate`, `FabGrid.CellMaker.makeLink()` link templates, Header styles, Row/GroupRow types, and event APIs. Narrow Headers reduce their outer padding to `2px` and let labels extend beneath the Filter icons; right-aligned labels sit as far right as the Filter icon space allows, first use available space on the left to avoid the icons and only overlap when that space runs out; Filter icons remain visible and keep the same position when enabled, while Headers without filtering reuse that space. Sort icons stay beside the label when possible and move below the Filter icon when the available width is insufficient without changing a fitting label's left padding. Row hover updates existing rendered cells directly instead of rebuilding the visible rows. Body cells keep their normal spacing when content fits and remove only the right padding when content is clipped. |
| Import and export | Supports JSON, CSV, and XLSX. Excel exports support custom sheet names and multi-sheet workbooks from multiple Grids while preserving data-cell background and text colors from the normal formatting pipeline, frozen panes, filters, groups, Footers, and hidden columns. Exported Footer cells use a gray background with black text. Numeric Columns and numeric Footer values keep their numeric cell type and thousands-separator format; when `precision` is omitted, integer cells do not display a trailing decimal point while actual decimal values retain a decimal format. |
| Popups | Context menus, filters, column choosers, and editor popups close with `Escape` or an outside click. Page-level filter and context-menu popups automatically rise above the Grid's containing window stacking level. With `filterMode: false`, Clear Filter is hidden. Configured `rowGroups` add an expand-all/collapse-all state item before Excel export. Row Header and fullscreen entries are independently controlled by `showRowHeaderMenu` and `showFullscreenMenu`, both hidden by default. |
| Lifecycle | `fabui.Control.getControl()` retrieves an instance through the same host registry in source and build modes. `hasFocus` reports whether the Grid currently has focus. `beginUpdate()`/`endUpdate()` and `deferUpdate()` coalesce View updates, with read-only `isUpdating` reporting batch state. `dispose()` removes managed DOM listeners. |
| Events | Constructor callbacks, `grid.on()`, and Wijmo-compatible `addHandler()` all use `(grid, eventArgs)`. Every event args object includes `grid`, `type`, and `cancel`, with `eventArgs.grid === grid`. Each event dispatch keeps its own args object, so a retained before-event reference is not rewritten by the matching after-event. Every before/action-start event is cancellable, including `updatingLayout` and `excelExporting`. |
| Clipboard | `fabui.Clipboard.copy(str)` copies text to the system clipboard. |

Automatic row heights are integrated into the Grid and Pivot source and minified with the bundle; the Megatower file's appended runtime patch is no longer needed. `scrollIntoView()` uses measured row heights and offsets for its initial positioning, preserving minimal scrolling, and corrects visibility again if newly measured rows change the target position.

On 2026-11-27, the integrated Lite bundle and the original Megatower patch version each passed the same 27 functional checks, with identical results across 25 snapshots of row heights, offsets, scrolling, and measurement caches. This establishes parity for those test cases, not every possible scenario. The original Megatower artifact was larger because it appended an unminified patch. A subsequent check that day found the local Megatower copy and the project Lite bundle had identical sizes and SHA-256 hashes. The source-mode checks are available in [`test/grid-auto-row-heights.html`](./test/grid-auto-row-heights.html).

Local Column uniqueness checks use `args.isDuplicate()`: each non-empty value may appear once, while blank values may repeat. Pass `{ ignoreCase: true }` for case-insensitive comparison.

Every numeric Column argument in a public method uses the full `grid.columns` index, including hidden columns. Decimal integer strings such as `"1"` are accepted as the same index because Column identifiers start with a letter. Visible indexes are exposed only through event `viewCol` and related `view*` fields. Wijmo-compatible calls such as `startEditing(false)` edit the current active cell, and the existing `startEditing(row, col, options)` form uses the same full Column index.

For a `dataType: 'number'` Column, finite numeric strings are normalized internally for display, sorting, Search Row and Excel-like filtering, aggregates, and XLSX export. The Grid does not mutate `itemsSource`, and unformatted `getCellData()` still returns the original value. Invalid text remains visible but is excluded from numeric operations; a committed number edit writes a Number.

`reload()` refreshes the current remote page without resetting the viewport. A removed active row falls through to the next row at the same index, or the previous row when the last row is removed. Empty results have no selected row. New `load()` requests, paging, sorting and filtering retain their existing scroll reset behavior.

### Sorting and Filtering

`filterMode` accepts `false` or an array of modes. The first array item is the default mode. The mode switcher is hidden when only one mode is available.

```js
var grid = new fabui.FabGrid('#grid', {
  filterMode: ['excel', 'searchRow']
});
```

| Topic | Behavior |
| --- | --- |
| Runtime Filter Rules | `setFilterRules(rules)` applies rules immediately; `getFilterRules()` returns a deep copy of the current rules. |
| Local data | Rules are applied immediately without calling `reload()`. Accepts all standard operators and compatibility symbols listed below, including `in`. Rules still apply to columns with `visible: false`. |
| Remote data | With `remote: true`, the Grid returns to page 1 and automatically sends a new request. |
| Search Row debounce | `searchDelay` defaults to `400ms`; use `0` to apply changes immediately. |
| Remote Search Row | Keeps the current rows and Grid interactive while loading; a newer query aborts the built-in Fetch and ignores any older custom loader response. |
| Search Row keyboard | `Enter`/`Tab` moves to the next column and `Shift+Enter`/`Shift+Tab` moves to the previous column. Arrow keys move between the Search Row and Grid, except during IME composition when candidate navigation remains owned by the input method. On pages with multiple or nested Grids, only the Grid that most recently received pointer or focus interaction is affected. Once a Grid consumes a navigation key, propagation stops so the action is handled only once. |
| Excel-like filter | Blank candidates appear first; other values retain their original order. The popup may extend beyond the Grid's height to use more of the browser viewport. Local candidate values follow filters from other columns while ignoring the target column's own filter. When the candidate search has text, Apply keeps only matching checked values. In remote mode, reopening a column preserves the complete candidate list and current checked state. |
| Header context menu | The popup may extend beyond the Grid's bounds, is kept inside the browser viewport, and automatically rises above the Grid's containing window stacking level. |

`excelFilterMaxValues` limits the number of unique candidate values collected by an Excel-like filter; it does not control popup height. The popup opens below or above the Header according to the available browser viewport, and the list scrolls internally when candidates exceed that space.

Local and remote `filterRules` accept both operator names and compatibility symbols below. Remote requests convert the names to symbols; custom `op` values remain remote-only:

| Operator | Sent value | Operator | Sent value |
| --- | --- | --- | --- |
| `starts` | `..%` | `not-starts` | `!..%` |
| `contains` | `%..%` | `not-contains` | `!%..%` |
| `ends` | `%..` | `not-ends` | `!%..` |
| `gte`/`gt` | `>=`/`>` | `lte`/`lt` | `<=`/`<` |
| `ne`/`eq` | `<>`/`=` | Custom `op` | Sent unchanged |

`op: 'in'` works in both modes, is case-insensitive, and converts array values to a comma-separated string. Local matching applies the column's `eq` comparison to each nonblank entry (OR). A blank Search Row does not create or send filter rules.

See the [FabGrid API](./docs/fabgrid-api.md) for complete initialization, remote GET/POST formats, and operator contracts.

### Column Visibility

`setColumnVisible()` accepts a Column index or a Column object from that Grid. It does not accept a binding string.

```js
grid.setColumnVisible(1, false);

var column = grid.getColumn('amount');
grid.setColumnVisible(column, true);
```

Do not directly modify `grid.columns[index].visible`, because that will not automatically update the layout, selection state, or rendered view.

### Editors and EditBox

FabGrid cell editors, the Search Row, and `fabui.EditBox` share editor definitions, popups, and formatting logic.

| Feature | Description |
| --- | --- |
| Custom icons | Use `icons: [{ iconCls, title, ariaLabel, text, width, align, keepFocus, onClick }]`. `keepFocus` defaults to `true`; set it to `false` when `onClick` must synchronously hand focus to an external popup without prematurely committing or refocusing the Grid editor. `iconCls` may be an external CSS class that defines `background` or `background-image`; it does not require `:root` or `!important`. Built-in `.icon-*` images, including theme definitions, follow ordinary class priority and can be overridden by the same class in CSS loaded after FabUI and its theme. |
| EditBox and FileBox widths | Percentage widths use the available parent width and include buttons and icons. These controls no longer widen automatic table columns to accommodate their buttons. |
| Dynamic EditBox formatting | `setMask(mask, autoUnmask?)` updates text, date and time masks in place. Pass `null` for the default. Incompatible changes throw `RangeError` without changing the value. `setCharCase(mode)` (use `upper`, `lower` or an empty string) updates ASCII letters in text, combo and color editors and preserves selected keys. |
| EditBox icons | Regular icons are centered in 26px by default. An icon’s `width` overrides `iconWidth`. ComboBox, ComboGrid, DateBox and DateTimeBox triggers default to 26px. Spinners and ColorBox triggers remain 28px wide. The built-in `clearButton` overlays the text before the right-side icons. Its target is centered and matches the arrow width in ComboBox, and is 18px wide elsewhere. Use `setClearButtonVisible(false)` to hide it temporarily or `clearButton: { keepFocus: false }` to preserve focus on mouse clicks. It keeps their indices and the input width stable. It spans the full input height on one line. In multiline text boxes, the clear button and right-side icons keep their 22px height and align with the icon centers of a standard single-line input. When text overflows vertically, the scrollbar stays on the right and the overlaid icons move inward by the scrollbar and inset widths. Text wrapping stays the same on focus and blur. ComboBox uses `clear()` to clear the selection and the source field. |
| ComboBox popup | The default width matches the field. Set `fitContent: true` or `panelWidth: 'auto'` to expand for long items. Percentage widths are relative to the field. |
| Number Spinner | `spinner: true`/`'right'` displays it on the right; `spinner: 'left'` displays it on the left. The default is `false`. |
| Spinner values | `increment` defaults to `1` and follows `min`, `max`, `precision`, and change/cell-edit contracts. |
| Column masks | Define `mask`, `autoUnmask`, and mask-literal behavior on the Column so they also apply when `editor` is omitted. Legacy editor-level values are normalized to the Column during initialization. |
| EditBox focus | All editors default to `focusable: true`. With `focusable: false`, mouse actions preserve the current focus, Tab and Shift+Tab skip the control, and `focus()` leaves focus unchanged. Popup selection, events and form values still work. See the [EditBox example](docs/editbox-api.md#使用滑鼠選值時保留原欄位焦點). |
| ComboBox navigation | With `editable: false`, clicking the text toggles the list unless read-only or disabled. An unmatched key starts without a highlight. For non-editable single selection with `selectOnNavigation: true`, arrow keys cycle through enabled rows while open. Only the active row is highlighted during navigation. Escape preserves that row for the next opening, even if the display text is silently written back. Enter and clicks retain their usual behavior. |
| DateBox Enter | For `editor: "date"` or `"datebox"`, `selectOnEnter` defaults to `true`. Set it to `false` to close the open calendar without selecting a date. Enter still bubbles to the form and prevents implicit submission. |
| EditBox date values | `editor: "date"` displays the configured mask. Form fields and change events use local `yyyyMMdd` with explicit `autoUnmask: true`, otherwise `yyyy-MM-dd`. Month-only masks always store `yyyyMM`. |
| Grid date and time values | Without an explicit mask, `autoUnmask: true` writes and copies valid dates as `yyyyMMdd` and hour/minute values as `HHmm`. Date masks use local calendar fields for JavaScript `Date` objects. |
| Date spinner | In the full bundle, use `new fabui.EditBox(input, { editor: "date", mask: "9999/99", spinner: true })` to display `yyyy/MM` and read `yyyyMM`. Click a segment and use the up or down arrow. Use `"left"` or `"right"` for placement. The default is `false`. |
| Time editor | Use `dataType: 'string'` with `editor: 'time'`. It defaults to `99:99` and `autoUnmask: false`; `99:99:99` is also supported. |
| Date editor | `editor: 'date'` supports both `dataType: 'string'` and `dataType: 'date'`. Date data automatically selects the Date editor, while string data requires the explicit editor. |
| Time range | Uses a 24-hour clock. Only the complete values `24:00` and `24:00:00` are accepted as the upper limit. |

The full bundle supports `new fabui.EditBox(input, { editor: 'datetime', showSeconds: true })`. The calendar and time spinner share one panel. Confirm with OK or Enter. The default format is `yyyy/MM/dd HH:mm:ss`. Use `format: 'yyyy-MM-dd HH:mm:ss'` for hyphenated values. EditBox, Grid cell editors and Search Row inputs extend their fill under the right-side icons. Picker buttons use the theme fill at 0.6 opacity, rising to 1 on hover. Clear and custom icons have transparent backgrounds. Empty, read-only and disabled fields hide the clear icon. A custom icon can opt into read-only use with `allowWhenReadonly: true`. Disabling the field blocks every icon.

Layout accepts `includeSplitSize: true` globally or per edge to count the splitter within the configured size. In this mode, inline dimensions initialize the region and the Panel body then follows the available space until disposal restores the original styles. The default remains `false`. Menu reads all inline text in order, including translated spans and shortcut suffixes, and excludes nested menu blocks.

See the [EditBox API](./docs/editbox-api.md) for complete examples.

ComboBox and ComboGrid use the same public `fabui.EditBox` class in core and Lite:

```js
const picker = new fabui.EditBox('#item', {
  type: 'combogrid',
  data: rows,
  columns: [
    { binding: 'item', header: 'Item', width: 100 },
    { binding: 'orderNo', header: 'Order', width: 180 }
  ],
  valueField: 'item',
  textField: 'item',
  panelWidth: 420,
  panelHeight: 250
});
picker.getValue();
picker.getText();
picker.setValue('002');
picker.clear();
picker.destroy();
```

`combogrid` embeds FabGrid in the shared ComboPopup, keeps a single selected value,
and defaults to selection-only input (`editable: false`) with a clear icon to the
left of the rightmost dropdown trigger. Arrow keys preview; Enter confirms;
Escape and outside clicks close without applying the preview. Delete/Backspace
or `clear()` leaves the value and display blank. Data and columns are supplied by
the caller; the component contains no business field names. `combo` retains its
existing API, including the `combobox` type alias. Lite publishes only the
`text`, `combo`, and `combogrid` EditBox types, without unrelated form controls.


FabGrid `combo` cell editors show a flat gray clear icon only while editing a nonempty value. Clearing remains pending until the normal cell commit and can be cancelled.

FabGrid also accepts a formal `combogrid` cell editor in core and Lite:

```js
const column = {
  binding: 'detailitem', header: 'Detail item', width: 100, isRequired: false,
  editor: {
    type: 'combogrid', valueField: 'item', textField: 'item', data: rows,
    columns: [
      { binding: 'item', header: 'Item', width: 60 },
      { binding: 'ordno', header: 'Order', width: 160 },
      { binding: 'prdno', header: 'IPN', width: 250 },
      { binding: 'dcno', header: 'DateCode', width: 100 }
    ]
  }
};
```

Cells show text until editing begins. The native Grid input fills the cell and
uses the shared ComboGrid popup with a clear button and a rightmost dropdown
arrow. Its frame, header and cell borders directly follow native FabGrid styles
and external themes, without solid separator overrides or a second frame. The clear button is hidden while the editor text is empty and reappears
after selecting a value, without moving the dropdown arrow. The default is single selection with `editable: false` and
`limitToList: true`; `valueField` is committed to the source while `textField`
follows the existing combo display rules. Popup Enter accepts a draft and closes;
the next Enter follows Grid commit/navigation. Popup Escape closes without
accepting a preview; the next Escape cancels the edit. Tab, focus leave,
validation and cell switching follow the existing Grid lifecycle. Grid input
padding reserves overlay icon space only for actual `.fg-editor` elements, so
standalone ComboGrid inputs do not reserve the addon space twice at 100px.
See the [Grid API](./docs/fabgrid-api.md) and [source Demo](./demo/dev-combogrid.html).

## Pivot Analysis Components

All Pivot components share one `PivotEngine`, avoiding duplicated aggregation work and analysis state.

| Component | Purpose |
| --- | --- |
| `PivotEngine` | Builds a Pivot view from Rows, Columns, Values, and Filters. Supports common aggregates, date grouping, calculated fields, ShowAs, and asynchronous aggregation. |
| `PivotPanel` | Configures fields, sorting, filtering, aggregates, and ShowAs through checkboxes, drag and drop, and context menus. Dropping on the top or bottom of a field inserts around it; dropping in the center creates a serializable combined text field. |
| `PivotGrid` | Reuses FabGrid virtualization, selection, clipboard, export, and fullscreen features, while supporting multi-level headers and subtotals. |
| `PivotChart` | Displays the Pivot view as Column, Bar, Line, or Pie and synchronizes expansion and selection with PivotGrid. |
| `PivotSlicer` | Provides search, multi-selection, apply, and clear operations over shared Pivot filter state. |
| `PivotWorkspace` | Combines PivotPanel, PivotGrid, and PivotChart with a responsive layout, Splitter, progress display, and pane fullscreen mode. |

## FabUI Components

FabUI core directly provides these pure JavaScript components:

| Component | Primary use |
| --- | --- |
| [`Button`](./docs/button-api.md) | LinkButton, icons, sizes, states, toggle, and groups. Set `customStyle: true` to keep the host's appearance and hover styles. The default is `false`. Small horizontal buttons use a 4px icon gap in regular and plain modes. The 16px dropdown area adds 14px to the natural width. |
| [`Calendar`](docs/calendar-api.md) | Year/month navigation, week numbers, validation and Chinese lunar dates. `showLunar` uses built-in data for years 1–9999, verified against the Hong Kong Observatory for 1901–2100 and projected elsewhere. Optional `holidays` accepts plain-text `{ dt, rem }` rows. `showPreviousWeek` enables EasyUI month alignment. A valid `moveTo(date)` returns to the day view after validation. |
| `CheckBox`/`RadioButton` | Preserve native input form, label, keyboard, and reset behavior. |
| `CheckGroup`/`RadioGroup` | Compose existing single-item components with data, layout, state, and native form support. |
| `SwitchButton` | Wraps a native checkbox with ON/OFF, read-only, reversed, and sizing options. |
| `FileBox` | Combines EditBox with a native file input while preserving FileList and browser security restrictions. |
| `Form` | Manages native fields and FabUI controls with submit, load, validation, dirty, clear, and reset behavior. |
| `EditBox` | Provides text, number, time, date, date and time, list, color, and multi-column ComboGrid input. |
| `HtmlEditor` | Summernote-style WYSIWYG HTML editor with source mode, fullscreen, tables, media, and custom toolbars. |
| [Parser](./docs/parser-api.md) | Full bundle only. Initialize scoped declarative controls, opt into EasyUI markup, preview templates and dispose owned controls. |
| Window and tab management | Modal focus return and Tab cycling, Messager auto height and independent Escape handling, and Tabs movement, pinning and visibility. |
| `Tabs` | Dynamic tabs, four directions, overflow, remote content, and optional drag sorting. The default `tabHeight` is 32px with a 30px line height and a 35px horizontal header. Cross-group drops use the release position even when the last pointer movement enters the target. Use `dragGroup` for cross-group drops, `onBeforeDrop` to delegate the move, and `onDblClick` or `setTabTooltip` for individual tabs. |
| `Tree` | Hierarchical data, checkboxes, drag and drop, editing, search, keyboard navigation, and independent concurrent lazy branch loads. Replaced or disposed loads resolve to `false`. |
| `PropertyGrid` | Two-column property table with groups, sorting, shared EditBox editors, and change tracking. |
| [Drag, drop and resize](./docs/interactions-api.md) | Reusable Draggable, Droppable and Resizable roles. Draggable starts after both `distance` (default 0 CSS pixels) and `delay` are met. PropertyGrid supports proportional columns, live editor values and row updates. Messager prompts can select their initial text. |
| `Panel`/`Accordion` | Content containers, state animations, and single or multiple expansion. Panel and Layout accept `bodyPadding` with per-region overrides. |
| `Window`/`Layout` | Floating windows, modals, drag-resize behavior, and five-region dock layouts with collapsible and fully hideable regions. Window sizes accept pixels or percentages of the viewport or inline parent. Set `height: 'auto'` to follow content up to the available height or `customBody: true` to preserve custom body styles. Fixed full-screen content in the Layout center can cover the edge regions. Maximized windows follow the viewport or inline parent until restored. The body fits inside the frame. Regular windows right-align a standard row of buttons with a 5px gap. A single row of 30px buttons occupies a 42px footer. In Material Blue, an expanded regular window with a standard action row has a 47px header. Thin windows have a 32px header and a 44px footer for a single row of 30px buttons. With a visible header, a collapsed thin window fits the header and frame (34px by default). Layout reads and updates expanded edge sizes with `getRegionSize` and `setRegionSize`. |
| `Tooltip` | Four directions, HTML content, pointer tracking, delays, and viewport positioning. A tooltip temporarily sits behind an overlapping ComboBox list opened from its target. |
| `Menu`/`MenuButton`/`SplitButton` | Tall popup menus and nested submenus scroll independently within the viewport. Auto-sized popups use the widest visible label plus 68px, with a 150px minimum. Set `minWidth: 120` for the previous minimum. Fixed-width and inline menus retain the 120px minimum. SplitButton supports `arrowClickAction: 'main'` with hover menus. |
| `Messager` | Alert, Confirm, Prompt, Toast, and Progress. Alerts and standard confirmations size each unspecified dimension to fit the content and viewport. [Prompt fields](./docs/messager-api.md#使用-editbox-欄位) preserve multiline input and support validation and custom actions. Question prompts center a single unlabeled EditBox. [Custom confirm buttons](./docs/messager-api.md#自訂確認按鈕) control when to close the window. |
| `fabui.collections.CollectionView` | Shared sorted and filtered data plus current-item state for Grid and Chart. |
| `fabui.chart.Chart`/`fabui.chart.Pie` | SVG Column, Bar, Line, and Pie charts that work independently or synchronize with Grid/Pivot, with `fabui.chart.animation.ChartAnimation` support. |

Gantt, Scheduler, Diagram, and HtmlEditor are standalone extensions and are not bundled into FabUI core. Scheduler month/year navigation clamps month-end and leap-day dates to the target month.

To synchronize a Grid and Chart, assign the same CollectionView to both. Standard local FabGrid sorting, filtering, and current-item selection then synchronize to the Chart automatically, without separate Grid event handlers:

```js
const collections = new fabui.collections.CollectionView(rowsData);

const grid = new fabui.FabGrid('#grid', {
  itemsSource: collections
});

const chart = new fabui.chart.Chart('#chart', {
  itemsSource: collections,
  bindingX: 'month',
  series: [{ name: 'Revenue', binding: 'revenue' }]
});
```

## fabui.Diagram

`fabui.Diagram` is a pure JavaScript SVG diagram designer. It provides general-purpose, flowchart, DFD, and organization-chart tools, together with complete drawing, editing, export, and state-persistence workflows.

| Category | Capabilities |
| --- | --- |
| Paper | Defaults to A4 landscape. Supports A3, A4, A5, Letter, Legal, portrait/landscape orientation, grid lines, and snap spacing. |
| Toolbox | Includes 47 SVG shapes. Categories can be collapsed and sorted, and the toolbox can be shown or hidden from the toolbar. |
| Panels | The toolbox and property panel can float or dock on either side. `sameSideDockMode` accepts `tabs` or `stacked`. |
| Shapes | Supports nodes, marquee selection, multi-selection, grouped movement, eight-direction resizing, and batch visual properties. A multi-selection can be scaled proportionally as a group. |
| Connectors | Supports six-point and arbitrary-point connections, straight and orthogonal lines, quadratic and cubic Bézier curves, four arrow types, and control points. |
| Text | Node and connector text can be edited in place. Supports font size, bold, italic, underline, strikethrough, and connector labels. |
| Links | Nodes can open URLs on a single or double click. `javascript:` URLs must only be used with trusted content. |
| History | Add, modify, move, resize, delete, and clear operations support undo/redo. |
| Files | Supports JSON loading/download and SVG/PNG export. |
| Toolbars | The top toolbar provides file, output, history, line-style, panel, and read-only operations. The lower-right toolbar provides zoom, fit, grid, presentation, and fullscreen controls. |
| View | Supports pointer-centered zoom, panning, marquee selection, slideshow presentation, printing, and fullscreen mode. |
| Read-only | Keeps download, zoom, grid, fullscreen, export, print, and slideshow operations while disabling editing tools. |
| Keyboard | Supports Delete/Backspace, arrow keys, and undo. Native keystrokes are not intercepted while an input control has focus. |
| State persistence | `toolboxStateKey` saves panels, toolbars, paper, nodes, and connectors to `localStorage`. |

The Diagram demo includes a production manufacturing workflow example with no external dependencies. See the [Diagram API](./docs/diagram-api.md) for complete behavior and APIs.

## Themes and Localization

| Item | Description |
| --- | --- |
| Theme count | Public components expose the same metadata for 17 themes. |
| Default | Built into FabUI core and Lite CSS; theme builds also publish optional standalone `fabui.default.{css,min.css}` files. |
| Other themes | The 16 external Theme stylesheets must load last and directly override Default selectors. |
| Mono | `mono` uses monochrome SVG assets from `dist/theme/mono/`. |
| Style isolation | Native controls inside FabUI core use fixed component classes and an isolated base, preventing generic `button`, `input`, `label`, `select`, `textarea`, and `a` selectors from changing component appearance. |
| Localization | Core defaults to embedded English. Optional `en`, `zh-TW`, and `zh-CN` language files are loaded from `dist/locales/` when needed; the English file explicitly switches back to the embedded English messages. |

All demos use `default` initially. Selecting another theme replaces the Theme stylesheet and reloads the page.

Load a language pack after FabUI core. Loading it registers all component
messages, sets the global display language, and updates existing controls:

```html
<script src="./dist/fabui.min.js"></script>
<script src="./dist/locales/fabui-locale.zh-TW.min.js"></script>
```

Loading `fabui-locale.en.min.js` switches back to English by overwriting the
current defaults. If the requested language pack has not been loaded, FabUI
stays in English. Use `fabui.getLocale()` and `fabui.getLocales()` to inspect
the active and loaded locales.

Locale files also overwrite the English defaults of loaded components, like
jQuery EasyUI locale files. With fabLoader, loading the target language file
is enough to switch the display language:

```js
fabLoader.script('./dist/locales/fabui-locale.zh-TW.min.js');
```

No separate switch call is required when the locale file is loaded. fabLoader
remains independent and applies its normal script cache without recognizing
FabUI locale filenames.

## Demos and API Documentation

### Demos

| Area | Source mode | Build mode |
| --- | --- | --- |
| FabGrid | [Development](./demo/dev-grid.html) | [Production](./demo/grid.html) |
| TreeGrid | [Development](./demo/dev-treegrid.html) | [Production](./demo/treegrid.html) |
| Diagram | [Development](./demo/dev-diagram.html) | [Production](./demo/diagram.html) |
| Gantt | [Development](./demo/dev-gantt.html) | [Production](./demo/gantt.html) |
| Scheduler | [Development](./demo/dev-scheduler.html) | [Production](./demo/scheduler.html) |
| HtmlEditor | [Development](./demo/dev-htmleditor.html) | [Production](./demo/htmleditor.html) |
| PivotGrid | [Development](./demo/dev-pivot.html) | [Production](./demo/pivot.html) |
| PivotWorkspace | [Development](./demo/dev-pivot-workspace.html) | [Production](./demo/pivot-workspace.html) |
| EditBox | [Development](./demo/dev-editbox.html) | [Production](./demo/editbox.html) |
| ComboGrid | [Development](./demo/dev-combogrid.html) | — |
| All components | [Development index](./demo/dev.html) | [Production index](./demo/index.html) |

Source mode loads directly from `src/` and is intended for development testing. Build demos use the minified JS and CSS from `dist/`, including add-ons, wrappers, locale packs and non-default themes. Diagram and Demo2 also load `dist/fabLoader.min.js`. On a clean output directory, run `npm run build:fabloader -- min` separately to include fabDom for Demo2. `demo/dev-grid.html` and `demo/grid.html` keep the same features, controls, defaults, and interactions; only source/dist loading and required locale loading differ.

### API Documentation

- Data and analysis: [FabGrid](./docs/fabgrid-api.md), [CollectionView](./docs/collection-view-api.md), [Chart](./docs/chart-api.md), [Pivot](./docs/pivotgrid-api.md), [PivotChart](./docs/pivotchart-api.md), [PivotWorkspace](./docs/pivotworkspace-api.md)
- Editing and forms: [EditBox](./docs/editbox-api.md), [HtmlEditor](./docs/htmleditor-api.md), [FileBox](./docs/filebox-api.md), [Form](./docs/form-api.md), [CheckBox](./docs/checkbox-api.md), [RadioButton](./docs/radiobutton-api.md)
- Navigation and containers: [Tabs](./docs/tabs-api.md), [Tree](./docs/tree-api.md), [PropertyGrid](./docs/propertygrid-api.md), [Panel](./docs/panel-api.md), [Accordion](./docs/accordion-api.md), [Window](./docs/window-api.md), [Layout](./docs/layout-api.md)
- Commands and feedback: [Button](./docs/button-api.md), [Menu](./docs/menu-api.md), [MenuButton](./docs/menubutton-api.md), [SplitButton](./docs/splitbutton-api.md), [Messager](./docs/messager-api.md), [Tooltip](./docs/tooltip-api.md)
- Extensions: [Diagram](./docs/diagram-api.md), [Gantt](./docs/gantt-api.md), [Scheduler](./docs/scheduler-api.md), [HtmlEditor](./docs/htmleditor-api.md)
- Wrappers: [Vue 2](./docs/vue-api.md), [FabGrid jQuery](./docs/jquery-api.md), [FabUI jQuery compatibility](./docs/fabui-jquery-api.md)

The Vue 2 wrapper exposes `selectRowOnCellClick` as a prop with runtime updates and forwards the core `selectedRowChanged` event as `selected-row-changed` with the original event arguments.

## Distribution Bundles

| Bundle | Output | Contents |
| --- | --- | --- |
| FabUI core | `dist/fabui.{js,min.js,css,min.css}` | FabGrid, Chart, Pivot, EditBox, and general FabUI components. |
| FabUI Lite | `dist/fabui.lite.{js,min.js,css,min.css}` | FabGrid, TreeGrid, Chart, Pivot, `fabui.Excel` multi-sheet export, and `EditBox` (`text`, `combo`, `combogrid`) with required dependencies. |
| Diagram | `dist/fabui.diagram.{js,min.js,css,min.css}` | Standalone `fabui.Diagram` extension. |
| Gantt | `dist/fabui.gantt.{js,min.js,css,min.css}` | Standalone `fabui.Gantt` extension. |
| Scheduler | `dist/fabui.scheduler.{js,min.js,css,min.css}` | Standalone `fabui.Scheduler` extension. |
| HtmlEditor | `dist/fabui.htmleditor.{js,min.js,css,min.css}` | Standalone `fabui.HtmlEditor` extension. |
| fabLoader | `dist/fabLoader.{js,min.js}` | Experimental standalone dynamic resource loader. `build fabloader` includes the DOM helper; `build loader` excludes it. Not attached to `fabui`. |
| Theme | `dist/theme/fabui.<theme>.{css,min.css}` | All 17 themes, including Default, and required assets. |
| Locale | `dist/locales/fabui-locale.<locale>.{js,min.js}` | Optional `en`, `zh-TW`, and `zh-CN` language files shared by core and standalone components. |
| Vue 2 wrapper | `dist/wrapper/{vue.min.js,fabgrid-vue2.min.js}` | Browser-global Vue 2 runtime and FabGrid wrapper. |
| FabGrid jQuery wrapper | `dist/wrapper/fabgrid-jquery.min.js` | Browser-global FabGrid jQuery adapter, including row, focus, and tree events; runtime callback updates preserve core Event objects. |
| FabUI jQuery wrapper | `dist/wrapper/fabui-jquery.min.js` | Browser-global FabUI jQuery compatibility adapter. |

`fabui.EditBox` is included in core and no longer has a standalone component bundle. The experimental fabLoader is not included in `build:all`. fabDom remains source-only and is combined by `build fabloader`; it has no standalone distribution files. The three wrappers remain independent bundles: regular `build` excludes them, while `build:all` runs their individual build commands after Locale.

Browser globals use these namespaces:

| Namespace | Contents |
| --- | --- |
| `fabui` | FabGrid, general UI components, Control, editor definitions, and loaded locale management. |
| `fabui.collections` | Shared CollectionView data view for Grid/Chart sorting, filtering, and current-item synchronization. |
| `fabui.chart` | Chart, Pie, ChartType, Position, SelectionMode, and the animation namespace containing ChartAnimation, AnimationMode, and Easing. |
| `fabui.pivot` | PivotEngine, PivotField, PivotPanel, PivotGrid, PivotChart, PivotSlicer, and PivotWorkspace. |
| `fabui.FabGrid` | Grid-specific types such as Row and GroupRow. |
| `fabui.Diagram`/`Gantt`/`Scheduler`/`HtmlEditor` | Added after the corresponding standalone bundle is loaded. |

`fabui.version` uses the `YYYY.M.D` format and is generated from the local date during a build.

Global request credentials can be configured before creating FabGrid instances. A Grid-level `credentials` option still takes precedence:

```js
fabui.setConfig({
  request: {
    credentials: 'include'
  }
});
```

Use `fabui.getConfig()` to retrieve an independent copy of the current configuration.

Configure EditBox inputs, FabGrid cell editors, and Search Row input focus backgrounds globally, including existing controls:

```js
fabui.setConfig({
  input: {
    focusBackgroundColor: '#BEFCFF'
  }
});
```

The default is an empty string, preserving the existing appearance. An empty string or `null` clears this setting; blur restores the original background. Theme CSS can override it with `--fui-control-focus-bg`. FabGrid editors retain their original `#BEFCFF` default and invalid-state background.

EditBox inputs, FabGrid cell editors and Search Row inputs extend their focus background beneath right-side icons. Single-line text cell editors show a clear button when populated. Clearing keeps the draft editable until commit or cancellation. Read-only EditBox inputs default to `#E2E2E2`, keep their background on focus and support text selection and copying. With `editable: false` alone, the focus color and dropdown selection remain available.

## Experimental fabLoader

`fabLoader` is a standalone browser global with no package dependencies. It is currently being evaluated by the production Diagram demo and is not included in the `fabui` namespace. The `build fabloader` distribution includes a small DOM helper exposed through `fabLoader.dom()`. When a page has no jQuery and `$` is not already occupied, that combined build also safely provides `$` as an alias. The `build loader` distribution excludes fabDom.

See the [fabLoader API](./docs/fabloader-api.md) for complete usage and parameters.

| API | Purpose |
| --- | --- |
| `setConfig(options)`, `getConfig()` | Centrally configure the Script, CSS, image, and text loading buckets before use. Built-in defaults apply when omitted, and `getConfig()` returns an independent copy. |
| `cancel(bucket?, url?)` | Cancels a URL, a loading bucket, or all unfinished loads. `style` is accepted as an alias for `css`. |
| `style()`, `script()`, `module()`, `vue()`, `react()`, `run()`, `wait()` | The first operation automatically creates an independent LAB.js-style loading queue, so `queue()` is not required first. `wait()` aliases `run()` for compatibility. `style(url)` loads one stylesheet, while `style([url, ...])` loads a group in parallel. `script(url)` loads sequentially, while `script([url, ...])` loads a group in parallel and waits for all members. |
| `queue()` | Optional; explicitly creates an empty queue. |
| `loadScript(url, options)` | Dynamically loads JavaScript and loads the same resource only once. |
| `loadCss(url, options)` | Dynamically loads CSS and loads the same resource only once. |
| `preloadImage(urlOrCollection, options)` | A single URL shares one image preload request but returns a different `<img>` for every call. Arrays and named objects preload in parallel and return reusable collections. |
| `loadText(url, options)` | Downloads text asynchronously and caches it in memory. The same URL and credentials are downloaded only once. |
| `getText(url, options)` | Synchronously reads a completed text cache entry and returns `null` for a miss or an unfinished load. |
| `loadXml(url, options)` | Loads XML through the shared text cache and returns a new `XMLDocument` after successful parsing. |
| `loadHtml(urlOrCollection, options)` | HTML-compatible alias for `loadText()` using the same text cache. Accepts one URL, an array of URLs loaded in parallel, or a name-preserving `{ name: url }` object. |
| `getHtml(url, options)` | HTML-compatible alias for `getText()` using the same text cache. |
| `clearTextCache(url?, options?)` | Clears one or all shared text/HTML/XML source-cache entries. Omitting options clears every credentials variant for that URL. |
| `clearResourceCache(bucket?, url?)` | Clears completed Script, CSS, and image deduplication records without canceling pending work or removing existing DOM. |
| `mountHtml(target, url, options)` | Loads HTML into a target element and executes its scripts in source order. |
| `dom(target)` | Returns a jQuery-like collection. `dom(target).load(url, callback)` delegates directly to `mountHtml()`. |
| `useDom()` | Returns a DOM provider suitable for a local `$`: jQuery when present, otherwise the built-in `fabLoader.dom`. It never changes the existing global `$`. |

Without `setConfig()`, all four loading buckets use a 30-second timeout. Script defaults are `async: false` and `crossorigin="anonymous"`, CSS defaults to `media: "all"`, images default to `crossOrigin: "anonymous"`, and text Fetch defaults to `credentials: "same-origin"`. The text cache retains at most 100 completed entries and evicts the least recently used entry first. Override them centrally before the first load:

```js
fabLoader.setConfig({
  script: {
    timeout: 15000,
    attributes: {
      crossorigin: 'anonymous'
    }
  },
  css: {
    timeout: 15000
  },
  image: {
    timeout: 10000
  },
  text: {
    timeout: 10000,
    credentials: 'include',
    maxEntries: 200
  }
});
```

Per-call options can still override request settings from the corresponding bucket; `text.maxEntries` is changed only through `setConfig()`. Identity-affecting values—including `type`, `async`, attributes, `media`, image request attributes, and credentials—are included in the cache key; timeout is not. Failed, timed-out, or canceled loads remove their records so the same resource can be retried. `text.maxEntries` accepts a non-negative integer; `0` retains no completed text/HTML/XML source records, and pending records do not count toward the limit.

```js
fabLoader.cancel('text', './data.xml');
fabLoader.cancel('image');
fabLoader.cancel();
```

To let a completed Script, CSS, or image load again, clear its deduplication record. This does not remove an existing `<script>` or `<link>` and does not cancel pending work:

```js
fabLoader.clearResourceCache('script', './app.js');
fabLoader.clearResourceCache('css');
fabLoader.clearResourceCache();
```

Every numeric index in an image array is a reusable getter. Each read returns an `<img>` with the same source but a different DOM identity, allowing direct insertion into multiple locations:

```js
fabLoader.preloadImage([
  './images/unlocked32.png',
  './images/exit32.png'
]).then(function(images) {
  window.myImages = images;
});

$('#place-a').append(myImages[0]);
$('#place-b').append(myImages[0]);
```

Therefore, `myImages[0] !== myImages[0]`. To change a single node's `alt`, class, or other attributes, first save that read result in a variable.

For named images, pass an object. fabLoader creates the same kind of reusable getter for each name:

```js
fabLoader.preloadImage({
  loader: './images/fab-loader.svg',
  unlock: './images/unlocked32.png'
}).then(function(images) {
  window.myImage = images;
});

$('#place-a').append(myImage.loader);
$('#place-b').append(myImage.loader);
$('#place-b').append(myImage.unlock);
```

`vue(url)` is an optional Vue 2 SFC queue step. When unused, fabLoader does not depend on Vue or SystemJS. When called, it checks for an existing `System.import()`, the full Vue 2 build, and the browser template compiler, then passes the `.vue` file to the existing SystemJS loader configuration. Missing dependencies or failed imports are logged through `console.error`, and later queue steps continue. `demo2/index.html` provides a simple CDN-free demonstration.

`react(url)` is an optional React JSX queue step. When unused, fabLoader does not depend on React or SystemJS. When called, it checks for an existing `System.import()`, React, and a ReactDOM Client that provides `createRoot()`, then passes the `.jsx` file to the existing SystemJS JSX loader configuration. Demo2 uses a separate `runtime.config.js` for the local systemjs-plugin-babel setup, while the original `systemjs.config.js` remains Vue-only.

By default, `mountHtml()` replaces the target element's contents. Use `append: true` to append instead, or `executeScripts: false` to insert only the HTML. Relative `src`, `href`, `action`, `poster`, `srcset`, `formaction`, `object[data]`, and inline-style `url()` values are resolved against the final response URL.

An HTML download failure leaves the target unchanged. If an external script or module fails after insertion, the Promise rejects but the inserted DOM remains. Runtime errors from classic inline scripts are handled by the browser and are not guaranteed to reject the `mountHtml()` Promise or a Loader queue `.catch()` when returned from `run()` or `done()`.

The built-in DOM helper's `.load()` uses a jQuery-like signature and immediately returns the original collection for chaining. After loading, it calls `callback(responseText, status, result)`, where `status` is `success` or `error` and callback `this` is the current target element. Downloading, caching, timeout handling, and fragment script execution are all delegated to `mountHtml()`:

```js
$('#target')
  .load('./fragment.html', function(responseText, status, result) {
    if (status === 'success') {
      $(this).addClass('ready');
    }
  })
  .attr('data-loading', 'true');
```

When jQuery already exists, the Loader does not replace `$`; use `fabLoader.dom('#target').load(...)` explicitly.

To let the same code automatically use jQuery or the built-in DOM helper, first store a local `$`. This does not reclaim the global `$`, even after `jQuery.noConflict()`:

```js
var $ = fabLoader.useDom();

$('#target').addClass('ready');
```

```js
fabLoader.loadText('./notes.txt').then(function(text) {
  console.log(text);
});

fabLoader.loadXml('./data.xml').then(function(xml) {
  console.log(xml.documentElement);
});
```

`loadText()` sends a request or waits for an existing one. `getText()` only reads completed in-memory cache entries synchronously and never sends a request. `loadXml()` caches only the raw XML source and returns a newly parsed `XMLDocument` on every call, preventing callers from modifying a shared Document. If the XML is invalid, the Promise rejects and the source cache entry is removed so the corrected resource can be retried.

```js
fabLoader
  .style(['base.css', 'feature.css'])
  .script('core.js')
  .run(function() {
    startApplication();
  })
  .module('controls.js')
  .catch(function(error) {
    console.error(error);
  });
```

```js
fabLoader
  .script(['library-a.js', 'library-b.js'])
  .run(function() {
    startApplication();
  });
```

Scripts within an array load in parallel and are not guaranteed to execute in relation to one another. Only mutually independent scripts belong in the same group. Later queue steps wait for the entire group to finish.

Queue resource steps (`style`, `script`, `module`, `vue`, and `react`) log load
errors through `console.error` and continue with the remaining steps. Direct
loading methods still reject their Promises, while queue `catch()` handles
exceptions thrown by `run()` or `done()` callbacks.

## Experimental fabDom

`fabDom` is implemented in `src/fabdom/fabDom.js`, bundled into `dist/fabLoader.{js,min.js}` by `build fabloader`, and exposed as `fabLoader.dom`. It is excluded by `build loader` and no longer has standalone distribution files. When the combined build loads on a page without jQuery and `$` is still unused, `$` automatically points to the built-in fabDom. An existing `$` is never replaced.

```js
$('#target')
  .html('<strong>replace</strong>')
  .append('<span>append</span>')
  .addClass('ready')
  .on('click', function() {
    $(this).toggleClass('active');
  });

$('input').val('new value');
$('#target').attr('data-state', 'ready');
$('#target').css({
  color: '#333',
  width: 240
});
```

| Category | API |
| --- | --- |
| Collection | `each()`, `get()`, `eq()`, `first()`, `last()` |
| Content and insertion | `html()`, `text()`, `val()`, `append()`, `prepend()`, `before()`, `after()`, `load()` |
| Attribute/property | `attr()`, `removeAttr()`, `prop()` |
| CSS classes | `css()`, `addClass()`, `removeClass()`, `toggleClass()`, `hasClass()` |
| Events | `on()`, `off()` with direct events and selector delegation |
| Removal and traversal | `empty()`, `remove()`, `find()`, `closest()`, `parent()`, `children()`, `is()` |

Getters read the first matching element, while setters apply to every element and preserve chaining. Common setters support callbacks, and `attr({...})`, `prop({...})`, and `css({...})` support object setters. `attr(name, null)` removes an attribute, while `css(name, null)` removes an inline style. Numeric CSS values automatically receive `px`, except for unitless properties. `on()` and `off()` do not provide event namespaces, data, triggering, or a custom event system.

`append()`, `prepend()`, `before()`, and `after()` accept trusted HTML strings, DOM Nodes, fabDom collections, or NodeLists. DOM Nodes are inserted directly instead of being converted to text such as `[object HTMLImageElement]`. When inserting into multiple targets, earlier targets receive deep clones and the final target receives the original node.

HTML insertion methods do not sanitize content and must only be used directly with fixed or trusted content. fabDom is not a complete jQuery replacement and does not provide animation, full Ajax, or plugin compatibility. `.load()` delegates to `mountHtml()` only when fabLoader is available. After the API stabilizes, the planned FabUI names are `fabui.loader` and `fabui.dom`. Demo2 loads only fabLoader directly; a local jQuery 4 slim loading line remains commented out. When uncommented, jQuery owns `$` while `fabLoader.dom` remains independently available.

## Local Development and Builds

### Development Server

```bash
npm run serve
```

- Build mode: `http://127.0.0.1:4173/demo/grid.html`
- Source mode: `http://127.0.0.1:4173/demo/dev-grid.html`

### Build Commands

| Command | Scope |
| --- | --- |
| `npm run build` | FabUI core, Default CSS, all 17 standalone theme files, and their image assets. |
| `npm run build:lite` | Rebuilds only `fabui.lite.*`. |
| `npm run build:diagram` | Rebuilds only `fabui.diagram.*`. |
| `npm run build:gantt` | Rebuilds only `fabui.gantt.*`. |
| `npm run build:scheduler` | Rebuilds only `fabui.scheduler.*`. |
| `npm run build:htmleditor` | Rebuilds only `fabui.htmleditor.*`. |
| `npm run build:loader` | Rebuilds only the experimental `dist/fabLoader.js` and `dist/fabLoader.min.js`. |
| `npm run build:theme` | Rebuilds all 17 themes under `dist/theme/`, including `fabui.default.{css,min.css}`. |
| `npm run build:locale` | Rebuilds only the optional `en`, `zh-TW`, and `zh-CN` files under `dist/locales/`. |
| `npm run build:vue` | Rebuilds the Vue 2 runtime and FabGrid Vue 2 wrapper. |
| `npm run build:jquery` | Rebuilds the FabGrid jQuery wrapper. |
| `npm run build:fabui-jquery` | Rebuilds the FabUI jQuery compatibility wrapper. |
| `npm run build:all` | Rebuilds core, Lite, Diagram, Gantt, Scheduler, HtmlEditor, Locale, and all three wrappers in sequence. |
| `npm run build:clear` | Removes every file and directory under `dist/` while preserving the empty `dist/` directory. |
| `npm run build:fabloader` | Rebuilds `fabLoader.*` with the built-in fabDom helper. |
| `npm run benchmark:grid` | Benchmarks binding, global search, two-column sorting, and two-dimensional virtualization limits with a 20,000×50 dataset without rebuilding `dist`. |
| `npm run benchmark:grid:check` | Runs the same benchmark and fails when a configured performance threshold is exceeded. |
| `npm run smoke:grid-performance` | Runs the source-mode Grid in headless Chrome and checks DOM reuse plus browser performance thresholds. |
| `npm test` | Runs the Node.js automated tests without rebuilding `dist`. |

Add `-- min` after npm arguments for a single build scope to keep only that scope's `.min.js`/`.min.css` output. Theme image assets are preserved.

All builds produce only browser-global JavaScript, CSS, minified files, and required image assets. They do not produce `.esm.*` files.

When using Codex, `build <scope>,<scope> [min]` combines `fabui`, `lite`, `diagram`, `gantt`, `scheduler`, `htmleditor`, `theme`, and `locale` in the specified order. For example: `build fabui,htmleditor min`. Do not put spaces around the comma. `all` and `clear` must be used alone.

`build clear` maps to `npm run build:clear`; it only empties `dist/` and recreates the directory without running a compiler.

`build htmleditor min` maps to `npm run build:htmleditor -- min` and only produces and retains `dist/fabui.htmleditor.min.js` and `dist/fabui.htmleditor.min.css`. It does not rebuild FabUI core or any other standalone bundle.

`build locale` maps to `npm run build:locale` and only produces the regular and minified `en`, `zh-TW`, and `zh-CN` language files under `dist/locales/`. `build locale min` maps to `npm run build:locale -- min` and only retains the three `.min.js` language files.

`build fabloader` maps to `npm run build:fabloader` and produces `dist/fabLoader.js` and `dist/fabLoader.min.js` with fabDom included. `build fabloader min` maps to `npm run build:fabloader -- min` and only produces and retains the combined `dist/fabLoader.min.js`.

`build loader` maps to `npm run build:loader` and produces the same output filenames without fabDom. `build loader min` maps to `npm run build:loader -- min` and only produces and retains the pure `dist/fabLoader.min.js`. Fabloader and Loader are both excluded from `build all` and comma-separated multi-scope builds; the mode built last determines the contents of the same output filenames.

### Performance Benchmark

```bash
npm run benchmark:grid
```

The benchmark always creates 20,000 rows and 50 columns, totaling one million data cells. It reports binding scans, cold/cached/progressive global search, two-column sorting, and the maximum rendered cell count. Use `npm run benchmark:grid:check` for the default threshold gate and `npm run smoke:grid-performance` for a real Chrome regression. Thresholds can be overridden with the `FABGRID_BENCH_*` and `FABGRID_BROWSER_*` environment variables. Compare timing numbers only on the same machine and runtime environment.

## Source Structure

| Path | Purpose |
| --- | --- |
| `src/fabui.js`, `src/fabui.css` | Public FabUI core entry points. |
| `src/grid/` | FabGrid data, rendering, virtualization, selection, editing, filtering, TreeGrid, drag and drop, and export. |
| `src/editbox/` | EditBox, shared editor definitions, Date/Combo/Color popups, and styles. |
| `src/pivot/`, `src/chart/` | Pivot analysis components and the SVG Chart renderer. |
| `src/diagram/` | Diagram renderer, toolbox, interactions, history, and export. |
| `src/gantt/`, `src/scheduler/`, `src/htmleditor/` | Standalone Gantt, Scheduler, and HtmlEditor source. |
| `src/fabloader/` | Experimental standalone dynamic resource Loader. |
| `src/theme/`, `src/locales/` | Themes, images, and optional `en`/`zh-TW`/`zh-CN` language files; English messages remain embedded as the default. |
| `src/<component>/` | General components such as Button, Calendar, Form, Tabs, Tree, Panel, and Window. |
| `packages/` | Independent Vue 2, FabGrid jQuery, and FabUI jQuery wrappers. |
| `build/` | Build scripts, Theme builder, and smoke scripts. |
| `demo/` | Source-mode and Build-mode demos. |
| `docs/` | API manuals. |
| `test/` | Node.js automated tests and browser-smoke resources. |

## Project Direction

FabGrid prioritizes performance, a stable core API, and practical data-grid features. The core remains pure JavaScript. Framework wrappers only map options, events, methods, and lifecycle behavior; they do not take over cell rendering.

See [TODO](./TODO.md) for planned work.
