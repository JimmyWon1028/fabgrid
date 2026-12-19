import { installFabGridComboGridEditor } from './fabgrid-combogrid-editor.js?v=20261218-combogrid-scroll-v1';
import {
  createDictionary,
  createRemoteRequest,
  createRemoteSortParams,
  getByBinding,
  installFabGridData,
  isSafeBinding,
  normalizeNumberValue,
  normalizePagination,
  normalizeRemoteData,
  normalizeRemoteCredentials,
  setByBinding
} from './fabgrid-data.js?v=20261214-search-perf-v1';
import { installFabGridExport } from './fabgrid-export.js?v=20261214-search-perf-v1';
import { installFabGridDrag } from './fabgrid-drag.js?v=20261217-css-isolation-v1';
import { installFabGridTree } from './fabgrid-tree.js?v=20260804-grid-column-rollback-v4';
import {
  applyMask,
  countMaskCharactersBeforeCaret,
  extractMaskCharacters,
  formatMaskText,
  getMaskCaretPosition,
  getMaskCopyText,
  getMaskTokens,
  isMaskAutoUnmask,
  isMaskCharAllowed,
  isMaskValueIncludingLiterals
} from './fabgrid-editor.js?v=20261217-unmask-v2';
import { isPromiseLike, normalizeValidationResult } from './fabgrid-editor.js?v=20261217-unmask-v2';
import { installFabGridView } from './fabgrid-view.js?v=20261214-auto-center-v1';
import { installFabGridFilterUi } from './fabgrid-filter-ui.js?v=20261030-combogrid-cell-v2';
import { installFabGridSelection } from './fabgrid-selection.js?v=20261217-unmask-v2';
import { installFabGridEditorRuntime } from './fabgrid-editor-runtime.js?v=20261217-unmask-v2';
import { CellType, GroupRow, Row, createGridPanel } from './fabgrid-types.js?v=20261214-grid-panel-v1';
import { Control, registerControl, unregisterControl } from '../core/control.js?v=20260716-control-events-v3';
import { DatePopup } from '../editbox/date-popup.js?v=20261218-lunar-v1';
import { ColorPopup } from '../editbox/color-popup.js?v=20260729-color-palette-layout-v2';
import { ComboPopup } from '../editbox/combo-popup.js?v=20261218-combo-scroll-v1';
import { normalizeEditorIconDescriptors } from '../editbox/editor-icons.js?v=20260718-editor-icons-v1';

export function resolveFabGridRequestCredentials(credentials, getGlobalConfig) {
  var config;
  if (credentials !== undefined) {
    return normalizeRemoteCredentials(credentials);
  }
  config = typeof getGlobalConfig === 'function' ? getGlobalConfig() : null;
  return normalizeRemoteCredentials(config && config.request ? config.request.credentials : null);
}

export function createFabGridFactory(editorDefinitions, getGlobalConfig) {
  'use strict';

  editorDefinitions = editorDefinitions || {};

  var SELECTION_MODE = Object.freeze({
    Cell: 'Cell',
    CellRange: 'CellRange'
  });
  var FABGRID_THEMES = [
    'default', 'bootstrap', 'cupertino', 'material', 'material-blue',
    'material-teal', 'metro', 'metro-blue', 'metro-gray', 'metro-green',
    'metro-orange', 'metro-red', 'sunny', 'pepper-grinder', 'dark-hive',
    'black', 'mono'
  ];
  var FILTER_MODE_EXCEL = 'excel';
  var FILTER_MODE_SEARCH_ROW = 'searchRow';
  var GRID_EVENT_DEFINITIONS = createGridEventDefinitions();

  function createGridEventDefinitions() {
    var definitions = Object.create(null);

    function add(names, cancelable) {
      var i;
      for (i = 0; i < names.length; i += 1) {
        definitions[names[i]] = {
          cancelable: cancelable === true,
          aliasOf: null
        };
      }
    }

    add([
      'autoSizedColumn',
      'cellEditEnded',
      'columnVisibilityChanged',
      'copied',
      'copiedCell',
      'copyFailed',
      'draggedColumn',
      'draggedRow',
      'rowDropFailed',
      'excelExportFailed',
      'excelExported',
      'filterChanged',
      'filterModeChanged',
      'formatItem',
      'gotFocus',
      'groupCollapsedChanged',
      'itemsSourceChanged',
      'loadedRows',
      'loadError',
      'loadSuccess',
      'lostFocus',
      'pageChanged',
      'refreshed',
      'resizedColumn',
      'rowHeaderModeChanged',
      'rowSelectionChanged',
      'scrollPositionChanged',
      'searchCleared',
      'selectedRowChanged',
      'selectionChanged',
      'sortedColumn',
      'treeContextMenuAction',
      'updatedLayout',
      'updatedView',
      'viewportChanged'
    ], false);

    add([
      'autoSizingColumn',
      'beforeLoad',
      'beginningEdit',
      'cellEditEnding',
      'copying',
      'copyingCell',
      'draggingColumn',
      'draggingRow',
      'excelExporting',
      'groupCollapsedChanging',
      'itemsSourceChanging',
      'loadingRows',
      'pageChanging',
      'refreshing',
      'resizingColumn',
      'rowSelectionChanging',
      'selectionChanging',
      'sortingColumn',
      'updatingLayout',
      'updatingView'
    ], true);

    definitions.cellEditStarting = {
      cancelable: true,
      aliasOf: 'beginningEdit'
    };
    definitions.cellCopied = {
      cancelable: false,
      aliasOf: 'copiedCell'
    };

    return Object.freeze(definitions);
  }

  var DEFAULT_OPTIONS = {
    rowHeight: 31,
    autoRowHeights: false,
    columnMinWidth: 20,
    headerHeight: 31,
    overscanRows: 8,
    fastScrollOverscanRows: 64,
    overscanColumns: 3,
    frozenColumns: 0,
    frozenRightColumns: 0,
    rowHeaderWidth: 60,
    rowHeaderHeader: '',
    showRowHeaders: true,
    showRowHeaderMenu: false,
    showFullscreenMenu: false,
    showColumnChooser: true,
    showFooter: false,
    footerHeight: 31,
    footerLabel: '',
    footerRows: null,
    multiSelectRows: false,
    //2026.10.07 modify by codex, preserve cell-click row selection unless explicitly disabled.
    selectRowOnCellClick: true,
    selectionCheckboxWidth: 44,
    allowSorting: true,
    allowMultiSorting: true,
    allowFiltering: true,
    allowEditing: true,
    editOnSelect: false,
    allowResizing: true,
    allowDragging: 'None',
    rowDropHandler: null,
    allowMerging: 'None',
    allowPinning: false,
    headerDisplayMode: 'header',
    headerToggleKey: false,
    filterMode: [FILTER_MODE_EXCEL, FILTER_MODE_SEARCH_ROW],
    filterRules: [],
    searchRowHeight: null,
    searchDelay: 400,
    excelFilterMaxValues: 1000,
    alternatingRowStep: 1,
    autoClipboard: true,
    autoSearch: false,
    caseSensitiveSearch: false,
    copyHeaders: 'None',
    locale: null,
    messages: null,
    exportBusyText: null,
    frozenRows: 0,
    syncScrollRender: false,
    itemFormatter: null,
    selectionMode: SELECTION_MODE.Cell,
    highlightActiveRow: true,
    activeCellBorder: 1,
    stopNavigation: false,
    childItemsPath: null,
    treeColumn: null,
    treeIndent: 20,
    treeSearchVisibility: 'ancestors',
    treeLevelColors: null,
    treeLevelColorOpacities: null,
    rowGroups: [],
    columns: [],
    observeItemsSource: false,
    remote: false,
    url: null,
    method: 'get',
    credentials: 'same-origin',
    loader: null,
    loadMsg: null,
    pagination: false,
    pager: null,
    pageNumber: 1,
    pageSize: 10,
    pageList: [10, 20, 30, 40, 50],
    showPageList: false,
    showPageInfo: true,
    showRefresh: true,
    paginationHeight: 35,
    itemsSource: []
  };
  var FABGRID_INTERNAL_LOCALES = { en: {
    emptyText: 'No data',
    chart: { emptyText: 'No data', value: 'Value', percent: 'Percent' },
    combobox: { emptyText: 'No matching items' },
    exportBusyText: 'Exporting Excel...',
    workingText: 'Working...',
    loadMsg: 'Processing, please wait...',
    tree: {
      contextMenuAriaLabel: 'TreeGrid expand and collapse',
      expandAll: 'Expand all',
      collapseAll: 'Collapse all'
    },
    pivot: {
      grandTotal: 'Grand Total',
      total: 'Total',
      expandGroup: 'Expand group',
      collapseGroup: 'Collapse group',
      expandAll: 'Expand all',
      collapseAll: 'Collapse all',
      showDetail: 'Show detail',
      detailTitle: 'Detail records',
      detailCount: '{count} records',
      closeDetail: 'Close detail',
      sortAscending: 'Sort ascending',
      sortDescending: 'Sort descending',
      clearSort: 'Clear sort',
      aggregate: 'Aggregate',
      removeField: 'Remove field',
      filteredValues: 'Filtered',
      chart: {
        ariaLabel: 'Pivot chart',
        title: 'Pivot Chart',
        pointsTruncated: 'Showing {count} of {total} categories',
        seriesTruncated: 'Showing {count} of {total} series'
      },
      workspace: {
        ariaLabel: 'Pivot analysis workspace',
        panelTitle: 'Define View',
        gridTitle: 'Pivot Grid',
        chartTitle: 'Pivot Chart',
        panelSplitter: 'Resize definition pane',
        chartSplitter: 'Resize chart pane',
        hidePanel: 'Hide Definition',
        showPanel: 'Show Definition',
        hideChart: 'Hide Chart',
        showChart: 'Show Chart',
        gridFullscreen: 'Pivot Grid fullscreen',
        chartFullscreen: 'Pivot Chart fullscreen',
        exitFullscreen: 'Exit fullscreen',
        chartType: 'Chart type',
        progress: 'Aggregating {progress}%',
        cancel: 'Cancel',
        cancelled: 'Aggregation cancelled',
        error: 'Aggregation failed',
        chartTypes: {
          column: 'Column',
          bar: 'Bar',
          line: 'Line',
          pie: 'Pie'
        }
      },
      panel: {
        ariaLabel: 'Pivot view settings',
        fields: 'Fields',
        filters: 'Filters',
        rows: 'Rows',
        columns: 'Columns',
        values: 'Values',
        allValues: 'All',
        filterField: 'Filter {field}',
        aggregateMenu: 'Value aggregation settings',
        aggregateField: 'Set aggregation for {field}',
        sortMenu: 'Dimension sorting settings',
        sortField: 'Set sorting for {field}',
        sortDefault: 'Default order',
        filterMenu: 'Pivot field filter',
        editFilter: 'Edit filter',
        searchValues: 'Search values',
        selectAll: 'Select all',
        blankValue: '(blank)',
        apply: 'Apply',
        cancel: 'Cancel',
        showAs: 'Show values as',
        dropFields: 'Drag fields here',
        noFields: 'No fields available',
        removeField: 'Remove field'
      },
      aggregates: {
        sum: 'Sum',
        count: 'Count',
        average: 'Average',
        weightedaverage: 'Weighted average',
        min: 'Minimum',
        max: 'Maximum'
      },
      showAs: {
        'no-calculation': 'No calculation',
        'percent-of-grand-total': '% of grand total',
        'percent-of-row-total': '% of row total',
        'percent-of-column-total': '% of column total',
        'difference-from-previous': 'Difference from previous',
        'percent-difference-from-previous': '% difference from previous',
        'running-total': 'Running total'
      },
      slicer: {
        ariaLabel: 'Pivot slicer',
        search: 'Search values',
        selectAll: 'Select all',
        apply: 'Apply',
        clear: 'Clear',
        noField: 'Select a field'
      }
    },
    pagination: {
      ariaLabel: 'Pagination',
      pageSize: 'Page size',
      pageNumber: 'Page number',
      beforePageText: 'Page',
      afterPageText: 'of {pages}',
      displayMsg: 'Displaying {from} to {to} of {total} items',
      first: 'First page',
      previous: 'Previous page',
      next: 'Next page',
      last: 'Last page',
      refresh: 'Refresh'
    },
    validation: {
      invalidValue: 'Invalid value',
      required: 'This field is required',
      invalidDate: 'Invalid date',
      invalidTime: 'Invalid time',
      invalidYearMonth: 'Invalid year and month',
      invalidColor: 'Invalid color',
      comboboxLimitToList: 'Please select a valid item'
    },
    topLeftMenu: {
      ariaLabel: 'Grid menu',
      useSearchRow: 'Use search row',
      useExcelFilter: 'Use Excel-like filter',
      clearFilter: 'Clear filters',
      rowHeaders: 'Row headers',
      rowHeadersOff: 'Row headers: Off',
      rowHeadersNumbers: 'Row headers: Numbers',
      rowHeadersCellOnly: 'Row headers: Cells only',
      expandAllGroups: 'Expand all groups',
      collapseAllGroups: 'Collapse all groups',
      exportExcel: 'Export Excel',
      exportCsv: 'Export CSV',
      fullscreen: 'Grid fullscreen',
      exitFullscreen: 'Exit fullscreen'
    },
    aria: {
      cellEditor: 'Cell editor',
      increaseValue: 'Increase value',
      decreaseValue: 'Decrease value',
      openDatePicker: 'Open date picker',
      datePicker: 'Date picker',
      openComboBox: 'Open combo box',
      comboBoxOptions: 'Combo box options',
      openColorPicker: 'Open color picker',
      colorPicker: 'Color picker',
      colorClear: 'Clear color',
      colorSaturation: 'Saturation and brightness',
      colorHue: 'Hue',
      colorAlpha: 'Alpha',
      openColumnChooser: 'Open column chooser',
      columnChooser: 'Column chooser',
      selectAllRows: 'Select all rows',
      selectRow: 'Select row {rowNumber}',
      rowDragItem: 'Grid row',
      expandNode: 'Expand node',
      collapseNode: 'Collapse node',
      year: 'Year'
    },
    filter: {
      openMenu: 'Open filter menu for {column}',
      clearColumnSearch: 'Clear search for {column}',
      searchValues: 'Search',
      selectAll: 'Select All',
      apply: 'Apply',
      cancel: 'Cancel',
      blankValue: '(Blanks)',
      startsWith: 'Starts with ({symbol})',
      contains: 'Contains ({symbol})',
      endsWith: 'Ends with ({symbol})',
      notStartsWith: 'Does not start with ({symbol})',
      notContains: 'Does not contain ({symbol})',
      notEndsWith: 'Does not end with ({symbol})',
      greaterThanOrEqual: '{symbol}',
      greaterThan: '{symbol}',
      lessThanOrEqual: '{symbol}',
      lessThan: '{symbol}',
      notEqual: '{symbol}',
      equal: '{symbol}',
      clear: 'Clear'
    },
    datebox: {
      today: 'Today',
      currentMonth: 'Current month',
      close: 'Close',
      weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      months: [
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec'
      ],
      monthTitle: '{month} {year}'
    }
  } };
  var fabGridDefaultLocale = 'en';
  var DEFAULT_COLOR_PALETTE = ColorPopup.defaultPalette;

  function FabGrid(element, options) {
    var self = this;
    var suppliedOptions = options || {};
    var initialLoad;
    var initialLoadSeq;
    Control.call(this);
    this.host = typeof element === 'string' ? document.querySelector(element) : element;
    if (!this.host) {
      throw new Error('FabGrid host element was not found.');
    }

    this.options = mergeOptions(DEFAULT_OPTIONS, suppliedOptions);
    this.options.credentials = resolveFabGridRequestCredentials(
      suppliedOptions.credentials,
      getGlobalConfig
    );
    normalizeGridOptions(this.options, suppliedOptions);
    this._stopNavigation = this.options.stopNavigation === true;
    this.applyPagerOptions();
    this.options.showRowHeaders = normalizeRowHeaderMode(this.options.showRowHeaders);
    this.setLocale(this.options.locale, this.options.messages, true);
    if (this.options.isReadOnly === true) {
      this.options.allowEditing = false;
    }
    this.events = {};
    this.wijmoEvents = {};
    this._updateCount = 0;
    this._updatePendingRefresh = false;
    this._updatePendingRender = false;
    this._updatePendingInvalidate = false;
    this._updatePendingSkipLayout = true;
    this._updatePendingScrollOnly = true;
    this.columns = [];
    this.source = [];
    this.view = [];
    this._rowCollection = null;
    this.dataView = [];
    this.paginationTotal = 0;
    this.remoteLoading = false;
    this.remoteLoadingBackground = false;
    this._remoteLoadingBlocking = false;
    this._remoteLoadSeq = 0;
    this._remoteLoadController = null;
    this.rowGroupState = createDictionary();
    this._treeCollapsedItems = [];
    this._treeCollapsedSet = typeof WeakSet === 'function' ? new WeakSet() : null;
    this._treeRowInfos = [];
    this._treeInfoItems = [];
    this._treeInfoValues = [];
    this._treeInfoMap = typeof WeakMap === 'function' ? new WeakMap() : null;
    this._treeRootCount = 0;
    this.filterPredicate = null;
    this.searchText = '';
    this._searchResultCache = typeof WeakMap === 'function' ? new WeakMap() : null;
    this._searchColumnSignature = '';
    this._progressiveSearchText = '';
    this._progressiveSearchRows = null;
    this._autoSearchText = '';
    this._autoSearchTimer = null;
    this.headerCellStyles = createDictionary();
    this.columnSearchValues = {};
    this.columnSearchOperators = {};
    this.hasColumnSearch = false;
    this.excelFilters = {};
    this.excelFilterValueCache = createDictionary();
    this.sortState = null;
    this.sortStates = [];
    this.headerDisplayMode = normalizeHeaderDisplayMode(this.options.headerDisplayMode);
    this.columnOffsets = [];
    this.totalWidth = 0;
    this._frozenColumns = 0;
    this._frozenRightColumns = 0;
    this.frozenWidth = 0;
    this.frozenRightWidth = 0;
    this.frozenRightStartLeft = 0;
    this.scrollableColumnEnd = 0;
    this.scrollableWidth = 0;
    this.nativeScrollbarGutters = null;
    this._verticalScrollbarState = null;
    this._horizontalScrollbarState = null;
    this.useScrollLinkedHorizontal = supportsScrollLinkedHorizontal();
    this.rowRange = { start: 0, end: 0 };
    this.columnRange = { start: 0, end: 0 };
    this._footerAggregateCache = [];
    this._footerAggregateCacheDirty = true;
    this._footerCellValues = [];
    this._footerRowLabels = [];
    this.renderContentHeight = 0;
    this._layoutReadyForRender = false;
    this.scrollState = {
      top: 0,
      left: 0,
      directionY: 0,
      extraRows: 0
    };
    this.renderedScrollTop = 0;
    this.selection = { row: 0, col: 0 };
    this.selectionAnchor = { row: 0, col: 0 };
    this._rowHeaderSelection = null;
    this.cellRangeDragState = null;
    this.cellRangeAutoScrollRaf = 0;
    this.suppressCellRangeClick = false;
    this.suppressCellRangeClickEvent = false;
    this.rowSelection = null;
    this._rowSelectionCleared = false;
    this.selectedRowMap = {};
    this.selectedItemRefs = [];
    this._selectedItemSet = typeof WeakSet === 'function' ? new WeakSet() : null;
    this.hoverRow = null;
    this.editing = null;
    this.editorConfig = null;
    this.editorIconConfigs = [];
    this._allowEditorFocusOut = 0;
    this.editorSpinner = null;
    this.editorSpinnerIncrease = null;
    this.editorSpinnerDecrease = null;
    this.editorSpinnerPosition = false;
    this.editorIconHostWidth = 0;
    this.dateboxTarget = null;
    this.comboboxTarget = null;
    this.colorTarget = null;
    this.headerSearchFocusRequest = null;
    this.headerSearchFocusRaf = 0;
    this.cellOverflowRaf = 0;
    this._cellOverflowCheckQueue = [];
    this.comboboxItems = [];
    this.comboboxActiveIndex = -1;
    this.filterMenuColumn = null;
    this.filterMenuAnchor = null;
    this.excelFilterDraft = null;
    this.columnChooserAnchor = null;
    this.topLeftMenuMode = null;
    this.topLeftMenuAnchor = null;
    this.popupDocumentEventsBound = false;
    this.filterMenuViewportEventsBound = false;
    this.invalidItems = [];
    this._invalidItemMap = {};
    this._validationErrorSeq = 0;
    this._validationItemIdMap = typeof WeakMap === 'function' ? new WeakMap() : null;
    this._asyncValidationSeq = 0;
    this._asyncValidationMap = {};
    this._asyncValidationItems = {};
    this._validationItems = [];
    this._validationItemIds = [];
    this.busy = false;
    this.raf = 0;
    this._scheduledRenderScrollOnly = null;
    this._lastScrollRenderStats = null;
    this._autoRowHeightState = null;
    this._resizeObserver = null;
    this.scrollLinkedHorizontalRaf = 0;
    this.disposed = false;
    this.resizeState = null;
    this.columnDragState = null;
    this.columnDragTargetCell = null;
    this.columnDragIndicator = null;
    this._rowDropSeq = 0;
    this._rowDropPending = false;
    this._rowDropPendingSeq = 0;
    this.verticalScrollbarDrag = null;
    this.horizontalScrollbarDrag = null;
    this.pointerInteractionEventsBound = false;
    this.verticalScrollbarDragEventsBound = false;
    this.horizontalScrollbarDragEventsBound = false;
    this.fixedPaneTouchTap = null;
    this.fixedPaneTouchClickUntil = 0;
    this.suppressClick = false;
    this.cellRangeClickCandidate = null;
    this.copyBuffer = '';
    this.headerSearchTimer = 0;
    this.headerSearchComposing = false;
    this.cellDblClickTimer = 0;
    this.pendingCellDblClick = null;
    this._autoSizeCanvas = null;
    this._autoSizeContext = null;
    this._suppressObservedItemChange = 0;
    this._handlingObservedItemChange = false;
    this._observedItemsChangeQueued = false;
    this._itemsSource = [];
    this._collectionView = null;
    this._collectionViewChangedHandler = null;
    this._collectionViewCurrentHandler = null;
    this._suppressCollectionViewChange = false;
    this._suppressCollectionViewCurrentChange = false;
    this.cells = createGridPanel(this, CellType.Cell);
    this.columnHeaders = createGridPanel(this, CellType.ColumnHeader);
    this.rowHeaders = createGridPanel(this, CellType.RowHeader);
    this.topLeftCells = createGridPanel(this, CellType.TopLeft);
    this.columnFooters = createGridPanel(this, CellType.ColumnFooter);
    this.bottomLeftCells = createGridPanel(this, CellType.BottomLeft);

    this._boundScroll = bind(this, this.handleScroll);
    this._boundClick = bind(this, this.handleClick);
    this._boundDblClick = bind(this, this.handleDblClick);
    this._boundContextMenu = bind(this, this.handleContextMenu);
    this._boundKeyDown = bind(this, this.handleKeyDown);
    this._boundMouseMove = bind(this, this.handleMouseMove);
    this._boundMouseLeave = bind(this, this.handleMouseLeave);
    this._boundFocusIn = bind(this, this.handleFocusIn);
    this._boundFocusOut = bind(this, this.handleFocusOut);
    this._boundPointerDown = bind(this, this.handlePointerDown);
    this._boundPointerMove = bind(this, this.handlePointerMove);
    this._boundPointerUp = bind(this, this.handlePointerUp);
    this._boundVerticalScrollbarPointerDown = bind(this, this.handleVerticalScrollbarPointerDown);
    this._boundVerticalScrollbarPointerMove = bind(this, this.handleVerticalScrollbarPointerMove);
    this._boundVerticalScrollbarPointerUp = bind(this, this.handleVerticalScrollbarPointerUp);
    this._boundVerticalScrollbarWheel = bind(this, this.handleVerticalScrollbarWheel);
    this._boundHorizontalScrollbarPointerDown = bind(this, this.handleHorizontalScrollbarPointerDown);
    this._boundHorizontalScrollbarPointerMove = bind(this, this.handleHorizontalScrollbarPointerMove);
    this._boundHorizontalScrollbarPointerUp = bind(this, this.handleHorizontalScrollbarPointerUp);
    this._boundFixedPaneWheel = bind(this, this.handleFixedPaneWheel);
    this._boundFixedPaneTouchStart = bind(this, this.handleFixedPaneTouchStart);
    this._boundFixedPaneTouchEnd = bind(this, this.handleFixedPaneTouchEnd);
    this._boundEditorBeforeInput = bind(this, this.handleEditorBeforeInput);
    this._boundEditorInput = bind(this, this.handleEditorInput);
    this._boundEditorCopy = bind(this, this.handleEditorCopy);
    this._boundHeaderSearchBeforeInput = bind(this, this.handleHeaderSearchBeforeInput);
    this._boundHeaderSearchInput = bind(this, this.handleHeaderSearchInput);
    this._boundHeaderSearchCompositionStart = bind(this, this.handleHeaderSearchCompositionStart);
    this._boundHeaderSearchCompositionEnd = bind(this, this.handleHeaderSearchCompositionEnd);
    this._boundEditorTriggerClick = bind(this, this.handleEditorTriggerClick);
    this._boundFilterMenuClick = bind(this, this.handleFilterMenuClick);
    this._boundFilterMenuViewportChange = bind(this, this.handleFilterMenuViewportChange);
    this._boundExcelFilterMenuInput = bind(this, this.handleExcelFilterMenuInput);
    this._boundColumnChooserChange = bind(this, this.handleColumnChooserChange);
    this._boundTopLeftMenuClick = bind(this, this.handleTopLeftMenuClick);
    this._boundPaginationClick = bind(this, this.handlePaginationClick);
    this._boundPaginationChange = bind(this, this.handlePaginationChange);
    this._boundPaginationKeyDown = bind(this, this.handlePaginationKeyDown);
    this._boundDocumentMouseDown = bind(this, this.handleDocumentMouseDown);
    this._boundFullscreenChange = bind(this, this.handleFullscreenChange);
    this._boundBusyEvent = bind(this, this.blockBusyEvent);
    //2026.10.22 by codex, resize must refresh star layout before the scheduled view render.
    this._boundResize = bind(this, function() {
      this._starSizingLayoutPending = this._hasStarColumns === true;
      this.invalidate();
    });

    this.setColumns(this.options.columns || [], true);
    this.applyInitialFilterRules(this.options.filterRules);
    this.setItemsSource(this.options.itemsSource || [], true);
    this.createWijmoEvents();
    this.bindOptionEvents();
    this.createDom();
    this.applyStopNavigation();
    this.datePopup = new DatePopup({
      className: 'fui-grid-date-popup',
      theme: 'inherit',
      themeSource: this.root,
      containsTarget: function(target) {
        return self.editor === target ||
          (self.editorIconHost && self.editorIconHost.contains(target)) ||
          Boolean(closest(target, 'fg-header-search-icons'));
      },
      onSelect: function(date) {
        self.applyDateboxTargetDate(date);
      },
      onHide: function() {
        self.dateboxTarget = null;
      }
    });
    this.dateboxPanel = this.datePopup.panel;
    this.comboPopup = new ComboPopup({
      className: 'fui-grid-combo-popup',
      containsTarget: function(target) {
        return self.editor === target ||
          (self.editorIconHost && self.editorIconHost.contains(target)) ||
          Boolean(closest(target, 'fg-header-search-icons'));
      },
      onSelect: function(descriptor, index) {
        self.selectComboboxOption(index);
      },
      onActiveChange: function(index) {
        self.comboboxActiveIndex = index;
      },
      onHide: function() {
        self.comboboxTarget = null;
        self.comboboxActiveIndex = -1;
      }
    });
    this.comboboxPanel = this.comboPopup.panel;
    this.colorPopup = new ColorPopup({
      className: 'fui-grid-color-popup',
      normalize: normalizeColorValue,
      clearText: this.getText('aria.colorClear'),
      closeOnSelect: true,
      containsTarget: function(target) {
        return self.editor === target ||
          (self.editorIconHost && self.editorIconHost.contains(target)) ||
          Boolean(closest(target, 'fg-header-search-icons'));
      },
      onSelect: function(value) {
        var target = self.getColorTarget();
        self.applyColorValueToTarget(value);
        if (target && target.input) {
          target.input.focus();
        }
      },
      onHide: function() {
        self.colorTarget = null;
      }
    });
    this.colorPanel = this.colorPopup.panel;
    this.applyLocaleToDom();
    this.bindDomEvents();
    this.bindRowDragEvents();
    this.refresh();
    registerControl(this.host, this);
    this.syncSelectionFromCollectionView();
    if (this.options.remote === true) {
      //2026.12.14 by codex, Only the initial request may restore focus, even if a loader starts another request.
      initialLoadSeq = this._remoteLoadSeq;
      initialLoad = this.load();
      if (this._remoteLoadSeq !== initialLoadSeq) {
        initialLoadSeq += 1;
      }
      initialLoad.then(function() {
        if (!self.disposed && self._remoteLoadSeq === initialLoadSeq) {
          self.focusInitialHeaderSearchInput();
        }
      });
    } else {
      this.focusInitialHeaderSearchInput();
    }
  }

  FabGrid.prototype = Object.create(Control.prototype);
  FabGrid.prototype.constructor = FabGrid;
  Object.defineProperty(FabGrid, 'name', {
    configurable: true,
    value: 'FabGrid'
  });

  function supportsScrollLinkedHorizontal() {
    return typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('animation-timeline: scroll()') &&
      CSS.supports('scroll-timeline-name: --fg-horizontal-scroll') &&
      CSS.supports('timeline-scope: --fg-horizontal-scroll');
  }

  function measureNativeScrollbarGutters() {
    var probe;
    var content;
    var gutters = { width: 0, height: 0 };
    if (!document.body) {
      return gutters;
    }
    probe = document.createElement('div');
    content = document.createElement('div');
    probe.style.cssText = 'position:absolute;top:-9999px;left:-9999px;width:100px;height:100px;overflow:scroll;visibility:hidden;';
    content.style.cssText = 'width:200px;height:200px;';
    probe.appendChild(content);
    document.body.appendChild(probe);
    gutters.width = Math.max(0, probe.offsetWidth - probe.clientWidth);
    gutters.height = Math.max(0, probe.offsetHeight - probe.clientHeight);
    probe.remove();
    return gutters;
  }

  function findClosestGridElement(target, classNames, boundary) {
    var node = target && target.nodeType === 1 ? target : target ? target.parentElement : null;
    var i;
    while (node) {
      if (node.classList) {
        for (i = 0; i < classNames.length; i += 1) {
          if (node.classList.contains(classNames[i])) {
            return node;
          }
        }
      }
      if (node === boundary) {
        break;
      }
      node = node.parentElement;
    }
    return null;
  }

  function findClosestGridAttribute(target, name, boundary) {
    var node = target && target.nodeType === 1 ? target : target ? target.parentElement : null;
    while (node) {
      if (typeof node.hasAttribute === 'function' && node.hasAttribute(name)) {
        return node;
      }
      if (node === boundary) {
        break;
      }
      node = node.parentElement;
    }
    return null;
  }

  function isFiniteNumber(value) {
    return typeof value === 'number' && isFinite(value);
  }

  function getHitTestTarget(point, y) {
    var clientX;
    var clientY;
    if (point && point.target) {
      return point.target;
    }
    if (point && point.nodeType) {
      return point;
    }
    if (typeof document === 'undefined' || typeof document.elementFromPoint !== 'function') {
      return null;
    }
    if (typeof point === 'number') {
      clientX = point - (typeof window !== 'undefined' ? window.pageXOffset || 0 : 0);
      clientY = Number(y) - (typeof window !== 'undefined' ? window.pageYOffset || 0 : 0);
    } else if (point && typeof point === 'object') {
      clientX = point.clientX == null ? Number(point.x) - (typeof window !== 'undefined' ? window.pageXOffset || 0 : 0) : Number(point.clientX);
      clientY = point.clientY == null ? Number(point.y) - (typeof window !== 'undefined' ? window.pageYOffset || 0 : 0) : Number(point.clientY);
    }
    return isFiniteNumber(clientX) && isFiniteNumber(clientY) ? document.elementFromPoint(clientX, clientY) : null;
  }

  function getHitTestPoint(point, target) {
    var rect;
    var pageXOffset = typeof window !== 'undefined' ? window.pageXOffset || 0 : 0;
    var pageYOffset = typeof window !== 'undefined' ? window.pageYOffset || 0 : 0;
    if (point && point.pageX != null && point.pageY != null) {
      return { x: Number(point.pageX), y: Number(point.pageY) };
    }
    if (point && point.clientX != null && point.clientY != null) {
      return { x: Number(point.clientX) + pageXOffset, y: Number(point.clientY) + pageYOffset };
    }
    if (point && point.x != null && point.y != null) {
      return { x: Number(point.x), y: Number(point.y) };
    }
    if (target && typeof target.getBoundingClientRect === 'function') {
      rect = target.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2 + pageXOffset,
        y: rect.top + rect.height / 2 + pageYOffset
      };
    }
    return { x: 0, y: 0 };
  }

  function createEmptyHitTestInfo(grid, target, point) {
    return {
      grid: grid,
      panel: null,
      cellType: CellType.None,
      row: -1,
      col: -1,
      viewCol: -1,
      column: null,
      range: null,
      target: target || null,
      point: point,
      isSearchRow: false,
      edgeTop: false,
      edgeRight: false,
      edgeBottom: false,
      edgeLeft: false,
      edgeFarTop: false,
      edgeFarRight: false,
      edgeFarBottom: false,
      edgeFarLeft: false
    };
  }

  FabGrid.prototype.on = function(name, handler) {
    name = getCanonicalGridEventName(name);
    if (typeof handler !== 'function') {
      return this;
    }
    if (!this.events[name]) {
      this.events[name] = [];
    }
    this.events[name].push(handler);
    return this;
  };

  FabGrid.prototype.off = function(name, handler) {
    name = getCanonicalGridEventName(name);
    var list = this.events[name];
    var i;
    if (!list) {
      return this;
    }
    for (i = list.length - 1; i >= 0; i -= 1) {
      if (list[i] === handler) {
        list.splice(i, 1);
      }
    }
    return this;
  };

  FabGrid.prototype.emit = function(name, detail) {
    var eventName = getCanonicalGridEventName(name);
    var definition = getGridEventDefinition(eventName);
    var list = this.events[eventName];
    var wijmoEvent = this.wijmoEvents ? this.wijmoEvents[eventName] : null;
    var i;
    detail = prepareGridEventArgs(this, eventName, detail);
    if (!definition.cancelable) {
      detail.cancel = false;
    }
    if (list) {
      list = list.slice();
      for (i = 0; i < list.length; i += 1) {
        if (list[i].call(this, this, detail) === false && definition.cancelable) {
          detail.cancel = true;
        }
        if (!definition.cancelable) {
          detail.cancel = false;
        }
      }
    }
    if (wijmoEvent && wijmoEvent.raise(this, detail) === false) {
      detail.cancel = true;
    }
    if (!definition.cancelable) {
      detail.cancel = false;
    }
    if (name === 'selectionChanged' && typeof this.syncCollectionViewCurrentFromSelection === 'function') {
      this.syncCollectionViewCurrentFromSelection();
    }
    return detail.cancel !== true;
  };

  FabGrid.prototype.createWijmoEvents = function() {
    var names = Object.keys(GRID_EVENT_DEFINITIONS);
    var definition;
    var i;
    var event;
    for (i = 0; i < names.length; i += 1) {
      definition = GRID_EVENT_DEFINITIONS[names[i]];
      if (definition.aliasOf) {
        continue;
      }
      event = createWijmoEvent(this, names[i], definition);
      this.wijmoEvents[names[i]] = event;
      this[names[i]] = event;
    }
    for (i = 0; i < names.length; i += 1) {
      definition = GRID_EVENT_DEFINITIONS[names[i]];
      if (!definition.aliasOf) {
        continue;
      }
      event = this.wijmoEvents[definition.aliasOf];
      this.wijmoEvents[names[i]] = event;
      this[names[i]] = event;
    }
  };

  FabGrid.prototype.bindOptionEvent = function(name) {
    var event = this.wijmoEvents ? this.wijmoEvents[name] : null;
    var handler = this.options ? this.options[name] : null;
    if (event && typeof event.addHandler === 'function' && typeof handler === 'function') {
      event.addHandler(handler, this);
    }
  };

  FabGrid.prototype.bindOptionEvents = function() {
    var name;
    for (name in this.wijmoEvents) {
      if (Object.prototype.hasOwnProperty.call(this.wijmoEvents, name)) {
        this.bindOptionEvent(name);
      }
    }
  };

  FabGrid.prototype.handleFocusIn = function(event) {
    var previousTarget = event.relatedTarget;
    if (typeof this.activateKeyboardEventOwner === 'function') {
      this.activateKeyboardEventOwner(event);
    }
    if (!this.containsFocusTarget(previousTarget)) {
      this.emit('gotFocus', {
        originalEvent: event,
        relatedTarget: previousTarget || null
      });
    }
  };

  FabGrid.prototype.containsFocusTarget = function(target) {
    var containers = [
      this.root,
      this.dateboxPanel,
      this.comboboxPanel,
      this.comboGridPanel,
      this.colorPanel
    ];
    var i;
    if (!target) {
      return false;
    }
    for (i = 0; i < containers.length; i += 1) {
      if (containers[i] &&
          (containers[i] === target ||
            (typeof containers[i].contains === 'function' && containers[i].contains(target)))) {
        return true;
      }
    }
    return false;
  };

  FabGrid.prototype.handleFocusOut = function(event) {
    var nextTarget = event.relatedTarget;
    if (this.containsFocusTarget(nextTarget)) {
      return;
    }
    if (this._allowEditorFocusOut > 0) {
      this.emit('lostFocus', {
        originalEvent: event,
        relatedTarget: nextTarget || null
      });
      return;
    }
    if (this.editing) {
      if (this.finishEditing(true, { restoreFocus: false }) === false) {
        if (this.editor && typeof this.editor.focus === 'function') {
          this.editor.focus();
        }
        return;
      }
    }
    this.emit('lostFocus', {
      originalEvent: event,
      relatedTarget: nextTarget || null
    });
  };

  FabGrid.prototype.setLocale = function(locale, messages, silent) {
    this.options.locale = normalizeLocaleName(locale || this.options.locale || getDefaultLocaleName());
    this.options.messages = messages || this.options.messages || null;
    this.locale = this.options.locale;
    this.messages = createLocaleMessages(this.locale, this.options.messages);
    if (!silent && this.root) {
      this.applyLocaleToDom();
      if (this.dateboxPanel && window.getComputedStyle(this.dateboxPanel).display !== 'none') {
        this.renderDateboxPanel();
      }
    if (this.filterMenuColumn && this.isFilterMenuOpen()) {
      this.renderFilterMenu(this.filterMenuColumn);
      if (getActiveFilterMode(this.options) === FILTER_MODE_EXCEL) {
        this.portalExcelFilterMenu();
      }
      this.positionFilterMenu(this.filterMenuAnchor);
    }
    if (this.isColumnChooserOpen()) {
      this.renderColumnChooser();
      this.positionColumnChooser(this.columnChooserAnchor);
    }
    if (this.isTopLeftMenuOpen()) {
      this.renderActiveTopLeftMenu();
      if (this.topLeftMenuAnchor) {
        this.positionTopLeftMenu(this.topLeftMenuAnchor.clientX, this.topLeftMenuAnchor.clientY);
      }
    }
    this.render();
    }
  };

  FabGrid.prototype.getText = function(path, data) {
    return formatLocaleText(getLocaleValue(this.messages, path), data);
  };

  FabGrid.prototype.createDom = function() {
    var root = document.createElement('div');
    root.className = 'fg-root' +
      (this.useScrollLinkedHorizontal ? ' fg-scroll-linked-horizontal' : '');
    root.tabIndex = 0;
    root.setAttribute('role', 'grid');

    root.innerHTML =
      '<div class="fg-header">' +
        '<div class="fg-row-header-top"></div>' +
        '<div class="fg-selection-top"></div>' +
        '<div class="fg-header-frozen"></div>' +
        '<div class="fg-header-frozen-right"></div>' +
        '<div class="fg-header-scroll"><div class="fg-header-canvas"></div></div>' +
      '</div>' +
      '<div class="fg-body">' +
        '<div class="fg-body-scroll">' +
          '<div class="fg-size-layer"></div>' +
          '<div class="fg-cell-layer"></div>' +
        '</div>' +
        '<div class="fg-scrollbar-v"><div class="fg-scrollbar-v-track"><div class="fg-scrollbar-v-thumb"></div></div></div>' +
        '<div class="fg-scrollbar-h"><div class="fg-scrollbar-h-track"><div class="fg-scrollbar-h-thumb"></div></div></div>' +
        '<div class="fg-row-header-pane"><div class="fg-row-header-layer"></div></div>' +
        '<div class="fg-selection-pane"><div class="fg-selection-layer"></div></div>' +
        '<div class="fg-frozen-pane"><div class="fg-frozen-layer"></div></div>' +
        '<div class="fg-frozen-pane-right"><div class="fg-frozen-layer-right"></div></div>' +
        '<input class="fg-editor textbox-f" type="text">' +
        '<div class="fg-editor-icons"><button class="fg-editor-trigger" type="button"></button></div>' +
        '<div class="fg-invalid-tip" role="tooltip"></div>' +
        '<div class="fg-busy-overlay" aria-live="polite"><div class="fg-busy-panel"><span class="fg-busy-spinner"></span><span class="fg-busy-text"></span></div></div>' +
      '</div>' +
      '<div class="fg-filter-menu" role="menu"></div>' +
      '<div class="fg-top-left-menu" role="menu"></div>' +
      '<div class="fg-column-chooser" role="dialog"></div>' +
      '<div class="fg-footer">' +
        '<div class="fg-footer-row-header"></div>' +
        '<div class="fg-footer-selection"></div>' +
        '<div class="fg-footer-frozen"></div>' +
        '<div class="fg-footer-frozen-right"></div>' +
        '<div class="fg-footer-scroll"><div class="fg-footer-canvas"></div></div>' +
      '</div>' +
      '<div class="fg-pager"><div class="fg-pagination"></div></div>' +
      '<div class="fg-remote-load-mask" aria-live="polite"><div class="fg-remote-load-panel"><span class="fg-remote-load-spinner pagination-loading"></span><span class="fg-remote-load-text"></span></div></div>';

    this.host.innerHTML = '';
    this.host.appendChild(root);

    this.root = root;
    this.header = root.querySelector('.fg-header');
    this.rowHeaderTop = root.querySelector('.fg-row-header-top');
    this.selectionTop = root.querySelector('.fg-selection-top');
    this.headerFrozen = root.querySelector('.fg-header-frozen');
    this.headerFrozenRight = root.querySelector('.fg-header-frozen-right');
    this.headerScroll = root.querySelector('.fg-header-scroll');
    this.headerCanvas = root.querySelector('.fg-header-canvas');
    this.body = root.querySelector('.fg-body');
    this.bodyScroll = root.querySelector('.fg-body-scroll');
    this.sizeLayer = root.querySelector('.fg-size-layer');
    this.cellLayer = root.querySelector('.fg-cell-layer');
    this.verticalScrollbar = root.querySelector('.fg-scrollbar-v');
    this.verticalScrollbarTrack = root.querySelector('.fg-scrollbar-v-track');
    this.verticalScrollbarThumb = root.querySelector('.fg-scrollbar-v-thumb');
    this.horizontalScrollbar = root.querySelector('.fg-scrollbar-h');
    this.horizontalScrollbarTrack = root.querySelector('.fg-scrollbar-h-track');
    this.horizontalScrollbarThumb = root.querySelector('.fg-scrollbar-h-thumb');
    this.rowHeaderPane = root.querySelector('.fg-row-header-pane');
    this.rowHeaderLayer = root.querySelector('.fg-row-header-layer');
    this.selectionPane = root.querySelector('.fg-selection-pane');
    this.selectionLayer = root.querySelector('.fg-selection-layer');
    this.frozenPane = root.querySelector('.fg-frozen-pane');
    this.frozenLayer = root.querySelector('.fg-frozen-layer');
    this.frozenRightPane = root.querySelector('.fg-frozen-pane-right');
    this.frozenRightLayer = root.querySelector('.fg-frozen-layer-right');
    this.editor = root.querySelector('.fg-editor');
    this.editorIconHost = root.querySelector('.fg-editor-icons');
    this.editorTrigger = root.querySelector('.fg-editor-trigger');
    this.filterMenu = root.querySelector('.fg-filter-menu');
    this.topLeftMenu = root.querySelector('.fg-top-left-menu');
    this.columnChooser = root.querySelector('.fg-column-chooser');
    this.invalidTip = root.querySelector('.fg-invalid-tip');
    this.footer = root.querySelector('.fg-footer');
    this.footerRowHeader = root.querySelector('.fg-footer-row-header');
    this.footerSelection = root.querySelector('.fg-footer-selection');
    this.footerFrozen = root.querySelector('.fg-footer-frozen');
    this.footerFrozenRight = root.querySelector('.fg-footer-frozen-right');
    this.footerScroll = root.querySelector('.fg-footer-scroll');
    this.footerCanvas = root.querySelector('.fg-footer-canvas');
    this.busyOverlay = root.querySelector('.fg-busy-overlay');
    this.busyText = root.querySelector('.fg-busy-text');
    this._pagerElement = root.querySelector('.fg-pager');
    this._paginationElement = root.querySelector('.fg-pagination');
    this.pager = this._pagerElement;
    this.pagination = this._paginationElement;
    this.remoteLoadMask = root.querySelector('.fg-remote-load-mask');
    this.remoteLoadText = root.querySelector('.fg-remote-load-text');
    this.syncHeaderLayout();
    this.applyLocaleToDom();
    this.applyThemeOptions();
  };

  FabGrid.prototype.applyLocaleToDom = function() {
    if (this.editor) {
      this.editor.setAttribute('aria-label', this.getText('aria.cellEditor'));
    }
    if (this.editorTrigger) {
      this.editorTrigger.setAttribute('aria-label', this.getEditorTriggerLabel());
    }
    if (this._editorTextClear) {
      this._editorTextClear.title = this.getText('filter.clear');
      this._editorTextClear.setAttribute('aria-label', this._editorTextClear.title);
    }
    if (this.editorSpinnerIncrease && this.editorConfig) {
      var spinnerOptions = this.editorConfig.options || {};
      this.editorSpinnerIncrease.title = spinnerOptions.increaseValueText || this.getText('aria.increaseValue');
      this.editorSpinnerIncrease.setAttribute('aria-label', this.editorSpinnerIncrease.title);
      this.editorSpinnerDecrease.title = spinnerOptions.decreaseValueText || this.getText('aria.decreaseValue');
      this.editorSpinnerDecrease.setAttribute('aria-label', this.editorSpinnerDecrease.title);
    }
    if (this.dateboxPanel) {
      this.dateboxPanel.setAttribute('aria-label', this.getText('aria.datePicker'));
    }
    if (this.comboboxPanel) {
      this.comboboxPanel.setAttribute('aria-label', this.getText('aria.comboBoxOptions'));
    }
    if (this.comboPopup) {
      this.comboPopup.setOptions({
        ariaLabel: this.getText('aria.comboBoxOptions'),
        emptyText: this.getText('combobox.emptyText')
      });
    }
    if (this.editorConfig && this.editorConfig.type === 'combogrid') this.syncComboGridEditorLocale();
    if (this.colorPanel) {
      this.colorPanel.setAttribute('aria-label', this.getText('aria.colorPicker'));
    }
    if (this.colorPopup) {
      this.colorPopup.setOptions({
        ariaLabel: this.getText('aria.colorPicker'),
        clearText: this.getText('aria.colorClear')
      });
    }
    if (this.columnChooser) {
      this.columnChooser.setAttribute('aria-label', this.getText('aria.columnChooser'));
    }
    if (this.topLeftMenu) {
      this.topLeftMenu.setAttribute('aria-label', this.getText('topLeftMenu.ariaLabel'));
    }
    if (this._paginationElement) {
      this._paginationElement.setAttribute('aria-label', this.getText('pagination.ariaLabel'));
    }
  };

  FabGrid.prototype.getEditorTriggerLabel = function() {
    if (this.editorIconConfigs && this.editorIconConfigs.length) {
      return this.editorIconConfigs[0].ariaLabel || this.editorIconConfigs[0].label || this.editorIconConfigs[0].title || this.getText('aria.cellEditor');
    }
    if (this.editorConfig && (this.editorConfig.type === 'combo' || this.editorConfig.type === 'combogrid')) {
      return this.getText('aria.openComboBox');
    }
    if (this.editorConfig && this.editorConfig.type === 'color') {
      return this.getText('aria.openColorPicker');
    }
    return this.getText('aria.openDatePicker');
  };

  FabGrid.prototype.applyThemeOptions = function() {
    if (this.root) {
      this.root.style.setProperty('--fg-active-cell-border', Math.max(0, toNumber(this.options.activeCellBorder, 1)) + 'px');
    }
  };

  FabGrid.prototype.applyStopNavigation = function() {
    var stopped = this._stopNavigation === true;
    this.options.stopNavigation = stopped;
    if (!this.root) {
      return;
    }
    this.root.classList.toggle('fg-navigation-stopped', stopped);
    if (!stopped) {
      return;
    }
    this.fixedPaneTouchTap = null;
    this.cellRangeDragState = null;
    if (this.cellRangeAutoScrollRaf) {
      cancelAnimationFrame(this.cellRangeAutoScrollRaf);
      this.cellRangeAutoScrollRaf = 0;
    }
    this.verticalScrollbarDrag = null;
    this.horizontalScrollbarDrag = null;
    this.root.classList.remove('fg-scrollbar-v-dragging');
    this.root.classList.remove('fg-scrollbar-h-dragging');
    this.unbindVerticalScrollbarDragEvents();
    this.unbindHorizontalScrollbarDragEvents();
  };

  FabGrid.prototype.bindDomEvents = function() {
    this.bodyScroll.addEventListener('scroll', this._boundScroll);
    this.verticalScrollbar.addEventListener('pointerdown', this._boundVerticalScrollbarPointerDown);
    this.verticalScrollbar.addEventListener('wheel', this._boundVerticalScrollbarWheel, { passive: false });
    this.horizontalScrollbar.addEventListener('pointerdown', this._boundHorizontalScrollbarPointerDown);
    this.root.addEventListener('click', this._boundClick);
    this.root.addEventListener('pointerdown', this._boundFilterMenuClick, true);
    this.root.addEventListener('mousedown', this._boundFilterMenuClick, true);
    this.root.addEventListener('dblclick', this._boundDblClick);
    this.root.addEventListener('contextmenu', this._boundContextMenu);
    this.root.addEventListener('keydown', this._boundKeyDown);
    this.root.addEventListener('focusin', this._boundFocusIn);
    this.root.addEventListener('focusout', this._boundFocusOut);
    this.dateboxPanel.addEventListener('focusout', this._boundFocusOut);
    this.comboboxPanel.addEventListener('focusout', this._boundFocusOut);
    this.colorPanel.addEventListener('focusout', this._boundFocusOut);
    this.root.addEventListener('mousemove', this._boundMouseMove);
    this.root.addEventListener('mouseleave', this._boundMouseLeave);
    this.root.addEventListener('pointerdown', this._boundPointerDown);
    this.root.addEventListener('wheel', this._boundFixedPaneWheel, { passive: false });
    this.root.addEventListener('touchstart', this._boundFixedPaneTouchStart, { passive: true });
    this.root.addEventListener('touchend', this._boundFixedPaneTouchEnd, { passive: true });
    this.root.addEventListener('touchcancel', this._boundFixedPaneTouchEnd, { passive: true });
    this.root.addEventListener('wheel', this._boundBusyEvent, { passive: false });
    this.root.addEventListener('touchmove', this._boundBusyEvent, { passive: false });
    this.bindEditorEvents(this.editor);
    this.header.addEventListener('beforeinput', this._boundHeaderSearchBeforeInput);
    this.header.addEventListener('input', this._boundHeaderSearchInput);
    this.header.addEventListener('compositionstart', this._boundHeaderSearchCompositionStart);
    this.header.addEventListener('compositionend', this._boundHeaderSearchCompositionEnd);
    this.editorIconHost.addEventListener('click', this._boundEditorTriggerClick);
    this.filterMenu.addEventListener('pointerdown', this._boundFilterMenuClick, true);
    this.filterMenu.addEventListener('mousedown', this._boundFilterMenuClick, true);
    this.filterMenu.addEventListener('click', this._boundFilterMenuClick);
    this.filterMenu.addEventListener('keydown', this._boundKeyDown);
    this.filterMenu.addEventListener('input', this._boundExcelFilterMenuInput);
    this.filterMenu.addEventListener('change', this._boundExcelFilterMenuInput);
    this.columnChooser.addEventListener('change', this._boundColumnChooserChange);
    this.topLeftMenu.addEventListener('click', this._boundTopLeftMenuClick);
    this._paginationElement.addEventListener('click', this._boundPaginationClick);
    this._paginationElement.addEventListener('change', this._boundPaginationChange);
    this._paginationElement.addEventListener('keydown', this._boundPaginationKeyDown);
    document.addEventListener('fullscreenchange', this._boundFullscreenChange);
    document.addEventListener('webkitfullscreenchange', this._boundFullscreenChange);
    if (typeof ResizeObserver !== 'function') {
      window.addEventListener('resize', this._boundResize);
    }
    this.bindResizeObserver();
  };

  FabGrid.prototype.bindEditorEvents = function(editor) {
    if (!editor) {
      return;
    }
    editor.addEventListener('beforeinput', this._boundEditorBeforeInput);
    editor.addEventListener('input', this._boundEditorInput);
    editor.addEventListener('copy', this._boundEditorCopy);
  };

  FabGrid.prototype.unbindEditorEvents = function(editor) {
    if (!editor) {
      return;
    }
    editor.removeEventListener('beforeinput', this._boundEditorBeforeInput);
    editor.removeEventListener('input', this._boundEditorInput);
    editor.removeEventListener('copy', this._boundEditorCopy);
  };

  FabGrid.prototype._isHostLayoutHidden = function() {
    return !!(
      this.host &&
      typeof this.host.getClientRects === 'function' &&
      this.host.getClientRects().length === 0
    );
  };

  FabGrid.prototype.bindResizeObserver = function() {
    var self = this;
    if (this._resizeObserver || typeof ResizeObserver !== 'function') {
      return;
    }
    this._resizeObserver = new ResizeObserver(function(entries) {
      var entry = entries && entries[0];
      var rect = entry && entry.contentRect;
      if (rect && (rect.width <= 0 || rect.height <= 0)) {
        return;
      }
      self._starSizingLayoutPending = self._hasStarColumns === true;
      self.invalidate();
    });
    this._resizeObserver.observe(this.host);
  };

  FabGrid.prototype.unbindResizeObserver = function() {
    if (!this._resizeObserver) {
      return;
    }
    this._resizeObserver.disconnect();
    this._resizeObserver = null;
  };























  function defineColumnInternalProperty(target, name, value) {
    Object.defineProperty(target, name, {
      configurable: true,
      enumerable: false,
      writable: true,
      value: value
    });
  }

  function createColumn(grid, definition, parent, depth) {
    var col = mergeOptions({
      binding: '',
      header: '',
      width: grid.options.columnMinWidth,
      align: '',
      dataType: 'string',
      visible: true,
      cssClass: null,
      formatter: null,
      cellTemplate: null,
      footer: null,
      footerFormatter: null,
      aggregate: null,
      editor: null,
      charcase: '',
      thousandsSeparator: null,
      mask: '',
      autoUnmask: false,
      maskValueIncludesLiterals: null,
      multiLine: false,
      isReadOnly: false,
      isRequired: false,
      stayOnInvalid: false,
      allowSorting: true,
      allowResizing: true
    }, definition);
    if (Object.prototype.hasOwnProperty.call(col, 'readOnly')) {
      delete col.readOnly;
    }
    if (Object.prototype.hasOwnProperty.call(col, 'isVisible')) {
      delete col.isVisible;
    }
    if (Object.prototype.hasOwnProperty.call(col, 'minWidth')) {
      delete col.minWidth;
    }
    col.multiLine = col.multiLine === true;
    col.stayOnInvalid = col.stayOnInvalid === true;
    col.allowResizing = col.allowResizing !== false;
    col.charcase = editorDefinitions.text && typeof editorDefinitions.text.normalizeCharcase === 'function' ?
      editorDefinitions.text.normalizeCharcase(col.charcase) : '';
    col.isReadOnly = col.isReadOnly === true;
    defineColumnCellTemplate(grid, col, col.cellTemplate);
    col.editor = normalizeEditorConfig(col.editor, col);
    normalizeColumnMaskOptions(col, definition);
    col._index = grid.columns.length;
    col._width = Math.max(1, toNumber(col.width, grid.options.columnMinWidth));
    //2026.10.22 by codex, expose resolved pixels without replacing the configured star width.
    Object.defineProperty(col, 'renderWidth', {
      configurable: true,
      enumerable: true,
      get: function() {
        return col.visible === false ? 0 : col._width;
      }
    });
    defineColumnInternalProperty(col, '_headerParent', parent);
    defineColumnInternalProperty(col, '_headerDepth', depth);
    defineColumnInternalProperty(col, '_starSized', false);
    grid.columns.push(col);
    grid._columnHeaderDepth = Math.max(grid._columnHeaderDepth, depth + 1);
    while (parent) {
      parent._leaves.push(col);
      parent = parent._headerParent;
    }
    return col;
  }

  FabGrid.prototype._isColumnResizable = function(column) {
    return !!column && column.allowResizing !== false;
  };

  function createColumnGroup(grid, definition, parent, depth) {
    var group = mergeOptions({
      header: '',
      align: ''
    }, definition);
    var definitions = Array.isArray(definition.columns) ? definition.columns : [];
    var i;
    var child;
    group.columns = [];
    defineColumnInternalProperty(group, '_headerParent', parent);
    defineColumnInternalProperty(group, '_headerDepth', depth);
    defineColumnInternalProperty(group, '_leaves', []);
    defineColumnInternalProperty(group, '_visibleViewStart', -1);
    defineColumnInternalProperty(group, '_visibleViewEnd', -1);
    grid._columnHeaderGroups.push(group);
    for (i = 0; i < definitions.length; i += 1) {
      child = normalizeColumnDefinition(grid, definitions[i], group, depth + 1);
      if (child) {
        group.columns.push(child);
      }
    }
    if (!group._leaves.length) {
      grid._columnHeaderGroups.splice(grid._columnHeaderGroups.indexOf(group), 1);
      return null;
    }
    return group;
  }

  function normalizeColumnDefinition(grid, definition, parent, depth) {
    if (!definition || typeof definition !== 'object') {
      return null;
    }
    if (Array.isArray(definition.columns)) {
      return createColumnGroup(grid, definition, parent, depth);
    }
    return createColumn(grid, definition, parent, depth);
  }

  FabGrid.prototype.setColumns = function(columns, silent) {
    var definitions = Array.isArray(columns) ? columns : [];
    var previousColumns = this.columns;
    var previousHeaderTree = this._columnHeaderTree;
    var previousHeaderGroups = this._columnHeaderGroups;
    var previousHeaderDepth = this._columnHeaderDepth;
    var previousVisibleHeaderDepth = this._visibleColumnHeaderDepth;
    var previousExcelFilterValueCache = this.excelFilterValueCache;
    var i;
    var normalized;
    this.columns = [];
    this._columnHeaderTree = [];
    this._columnHeaderGroups = [];
    this._columnHeaderDepth = 1;
    this._visibleColumnHeaderDepth = 1;
    this.excelFilterValueCache = createDictionary();
    for (i = 0; i < definitions.length; i += 1) {
      normalized = normalizeColumnDefinition(this, definitions[i], null, 0);
      if (normalized) {
        this._columnHeaderTree.push(normalized);
      }
    }
    if (this.updateLayout() === false) {
      this.columns = previousColumns;
      this._columnHeaderTree = previousHeaderTree;
      this._columnHeaderGroups = previousHeaderGroups;
      this._columnHeaderDepth = previousHeaderDepth;
      this._visibleColumnHeaderDepth = previousVisibleHeaderDepth;
      this.excelFilterValueCache = previousExcelFilterValueCache;
      return false;
    }
    this._footerCellValues = [];
    if (!silent) {
      this.refresh();
    }
    return true;
  };

  function defineColumnCellTemplate(grid, column, initialValue) {
    var template = normalizeCellTemplate(initialValue);
    Object.defineProperty(column, 'cellTemplate', {
      configurable: true,
      enumerable: true,
      get: function() {
        return template;
      },
      set: function(value) {
        var normalized = normalizeCellTemplate(value);
        if (template === normalized) {
          return;
        }
        template = normalized;
        column._cellTemplateSource = null;
        column._cellTemplateRenderer = null;
        if (!grid.disposed && typeof grid.invalidate === 'function') {
          grid.invalidate();
        }
      }
    });
  }

  function normalizeCellTemplate(value) {
    return typeof value === 'function' || typeof value === 'string' ? value : null;
  }

  FabGrid.prototype.setColumnVisible = function(column, visible) {
    var target = column;
    var columnIndex;
    var previousVisible;
    var wasEditingTarget;
    if (typeof column !== 'object' || column == null) {
      columnIndex = FabGrid.prototype._getColumnIndex.call(this, column);
      target = columnIndex >= 0 ? this.columns[columnIndex] : null;
    }
    if (!target || this.columns.indexOf(target) < 0) {
      return false;
    }
    wasEditingTarget = this.editing && this.visibleColumns[this.editing.col] === target;
    previousVisible = target.visible;
    target.visible = visible !== false;
    if (this.updateLayout() === false) {
      target.visible = previousVisible;
      return false;
    }
    if (wasEditingTarget) {
      this.finishEditing(false);
    }
    this.clampSelection();
    this.refresh();
    this.emit('columnVisibilityChanged', {
      column: target,
      visible: target.visible !== false
    });
    return true;
  };

  FabGrid.prototype.setFrozenColumns = function(count) {
    this.options.frozenColumns = normalizeNonNegativeInteger(count, 0);
    this.refresh();
  };

  FabGrid.prototype.setFrozenRightColumns = function(count) {
    this.options.frozenRightColumns = normalizeNonNegativeInteger(count, 0);
    this.refresh();
  };

  FabGrid.prototype.setRowHeaderWidth = function(width) {
    this.options.rowHeaderWidth = Math.max(0, toNumber(width, DEFAULT_OPTIONS.rowHeaderWidth));
    this.refresh();
  };

  FabGrid.prototype.getRowCollection = function() {
    var grid = this;
    if (!this._rowCollection) {
      this._rowCollection = this.view.map(function(dataItem, index) {
        var RowType = grid.isRowGroup(dataItem) || grid.isRowGroupFooter(dataItem) ? GroupRow : Row;
        return new RowType(grid, index, dataItem);
      });
    }
    return this._rowCollection;
  };

  FabGrid.prototype.setShowRowHeaders = function(value) {
    var mode = normalizeRowHeaderMode(value);
    var changed = this.options.showRowHeaders !== mode;
    var previousMode = this.options.showRowHeaders;
    this.options.showRowHeaders = mode;
    if (this.updateLayout() === false) {
      this.options.showRowHeaders = previousMode;
      return false;
    }
    this.refresh();
    if (changed) {
      this.emit('rowHeaderModeChanged', {
        mode: mode,
        showRowHeaders: mode
      });
    }
    return true;
  };

  FabGrid.prototype.setShowFooter = function(value) {
    this.options.showFooter = value === true;
    this.refresh();
  };

  FabGrid.prototype.setAllowFiltering = function(value) {
    return FabGrid.prototype.setFilterMode.call(
      this,
      value === false ? false : DEFAULT_OPTIONS.filterMode
    );
  };

  FabGrid.prototype.setFilterMode = function(value) {
    var normalized = normalizeFilterMode(value);
    var previousMode = getActiveFilterMode(this.options);
    var nextMode = getActiveFilterMode({ filterMode: normalized });
    var changed = !areFilterModesEqual(this.options.filterMode, normalized);
    var hadFilter;
    if (!changed) {
      return false;
    }
    hadFilter = false;
    if (!hasFilterMode({ filterMode: normalized }, FILTER_MODE_SEARCH_ROW) ||
        (previousMode === FILTER_MODE_SEARCH_ROW && nextMode !== FILTER_MODE_SEARCH_ROW)) {
      hadFilter = hadFilter || this.hasColumnSearch === true;
      this.options.filterRules = [];
      this.columnSearchValues = {};
      this.columnSearchOperators = {};
      this.hasColumnSearch = false;
    }
    if (!hasFilterMode({ filterMode: normalized }, FILTER_MODE_EXCEL) ||
        (previousMode === FILTER_MODE_EXCEL && nextMode !== FILTER_MODE_EXCEL)) {
      hadFilter = hadFilter || hasExcelFilterEntries(this.excelFilters);
      this.excelFilters = {};
    }
    this.options.filterMode = normalized;
    this.options.allowFiltering = normalized !== false;
    this.cancelHeaderSearchTimer();
    this.hideFilterMenu();
    this.applyFilterChange(true, 'filterMode');
    if (typeof this.emit === 'function') {
      this.emit('filterModeChanged', {
        filterMode: normalized === false ? false : normalized.slice(),
        activeMode: nextMode,
        clearedFilter: hadFilter
      });
    }
    return true;
  };

  FabGrid.prototype.getFilterMode = function() {
    return this.options.filterMode === false ? false : this.options.filterMode.slice();
  };

  FabGrid.prototype._activateFilterMode = function(mode) {
    var modes = this.options.filterMode;
    if (!hasFilterMode(this.options, mode) || getActiveFilterMode(this.options) === mode) {
      return false;
    }
    return this.setFilterMode([mode].concat(modes.filter(function(item) {
      return item !== mode;
    })));
  };

  FabGrid.prototype.setEditMode = function(value) {
    var enabled = value === true;
    this.options.allowEditing = enabled;
    this.options.editOnSelect = enabled;
    if (!enabled) {
      this.finishEditing(false);
    }
    this.render();
  };

  FabGrid.prototype.setMultiSelectRows = function(value) {
    var previousValue = this.options.multiSelectRows;
    this.options.multiSelectRows = value === true;
    if (this.updateLayout() === false) {
      this.options.multiSelectRows = previousValue;
      return false;
    }
    if (!this.options.multiSelectRows) {
      this.selectedRowMap = {};
      this.resetSelectedItemSelection([]);
      if (this.rowSelection == null && this.view.length) {
        this.rowSelection = this.selection.row;
        this._rowSelectionCleared = false;
      }
    }
    this.refresh();
    return true;
  };

  FabGrid.prototype.setPage = function(pageNumber) {
    return this.selectPage(pageNumber, this.options.pageSize);
  };

  FabGrid.prototype.setPageSize = function(pageSize) {
    return this.selectPage(1, pageSize);
  };

  FabGrid.prototype.selectPage = function(pageNumber, pageSize) {
    var nextPageSize;
    var pageCount;
    var nextPageNumber;
    var args;
    nextPageSize = Math.max(1, Math.floor(toNumber(pageSize, this.options.pageSize)));
    pageCount = Math.max(1, Math.ceil(this.paginationTotal / nextPageSize));
    nextPageNumber = clamp(Math.floor(toNumber(pageNumber, 1)), 1, pageCount);
    args = {
      pageNumber: nextPageNumber,
      pageSize: nextPageSize,
      total: this.paginationTotal
    };
    if (this.emit('pageChanging', args) === false) {
      return false;
    }
    this.options.pageNumber = nextPageNumber;
    this.options.pageSize = nextPageSize;
    if (this.options.pager && typeof this.options.pager === 'object') {
      this.options.pager.pageNumber = nextPageNumber;
      this.options.pager.pageSize = nextPageSize;
    }
    if (this.options.remote === true) {
      this.resetVerticalScroll();
      this.renderPagination();
      return this.load().then(function(success) {
        if (success) {
          this.emit('pageChanged', Object.assign({}, args));
        }
        return success;
      }.bind(this));
    }
    this.applyView();
    this.resetVerticalScroll();
    this.refresh();
    this.emit('pageChanged', Object.assign({}, args));
    return true;
  };

  FabGrid.prototype.getPager = function() {
    return this._pagerElement || this.pager;
  };

  FabGrid.prototype.setHeaderDisplayMode = function(mode) {
    mode = normalizeHeaderDisplayMode(mode);
    this.options.headerDisplayMode = mode;
    this.headerDisplayMode = mode;
    if (this.root) {
      this.renderHeaders(this.columnRange);
    }
  };

  FabGrid.prototype.toggleHeaderDisplayMode = function() {
    this.setHeaderDisplayMode(this.headerDisplayMode === 'binding' ? 'header' : 'binding');
    return this.headerDisplayMode;
  };

  FabGrid.prototype.getHeaderDisplayMode = function() {
    return this.headerDisplayMode || 'header';
  };

  FabGrid.prototype.setHeaderCellStyle = function(binding, style) {
    var hasBinding = false;
    var normalizedStyle;
    var i;
    if (typeof binding !== 'string' || !binding || this.disposed) {
      return false;
    }
    for (i = 0; i < this.columns.length; i += 1) {
      if (this.columns[i].binding === binding) {
        hasBinding = true;
        break;
      }
    }
    if (!hasBinding) {
      return false;
    }
    if (style == null) {
      delete this.headerCellStyles[binding];
    } else {
      if (typeof style !== 'object' || Array.isArray(style)) {
        return false;
      }
      normalizedStyle = {};
      for (i in style) {
        if (Object.prototype.hasOwnProperty.call(style, i) && style[i] != null) {
          normalizedStyle[i] = style[i];
        }
      }
      this.headerCellStyles[binding] = normalizedStyle;
    }
    if (this.root) {
      this.renderHeaders(this.columnRange);
    }
    return true;
  };



















  FabGrid.prototype.cancelHeaderSearchTimer = function() {
    if (this.headerSearchTimer) {
      window.clearTimeout(this.headerSearchTimer);
      this.headerSearchTimer = 0;
    }
  };

  FabGrid.prototype.scheduleHeaderSearch = function(colIndex, selectionStart, selectionEnd) {
    var self = this;
    var delay = Math.max(0, toNumber(this.options.searchDelay, DEFAULT_OPTIONS.searchDelay));
    this.cancelHeaderSearchTimer();
    if (delay === 0) {
      this.applyHeaderSearch(colIndex, selectionStart, selectionEnd);
      return;
    }
    this.headerSearchTimer = window.setTimeout(function() {
      var activeInput = self.getActiveHeaderSearchInput();
      self.headerSearchTimer = 0;
      if (activeInput) {
        colIndex = toNumber(activeInput.getAttribute('data-col'), colIndex);
        selectionStart = activeInput.selectionStart;
        selectionEnd = activeInput.selectionEnd;
        self.applyHeaderSearch(colIndex, selectionStart, selectionEnd);
      } else {
        self.applyFilterChange(false, 'headerSearch');
      }
    }, delay);
  };

  FabGrid.prototype.refresh = function() {
    if (this.isUpdating) {
      this._updatePendingRefresh = true;
      return false;
    }
    if (this.emit('refreshing', {}) === false) {
      return false;
    }
    if (this.render() === false) {
      return false;
    }
    this.emit('refreshed', {});
    return true;
  };

  FabGrid.prototype.invalidate = function() {
    if (typeof this._invalidateFooterAggregateCache === 'function') {
      this._invalidateFooterAggregateCache();
    }
    if (typeof this.invalidateSearchCache === 'function') {
      this.invalidateSearchCache();
    }
    if (this.isUpdating) {
      this._updatePendingInvalidate = true;
      return;
    }
    this.scheduleRender(false);
  };

  FabGrid.prototype.beginUpdate = function() {
    if (!this.isUpdating) {
      this._updatePendingRefresh = false;
      this._updatePendingRender = false;
      this._updatePendingInvalidate = false;
      this._updatePendingSkipLayout = true;
      this._updatePendingScrollOnly = true;
      if (this.raf) {
        if (typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(this.raf);
        }
        this.raf = 0;
        this._updatePendingInvalidate = true;
      }
    }
    this._updateCount = (this._updateCount || 0) + 1;
  };

  FabGrid.prototype.endUpdate = function(shouldInvalidate) {
    var pendingRefresh;
    var pendingRender;
    var pendingInvalidate;
    var pendingSkipLayout;
    var pendingScrollOnly;

    if (!this.isUpdating) {
      return;
    }

    this._updateCount -= 1;
    if (this.isUpdating) {
      return;
    }

    pendingRefresh = this._updatePendingRefresh;
    pendingRender = this._updatePendingRender;
    pendingInvalidate = this._updatePendingInvalidate;
    pendingSkipLayout = this._updatePendingSkipLayout;
    pendingScrollOnly = this._updatePendingScrollOnly;
    this._updatePendingRefresh = false;
    this._updatePendingRender = false;
    this._updatePendingInvalidate = false;
    this._updatePendingSkipLayout = true;
    this._updatePendingScrollOnly = true;

    if (shouldInvalidate === false || this.disposed) {
      return;
    }
    if (pendingRefresh) {
      this.refresh();
      return;
    }
    if (pendingRender) {
      this.render(pendingSkipLayout, pendingScrollOnly);
      return;
    }
    if (pendingInvalidate) {
      this.invalidate();
      return;
    }
    this.invalidate();
  };

  FabGrid.prototype.deferUpdate = function(callback) {
    if (typeof callback !== 'function') {
      throw new TypeError('FabGrid.deferUpdate requires a callback.');
    }
    this.beginUpdate();
    try {
      callback();
    } finally {
      this.endUpdate();
    }
  };

  FabGrid.prototype.hitTest = function(point, y) {
    var target = getHitTestTarget(point, y);
    var hitPoint = getHitTestPoint(point, target);
    var info = createEmptyHitTestInfo(this, target, hitPoint);
    var ownerRoot = findClosestGridElement(target, ['fg-root'], this.host);
    var cell;
    var indexedElement;
    var rect;
    var pageXOffset = typeof window !== 'undefined' ? window.pageXOffset || 0 : 0;
    var pageYOffset = typeof window !== 'undefined' ? window.pageYOffset || 0 : 0;
    var x;
    var yPosition;
    var row;
    var col;
    var column;
    if (!target || ownerRoot !== this.root) {
      return info;
    }
    cell = findClosestGridElement(target, [
      'fg-cell',
      'fg-row-header-cell',
      'fg-selection-cell',
      'fg-header-cell',
      'fg-row-header-top',
      'fg-selection-top',
      'fg-footer-cell',
      'fg-footer-row-header-cell',
      'fg-footer-row-header',
      'fg-footer-selection'
    ], this.root);
    if (!cell) {
      return info;
    }
    if (cell.classList.contains('fg-header-group-cell')) {
      info.panel = this.columnHeaders;
      info.row = toNumber(cell.getAttribute('data-header-row'), 0);
      info.viewCol = toNumber(cell.getAttribute('data-view-col-start'), -1);
      info.col = toNumber(cell.getAttribute('data-col-start'), -1);
      info.column = info.viewCol >= 0 && this.visibleColumns ? this.visibleColumns[info.viewCol] || null : null;
    } else if (cell.classList.contains('fg-header-cell')) {
      info.panel = this.columnHeaders;
      info.isSearchRow = !!findClosestGridElement(target, ['fg-header-search'], cell);
      if (!info.isSearchRow && this.getSearchRowHeight() > 0 && typeof cell.getBoundingClientRect === 'function') {
        rect = cell.getBoundingClientRect();
        info.isSearchRow = hitPoint.y - pageYOffset >=
          rect.top + toNumber(cell.getAttribute('data-header-title-height'), this.getHeaderTitleHeight());
      }
      info.row = info.isSearchRow ?
        this.getVisibleColumnHeaderDepth() :
        toNumber(cell.getAttribute('data-header-row'), 0);
    } else if (cell.classList.contains('fg-row-header-cell') || cell.classList.contains('fg-selection-cell')) {
      info.panel = this.rowHeaders;
      row = parseInt(cell.getAttribute('data-row'), 10);
      info.row = isFiniteNumber(row) ? row : -1;
      info.col = 0;
    } else if (cell.classList.contains('fg-row-header-top') || cell.classList.contains('fg-selection-top')) {
      info.panel = this.topLeftCells;
      info.row = 0;
      info.col = 0;
    } else if (cell.classList.contains('fg-footer-cell')) {
      info.panel = this.columnFooters;
      row = parseInt(cell.getAttribute('data-row'), 10);
      info.row = isFiniteNumber(row) ? row : 0;
    } else if (cell.classList.contains('fg-footer-row-header-cell') ||
        cell.classList.contains('fg-footer-row-header') || cell.classList.contains('fg-footer-selection')) {
      info.panel = this.bottomLeftCells;
      row = parseInt(cell.getAttribute('data-row'), 10);
      info.row = isFiniteNumber(row) ? row : 0;
      info.col = 0;
    } else {
      info.panel = this.cells;
      row = parseInt(cell.getAttribute('data-row'), 10);
      info.row = isFiniteNumber(row) ? row : -1;
    }
    info.cellType = info.panel ? info.panel.cellType : CellType.None;
    if (info.col < 0) {
      indexedElement = findClosestGridAttribute(target, 'data-col', cell);
      col = parseInt(indexedElement ? indexedElement.getAttribute('data-col') : cell.getAttribute('data-col'), 10);
      info.viewCol = isFiniteNumber(col) ? col : -1;
      column = info.viewCol >= 0 && this.visibleColumns ? this.visibleColumns[info.viewCol] : null;
      info.column = column || null;
      info.col = column && column._index != null ? column._index : info.viewCol;
    }
    info.range = info.row >= 0 && info.col >= 0 ? {
      row: info.row,
      col: info.col,
      row2: info.row,
      col2: info.col
    } : null;
    info.mergedRange = null;
    if (cell.classList.contains('fg-header-group-cell') && info.row >= 0 && info.col >= 0) {
      info.mergedRange = {
        row: info.row,
        col: info.col,
        row2: info.row,
        col2: toNumber(cell.getAttribute('data-col-end'), info.col)
      };
    } else if (
      cell.classList.contains('fg-header-cell') &&
      !info.isSearchRow &&
      info.column &&
      info.row < this.getVisibleColumnHeaderDepth() - 1
    ) {
      info.mergedRange = {
        row: info.row,
        col: info.col,
        row2: this.getVisibleColumnHeaderDepth() - 1,
        col2: info.col
      };
    }
    info.cell = cell;
    if (typeof cell.getBoundingClientRect === 'function') {
      rect = cell.getBoundingClientRect();
      x = hitPoint.x - pageXOffset;
      yPosition = hitPoint.y - pageYOffset;
      info.edgeTop = Math.abs(yPosition - rect.top) <= 4;
      info.edgeRight = Math.abs(x - rect.right) <= 4;
      info.edgeBottom = Math.abs(yPosition - rect.bottom) <= 4;
      info.edgeLeft = Math.abs(x - rect.left) <= 4;
      info.edgeFarTop = Math.abs(yPosition - rect.top) <= 1;
      info.edgeFarRight = Math.abs(x - rect.right) <= 1;
      info.edgeFarBottom = Math.abs(yPosition - rect.bottom) <= 1;
      info.edgeFarLeft = Math.abs(x - rect.left) <= 1;
    }
    return info;
  };

  FabGrid.prototype.getHeaderHeight = function() {
    return this.getHeaderTitleHeight() + this.getSearchRowHeight();
  };

  FabGrid.prototype.getHeaderTitleHeight = function() {
    return this.getHeaderRowHeight() * this.getVisibleColumnHeaderDepth();
  };

  FabGrid.prototype.getHeaderRowHeight = function() {
    return toNumber(this.options.headerHeight, DEFAULT_OPTIONS.headerHeight);
  };

  FabGrid.prototype.getVisibleColumnHeaderDepth = function() {
    return Math.max(1, toNumber(this._visibleColumnHeaderDepth, 1));
  };

  FabGrid.prototype.getColumnHeaderTitleHeight = function(column) {
    var depth = column ? toNumber(column._headerDepth, 0) : 0;
    return this.getHeaderRowHeight() * Math.max(1, this.getVisibleColumnHeaderDepth() - depth);
  };

  FabGrid.prototype.getSearchRowHeight = function() {
    var fallback = toNumber(this.options.rowHeight, DEFAULT_OPTIONS.rowHeight);
    var height = this.options.searchRowHeight == null ? fallback : toNumber(this.options.searchRowHeight, fallback);
    return getActiveFilterMode(this.options) === FILTER_MODE_SEARCH_ROW ? Math.max(22, height) : 0;
  };

  FabGrid.prototype.syncHeaderLayout = function() {
    var height = this.getHeaderHeight();
    var titleHeight = this.getHeaderTitleHeight();
    var searchHeight = this.getSearchRowHeight();
    if (!this.header || !this.body) {
      return;
    }
    this.root.style.setProperty('--fg-header-title-height', titleHeight + 'px');
    this.root.style.setProperty('--fg-search-row-height', searchHeight + 'px');
    this.header.style.height = height + 'px';
    this.body.style.top = height + 'px';
  };

  FabGrid.prototype.dispose = function() {
    var name;
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this._autoRowHeightState = null;
    this._rowDropSeq += 1;
    this._rowDropPending = false;
    this._rowDropPendingSeq = 0;
    if (typeof this.deactivateKeyboardEventOwner === 'function') {
      this.deactivateKeyboardEventOwner();
    }
    this._remoteLoadSeq += 1;
    this.cancelRemoteLoad();
    unregisterControl(this.host, this);
    if (this.raf) {
      cancelAnimationFrame(this.raf);
    }
    if (this.scrollLinkedHorizontalRaf) {
      cancelAnimationFrame(this.scrollLinkedHorizontalRaf);
      this.scrollLinkedHorizontalRaf = 0;
    }
    if (this.headerSearchFocusRaf) {
      cancelAnimationFrame(this.headerSearchFocusRaf);
      this.headerSearchFocusRaf = 0;
    }
    if (this.cellOverflowRaf) {
      cancelAnimationFrame(this.cellOverflowRaf);
      this.cellOverflowRaf = 0;
    }
    this._cellOverflowCheckQueue = [];
    if (this.cellRangeAutoScrollRaf) {
      cancelAnimationFrame(this.cellRangeAutoScrollRaf);
      this.cellRangeAutoScrollRaf = 0;
    }
    this.cellRangeDragState = null;
    this.cellRangeClickCandidate = null;
    this.suppressCellRangeClick = false;
    this.suppressCellRangeClickEvent = false;
    this.cancelPendingCellDblClick();
    this.cancelHeaderSearchTimer();
    this.resetAutoSearch();
    this.finishEditing(false);
    this.disposeComboGridPopup();
    this.unbindPointerInteractionEvents();
    this.unbindVerticalScrollbarDragEvents();
    this.unbindHorizontalScrollbarDragEvents();
    this.unbindRowDragEvents();
    this.unbindPopupDocumentEvents();
    this.unbindCollectionView();
    this.restoreTopLeftMenu();
    this.restoreFilterMenu();
    this.removeEventListener();
    this.bodyScroll.removeEventListener('scroll', this._boundScroll);
    this.verticalScrollbar.removeEventListener('pointerdown', this._boundVerticalScrollbarPointerDown);
    this.verticalScrollbar.removeEventListener('wheel', this._boundVerticalScrollbarWheel);
    this.horizontalScrollbar.removeEventListener('pointerdown', this._boundHorizontalScrollbarPointerDown);
    this.root.removeEventListener('click', this._boundClick);
    this.root.removeEventListener('pointerdown', this._boundFilterMenuClick, true);
    this.root.removeEventListener('mousedown', this._boundFilterMenuClick, true);
    this.root.removeEventListener('dblclick', this._boundDblClick);
    this.root.removeEventListener('contextmenu', this._boundContextMenu);
    this.root.removeEventListener('keydown', this._boundKeyDown);
    this.root.removeEventListener('focusin', this._boundFocusIn);
    this.root.removeEventListener('focusout', this._boundFocusOut);
    this.dateboxPanel.removeEventListener('focusout', this._boundFocusOut);
    this.comboboxPanel.removeEventListener('focusout', this._boundFocusOut);
    this.colorPanel.removeEventListener('focusout', this._boundFocusOut);
    this.root.removeEventListener('mousemove', this._boundMouseMove);
    this.root.removeEventListener('mouseleave', this._boundMouseLeave);
    this.root.removeEventListener('pointerdown', this._boundPointerDown);
    this.root.removeEventListener('wheel', this._boundFixedPaneWheel);
    this.root.removeEventListener('touchstart', this._boundFixedPaneTouchStart);
    this.root.removeEventListener('touchend', this._boundFixedPaneTouchEnd);
    this.root.removeEventListener('touchcancel', this._boundFixedPaneTouchEnd);
    this.root.removeEventListener('wheel', this._boundBusyEvent);
    this.root.removeEventListener('touchmove', this._boundBusyEvent);
    this.unbindEditorEvents(this.editor);
    this.header.removeEventListener('beforeinput', this._boundHeaderSearchBeforeInput);
    this.header.removeEventListener('input', this._boundHeaderSearchInput);
    this.header.removeEventListener('compositionstart', this._boundHeaderSearchCompositionStart);
    this.header.removeEventListener('compositionend', this._boundHeaderSearchCompositionEnd);
    this.editorIconHost.removeEventListener('click', this._boundEditorTriggerClick);
    this.filterMenu.removeEventListener('pointerdown', this._boundFilterMenuClick, true);
    this.filterMenu.removeEventListener('mousedown', this._boundFilterMenuClick, true);
    this.filterMenu.removeEventListener('click', this._boundFilterMenuClick);
    this.filterMenu.removeEventListener('keydown', this._boundKeyDown);
    this.filterMenu.removeEventListener('input', this._boundExcelFilterMenuInput);
    this.filterMenu.removeEventListener('change', this._boundExcelFilterMenuInput);
    this.columnChooser.removeEventListener('change', this._boundColumnChooserChange);
    this.topLeftMenu.removeEventListener('click', this._boundTopLeftMenuClick);
    this._paginationElement.removeEventListener('click', this._boundPaginationClick);
    this._paginationElement.removeEventListener('change', this._boundPaginationChange);
    this._paginationElement.removeEventListener('keydown', this._boundPaginationKeyDown);
    document.removeEventListener('fullscreenchange', this._boundFullscreenChange);
    document.removeEventListener('webkitfullscreenchange', this._boundFullscreenChange);
    window.removeEventListener('resize', this._boundResize);
    this.unbindResizeObserver();
    if (this.datePopup) {
      this.datePopup.destroy();
    }
    if (this.comboPopup) {
      this.comboPopup.destroy();
    }
    if (this.colorPopup) {
      this.colorPopup.destroy();
    }
    this._autoSizeCanvas = null;
    this._autoSizeContext = null;
    this.host.innerHTML = '';
    this.events = {};
    for (name in this.wijmoEvents) {
      if (Object.prototype.hasOwnProperty.call(this.wijmoEvents, name)) {
        this.wijmoEvents[name].clearHandlers();
      }
    }
  };

  FabGrid.prototype.setBusy = function(value, text) {
    this.busy = value === true;
    if (!this.busyOverlay) {
      return;
    }
    this.root.setAttribute('aria-busy', this.busy || this.remoteLoading ? 'true' : 'false');
    if (this.busyText) {
      this.busyText.textContent = text || this.options.exportBusyText || this.getText('workingText');
    }
    this.busyOverlay.style.display = this.busy ? 'flex' : 'none';
  };

  FabGrid.prototype.blockBusyEvent = function(event) {
    if (!this.busy && this._stopNavigation !== true) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  };

  FabGrid.prototype.handleFixedPaneTouchStart = function(event) {
    var touch;
    var target;
    this.fixedPaneTouchTap = null;
    if (this.busy || this._stopNavigation === true ||
        !this.bodyScroll || event.touches.length !== 1) {
      return;
    }
    touch = event.touches[0];
    target = this.getFixedPaneTouchTarget(touch.clientX, touch.clientY);
    if (!target) {
      return;
    }
    this.fixedPaneTouchTap = {
      x: touch.clientX,
      y: touch.clientY,
      row: target.row,
      col: target.col,
      area: target.area
    };
  };

  FabGrid.prototype.handleFixedPaneTouchEnd = function(event) {
    var state = this.fixedPaneTouchTap;
    var touch;
    var dx;
    var dy;
    if (!state || this.busy || this._stopNavigation === true ||
        event.type === 'touchcancel') {
      this.fixedPaneTouchTap = null;
      return;
    }
    touch = event.changedTouches && event.changedTouches[0];
    this.fixedPaneTouchTap = null;
    if (!touch) {
      return;
    }
    dx = Math.abs(touch.clientX - state.x);
    dy = Math.abs(touch.clientY - state.y);
    if (dx > 8 || dy > 8) {
      return;
    }
    this.selectFixedPaneTouchRow(state.row, state.col, state.area);
  };

  FabGrid.prototype.selectFixedPaneTouchRow = function(rowIndex, colIndex, area) {
    if (this._stopNavigation === true ||
        rowIndex < 0 || rowIndex >= this.view.length) {
      return;
    }
    if (this.editing && (this.editing.row !== rowIndex || this.editing.col !== colIndex)) {
      if (this.finishEditing(true) === false) {
        return;
      }
    }
    if (area === 'selection') {
      this.toggleRowSelection(rowIndex, null, true);
    } else if (area === 'rowHeader') {
      this.toggleRowSelection(rowIndex, colIndex);
    } else if (this.options.multiSelectRows === true && this.options.selectRowOnCellClick === false) {
      this._selectVisibleCell(rowIndex, colIndex);
    } else if (this.shouldEditOnSelect(rowIndex, colIndex)) {
      this._selectVisibleRow(rowIndex, colIndex);
    } else {
      this.toggleRowSelection(rowIndex, colIndex);
    }
    this._scrollVisibleIntoView(rowIndex, colIndex);
    this.fixedPaneTouchClickUntil = Date.now() + 700;
    this.root.focus();
  };

  FabGrid.prototype.getFixedPaneTouchTarget = function(clientX, clientY) {
    var bodyRect;
    var rowIndex;
    var target;
    if (!this.bodyScroll || !this.view.length) {
      return null;
    }
    bodyRect = this.bodyScroll.getBoundingClientRect();
    if (clientY < bodyRect.top || clientY > bodyRect.bottom) {
      return null;
    }
    rowIndex = this.options.autoRowHeights === true ?
      this.getRowIndexAtOffset(this.bodyScroll.scrollTop + clientY - bodyRect.top) :
      Math.floor((this.bodyScroll.scrollTop + clientY - bodyRect.top) / this.options.rowHeight);
    if (rowIndex < 0 || rowIndex >= this.view.length) {
      return null;
    }
    target = this.getFixedPaneTouchColumn(clientX, clientY, this.frozenPane, 0, this.frozenColumns, 'left');
    if (target) {
      target.row = rowIndex;
      return target;
    }
    target = this.getFixedPaneTouchColumn(clientX, clientY, this.frozenRightPane, this.scrollableColumnEnd, this.visibleColumns.length, 'right');
    if (target) {
      target.row = rowIndex;
      return target;
    }
    if (isPointInElement(clientX, clientY, this.selectionPane)) {
      return { row: rowIndex, col: this.selection.col, area: 'selection' };
    }
    if (isPointInElement(clientX, clientY, this.rowHeaderPane)) {
      return { row: rowIndex, col: this.selection.col, area: 'rowHeader' };
    }
    return null;
  };

  FabGrid.prototype.getFixedPaneTouchColumn = function(clientX, clientY, pane, startCol, endCol, area) {
    var rect;
    var localX;
    var i;
    var column;
    if (!pane || pane.style.display === 'none' || !isPointInElement(clientX, clientY, pane)) {
      return null;
    }
    rect = pane.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right) {
      return null;
    }
    localX = clientX - rect.left;
    for (i = startCol; i < endCol; i += 1) {
      column = this.visibleColumns[i];
      if (!column) {
        continue;
      }
      if (area === 'right') {
        if (localX >= column._left - this.frozenRightStartLeft && localX < column._left - this.frozenRightStartLeft + column._width) {
          return { col: i, area: area };
        }
      } else if (localX >= column._left && localX < column._left + column._width) {
        return { col: i, area: area };
      }
    }
    return null;
  };

  FabGrid.prototype.handleFixedPaneWheel = function(event) {
    var isFixedTarget;
    var isScrollableTarget;
    var maxScrollTop;
    var maxScrollLeft;
    var deltaFactor = 1;
    var deltaX;
    var deltaY;
    var nextTop;
    var nextLeft;
    if (this._stopNavigation === true) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (this.busy || !this.bodyScroll || event.ctrlKey) {
      return;
    }
    isFixedTarget = this.isFixedPaneScrollTarget(event.target);
    isScrollableTarget = !!closest(event.target, 'fg-body-scroll');
    if (!isFixedTarget && !isScrollableTarget) {
      return;
    }
    if (event.deltaMode === 1) {
      deltaFactor = Math.max(1, this.options.rowHeight);
    } else if (event.deltaMode === 2) {
      deltaFactor = Math.max(1, this.getScrollableContentHeight());
    }
    deltaX = event.deltaX * deltaFactor;
    deltaY = event.deltaY * deltaFactor;
    if (event.shiftKey && !deltaX && deltaY) {
      deltaX = deltaY;
      deltaY = 0;
    }
    maxScrollTop = Math.max(0, this.bodyScroll.scrollHeight - this.bodyScroll.clientHeight);
    maxScrollLeft = Math.max(0, this.bodyScroll.scrollWidth - this.bodyScroll.clientWidth);
    nextTop = clamp(this.bodyScroll.scrollTop + deltaY, 0, maxScrollTop);
    nextLeft = clamp(this.bodyScroll.scrollLeft + deltaX, 0, maxScrollLeft);
    if (nextTop === this.bodyScroll.scrollTop && nextLeft === this.bodyScroll.scrollLeft) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.bodyScroll.scrollTop = nextTop;
    this.bodyScroll.scrollLeft = nextLeft;
    this.handleScroll();
  };

  FabGrid.prototype.isFixedPaneScrollTarget = function(target) {
    return !!(
      closest(target, 'fg-frozen-pane') ||
      closest(target, 'fg-frozen-pane-right') ||
      closest(target, 'fg-row-header-pane') ||
      closest(target, 'fg-selection-pane')
    );
  };






  function mergeOptions(base, override) {
    var result = {};
    var key;
    for (key in base) {
      if (Object.prototype.hasOwnProperty.call(base, key)) {
        result[key] = base[key];
      }
    }
    for (key in override) {
      if (Object.prototype.hasOwnProperty.call(override, key)) {
        result[key] = override[key];
      }
    }
    return result;
  }

  function getLocaleMap() {
    return typeof FABGRID_LOCALES !== 'undefined' ? FABGRID_LOCALES : FABGRID_INTERNAL_LOCALES;
  }

  function getDefaultLocaleName() {
    return typeof FABGRID_DEFAULT_LOCALE !== 'undefined' ?
      FABGRID_DEFAULT_LOCALE :
      fabGridDefaultLocale;
  }

  function normalizeLocaleName(locale) {
    var name = locale == null ? '' : String(locale).trim().replace(/_/g, '-');
    var lower = name.toLowerCase();
    var locales = getLocaleMap();
    if (Object.prototype.hasOwnProperty.call(locales, name)) {
      return name;
    }
    if ((lower === 'zh' || lower === 'zh-tw' || lower === 'zh-hant' ||
        lower === 'zh-hant-tw' || lower === 'tw') &&
        Object.prototype.hasOwnProperty.call(locales, 'zh-TW')) {
      return 'zh-TW';
    }
    if ((lower === 'zh-cn' || lower === 'zh-hans' ||
        lower === 'zh-hans-cn' || lower === 'cn') &&
        Object.prototype.hasOwnProperty.call(locales, 'zh-CN')) {
      return 'zh-CN';
    }
    if (lower === 'en' || lower.indexOf('en-') === 0) {
      return 'en';
    }
    return Object.prototype.hasOwnProperty.call(locales, getDefaultLocaleName()) ? getDefaultLocaleName() : 'en';
  }

  function normalizeHeaderDisplayMode(mode) {
    mode = mode == null ? 'header' : String(mode).toLowerCase();
    if (mode === 'binding' || mode === 'field' || mode === 'name' || mode === 'binging') {
      return 'binding';
    }
    return 'header';
  }

  function normalizeRowHeaderMode(value) {
    var mode;
    if (value === false || value == null) {
      return false;
    }
    mode = String(value).toLowerCase();
    if (mode === 'false' || mode === 'none' || mode === 'off' || mode === 'hidden') {
      return false;
    }
    if (mode === 'cell' || mode === 'cells' || mode === 'blank') {
      return 'cell';
    }
    return true;
  }

  function isHotKey(event, hotKey) {
    var keys;
    var i;
    var text;
    var parts;
    var key = '';
    var expected = {
      alt: false,
      ctrl: false,
      meta: false,
      shift: false
    };
    if (!hotKey || hotKey === 'none') {
      return false;
    }
    if (typeof hotKey === 'function') {
      return hotKey(event) === true;
    }
    if (Array.isArray(hotKey)) {
      for (i = 0; i < hotKey.length; i += 1) {
        if (isHotKey(event, hotKey[i])) {
          return true;
        }
      }
      return false;
    }
    text = String(hotKey).toLowerCase().replace(/\s+/g, '');
    if (!text) {
      return false;
    }
    parts = text.split('+');
    for (i = 0; i < parts.length; i += 1) {
      if (parts[i] === 'alt' || parts[i] === 'option') {
        expected.alt = true;
      } else if (parts[i] === 'ctrl' || parts[i] === 'control') {
        expected.ctrl = true;
      } else if (parts[i] === 'cmd' || parts[i] === 'command' || parts[i] === 'meta') {
        expected.meta = true;
      } else if (parts[i] === 'shift') {
        expected.shift = true;
      } else {
        key = parts[i];
      }
    }
    if (event.altKey !== expected.alt || event.ctrlKey !== expected.ctrl || event.metaKey !== expected.meta || event.shiftKey !== expected.shift) {
      return false;
    }
    keys = [
      String(event.key || '').toLowerCase(),
      String(event.code || '').toLowerCase()
    ];
    return keys.indexOf(key) >= 0;
  }

  function createLocaleMessages(locale, overrides) {
    var locales = getLocaleMap();
    var baseName = normalizeLocaleName(locale);
    var fallbackName = getDefaultLocaleName();
    var messages = {};
    if (locales.en) {
      mergeLocaleMessages(messages, locales.en);
    }
    if (locales[fallbackName] && fallbackName !== 'en') {
      mergeLocaleMessages(messages, locales[fallbackName]);
    }
    if (locales[baseName]) {
      mergeLocaleMessages(messages, locales[baseName]);
    }
    if (overrides) {
      mergeLocaleMessages(messages, overrides);
    }
    return messages;
  }

  function mergeLocaleMessages(target, source) {
    var key;
    var value;
    if (!source) {
      return target;
    }
    for (key in source) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        value = source[key];
        if (isPlainObject(value)) {
          target[key] = mergeLocaleMessages(isPlainObject(target[key]) ? target[key] : {}, value);
        } else if (Array.isArray(value)) {
          target[key] = value.slice();
        } else {
          target[key] = value;
        }
      }
    }
    return target;
  }

  function isPlainObject(value) {
    return Object.prototype.toString.call(value) === '[object Object]';
  }

  function getLocaleValue(messages, path) {
    var parts = String(path || '').split('.');
    var value = messages;
    var i;
    for (i = 0; i < parts.length; i += 1) {
      if (value == null) {
        return '';
      }
      value = value[parts[i]];
    }
    return value == null ? '' : value;
  }

  function formatLocaleText(value, data) {
    if (typeof value !== 'string') {
      return value;
    }
    if (!data) {
      return value;
    }
    return value.replace(/\{([^}]+)\}/g, function(match, key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : match;
    });
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function trimText(value) {
    return String(value == null ? '' : value).replace(/^\s+|\s+$/g, '');
  }

  function normalizeClassName(value) {
    return trimText(value).replace(/\./g, ' ');
  }

  function normalizeEditorConfig(editor, column) {
    var type;
    var options;
    if (editor == null || editor === true) {
      type = getDefaultEditorType(column);
      options = {};
    } else if (typeof editor === 'string') {
      type = editor;
      options = {};
    } else if (typeof editor === 'object') {
      type = editor.type || getDefaultEditorType(column);
      options = getEditorOptions(editor);
    } else {
      type = getDefaultEditorType(column);
      options = {};
    }
    type = normalizeEditorType(type);
    return {
      type: type,
      options: options
    };
  }

  function getColumnEditorConfig(column) {
    var config = column && column.editor ?
      normalizeEditorConfig(column.editor, column) :
      normalizeEditorConfig(null, column || {});
    var optionNames = [
      'charcase',
      'spinner',
      'increment',
      'min',
      'max',
      'iconWidth',
      'increaseValueText',
      'decreaseValueText'
    ];
    var i;
    var name;
    if (!column) {
      return config;
    }
    for (i = 0; i < optionNames.length; i += 1) {
      name = optionNames[i];
      if (column[name] != null) {
        config.options[name] = column[name];
      }
    }
    if (config.type === 'combogrid') config.options.limitToList = true;
    return config;
  }

  function getEditorOptions(editor) {
    var result = {};
    var direct = {};
    var key;
    for (key in editor) {
      if (Object.prototype.hasOwnProperty.call(editor, key) && key !== 'type' && key !== 'options') {
        direct[key] = editor[key];
      }
    }
    result = mergeOptions(result, direct);
    result = mergeOptions(result, editor.options || {});
    return result;
  }

  function normalizeColumnMaskOptions(column, definition) {
    var config = getColumnEditorConfig(column);
    var options = config && config.options ? config.options : {};
    var source = definition || {};
    var hasExplicitAutoUnmask =
      Object.prototype.hasOwnProperty.call(source, 'autoUnmask') ||
      Object.prototype.hasOwnProperty.call(options, 'autoUnmask');
    var optionNames = [
      'mask',
      'autoUnmask',
      'maskValueIncludesLiterals',
      'maskIncludesLiterals',
      'maskLiteralsInValue'
    ];
    var i;
    var name;
    for (i = 0; i < optionNames.length; i += 1) {
      name = optionNames[i];
      if (!Object.prototype.hasOwnProperty.call(source, name) &&
          Object.prototype.hasOwnProperty.call(options, name)) {
        column[name] = options[name];
      }
    }
    if (!hasExplicitAutoUnmask && (
      column.maskValueIncludesLiterals === false ||
      column.maskIncludesLiterals === false ||
      column.maskLiteralsInValue === false
    )) {
      column.autoUnmask = true;
    } else if (column.autoUnmask == null || !hasExplicitAutoUnmask) {
      column.autoUnmask = false;
    } else {
      column.autoUnmask = column.autoUnmask === true;
    }
  }

  function getEditorIconConfigs(config) {
    var options = config && config.options ? config.options : {};
    return normalizeIconConfigs(config && config.icons ? config.icons : options.icons);
  }

  function getColumnSearchIconConfigs(column) {
    var search = column && column.search && typeof column.search === 'object' ? column.search : null;
    var config;
    if (search && Object.prototype.hasOwnProperty.call(search, 'icons')) {
      return normalizeIconConfigs(search.icons);
    }
    if (column && Object.prototype.hasOwnProperty.call(column, 'searchIcons')) {
      return normalizeIconConfigs(column.searchIcons);
    }
    config = getColumnEditorConfig(column);
    if (config && isDateLikeEditorType(config.type)) {
      return normalizeIconConfigs([{ iconCls: 'icon-datebox fui-datebox-trigger', builtin: 'date' }]);
    }
    if (config && config.type === 'combo') {
      return normalizeIconConfigs([{ iconCls: 'fg-editor-trigger-combobox fui-combobox-arrow', builtin: 'combo' }]);
    }
    if (config && config.type === 'color') {
      return normalizeIconConfigs([{ iconCls: 'fg-editor-trigger-color fui-combobox-arrow', builtin: 'color' }]);
    }
    return [];
  }

  function normalizeIconConfigs(icons) {
    return normalizeEditorIconDescriptors(icons);
  }

  function getEditorIconConfigWidth(icons, type) {
    if (!icons || !icons.length) {
      return type === 'combogrid' ? 46 : (type === 'combo' ? 40 : (isDateLikeEditorType(type) || type === 'color' ? 22 : 0));
    }
    return getIconConfigWidth(icons, 22);
  }

  function getIconConfigWidth(icons, fallback) {
    var width = 0;
    var i;
    if (!icons || !icons.length) {
      return 0;
    }
    for (i = 0; i < icons.length; i += 1) {
      width += Math.max(18, toNumber(icons[i].width, fallback));
    }
    return width;
  }

  function getEditorMask(column) {
    var mask = getExplicitEditorMask(column);
    var config;
    var definition;
    if (!column) {
      return '';
    }
    config = getColumnEditorConfig(column);
    if (mask) {
      if (config.type === 'time') {
        definition = editorDefinitions.time || null;
        return definition && typeof definition.normalizeMask === 'function' ? definition.normalizeMask(mask) : mask;
      }
      return mask;
    }
    if (config.type === 'time') {
      definition = editorDefinitions.time || null;
      return definition && definition.mask ? definition.mask : '99:99';
    }
    if (config.type === 'date') {
      return '9999/99/99';
    }
    return '';
  }

  function getExplicitEditorMask(column) {
    if (!column) {
      return '';
    }
    return column.mask || '';
  }

  function getMaskOptions(column, mask) {
    var config = getColumnEditorConfig(column);
    var autoUnmask = column && column.autoUnmask;
    if (autoUnmask == null) {
      autoUnmask = false;
    }
    return {
      mask: mask || getExplicitEditorMask(column),
      autoUnmask: autoUnmask,
      maskValueIncludesLiterals: column && column.maskValueIncludesLiterals,
      maskIncludesLiterals: column && column.maskIncludesLiterals,
      maskLiteralsInValue: column && column.maskLiteralsInValue
    };
  }

  function getDefaultEditorType(column) {
    if (column && column.dataType === 'number') {
      return 'number';
    }
    if (column && column.dataType === 'date') {
      return 'date';
    }
    return 'text';
  }

  function shouldUseThousandsSeparator(column) {
    var config = getColumnEditorConfig(column);
    var options = config && config.options ? config.options : {};
    if (column && column.thousandsSeparator != null) {
      return column.thousandsSeparator === true;
    }
    if (column && column.useThousandsSeparator != null) {
      return column.useThousandsSeparator === true;
    }
    if (column && column.showThousandsSeparator != null) {
      return column.showThousandsSeparator === true;
    }
    if (options.thousandsSeparator != null) {
      return options.thousandsSeparator === true;
    }
    if (options.useThousandsSeparator != null) {
      return options.useThousandsSeparator === true;
    }
    if (options.showThousandsSeparator != null) {
      return options.showThousandsSeparator === true;
    }
    return false;
  }

  function getNumberPrecision(column) {
    var config = getColumnEditorConfig(column);
    var options = config && config.options ? config.options : {};
    var value = null;
    if (column && column.precision != null) {
      value = column.precision;
    } else if (options.precision != null) {
      value = options.precision;
    }
    if (value == null || value === false || value === '') {
      return null;
    }
    value = Number(value);
    if (!isFinite(value) || value < 0) {
      return null;
    }
    return Math.floor(value);
  }

  function roundNumberValue(value, column) {
    var precision = getNumberPrecision(column);
    var factor;
    if (value == null || precision == null || typeof value !== 'number' || !isFinite(value)) {
      return value;
    }
    factor = Math.pow(10, precision);
    return Math.round(value * factor) / factor;
  }

  function formatNumberDisplayText(value, column) {
    return formatNumberEditorText(value, shouldUseThousandsSeparator(column), getNumberPrecision(column));
  }

  function normalizeEditorType(type) {
    type = String(type || 'text').toLowerCase();
    if (type === 'text' || type === 'textbox') {
      return 'text';
    }
    if (type === 'number' || type === 'numberbox' || type === 'numeric') {
      return 'number';
    }
    if (type === 'time' || type === 'timebox') {
      return 'time';
    }
    if (type === 'date' || type === 'datebox' || type === 'calendar') {
      return 'date';
    }
    if (type === 'combo' || type === 'combobox' || type === 'select' || type === 'dropdown') {
      return 'combo';
    }
    if (type === 'colour' || type === 'colorbox' || type === 'colourbox') {
      return 'color';
    }
    if (type === 'text' || type === 'number' || type === 'time' || type === 'date' || type === 'combo' || type === 'combogrid' || type === 'color') {
      return type;
    }
    return 'text';
  }

  function getComboboxData(config) {
    var options = config && config.options ? config.options : {};
    return Array.isArray(options.data) ? options.data : [];
  }

  function getComboboxValueField(config) {
    var options = config && config.options ? config.options : {};
    return options.valueField || 'value';
  }

  function getComboboxTextField(config) {
    var options = config && config.options ? config.options : {};
    return options.textField || 'text';
  }

  function getComboboxItemValue(item, config) {
    var field = getComboboxValueField(config);
    var textField = getComboboxTextField(config);
    var value;
    if (item && typeof item === 'object') {
      value = getByBinding(item, field);
      if (value == null && textField !== field) {
        value = getByBinding(item, textField);
      }
      return value == null ? '' : value;
    }
    return item == null ? '' : item;
  }

  function getComboboxItemText(item, config) {
    var field = getComboboxTextField(config);
    var valueField = getComboboxValueField(config);
    var text;
    if (item && typeof item === 'object') {
      text = getByBinding(item, field);
      if (text == null && valueField !== field) {
        text = getByBinding(item, valueField);
      }
      return text == null ? '' : String(text);
    }
    return item == null ? '' : String(item);
  }

  function normalizeEditorCharcase(value, config) {
    var type = config && config.type;
    var definition = editorDefinitions.text || null;
    if (type === 'date' || type === 'time' || type === 'number') {
      return value == null ? '' : String(value);
    }
    return definition && typeof definition.normalize === 'function' ?
      definition.normalize(value, config && config.options ? config.options : {}) :
      (value == null ? '' : String(value));
  }

  function normalizeComboboxText(value, config) {
    return normalizeEditorCharcase(value, config);
  }

  function getComboboxTextByValue(value, config) {
    var items = getComboboxData(config);
    var item;
    var i;
    for (i = 0; i < items.length; i += 1) {
      item = items[i];
      if (String(getComboboxItemValue(item, config)) === String(value)) {
        return normalizeComboboxText(getComboboxItemText(item, config), config);
      }
    }
    return normalizeComboboxText(value, config);
  }

  function getComboboxValueByText(text, config) {
    var items = getComboboxData(config);
    var normalizedText = normalizeComboboxText(text, config);
    var item;
    var i;
    for (i = 0; i < items.length; i += 1) {
      item = items[i];
      if (normalizeComboboxText(getComboboxItemText(item, config), config) === normalizedText) {
        return getComboboxItemValue(item, config);
      }
    }
    return normalizedText;
  }

  function isComboboxValueInList(value, config) {
    var items = getComboboxData(config);
    var text = value == null ? '' : String(value);
    var item;
    var i;
    for (i = 0; i < items.length; i += 1) {
      item = items[i];
      if (String(getComboboxItemValue(item, config)) === text ||
          normalizeComboboxText(getComboboxItemText(item, config), config) === normalizeComboboxText(text, config)) {
        return true;
      }
    }
    return false;
  }

  function getComboboxDataValue(text, config, edit) {
    var selectedText;
    if (edit && edit.comboboxValue != null) {
      selectedText = getComboboxTextByValue(edit.comboboxValue, config);
      if (selectedText === text) {
        return edit.comboboxValue;
      }
    }
    return getComboboxValueByText(text, config);
  }

  function formatDateboxText(value, config) {
    var date = parseDateValue(value);
    var formatter = config && config.options ? config.options.formatter : null;
    if (date && typeof formatter === 'function') {
      return formatter(date);
    }
    if (date) {
      return formatDateIso(date);
    }
    return value == null ? '' : String(value);
  }

  function formatDateboxEditorText(value, config, column) {
    var date = parseDateValue(value);
    var text = date ? formatDateboxText(date, config) : value;
    var mask = getEditorMask(column);
    var formatter = config && config.options ? config.options.formatter : null;
    if (typeof formatter !== 'function' && editorDefinitions.date && typeof editorDefinitions.date.format === 'function') {
      return editorDefinitions.date.format(value, mergeOptions(config && config.options ? config.options : {}, { mask: mask }));
    }
    if (mask) {
      return formatMaskText(text, { mask: mask });
    }
    if (date) {
      return formatDateDigits(date);
    }
    return sanitizeDateEditorText(text);
  }

  function formatYearMonthEditorText(value, config, column) {
    var date = parseYearMonthValue(value);
    var text = date ? formatYearMonthDataText(date, column) : value;
    var mask = getEditorMask(column);
    if (editorDefinitions.date && typeof editorDefinitions.date.format === 'function') {
      return editorDefinitions.date.format(value, mergeOptions(config && config.options ? config.options : {}, { mask: mask || '9999/99' }));
    }
    if (mask) {
      return formatMaskText(text, { mask: mask });
    }
    return sanitizeYearMonthEditorText(text);
  }

  //2026.12.17 by codex, Match implicit editor masks without truncating invalid drafts or extra time segments.
  function getUnmaskedEditorValue(value, column) {
    if (!column || column.autoUnmask !== true || column.mask || value == null || value === '') return value;
    var type = getColumnEditorConfig(column).type;
    if (type === 'time' && editorDefinitions.time && /^\d{2}:?\d{2}$/.test(value)) {
      var options = getMaskOptions(column, getEditorMask(column));
      return editorDefinitions.time.isValid(value, options) ? editorDefinitions.time.getDataValue(value, options) : value;
    }
    if (type !== 'date') return value;
    var date = parseDateValue(value);
    return date ? formatDateDigits(date) : value;
  }

  function getDateboxDataValue(value, config, edit) {
    var parser = config && config.options ? config.options.parser : null;
    var parsed;
    if (edit && edit.dateboxValue && value === formatDateboxText(edit.dateboxValue, config)) {
      return edit.dateboxValue;
    }
    if (typeof parser === 'function') {
      parsed = parser(value);
      if (parsed instanceof Date && !isNaN(parsed.getTime())) {
        return formatDateIso(parsed);
      }
      if (parsed != null) {
        return parsed;
      }
    }
    if (editorDefinitions.date && typeof editorDefinitions.date.getDataValue === 'function') {
      return editorDefinitions.date.getDataValue(value, config && config.options ? config.options : {});
    }
    parsed = parseDateValue(value);
    return parsed ? formatDateIso(parsed) : value;
  }

  function parseDateboxEditorValue(value, config, column) {
    var parser = config && config.options ? config.options.parser : null;
    var parsed;
    var options = mergeOptions(config && config.options ? config.options : {}, { mask: getEditorMask(column) });
    if (typeof parser === 'function') {
      parsed = parser(value);
      if (parsed instanceof Date && !isNaN(parsed.getTime())) {
        return parsed;
      }
      return isYearMonthDateboxConfig(config, column) ? parseYearMonthValue(parsed) : parseDateValue(parsed);
    }
    if (config && editorDefinitions[config.type] && typeof editorDefinitions[config.type].parse === 'function') {
      return editorDefinitions[config.type].parse(value, options);
    }
    return isYearMonthDateboxConfig(config, column) ? parseYearMonthValue(value) : parseDateValue(value);
  }

  function parseYearMonthValue(value) {
    var text;
    var match;
    var year;
    var month;
    if (editorDefinitions.date && typeof editorDefinitions.date.parse === 'function') {
      return editorDefinitions.date.parse(value, { mask: '9999/99' });
    }
    if (value instanceof Date && !isNaN(value.getTime())) {
      return new Date(value.getFullYear(), value.getMonth(), 1);
    }
    if (value == null || value === '') {
      return null;
    }
    text = String(value).trim();
    match = text.match(/^(\d{4})[-\/](\d{1,2})$/);
    if (!match) {
      match = text.match(/^(\d{4})(\d{2})$/);
    }
    if (!match) {
      return null;
    }
    year = Number(match[1]);
    month = Number(match[2]) - 1;
    if (year < 1 || month < 0 || month > 11) {
      return null;
    }
    return new Date(year, month, 1);
  }

  function formatYearMonthDataText(value, column) {
    var date = parseYearMonthValue(value);
    var mask;
    var text;
    if (!date) {
      return value == null ? '' : String(value);
    }
    text = date.getFullYear() + pad2(date.getMonth() + 1);
    mask = getEditorMask(column);
    if (mask && !isMaskAutoUnmask(getMaskOptions(column, mask))) {
      return applyMask(text, mask);
    }
    return text;
  }

  function parseDateValue(value) {
    var text;
    var match;
    var year;
    var month;
    var day;
    var date;
    if (editorDefinitions.date && typeof editorDefinitions.date.parse === 'function') {
      return editorDefinitions.date.parse(value, {});
    }
    if (value instanceof Date && !isNaN(value.getTime())) {
      return new Date(value.getFullYear(), value.getMonth(), value.getDate());
    }
    if (value == null || value === '') {
      return null;
    }
    text = String(value).trim();
    match = text.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/);
    if (!match) {
      match = text.match(/^(\d{4})(\d{2})(\d{2})$/);
    }
    if (!match) {
      return null;
    }
    year = Number(match[1]);
    month = Number(match[2]) - 1;
    day = Number(match[3]);
    date = new Date(year, month, day);
    if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) {
      return null;
    }
    return date;
  }

  function formatDateIso(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function formatDateDigits(date) {
    return date.getFullYear() + pad2(date.getMonth() + 1) + pad2(date.getDate());
  }

  function isDateLikeEditorType(type) {
    return type === 'date';
  }

  function isYearMonthMask(mask) {
    mask = String(mask || '');
    return mask === '9999/99' || mask === '9999-99';
  }

  function isYearMonthDateboxConfig(config, column) {
    var options = config && config.options ? config.options : {};
    var mask = column ? getEditorMask(column) : options.mask;
    return Boolean(config && config.type === 'date' && isYearMonthMask(mask));
  }

  function isYearMonthDateboxTarget(target) {
    return Boolean(target && isYearMonthDateboxConfig(target.config, target.column));
  }

  function pad2(value) {
    value = Number(value);
    return value < 10 ? '0' + value : String(value);
  }

  function bind(context, fn) {
    return function() {
      return fn.apply(context, arguments);
    };
  }

  function getGridEventDefinition(name) {
    return GRID_EVENT_DEFINITIONS[name] || {
      cancelable: true,
      aliasOf: null
    };
  }

  function getCanonicalGridEventName(name) {
    var eventName = String(name || '');
    var definition = GRID_EVENT_DEFINITIONS[eventName];
    return definition && definition.aliasOf ? definition.aliasOf : eventName;
  }

  function prepareGridEventArgs(grid, name, args) {
    var detail = args && typeof args === 'object' ? args : {};
    detail.grid = grid;
    detail.type = name;
    detail.cancel = detail.cancel === true;
    return detail;
  }

  function createWijmoEvent(grid, name, definition) {
    var handlers = [];
    return {
      _hasHandlers: function() {
        return handlers.length > 0;
      },
      addHandler: function(handler, self) {
        if (typeof handler === 'function') {
          handlers.push({ handler: handler, self: self || null });
        }
        return this;
      },
      removeHandler: function(handler, self) {
        var i;
        for (i = handlers.length - 1; i >= 0; i -= 1) {
          if (handlers[i].handler === handler && (self == null || handlers[i].self === self)) {
            handlers.splice(i, 1);
          }
        }
        return this;
      },
      raise: function(sender, args) {
        var i;
        var snapshot = handlers.slice();
        var eventGrid = sender || grid;
        args = prepareGridEventArgs(eventGrid, name, args);
        for (i = 0; i < snapshot.length; i += 1) {
          if (snapshot[i].handler.call(snapshot[i].self || grid, eventGrid, args) === false && definition.cancelable) {
            args.cancel = true;
          }
          if (!definition.cancelable) {
            args.cancel = false;
          }
        }
        if (!definition.cancelable) {
          args.cancel = false;
        }
        return args.cancel !== true;
      },
      clearHandlers: function() {
        handlers.length = 0;
      }
    };
  }

  function defineWijmoCompatibility(FabGridCtor) {
    var eventNames = Object.keys(GRID_EVENT_DEFINITIONS);
    var i;
    var name;

    Object.defineProperties(FabGridCtor.prototype, {
      hostElement: {
        get: function() {
          return this.host;
        }
      },
      hasFocus: {
        get: function() {
          var ownerDocument = this.root && this.root.ownerDocument;
          return !!(ownerDocument && ownerDocument.activeElement &&
            this.root.contains(ownerDocument.activeElement));
        }
      },
      isUpdating: {
        get: function() {
          return (this._updateCount || 0) > 0;
        }
      },
      itemsSource: {
        get: function() {
          return this._itemsSource;
        },
        set: function(value) {
          this.setItemsSource(value || []);
        }
      },
      collectionView: {
        get: function() {
          return this._collectionView || this.view;
        }
      },
      rows: {
        get: function() {
          return this.getRowCollection();
        }
      },
      frozenColumns: {
        get: function() {
          return this._frozenColumns || 0;
        },
        set: function(value) {
          this.setFrozenColumns(value);
        }
      },
      frozenRightColumns: {
        get: function() {
          return this._frozenRightColumns || 0;
        },
        set: function(value) {
          this.setFrozenRightColumns(value);
        }
      },
      showRowHeaders: {
        get: function() {
          return this.options.showRowHeaders;
        },
        set: function(value) {
          this.setShowRowHeaders(value);
        }
      },
      showFooter: {
        get: function() {
          return this.options.showFooter === true;
        },
        set: function(value) {
          this.setShowFooter(value);
        }
      },
      editMode: {
        get: function() {
          return this.options.allowEditing !== false && this.options.editOnSelect === true;
        },
        set: function(value) {
          this.setEditMode(value);
        }
      },
      multiSelectRows: {
        get: function() {
          return this.options.multiSelectRows === true;
        },
        set: function(value) {
          this.setMultiSelectRows(value);
        }
      },
      selectRowOnCellClick: {
        get: function() {
          return this.options.selectRowOnCellClick !== false;
        },
        set: function(value) {
          this.options.selectRowOnCellClick = value !== false;
        }
      },
      selectedRow: {
        get: function() {
          var row = this.selection && this.selection.row;
          var rows = this.rows;
          return row != null && row >= 0 && row < rows.length ? rows[row] : null;
        }
      },
      selectedItems: {
        get: function() {
          var rows;
          var item;
          var i;
          var j;
          if (this.options.multiSelectRows === true) {
            rows = [];
            for (i = 0; i < this.view.length; i += 1) {
              item = this.view[i];
              //2026.11.13 by codex, Include checked details hidden by collapsed groups without returning group headers.
              if (this.isRowGroup(item)) {
                if (item.collapsed) {
                  for (j = 0; j < item.items.length; j += 1) {
                    if (this.isItemSelected(item.items[j])) {
                      rows.push(item.items[j]);
                    }
                  }
                }
              } else if (!this.isRowGroupFooter(item) && this.selectedRowMap[i]) {
                rows.push(item);
              }
            }
            return rows;
          }
          item = this.rowSelection == null ? null : this.view[this.rowSelection];
          return item ? [item] : [];
        }
      },
      selectedRows: {
        get: function() {
          var row = this.rowSelection;
          var item = this.view[row];
          var rowCollection = this.rows;
          var rows;
          var i;
          if (this.options.multiSelectRows === true) {
            rows = [];
            for (i = 0; i < this.view.length; i += 1) {
              if (this.selectedRowMap[i]) {
                rows.push(rowCollection[i]);
              }
            }
            return rows;
          }
          return row != null && item ? [rowCollection[row]] : [];
        }
      },
      selectedRanges: {
        get: function() {
          return [this.getSelectionRange()];
        }
      },
      scrollPosition: {
        get: function() {
          var hostHidden = this._isHostLayoutHidden();
          var scrollState = hostHidden ? this.scrollState : null;
          return {
            x: scrollState ? scrollState.left : (this.bodyScroll ? this.bodyScroll.scrollLeft : 0),
            y: scrollState ? scrollState.top : (this.bodyScroll ? this.bodyScroll.scrollTop : 0)
          };
        },
        set: function(value) {
          if (!this.bodyScroll || !value) {
            return;
          }
          this.bodyScroll.scrollLeft = toNumber(value.x, this.bodyScroll.scrollLeft);
          this.bodyScroll.scrollTop = toNumber(value.y, this.bodyScroll.scrollTop);
          this.render();
        }
      },
      //2026.11.27 by codex, Preserve fixed-height scrolling unless automatic row measurement is enabled.
      autoRowHeights: {
        configurable: true,
        get: function() {
          return this.options.autoRowHeights === true;
        },
        set: function(value) {
          if (this.options.autoRowHeights === (value === true)) return;
          this.options.autoRowHeights = value === true;
          this._autoRowHeightState = null;
          this.refresh();
        }
      },
      scrollSize: {
        get: function() {
          return {
            width: this.totalWidth,
            height: this.options.autoRowHeights === true ? this.getRowsHeight() :
              this.view.length * this.options.rowHeight
          };
        }
      },
      viewRange: {
        get: function() {
          return {
            row: this.rowRange.start,
            col: this.columnRange.start,
            row2: Math.max(this.rowRange.start, this.rowRange.end - 1),
            col2: Math.max(this.columnRange.start, this.columnRange.end - 1)
          };
        }
      },
      activeCell: {
        get: function() {
          return this.root ? this.root.querySelector('.fg-cell.fg-selected, .fg-cell.fg-row-group-selected') : null;
        }
      },
      editRange: {
        get: function() {
          var edit = this.editing;
          var column;
          var col;
          if (!edit) {
            return null;
          }
          column = this.visibleColumns && this.visibleColumns[edit.col];
          col = column && typeof column._index === 'number' ? column._index : edit.col;
          return {
            row: edit.row,
            col: col,
            row2: edit.row,
            col2: col
          };
        }
      },
      activeEditor: {
        get: function() {
          return this.editing ? this.editor : null;
        }
      },
      isReadOnly: {
        get: function() {
          return this.options.allowEditing === false;
        },
        set: function(value) {
          this.options.allowEditing = value === true ? false : true;
          if (value === true) {
            this.options.editOnSelect = false;
            this.finishEditing(false);
          }
        }
      },
      itemFormatter: {
        get: function() {
          return this.options.itemFormatter;
        },
        set: function(value) {
          this.options.itemFormatter = typeof value === 'function' ? value : null;
          this.render();
        }
      },
      autoClipboard: {
        get: function() {
          return this.options.autoClipboard;
        },
        set: function(value) {
          this.options.autoClipboard = value !== false;
        }
      },
      autoSearch: {
        get: function() {
          return this.options.autoSearch;
        },
        set: function(value) {
          this.options.autoSearch = value === true;
          if (!this.options.autoSearch) {
            this.resetAutoSearch();
          }
        }
      },
      caseSensitiveSearch: {
        get: function() {
          return this.options.caseSensitiveSearch;
        },
        set: function(value) {
          this.options.caseSensitiveSearch = value === true;
          this.resetAutoSearch();
        }
      },
      allowSorting: {
        get: function() {
          return this.options.allowSorting;
        },
        set: function(value) {
          this.options.allowSorting = value !== false;
        }
      },
      allowFiltering: {
        get: function() {
          return this.options.filterMode !== false;
        },
        set: function(value) {
          this.setAllowFiltering(value);
        }
      },
      filterMode: {
        get: function() {
          return this.getFilterMode();
        },
        set: function(value) {
          this.setFilterMode(value);
        }
      },
      allowResizing: {
        get: function() {
          return this.options.allowResizing;
        },
        set: function(value) {
          this.options.allowResizing = value !== false;
          this.render();
        }
      },
      allowDragging: {
        get: function() {
          return this.options.allowDragging;
        },
        set: function(value) {
          this.options.allowDragging = value;
          this.render();
        }
      },
      allowMerging: {
        get: function() {
          return this.options.allowMerging;
        },
        set: function(value) {
          this.options.allowMerging = value;
        }
      },
      allowPinning: {
        get: function() {
          return this.options.allowPinning;
        },
        set: function(value) {
          this.options.allowPinning = value === true;
        }
      },
      alternatingRowStep: {
        get: function() {
          return normalizeAlternatingRowStep(this.options.alternatingRowStep);
        },
        set: function(value) {
          this.options.alternatingRowStep = normalizeAlternatingRowStep(value);
          this.render();
        }
      },
      activeCellBorder: {
        get: function() {
          return Math.max(0, toNumber(this.options.activeCellBorder, 1));
        },
        set: function(value) {
          this.options.activeCellBorder = Math.max(0, toNumber(value, 1));
          this.applyThemeOptions();
        }
      },
      stopNavigation: {
        get: function() {
          return this._stopNavigation === true;
        },
        set: function(value) {
          this._stopNavigation = value === true;
          this.applyStopNavigation();
        }
      },
      copyHeaders: {
        get: function() {
          return this.options.copyHeaders;
        },
        set: function(value) {
          this.options.copyHeaders = value;
        }
      },
      frozenRows: {
        get: function() {
          return toNumber(this.options.frozenRows, 0);
        },
        set: function(value) {
          this.options.frozenRows = Math.max(0, toNumber(value, 0));
        }
      },
      selectionMode: {
        get: function() {
          return this.options.selectionMode;
        },
        set: function(value) {
          this.options.selectionMode = normalizeSelectionMode(value);
          if (this.options.selectionMode === SELECTION_MODE.Cell) {
            this.selectionAnchor = {
              row: this.selection.row,
              col: this.selection.col
            };
          }
          this.render();
        }
      },
      highlightActiveRow: {
        get: function() {
          return this.options.highlightActiveRow !== false;
        },
        set: function(value) {
          this.options.highlightActiveRow = value !== false;
          this.render();
        }
      }
    });

    for (i = 0; i < eventNames.length; i += 1) {
      name = eventNames[i];
      defineWijmoOnMethod(FabGridCtor, name);
    }
  }

  function defineWijmoOnMethod(FabGridCtor, eventName) {
    var methodName = 'on' + eventName.charAt(0).toUpperCase() + eventName.slice(1);
    if (FabGridCtor.prototype[methodName]) {
      return;
    }
    FabGridCtor.prototype[methodName] = function(args) {
      return this.emit(eventName, args || {});
    };
  }

  function toNumber(value, fallback) {
    var number = Number(value);
    return isFinite(number) ? number : fallback;
  }

  function normalizeNonNegativeInteger(value, fallback) {
    return Math.max(0, Math.floor(toNumber(value, fallback)));
  }

  function normalizePositiveNumber(value, fallback) {
    var number = toNumber(value, fallback);
    return number > 0 ? number : fallback;
  }

  function normalizeAlternatingRowStep(value) {
    var number;
    if (value === undefined) {
      return DEFAULT_OPTIONS.alternatingRowStep;
    }
    if (value === false) {
      return false;
    }
    number = Number(value);
    if (!isFinite(number) || number <= 0) {
      return false;
    }
    return Math.max(1, Math.floor(number));
  }

  function normalizeGridOptions(options, suppliedOptions) {
    suppliedOptions = suppliedOptions || options || {};
    options.rowHeight = normalizePositiveNumber(options.rowHeight, DEFAULT_OPTIONS.rowHeight);
    options.columnMinWidth = normalizePositiveNumber(options.columnMinWidth, DEFAULT_OPTIONS.columnMinWidth);
    options.overscanRows = normalizeNonNegativeInteger(options.overscanRows, DEFAULT_OPTIONS.overscanRows);
    options.fastScrollOverscanRows = normalizeNonNegativeInteger(options.fastScrollOverscanRows, DEFAULT_OPTIONS.fastScrollOverscanRows);
    options.overscanColumns = normalizeNonNegativeInteger(options.overscanColumns, DEFAULT_OPTIONS.overscanColumns);
    options.frozenColumns = normalizeNonNegativeInteger(options.frozenColumns, DEFAULT_OPTIONS.frozenColumns);
    options.frozenRightColumns = normalizeNonNegativeInteger(options.frozenRightColumns, DEFAULT_OPTIONS.frozenRightColumns);
    options.alternatingRowStep = normalizeAlternatingRowStep(options.alternatingRowStep);
    options.selectionMode = normalizeSelectionMode(options.selectionMode);
    options.highlightActiveRow = options.highlightActiveRow !== false;
    options.filterMode = Object.prototype.hasOwnProperty.call(suppliedOptions, 'filterMode') ?
      normalizeFilterMode(suppliedOptions.filterMode) :
      suppliedOptions.allowFiltering === false ? false : normalizeFilterMode(DEFAULT_OPTIONS.filterMode);
    options.allowFiltering = options.filterMode !== false;
    delete options.showSearchRow;
    return options;
  }

  function normalizeFilterMode(value) {
    var source;
    var result = [];
    if (value === false) {
      return false;
    }
    source = Array.isArray(value) ? value : value === undefined ? DEFAULT_OPTIONS.filterMode : [];
    source.forEach(function(item) {
      var normalized = String(item || '').toLowerCase();
      if (normalized === 'excel') {
        normalized = FILTER_MODE_EXCEL;
      } else if (normalized === 'searchrow' || normalized === 'search-row') {
        normalized = FILTER_MODE_SEARCH_ROW;
      } else {
        return;
      }
      if (result.indexOf(normalized) < 0) {
        result.push(normalized);
      }
    });
    return result.length ? result : false;
  }

  function getActiveFilterMode(options) {
    return options && Array.isArray(options.filterMode) && options.filterMode.length ?
      options.filterMode[0] : null;
  }

  function hasFilterMode(options, mode) {
    return !!(options && Array.isArray(options.filterMode) && options.filterMode.indexOf(mode) >= 0);
  }

  function areFilterModesEqual(left, right) {
    if (left === false || right === false) {
      return left === right;
    }
    return Array.isArray(left) && Array.isArray(right) &&
      left.length === right.length && left.every(function(item, index) {
        return item === right[index];
      });
  }

  function normalizeSelectionMode(value) {
    value = value == null ? '' : String(value).toLowerCase();
    return value === 'cellrange' || value === 'cell-range' || value === 'range' ?
      SELECTION_MODE.CellRange : SELECTION_MODE.Cell;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function closest(target, className) {
    if (target && target.nodeType !== 1) {
      target = target.parentNode;
    }
    while (target && target.nodeType === 1) {
      if (hasClass(target, className)) {
        return target;
      }
      target = target.parentNode;
    }
    return null;
  }

  function isPointInElement(clientX, clientY, element) {
    var rect;
    if (!element) {
      return false;
    }
    rect = element.getBoundingClientRect();
    return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
  }

  function createFilterMenuItemHandler(grid, column, operator) {
    return function(event) {
      grid.selectFilterMenuOperator(column, operator, event);
    };
  }

  function hasClass(element, className) {
    return (' ' + element.className + ' ').indexOf(' ' + className + ' ') >= 0;
  }

  function normalizeTextAlign(value) {
    value = String(value || '').toLowerCase();
    if (value === 'right' || value === 'center') {
      return value;
    }
    return 'left';
  }

  function normalizeJustifyContent(value) {
    value = String(value || '').toLowerCase();
    if (value === 'right') {
      return 'flex-end';
    }
    if (value === 'center') {
      return 'center';
    }
    return 'flex-start';
  }

  function findRowIndexByItem(rows, item) {
    var i;
    if (item == null) {
      return -1;
    }
    for (i = 0; i < rows.length; i += 1) {
      if (rows[i] === item) {
        return i;
      }
    }
    return -1;
  }

  function isWeakSetValue(value) {
    return value !== null && (typeof value === 'object' || typeof value === 'function');
  }

  function rowMatchesSearch(item, columns, searchText) {
    var skipFiniteNumbers;
    var i;
    var value;
    for (i = 0; i < columns.length; i += 1) {
      if (columns[i].visible === false) {
        continue;
      }
      value = getByBinding(item, columns[i].binding);
      if (isFiniteNumber(value)) {
        //2026.12.14 by codex, Check once on the first finite number. Its text can only contain digits, signs, a dot or e.
        if (skipFiniteNumbers === undefined) {
          skipFiniteNumbers = typeof searchText === 'string' && /[^0-9e+.-]/.test(searchText);
        }
        if (skipFiniteNumbers) {
          continue;
        }
      }
      if (value != null && String(value).toLowerCase().indexOf(searchText) >= 0) {
        return true;
      }
    }
    return false;
  }

  function rowMatchesColumnSearch(item, columns, searchValues, searchOperators) {
    var i;
    var column;
    var text;
    var key;
    var operator;
    for (i = 0; i < columns.length; i += 1) {
      column = columns[i];
      key = getColumnSearchKey(column);
      text = searchValues[key];
      if (!text) {
        continue;
      }
      operator = searchOperators ? searchOperators[key] : '';
      if (!columnValueMatchesSearch(getByBinding(item, column.binding), column, text, operator)) {
        return false;
      }
    }
    return true;
  }

  function rowMatchesExcelFilters(item, columns, filters) {
    var selectedKeys;
    var column;
    var filter;
    var key;
    var value;
    var i;
    var j;
    for (i = 0; i < columns.length; i += 1) {
      column = columns[i];
      key = getColumnSearchKey(column);
      filter = filters[key];
      if (!filter) {
        continue;
      }
      value = getByBinding(item, column.binding);
      if (filter.type !== 'values' || !Array.isArray(filter.values)) {
        continue;
      }
      selectedKeys = filter._valueKeyMap;
      if (!selectedKeys) {
        selectedKeys = createDictionary();
        for (j = 0; j < filter.values.length; j += 1) {
          selectedKeys[getExcelFilterValueKey(filter.values[j], column)] = true;
        }
        try {
          Object.defineProperty(filter, '_valueKeyMap', { value: selectedKeys, configurable: true });
        } catch (error) {
          filter._valueKeyMap = selectedKeys;
        }
      }
      if (selectedKeys[getExcelFilterValueKey(value, column)] !== true) {
        return false;
      }
    }
    return true;
  }

  function getExcelFilterValueKey(value, column) {
    var type;
    var json;
    var number;
    if (column && column.dataType === 'number') {
      number = normalizeNumberValue(value);
      if (number != null) {
        value = number;
      }
    }
    if (value == null) {
      return value === null ? 'null:' : 'undefined:';
    }
    if (value instanceof Date) {
      return 'date:' + value.getTime();
    }
    type = typeof value;
    if (type === 'number') {
      return 'number:' + (isNaN(value) ? 'NaN' : String(value));
    }
    if (type === 'string' || type === 'boolean' || type === 'bigint') {
      return type + ':' + String(value);
    }
    try {
      json = JSON.stringify(value);
    } catch (error) {
      json = String(value);
    }
    return type + ':' + json;
  }

  function hasExcelFilterEntries(filters) {
    var key;
    for (key in filters || {}) {
      if (Object.prototype.hasOwnProperty.call(filters, key) && filters[key]) {
        return true;
      }
    }
    return false;
  }

  function columnValueMatchesSearch(value, column, searchText, operator) {
    var expected;
    var actual;
    var dateConfig;
    var sourceDate;
    var targetDate;
    var sourceText;
    var alternateSourceText;
    var targetText;
    if (searchText == null || String(searchText).trim() === '') {
      return true;
    }
    operator = normalizeColumnSearchOperator(operator);
    if (value == null) {
      return operator === 'ne';
    }
    if (operator === 'in') {
      return String(searchText).split(',').some(function(candidate) {
        candidate = candidate.trim();
        return candidate !== '' && columnValueMatchesSearch(value, column, candidate, 'eq');
      });
    }
    if (column.dataType === 'number') {
      expected = parseValue(searchText, 'number');
      actual = normalizeNumberValue(value);
      if (expected == null || actual == null) {
        return false;
      }
      operator = operator || 'eq';
      if (operator === 'gte') {
        return actual >= expected;
      }
      if (operator === 'gt') {
        return actual > expected;
      }
      if (operator === 'lte') {
        return actual <= expected;
      }
      if (operator === 'lt') {
        return actual < expected;
      }
      if (operator === 'ne') {
        return actual !== expected;
      }
      return actual === expected;
    }
    dateConfig = getColumnEditorConfig(column);
    if (dateConfig && isDateLikeEditorType(dateConfig.type)) {
      operator = operator || 'starts';
      sourceDate = parseDateboxEditorValue(value, dateConfig, column);
      targetDate = parseDateboxEditorValue(searchText, dateConfig, column);
      if (isComparisonSearchOperator(operator) && sourceDate && targetDate) {
        sourceText = isYearMonthDateboxConfig(dateConfig, column) ? formatYearMonthDataText(sourceDate, column) : formatDateIso(sourceDate);
        targetText = isYearMonthDateboxConfig(dateConfig, column) ? formatYearMonthDataText(targetDate, column) : formatDateIso(targetDate);
      } else {
        sourceText = sourceDate ?
          (isYearMonthDateboxConfig(dateConfig, column) ? formatYearMonthEditorText(sourceDate, dateConfig, column) : formatDateboxEditorText(sourceDate, dateConfig, column)).toLowerCase() :
          String(value).toLowerCase();
        targetText = String(searchText).toLowerCase();
      }
    } else if (dateConfig && dateConfig.type === 'time') {
      sourceText = formatMaskText(value, { mask: getEditorMask(column) }).toLowerCase();
      alternateSourceText = String(value).toLowerCase();
      targetText = String(searchText).toLowerCase();
      operator = operator || 'starts';
    } else if (dateConfig && dateConfig.type === 'combo') {
      sourceText = getComboboxTextByValue(value, dateConfig).toLowerCase();
      alternateSourceText = String(value).toLowerCase();
      targetText = String(searchText).toLowerCase();
      operator = operator || 'starts';
    } else {
      sourceText = String(value).toLowerCase();
      targetText = String(searchText).toLowerCase();
      operator = operator || 'starts';
    }
    if (alternateSourceText != null && alternateSourceText !== sourceText && searchTextMatchesOperator(alternateSourceText, targetText, operator)) {
      return true;
    }
    return searchTextMatchesOperator(sourceText, targetText, operator);
  }

  function searchTextMatchesOperator(sourceText, targetText, operator) {
    if (operator === 'contains') {
      return sourceText.indexOf(targetText) >= 0;
    }
    if (operator === 'ends') {
      return sourceText.lastIndexOf(targetText) === sourceText.length - targetText.length;
    }
    if (operator === 'not-starts') {
      return sourceText.indexOf(targetText) !== 0;
    }
    if (operator === 'not-contains') {
      return sourceText.indexOf(targetText) < 0;
    }
    if (operator === 'not-ends') {
      return sourceText.lastIndexOf(targetText) !== sourceText.length - targetText.length;
    }
    if (operator === 'gte') {
      return sourceText >= targetText;
    }
    if (operator === 'gt') {
      return sourceText > targetText;
    }
    if (operator === 'lte') {
      return sourceText <= targetText;
    }
    if (operator === 'lt') {
      return sourceText < targetText;
    }
    if (operator === 'ne') {
      return sourceText !== targetText;
    }
    if (operator === 'eq') {
      return sourceText === targetText;
    }
    return sourceText.indexOf(targetText) === 0;
  }

  function isComparisonSearchOperator(operator) {
    return operator === 'gte' ||
      operator === 'gt' ||
      operator === 'lte' ||
      operator === 'lt' ||
      operator === 'ne' ||
      operator === 'eq';
  }

  function getColumnSearchOperatorDefinitions(column) {
    if (isColumnSearchComparable(column)) {
      return [
        { operator: 'gte', symbol: '≥', labelKey: 'filter.greaterThanOrEqual' },
        { operator: 'gt', symbol: '>', labelKey: 'filter.greaterThan' },
        { operator: 'lte', symbol: '≤', labelKey: 'filter.lessThanOrEqual' },
        { operator: 'lt', symbol: '<', labelKey: 'filter.lessThan' },
        { operator: 'ne', symbol: '≠', labelKey: 'filter.notEqual' },
        { operator: 'eq', symbol: '=', labelKey: 'filter.equal' },
        { operator: '', symbol: '', labelKey: 'filter.clear' }
      ];
    }
    return [
      { operator: 'starts', symbol: '^', labelKey: 'filter.startsWith' },
      { operator: 'contains', symbol: '∋', labelKey: 'filter.contains' },
      { operator: 'ends', symbol: '$', labelKey: 'filter.endsWith' },
      { operator: 'not-starts', symbol: '!^', labelKey: 'filter.notStartsWith' },
      { operator: 'not-contains', symbol: '!∋', labelKey: 'filter.notContains' },
      { operator: 'not-ends', symbol: '!$', labelKey: 'filter.notEndsWith' },
      { operator: 'gte', symbol: '≥', labelKey: 'filter.greaterThanOrEqual' },
      { operator: 'gt', symbol: '>', labelKey: 'filter.greaterThan' },
      { operator: 'lte', symbol: '≤', labelKey: 'filter.lessThanOrEqual' },
      { operator: 'lt', symbol: '<', labelKey: 'filter.lessThan' },
      { operator: 'ne', symbol: '≠', labelKey: 'filter.notEqual' },
      { operator: 'eq', symbol: '=', labelKey: 'filter.equal' },
      { operator: '', symbol: '', labelKey: 'filter.clear' }
    ];
  }

  function isColumnSearchComparable(column) {
    var config;
    if (!column) {
      return false;
    }
    if (column.dataType === 'number') {
      return true;
    }
    config = getColumnEditorConfig(column);
    return config && (isDateLikeEditorType(config.type) || config.type === 'time');
  }

  function normalizeColumnSearchOperator(operator) {
    operator = String(operator || '').toLowerCase();
    if (
      operator === 'starts' ||
      operator === 'contains' ||
      operator === 'ends' ||
      operator === 'not-starts' ||
      operator === 'not-contains' ||
      operator === 'not-ends' ||
      operator === 'gte' ||
      operator === 'gt' ||
      operator === 'lte' ||
      operator === 'lt' ||
      operator === 'ne' ||
      operator === 'eq' ||
      operator === 'in'
    ) {
      return operator;
    }
    return '';
  }

  function getColumnSearchOperatorSymbol(operator) {
    if (String(operator || '').toLowerCase() === 'in') {
      return 'IN';
    }
    operator = normalizeColumnSearchOperator(operator);
    if (operator === 'starts') {
      return '^';
    }
    if (operator === 'contains') {
      return '∋';
    }
    if (operator === 'ends') {
      return '$';
    }
    if (operator === 'not-starts') {
      return '!^';
    }
    if (operator === 'not-contains') {
      return '!∋';
    }
    if (operator === 'not-ends') {
      return '!$';
    }
    if (operator === 'gte') {
      return '≥';
    }
    if (operator === 'gt') {
      return '>';
    }
    if (operator === 'lte') {
      return '≤';
    }
    if (operator === 'lt') {
      return '<';
    }
    if (operator === 'ne') {
      return '≠';
    }
    if (operator === 'eq') {
      return '=';
    }
    return '';
  }

  function getColumnSearchKey(column) {
    if (!column) {
      return '';
    }
    return column.binding != null && column.binding !== '' ? 'binding:' + column.binding : 'index:' + column._index;
  }

  function parseValue(value, type) {
    var text;
    var number;
    if (type === 'number') {
      if (editorDefinitions.number && typeof editorDefinitions.number.parse === 'function') {
        return editorDefinitions.number.parse(value, { groupSeparator: ',' });
      }
      if (value == null) {
        return null;
      }
      text = stripNumberGroupSeparators(value).trim();
      if (text === '' || text === '-' || text === '.' || text === '-.') {
        return null;
      }
      number = Number(text);
      return isFinite(number) ? number : null;
    }
    if (type === 'boolean') {
      return value === true || value === 'true' || value === '1' || value === 'yes' || value === 'Y';
    }
    return value;
  }

  function getMaskDataValue(value, column) {
    var raw = extractMaskCharacters(value, column.mask);
    if (isMaskValueIncludingLiterals(column)) {
      return applyMask(raw, column.mask);
    }
    return raw;
  }

  function getValidationRowId(key) {
    var index = String(key || '').indexOf('::');
    return index >= 0 ? String(key).slice(0, index) : '';
  }

  function stripNumberGroupSeparators(value) {
    if (editorDefinitions.number && typeof editorDefinitions.number.stripFormatting === 'function') {
      return editorDefinitions.number.stripFormatting(value, { groupSeparator: ',' });
    }
    return String(value).replace(/,/g, '');
  }

  function isDigitKey(key) {
    return /^[0-9]$/.test(key);
  }

  function isNumberEditorTextAllowed(editor, text) {
    if (editorDefinitions.number && typeof editorDefinitions.number.isTextAllowed === 'function') {
      return editorDefinitions.number.isTextAllowed(editor, text, { groupSeparator: ',' });
    }
    var start = editor.selectionStart == null ? editor.value.length : editor.selectionStart;
    var end = editor.selectionEnd == null ? start : editor.selectionEnd;
    var next = editor.value.slice(0, start) + text + editor.value.slice(end);
    return stripNumberGroupSeparators(next).trim() === sanitizeNumberEditorText(next);
  }

  function sanitizeNumberEditorText(value) {
    if (editorDefinitions.number && typeof editorDefinitions.number.sanitize === 'function') {
      return editorDefinitions.number.sanitize(value, { groupSeparator: ',' });
    }
    var text = stripNumberGroupSeparators(value).trim();
    var output = '';
    var hasDecimal = false;
    var i;
    var ch;
    for (i = 0; i < text.length; i += 1) {
      ch = text.charAt(i);
      if (isDigitKey(ch)) {
        output += ch;
      } else if (ch === '.' && !hasDecimal) {
        output += ch;
        hasDecimal = true;
      } else if (ch === '-' && output === '') {
        output = '-';
      }
    }
    return output;
  }

  function sanitizeDateEditorText(value) {
    if (editorDefinitions.date && typeof editorDefinitions.date.sanitize === 'function') {
      return editorDefinitions.date.sanitize(value, { mask: editorDefinitions.date.mask });
    }
    return String(value == null ? '' : value).replace(/[^0-9]/g, '').slice(0, 8);
  }

  function sanitizeYearMonthEditorText(value) {
    if (editorDefinitions.date && typeof editorDefinitions.date.sanitize === 'function') {
      return editorDefinitions.date.sanitize(value, { mask: '9999/99' });
    }
    return String(value == null ? '' : value).replace(/[^0-9]/g, '').slice(0, 6);
  }

  function getNumberCopyText(value) {
    if (editorDefinitions.number && typeof editorDefinitions.number.getCopyText === 'function') {
      return editorDefinitions.number.getCopyText(value, { groupSeparator: ',' });
    }
    return stripNumberGroupSeparators(value == null ? '' : value).trim();
  }

  function formatNumberEditorText(value, useThousandsSeparator, precision) {
    if (editorDefinitions.number && typeof editorDefinitions.number.format === 'function') {
      return editorDefinitions.number.format(value, {
        thousandsSeparator: useThousandsSeparator === true,
        precision: precision
      });
    }
    var text = stripNumberGroupSeparators(value).trim();
    var number;
    var sign = '';
    var hasDecimal;
    var parts;
    var integer;
    var decimal;
    if (text === '') {
      return '';
    }
    if (text === '-') {
      return text;
    }
    if (!/^-?\d*(?:\.\d*)?$/.test(text)) {
      return String(value);
    }
    if (precision != null) {
      number = Number(text);
      if (isFinite(number)) {
        text = number.toFixed(precision);
      }
    }
    if (text.charAt(0) === '-') {
      sign = text.charAt(0);
      text = text.slice(1);
    }
    hasDecimal = text.indexOf('.') >= 0;
    parts = text.split('.');
    integer = parts[0] || '0';
    decimal = parts.length > 1 ? parts[1] : '';
    integer = integer.replace(/^0+(?=\d)/, '');
    if (useThousandsSeparator === true) {
      integer = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }
    return sign + integer + (hasDecimal ? '.' + decimal : '');
  }

  function normalizeColorValue(value) {
    if (editorDefinitions.color && typeof editorDefinitions.color.normalize === 'function') {
      return editorDefinitions.color.normalize(value);
    }
    var text = value == null ? '' : String(value).trim().toLowerCase();
    var hex;
    if (!text) return '';
    if (text.charAt(0) !== '#') text = '#' + text;
    hex = text.slice(1);
    if (!/^(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(hex)) return '';
    if (hex.length === 3 || hex.length === 4) {
      hex = hex.replace(/./g, function(character) { return character + character; });
    }
    return '#' + hex;
  }

  function parseColorValue(value) {
    if (editorDefinitions.color && typeof editorDefinitions.color.parse === 'function') {
      return editorDefinitions.color.parse(value);
    }
    return normalizeColorValue(value) || (value == null ? '' : String(value).trim());
  }

  function isColorValueValid(value) {
    if (editorDefinitions.color && typeof editorDefinitions.color.isValid === 'function') {
      return editorDefinitions.color.isValid(value);
    }
    return Boolean(normalizeColorValue(value));
  }

  function getColorPalette(config) {
    var options = config && config.options ? config.options : {};
    return Array.isArray(options.palette) && options.palette.length ? options.palette : DEFAULT_COLOR_PALETTE;
  }

  function findColumnByOffset(columns, start, end, offset) {
    var low = start;
    var high = end - 1;
    var mid;
    var col;
    var result = start;
    while (low <= high) {
      mid = Math.floor((low + high) / 2);
      col = columns[mid];
      if (col._left + col._width <= offset) {
        low = mid + 1;
      } else {
        result = mid;
        high = mid - 1;
      }
    }
    return result;
  }

  installFabGridView(FabGrid, {
    CellType: CellType,
    DEFAULT_OPTIONS: DEFAULT_OPTIONS,
    clamp: clamp,
    closest: closest,
    escapeHtml: escapeHtml,
    findColumnByOffset: findColumnByOffset,
    formatMaskText: formatMaskText,
    formatNumberDisplayText: formatNumberDisplayText,
    getByBinding: getByBinding,
    getColumnEditorConfig: getColumnEditorConfig,
    getColumnSearchIconConfigs: getColumnSearchIconConfigs,
    getColumnSearchKey: getColumnSearchKey,
    getColumnSearchOperatorSymbol: getColumnSearchOperatorSymbol,
    getActiveFilterMode: getActiveFilterMode,
    getComboboxTextByValue: getComboboxTextByValue,
    getEditorMask: getEditorMask,
    getExplicitEditorMask: getExplicitEditorMask,
    getIconConfigWidth: getIconConfigWidth,
    getMaskOptions: getMaskOptions,
    getNumberPrecision: getNumberPrecision,
    normalizeNumberValue: normalizeNumberValue,
    hasClass: hasClass,
    hasExcelFilterEntries: hasExcelFilterEntries,
    isDateLikeEditorType: isDateLikeEditorType,
    measureNativeScrollbarGutters: measureNativeScrollbarGutters,
    normalizeClassName: normalizeClassName,
    normalizeColorValue: normalizeColorValue,
    normalizeColumnSearchOperator: normalizeColumnSearchOperator,
    normalizeAlternatingRowStep: normalizeAlternatingRowStep,
    normalizeGridOptions: normalizeGridOptions,
    normalizeJustifyContent: normalizeJustifyContent,
    normalizeNonNegativeInteger: normalizeNonNegativeInteger,
    normalizePositiveNumber: normalizePositiveNumber,
    normalizeTextAlign: normalizeTextAlign,
    shouldUseThousandsSeparator: shouldUseThousandsSeparator,
    toNumber: toNumber,
    trimText: trimText
  });
  installFabGridFilterUi(FabGrid, {
    applyMask: applyMask,
    closest: closest,
    countMaskCharactersBeforeCaret: countMaskCharactersBeforeCaret,
    createDictionary: createDictionary,
    createFilterMenuItemHandler: createFilterMenuItemHandler,
    extractMaskCharacters: extractMaskCharacters,
    formatMaskText: formatMaskText,
    getByBinding: getByBinding,
    getColumnEditorConfig: getColumnEditorConfig,
    getColumnSearchIconConfigs: getColumnSearchIconConfigs,
    getColumnSearchKey: getColumnSearchKey,
    getColumnSearchOperatorDefinitions: getColumnSearchOperatorDefinitions,
    getActiveFilterMode: getActiveFilterMode,
    getComboboxTextByValue: getComboboxTextByValue,
    getEditorMask: getEditorMask,
    getExcelFilterValueKey: getExcelFilterValueKey,
    hasFilterMode: hasFilterMode,
    getMaskCaretPosition: getMaskCaretPosition,
    hasClass: hasClass,
    isDateLikeEditorType: isDateLikeEditorType,
    normalizeColorValue: normalizeColorValue,
    normalizeNumberValue: normalizeNumberValue,
    rowMatchesExcelFilters: rowMatchesExcelFilters,
    sanitizeDateEditorText: sanitizeDateEditorText,
    toNumber: toNumber,
    trimText: trimText
  });
  installFabGridSelection(FabGrid, {
    getUnmaskedEditorValue: getUnmaskedEditorValue,
    DEFAULT_OPTIONS: DEFAULT_OPTIONS,
    clamp: clamp,
    closest: closest,
    findRowIndexByItem: findRowIndexByItem,
    getByBinding: getByBinding,
    getColumnEditorConfig: getColumnEditorConfig,
    getExplicitEditorMask: getExplicitEditorMask,
    getMaskCopyText: getMaskCopyText,
    getMaskDataValue: getMaskDataValue,
    getMaskOptions: getMaskOptions,
    getActiveFilterMode: getActiveFilterMode,
    getNumberCopyText: getNumberCopyText,
    isHotKey: isHotKey,
    isSafeBinding: isSafeBinding,
    isWeakSetValue: isWeakSetValue,
    parseValue: parseValue,
    setByBinding: setByBinding,
    toNumber: toNumber
  });
  installFabGridEditorRuntime(FabGrid, {
    applyMask: applyMask,
    clamp: clamp,
    closest: closest,
    countMaskCharactersBeforeCaret: countMaskCharactersBeforeCaret,
    editorDefinitions: editorDefinitions,
    escapeHtml: escapeHtml,
    extractMaskCharacters: extractMaskCharacters,
    formatDateIso: formatDateIso,
    formatDateboxEditorText: formatDateboxEditorText,
    formatLocaleText: formatLocaleText,
    formatMaskText: formatMaskText,
    formatNumberEditorText: formatNumberEditorText,
    formatYearMonthDataText: formatYearMonthDataText,
    formatYearMonthEditorText: formatYearMonthEditorText,
    getByBinding: getByBinding,
    getColorPalette: getColorPalette,
    getColumnEditorConfig: getColumnEditorConfig,
    getComboboxData: getComboboxData,
    getComboboxDataValue: getComboboxDataValue,
    getComboboxItemText: getComboboxItemText,
    getComboboxItemValue: getComboboxItemValue,
    getComboboxTextByValue: getComboboxTextByValue,
    getDateboxDataValue: getDateboxDataValue,
    getUnmaskedEditorValue: getUnmaskedEditorValue,
    getEditorIconConfigWidth: getEditorIconConfigWidth,
    getEditorIconConfigs: getEditorIconConfigs,
    getEditorMask: getEditorMask,
    getExplicitEditorMask: getExplicitEditorMask,
    getMaskCaretPosition: getMaskCaretPosition,
    getMaskCopyText: getMaskCopyText,
    getMaskDataValue: getMaskDataValue,
    getMaskOptions: getMaskOptions,
    getNumberCopyText: getNumberCopyText,
    getNumberPrecision: getNumberPrecision,
    getValidationRowId: getValidationRowId,
    hasClass: hasClass,
    isColorValueValid: isColorValueValid,
    isComboboxValueInList: isComboboxValueInList,
    isDateLikeEditorType: isDateLikeEditorType,
    isDigitKey: isDigitKey,
    isNumberEditorTextAllowed: isNumberEditorTextAllowed,
    isPromiseLike: isPromiseLike,
    isSafeBinding: isSafeBinding,
    isYearMonthDateboxConfig: isYearMonthDateboxConfig,
    isYearMonthDateboxTarget: isYearMonthDateboxTarget,
    mergeOptions: mergeOptions,
    normalizeClassName: normalizeClassName,
    normalizeColorValue: normalizeColorValue,
    normalizeEditorCharcase: normalizeEditorCharcase,
    normalizeTextAlign: normalizeTextAlign,
    normalizeValidationResult: normalizeValidationResult,
    parseColorValue: parseColorValue,
    parseDateValue: parseDateValue,
    parseDateboxEditorValue: parseDateboxEditorValue,
    parseValue: parseValue,
    parseYearMonthValue: parseYearMonthValue,
    roundNumberValue: roundNumberValue,
    sanitizeDateEditorText: sanitizeDateEditorText,
    sanitizeNumberEditorText: sanitizeNumberEditorText,
    setByBinding: setByBinding,
    shouldUseThousandsSeparator: shouldUseThousandsSeparator,
    toNumber: toNumber,
    trimText: trimText
  });
  installFabGridComboGridEditor(FabGrid, {
    getColumnEditorConfig: getColumnEditorConfig,
    getComboboxData: getComboboxData,
    getComboboxItemText: getComboboxItemText,
    getComboboxItemValue: getComboboxItemValue,
    normalizeEditorCharcase: normalizeEditorCharcase
  });
  defineWijmoCompatibility(FabGrid);
  FabGrid.SelectionMode = SELECTION_MODE;
  FabGrid.Row = Row;
  FabGrid.GroupRow = GroupRow;
  installFabGridData(FabGrid, {
    DEFAULT_OPTIONS: DEFAULT_OPTIONS,
    formatNumberDisplayText: formatNumberDisplayText,
    getColumnSearchKey: getColumnSearchKey,
    getActiveFilterMode: getActiveFilterMode,
    hasFilterMode: hasFilterMode,
    mergeOptions: mergeOptions,
    normalizeColumnSearchOperator: normalizeColumnSearchOperator,
    rowMatchesExcelFilters: rowMatchesExcelFilters,
    rowMatchesColumnSearch: rowMatchesColumnSearch,
    rowMatchesSearch: rowMatchesSearch
  });
  installFabGridTree(FabGrid, {
    closest: closest,
    getByBinding: getByBinding,
    setByBinding: setByBinding,
    toNumber: toNumber
  });
  installFabGridDrag(FabGrid, {
    bind: bind,
    closest: closest,
    getByBinding: getByBinding,
    toNumber: toNumber
  });
  installFabGridExport(FabGrid, {
    getByBinding: getByBinding,
    getNumberPrecision: getNumberPrecision,
    parseValue: parseValue,
    shouldUseThousandsSeparator: shouldUseThousandsSeparator,
    toNumber: toNumber
  });

  FabGrid.locales = getLocaleMap();
  FabGrid.themes = FABGRID_THEMES.slice();
  FabGrid.normalizeLocale = normalizeLocaleName;
  FabGrid.editorDefinitions = editorDefinitions;
  FabGrid.defaultLocale = getDefaultLocaleName();
  FabGrid.addLocale = function(name, messages) {
    if (name && messages) {
      FabGrid.locales[String(name)] = messages;
    }
    return FabGrid;
  };
  FabGrid.setDefaultLocale = function(locale) {
    fabGridDefaultLocale = normalizeLocaleName(locale);
    FabGrid.defaultLocale = fabGridDefaultLocale;
    return FabGrid;
  };

  return FabGrid;
}
