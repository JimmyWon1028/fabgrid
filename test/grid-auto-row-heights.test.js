import test from 'node:test';
import assert from 'node:assert/strict';
import { createFabGridFactory } from '../src/grid/fabgrid.js';

const FabGrid = createFabGridFactory({});

function createGrid(count = 5, options = {}) {
  const grid = Object.create(FabGrid.prototype);
  grid.refresh = function() {};
  grid.options = Object.assign({ autoRowHeights: true, rowHeight: 31, overscanRows: 0, syncScrollRender: false }, options);
  grid.source = Array.from({ length: count }, (_, index) => ({ text: 'Row ' + index, height: index === 1 ? 62 : 31 }));
  grid.view = grid.source.slice();
  grid.visibleColumns = [{ binding: 'text', _index: 0, _left: 0, _width: 100 }];
  grid.columns = grid.visibleColumns;
  grid.root = null;
  grid.bodyScroll = { scrollTop: 0, scrollLeft: 0, clientHeight: 100, scrollHeight: count * 100, clientWidth: 300 };
  grid.scrollState = { directionY: 0, extraRows: 0 };
  grid.selection = { row: 0, col: 0 };
  grid._frozenColumns = 1;
  grid.scrollableColumnEnd = 1;
  grid.getScrollableContentHeight = function() { return 100; };
  grid.isRowGroup = function(item) { return item.group === true; };
  grid.render = function() { return true; };
  return grid;
}

function seedHeights(grid, heights) {
  const state = grid.prepareAutoRowHeights();
  state.heights = heights.slice();
  state.offsets = [0];
  heights.forEach(function(height) { state.offsets.push(state.offsets[state.offsets.length - 1] + height); });
  return state;
}

function installMeasurementDom(t, grid) {
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  const calls = [];
  const boxes = [];
  globalThis.window = { getComputedStyle: function() { return { font: '14px sans-serif' }; } };
  globalThis.document = {
    createElement: function() {
      return {
        style: {},
        appendChild: function() { calls.push('write'); },
        remove: function() { calls.push('remove'); }
      };
    }
  };
  grid.root = {
    getBoundingClientRect: function() { return { width: 300 }; },
    appendChild: function(box) { boxes.push(box); calls.push('attach'); },
    querySelector: function() { return null; }
  };
  grid.getPanelCellData = function(panel, row, col) {
    return this.view[row][this.columns.find(column => column._index === col).binding];
  };
  grid.createBodyCell = function(row) {
    const height = this.view[row].height;
    return {
      style: {},
      removeAttribute: function() {},
      querySelectorAll: function() { return []; },
      getBoundingClientRect: function() { calls.push('read'); return { height }; }
    };
  };
  t.after(function() {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  });
  return { calls, boxes };
}

test('fixed row heights preserve offsets, row ranges and skip automatic measurement', function() {
  const grid = createGrid(20, { autoRowHeights: false });
  assert.equal(grid.prepareAutoRowHeights(), null);
  assert.equal(grid.measureAutoRowHeights(), false);
  assert.equal(grid.getRowTop(3), 93);
  assert.equal(grid.getRowHeight(3), 31);
  assert.equal(grid.getRowsHeight(), 620);
  assert.equal(grid.getRowIndexAtOffset(94), 3);
  assert.deepEqual(grid.getRowRange({ scrollTop: 31, contentHeight: 100 }), { start: 1, end: 6 });
  assert.equal(grid._autoRowHeightState, undefined);
});

test('measured offsets resolve row boundaries and virtualization ranges', function() {
  const grid = createGrid(4);
  seedHeights(grid, [31, 62, 31, 93]);
  assert.equal(grid.getRowTop(2), 93);
  assert.equal(grid.getRowsHeight(), 217);
  assert.equal(grid.scrollSize.height, 217);
  assert.deepEqual([-1, 0, 30, 31, 92, 93, 216, 217].map(value => grid.getRowIndexAtOffset(value)), [-1, 0, 0, 1, 1, 2, 3, 4]);
  assert.equal(grid.getVisibleRowHeight(0, 1), 62);
  assert.deepEqual(grid.getRowRange({ scrollTop: 45, contentHeight: 60 }), { start: 1, end: 3 });
  grid.options.overscanRows = 1;
  grid.scrollState = { directionY: -1, extraRows: 2 };
  assert.deepEqual(grid.getRowRange({ scrollTop: 93, contentHeight: 20 }), { start: 0, end: 4 });
});

test('row-height cache follows item identity through sorting and filtering', function() {
  const grid = createGrid(3);
  const state = grid.prepareAutoRowHeights();
  state.cache.set(grid.source[1], { 0: { value: grid.source[1].text, height: 62 } });
  grid.view = [grid.source[1], grid.source[2]];
  const next = grid.prepareAutoRowHeights();
  assert.equal(next.cache, state.cache);
  assert.deepEqual(next.heights, [62, 31]);
  assert.deepEqual(next.offsets, [0, 62, 93]);
  assert.equal(grid.prepareAutoRowHeights(), next);
});

test('column widths, wrapping, visibility and replacement sources invalidate measured cache', function() {
  const grid = createGrid(2);
  let previous = grid.prepareAutoRowHeights();
  for (const update of [
    () => { grid.visibleColumns[0]._width = 180; },
    () => { grid.visibleColumns[0].wordWrap = false; },
    () => { grid.visibleColumns = []; },
    () => { grid.source = [{ text: 'New' }]; grid.view = grid.source.slice(); }
  ]) {
    previous.cache.set(grid.view[0], { 0: { height: 90 } });
    update();
    const next = grid.prepareAutoRowHeights();
    assert.notEqual(next.cache, previous.cache);
    assert.ok(next.heights.every(height => height === 31));
    previous = next;
  }
});

test('viewport measurement batches writes, measures only entering rows and reuses cached values', function(t) {
  const grid = createGrid(1000);
  const dom = installMeasurementDom(t, grid);
  grid.prepareAutoRowHeights();
  assert.equal(grid.measureAutoRowHeights(true), true);
  const state = grid.getAutoRowHeightState();
  assert.equal(state.measurements, 4);
  assert.equal(state.cache.size, 4);
  assert.equal(grid.getRowHeight(1), 62);
  assert.equal(grid.getRowTop(2), 93);
  assert.equal(dom.calls.slice(dom.calls.indexOf('read')).includes('write'), false);
  assert.equal(dom.calls.at(-1), 'remove');
  assert.equal(grid.measureAutoRowHeights(), false);
  assert.equal(state.measurements, 4);
  grid.bodyScroll.scrollTop = 3100;
  grid.measureAutoRowHeights(true);
  assert.ok(state.measurements > 4 && state.measurements < 10);
  assert.equal(state.cache.has(grid.source[900]), false);
});

test('editing cached data remeasures changed cells and can shrink their rows', function(t) {
  const grid = createGrid(4);
  installMeasurementDom(t, grid);
  grid.prepareAutoRowHeights();
  grid.measureAutoRowHeights(true);
  const count = grid.getAutoRowHeightState().measurements;
  grid.source[1].text = 'Short';
  grid.source[1].height = 15;
  assert.equal(grid.measureAutoRowHeights(true), true);
  assert.equal(grid.getRowHeight(1), 31);
  assert.equal(grid.getRowTop(2), 62);
  assert.equal(grid.getAutoRowHeightState().measurements, count + 1);
});

test('hidden hosts and group headers are not measured', function(t) {
  const grid = createGrid(5);
  const dom = installMeasurementDom(t, grid);
  grid.view[0].group = true;
  grid.prepareAutoRowHeights();
  grid.root.getBoundingClientRect = function() { return { width: 0 }; };
  assert.equal(grid.measureAutoRowHeights(true), false);
  assert.equal(dom.boxes.length, 0);
  grid.root.getBoundingClientRect = function() { return { width: 300 }; };
  grid.measureAutoRowHeights(true);
  assert.equal(grid.getAutoRowHeightState().cache.has(grid.view[0]), false);
  assert.equal(grid.getRowHeight(0), 31);
});

test('automatic measurement immediately renders uncached rows but retains deferred cached scrolling', function() {
  const grid = createGrid(20);
  grid.getViewportMetrics = function() { return { scrollTop: this.bodyScroll.scrollTop, contentHeight: 100 }; };
  assert.equal(grid.shouldRenderScrollImmediately(false), true);
  const state = grid.getAutoRowHeightState();
  for (let row = 0; row < 4; row++) state.cache.set(grid.view[row], {});
  assert.equal(grid.shouldRenderScrollImmediately(false), false);
  grid.bodyScroll.scrollTop = 310;
  assert.equal(grid.shouldRenderScrollImmediately(false), true);
  grid.options.autoRowHeights = false;
  assert.equal(grid.shouldRenderScrollImmediately(false), false);
});

test('PageDown and PageUp use measured offsets and preserve the viewport inset', function() {
  const grid = createGrid(6);
  seedHeights(grid, [31, 62, 31, 62, 31, 31]);
  grid.selection.row = 1;
  grid.bodyScroll.scrollTop = 21;
  grid.moveVertical = function(row) { this.selection.row = row; };
  grid.movePage(1);
  assert.equal(grid.selection.row, 3);
  assert.equal(grid.bodyScroll.scrollTop, 114);
  grid.movePage(-1);
  assert.equal(grid.selection.row, 0);
  assert.equal(grid.bodyScroll.scrollTop, 0);
});

test('scrollIntoView corrects positioning after previously unseen rows expand', function() {
  const grid = createGrid(6);
  let renders = 0;
  seedHeights(grid, [31, 31, 31, 31, 31, 31]);
  grid.render = function() {
    renders++;
    if (renders === 1) seedHeights(this, [62, 62, 62, 62, 62, 62]);
    return true;
  };
  assert.equal(grid._scrollVisibleIntoView(4, 0), true);
  assert.equal(grid.bodyScroll.scrollTop, 248);
  assert.equal(renders, 2);
});

test('scrollIntoView uses cached row heights before rendering and preserves minimal scrolling', function() {
  const grid = createGrid(5);
  let renders = 0;
  seedHeights(grid, [93, 31, 31, 31, 31]);
  grid.render = function() { renders++; return true; };
  assert.equal(grid._scrollVisibleIntoView(4, 0), true);
  assert.equal(grid.bodyScroll.scrollTop, 117);
  assert.equal(renders, 1);
  grid._scrollVisibleIntoView(4, 0, { alignY: 'start' });
  assert.equal(grid.bodyScroll.scrollTop, 186);
  assert.equal(renders, 2);
});

test('frozen pane touch targeting and reused fixed cells follow measured row positions', function() {
  const grid = createGrid(4);
  seedHeights(grid, [31, 62, 31, 31]);
  grid.bodyScroll.scrollTop = 20;
  grid.bodyScroll.getBoundingClientRect = function() { return { top: 10, bottom: 110 }; };
  grid.getFixedPaneTouchColumn = function() { return { col: 0, area: 'left' }; };
  assert.equal(grid.getFixedPaneTouchTarget(20, 60).row, 1);
  const cell = { style: {} };
  grid.updateFixedRowCellPosition(cell, 1);
  assert.equal(cell.style.top, '11px');
  assert.equal(cell.style.height, '62px');
});

test('editor fallback positioning uses measured height for left, middle and right panes', function() {
  const grid = createGrid(4);
  seedHeights(grid, [31, 62, 31, 31]);
  grid.visibleColumns = [0, 1, 2].map(index => ({ _width: 100, _left: index * 100 }));
  grid.root = { querySelector: function() { return null; } };
  grid.editor = { style: {} };
  grid.editorIconHost = { style: {} };
  grid._frozenColumns = 1;
  grid.scrollableColumnEnd = 2;
  grid.frozenRightWidth = 100;
  grid.frozenRightStartLeft = 200;
  grid.frozenRightPane = { offsetLeft: 260 };
  grid.bodyScroll.scrollTop = 20;
  grid.getFixedLeftWidth = function() { return 60; };
  for (let col = 0; col < 3; col++) {
    grid.editing = { row: 1, col };
    grid.positionEditor();
    assert.equal(grid.editor.style.top, '11px');
    assert.equal(grid.editor.style.height, '62px');
  }
});

test('runtime automatic-height toggles clear cached state and refresh only when changed', function() {
  const grid = createGrid(4, { autoRowHeights: false });
  let refreshes = 0;
  grid.refresh = function() { refreshes++; };
  assert.equal(grid.autoRowHeights, false);
  grid.autoRowHeights = true;
  assert.equal(grid.autoRowHeights, true);
  assert.equal(refreshes, 1);
  grid.prepareAutoRowHeights();
  grid.autoRowHeights = true;
  assert.equal(refreshes, 1);
  grid.autoRowHeights = false;
  assert.equal(grid._autoRowHeightState, null);
  assert.equal(grid.getRowHeight(1), 31);
  assert.equal(refreshes, 2);
});

//2026.12.14 by codex, Skip layout reads only for new center cells with the built-in automatic height lookup.
test('new automatic-height center cells use row offsets while frozen and custom heights use viewport offsets', function(t) {
  const grid = createGrid(4);
  seedHeights(grid, [31, 62, 31, 31]);
  const previousDocument = globalThis.document;
  t.after(function() {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  });
  globalThis.document = { createElement: () => ({ style: {}, setAttribute() {} }) };
  let reads = 0;
  let top = 20;
  grid.bodyScroll = { get scrollTop() { reads++; return top; } };
  grid.getFixedLeftWidth = () => 0;
  grid.frozenRightStartLeft = 0;
  grid.shouldHighlightRow = () => false;
  grid.getCellValidationError = () => null;
  grid.applyRowDraggable = grid.renderCellContent = grid.decorateTreeCell = function() {};
  function position(row, pane) {
    const style = grid.createBodyCell(row, 0, pane, null).style;
    return [style.top, style.height];
  }
  assert.deepEqual(position(1, 'scroll'), ['31px', '62px']);
  assert.deepEqual(position(2, 'scroll'), ['93px', '31px']);
  assert.equal(reads, 0);
  assert.deepEqual(position(1, 'left'), ['11px', '62px']);
  top = 44;
  assert.deepEqual(position(2, 'right'), ['49px', '31px']);
  const calls = [];
  grid.getVisibleRowHeight = function(offset, row) {
    calls.push([offset, row]);
    return 45;
  };
  assert.deepEqual(position(2, 'scroll'), ['93px', '45px']);
  grid.options.autoRowHeights = false;
  assert.deepEqual(position(2, 'scroll'), ['62px', '45px']);
  assert.deepEqual(calls, [[49, 2], [18, 2]]);
});

//2026.12.14 by codex, Reused center cells use absolute offsets while frozen panes still need the current scroll position.
test('reused automatic-height cells avoid scroll reads only in the scrolling pane', function() {
  const grid = createGrid(4);
  seedHeights(grid, [31, 62, 31, 31]);
  let reads = 0;
  let scrollTop = 20;
  grid.bodyScroll = { get scrollTop() { reads++; return scrollTop; } };
  grid.shouldHighlightRow = function() { return false; };
  grid.getCellValidationError = function() { return null; };
  const cell = { style: {}, classList: { toggle() {}, remove() {} }, removeAttribute() {} };
  function update(pane, row) {
    grid.updateReusedBodyCell(cell, { row, col: 0, pane, group: false }, null);
    return { ...cell.style };
  }
  assert.deepEqual(update('scroll', 1), { top: '31px', height: '62px' });
  assert.deepEqual(update('scroll', 2), { top: '93px', height: '31px' });
  assert.equal(reads, 0);
  assert.deepEqual(update('left', 1), { top: '11px', height: '62px' });
  scrollTop = 44;
  assert.deepEqual(update('right', 1), { top: '-13px', height: '62px' });
  assert.equal(reads, 2);
});

test('a custom visible height function still receives the viewport offset for reused center cells', function() {
  const grid = createGrid(4);
  seedHeights(grid, [31, 62, 31, 31]);
  grid.bodyScroll.scrollTop = 20;
  grid.shouldHighlightRow = function() { return false; };
  const cell = { style: {}, classList: { toggle() {} } };
  const descriptor = { row: 2, pane: 'scroll', group: true };
  const calls = [];
  grid.getVisibleRowHeight = function(top, row) {
    calls.push([top, row]);
    return 45;
  };
  grid.updateReusedBodyCell(cell, descriptor, null);
  assert.deepEqual(cell.style, { top: '93px', height: '45px' });
  grid.options.autoRowHeights = false;
  grid.updateReusedBodyCell(cell, descriptor, null);
  assert.deepEqual(cell.style, { top: '62px', height: '45px' });
  assert.deepEqual(calls, [[73, 2], [42, 2]]);
});

//2026.12.14 by codex, Check consecutive reuse, position changes during cell creation and custom height callbacks.
test('frozen cells share a scroll read until a new cell is created or a new layer starts', function() {
  const grid = createGrid(5);
  seedHeights(grid, [31, 62, 31, 31, 31]);
  let reads = 0;
  let top = 0;
  grid.bodyScroll = { get scrollTop() { reads++; return top; } };
  grid.shouldHighlightRow = () => false;
  grid.getCellValidationError = () => null;
  const layer = { children: [], insertBefore(cell, next) {
    this.children.splice(this.children.indexOf(next), 0, cell);
  } };
  function makeCell(row) {
    return {
      get nextSibling() { return layer.children[layer.children.indexOf(this) + 1]; },
      getAttribute() { return 'c:' + row + ':0'; },
      setAttribute() {}, removeAttribute() {}, style: {}, classList: { toggle() {}, remove() {} }
    };
  }
  layer.children = [0, 1, 3, 4].map(makeCell);
  layer.firstChild = layer.children[0];
  grid.createBodyCell = function(row) {
    assert.equal(row, 2);
    top = 40;
    const cell = makeCell(row);
    cell.style.top = '53px';
    return cell;
  };
  const render = () => grid.reconcileBodyLayer(layer, { start: 0, end: 5 }, {}, 'left', null);
  const stats = render();
  assert.equal(stats.reused, 4);
  assert.equal(stats.created, 1);
  assert.equal(reads, 2);
  assert.deepEqual(layer.children.map(c => c.style.top), ['0px', '31px', '53px', '84px', '115px']);
  top = 45;
  assert.equal(render().reused, 5);
  assert.equal(reads, 3);
  assert.deepEqual(layer.children.map(c => c.style.top), ['-45px', '-14px', '48px', '79px', '110px']);
  const offsets = [];
  grid.getVisibleRowHeight = function(offset, row) {
    offsets.push(offset);
    top += 1;
    return this.getRowHeight(row);
  };
  render();
  assert.deepEqual(offsets, [-45, -15, 46, 76, 106]);
});

test('fixed-height row headers and checkboxes use the current offset for each layer', function(t) {
  const grid = createGrid(3, { autoRowHeights: false });
  installMeasurementDom(t, grid);
  document.createDocumentFragment = () => ({});
  grid.getRowHeaderWidth = () => 40;
  grid.getSelectionCheckboxWidth = () => 30;
  grid.shouldHighlightRow = () => false;
  grid._isRowHeaderCellSelected = () => false;
  grid.isRowSelected = row => row === 1;
  const makeLayer = () => {
    const children = [0, 1, 2].map(row => ({
      style: {}, classList: { toggle() {} }, removeAttribute() {},
      checkbox: {}, querySelector() { return this.checkbox; },
      getAttribute() { return 'r:' + row; },
      get nextSibling() { return children[row + 1]; }
    }));
    return { children, firstChild: children[0] };
  };
  grid.rowHeaderLayer = makeLayer();
  grid.selectionLayer = makeLayer();
  let top = 11;
  let reads = 0;
  grid.bodyScroll = { get scrollTop() { reads++; return top; } };
  const range = { start: 0, end: 3 };
  grid.renderRowHeaders(range, true);
  top = 15;
  grid.renderSelectionCheckboxes(range, true);
  assert.equal(reads, 2);
  assert.deepEqual(grid.rowHeaderLayer.children.map(c => c.style.top), ['-11px', '20px', '51px']);
  assert.deepEqual(grid.selectionLayer.children.map(c => c.style.top), ['-15px', '16px', '47px']);
  assert.deepEqual(grid.selectionLayer.children.map(c => c.checkbox.checked), [false, true, false]);
});
