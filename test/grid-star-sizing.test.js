import test from 'node:test';
import assert from 'node:assert/strict';
import { createFabGridFactory } from '../src/grid/fabgrid.js';

function createGrid(widths, width, options) {
  var FabGrid = createFabGridFactory({});
  var grid = Object.create(FabGrid.prototype);
  grid.options = Object.assign({ columnMinWidth: 20, showRowHeaders: false, multiSelectRows: false }, options);
  grid.view = [];
  grid.bodyScroll = { offsetWidth: width, offsetHeight: 200, clientWidth: width, clientHeight: 200 };
  grid.getNativeScrollbarGutters = function() { return { width: 12, height: 12 }; };
  grid.getFooterHeight = function() { return 0; };
  grid.emit = function() { return true; };
  grid.refresh = function() {};
  grid.render = function() {};
  grid.setColumns(widths.map(function(value, index) {
    return typeof value === 'object' && value !== null ? value : { binding: 'c' + index, width: value };
  }), true);
  return grid;
}

function pixels(grid) {
  return grid.columns.map(function(column) { return column.renderWidth; });
}

test('star widths divide remaining pixels and preserve definitions across container resize', function() {
  var grid = createGrid([100, '*', '3*'], 500);
  assert.deepEqual(pixels(grid), [100, 100, 300]);
  assert.deepEqual(grid.columnOffsets, [0, 100, 200]);
  grid.bodyScroll.offsetWidth = 900;
  grid.updateLayout();
  assert.deepEqual(pixels(grid), [100, 200, 600]);
  grid.bodyScroll.offsetWidth = 500;
  grid.updateLayout();
  assert.deepEqual(pixels(grid), [100, 100, 300]);
  assert.deepEqual(grid.columns.map(function(column) { return column.width; }), [100, '*', '3*']);
  assert.throws(function() { grid.columns[1].renderWidth = 3; }, TypeError);
});

test('single, equal and fractional weights fill remaining width without rounding overflow', function() {
  assert.deepEqual(pixels(createGrid([100, '*'], 501)), [100, 401]);
  assert.deepEqual(pixels(createGrid(['*', '1*'], 500)), [250, 250]);
  assert.deepEqual(pixels(createGrid(['0.5*', '1.5*'], 400)), [100, 300]);
  var grid = createGrid(['*', '2*', '3*'], 503);
  assert.equal(grid.totalWidth, 503);
  grid.columns.forEach(function(column, index) {
    assert.ok(Math.abs(column._width - 503 * (index + 1) / 6) <= 1);
  });
});

test('star minimums redistribute space and overflow instead of compressing fixed columns', function() {
  assert.deepEqual(pixels(createGrid([100, '*', '100*'], 200)), [100, 20, 80]);
  assert.deepEqual(pixels(createGrid([100, '*', '3*'], 110)), [100, 20, 20]);
  assert.deepEqual(pixels(createGrid([10, '*'], 0)), [10, 20]);
  assert.deepEqual(pixels(createGrid([10, '*', '*'], 30, { columnMinWidth: 30 })), [10, 30, 30]);
});

test('hidden columns consume no width or weight while frozen ranges retain source indexes', function() {
  var grid = createGrid([
    { binding: 'hidden', width: '100*', visible: false },
    { binding: 'left', width: '*' },
    { binding: 'fixed', width: 100 },
    { binding: 'right', width: '3*' }
  ], 500, { frozenColumns: 2, frozenRightColumns: 1 });
  assert.deepEqual(pixels(grid), [0, 100, 100, 300]);
  assert.equal(grid.frozenWidth, 100);
  assert.equal(grid.frozenRightWidth, 300);
  assert.equal(grid.scrollableWidth, 100);
  grid.columns[0].visible = true;
  grid.updateLayout();
  assert.equal(grid.totalWidth, 500);
  grid.columns.forEach(function(column) { column.visible = false; });
  grid.updateLayout();
  assert.equal(grid.totalWidth, 0);
  assert.deepEqual(pixels(grid), [0, 0, 0, 0]);
});

test('star space excludes row headers and selection checkboxes exactly once', function() {
  var grid = createGrid([100, '*', '3*'], 604, { showRowHeaders: true, rowHeaderWidth: 60, multiSelectRows: true, selectionCheckboxWidth: 44 });
  assert.deepEqual(pixels(grid), [100, 100, 300]);
});

test('native scrollbar occupancy is predicted from rows and released when rows disappear', function() {
  var grid = createGrid([100, '*', '3*'], 500);
  grid.view = Array(100);
  grid.updateLayout();
  assert.deepEqual(pixels(grid), [100, 97, 291]);
  grid.bodyScroll.clientWidth = 488;
  grid.view = [];
  grid.updateLayout();
  assert.deepEqual(pixels(grid), [100, 100, 300]);
});

test('horizontal overflow can induce a vertical scrollbar near the height boundary', function() {
  var grid = createGrid([500, '*'], 500, { rowHeight: 32 });
  grid.bodyScroll.offsetHeight = 200;
  grid.view = Array(6);
  grid.updateLayout();
  assert.deepEqual(pixels(grid), [500, 20]);
  assert.equal(grid.totalWidth, 520);
});

test('invalid star strings and all existing numeric initialization behavior remain unchanged', function() {
  var grid = createGrid(['0*', '-2*', 'NaN*', 'bad', 10, '15', null, -1, undefined], 600);
  assert.deepEqual(pixels(grid), [20, 20, 20, 20, 10, 15, 1, 1, 20]);
  assert.deepEqual(pixels(createGrid(['1e2*', 'Infinity*', '2**'], 500)), [20, 20, 20]);
});

test('runtime replacement of a star with pixels releases its former share', function() {
  var grid = createGrid(['*', '3*'], 400);
  grid.columns[0].width = 50;
  grid.updateLayout();
  assert.deepEqual(pixels(grid), [50, 350]);
});

test('AutoFit and manual resize fix the target width and redistribute other stars', function() {
  var grid = createGrid(['*', '3*'], 400);
  grid.getAutoSizeColumnWidth = function() { return 80; };
  assert.equal(grid.autoSizeColumn(0), 80);
  assert.deepEqual(pixels(grid), [80, 320]);
  assert.equal(grid.columns[0].width, 80);
  grid = createGrid(['*', '3*'], 400);
  grid.updateCellRangeDrag = function() { return false; };
  grid.resizeState = { column: grid.columns[0], startX: 0, startWidth: 100, hasResized: false };
  grid.handlePointerMove({ clientX: 0, preventDefault: function() {} });
  assert.equal(grid.columns[0].width, '*');
  grid.handlePointerMove({ clientX: 40, preventDefault: function() {} });
  assert.equal(grid.columns[0].width, 140);
  assert.deepEqual(pixels(grid), [140, 260]);
});

test('canceled layout and sizing actions retain configured stars and resolved widths', function() {
  var grid = createGrid(['*', '3*'], 400);
  grid.getAutoSizeColumnWidth = function() { return 80; };
  grid.emit = function(name) { return name !== 'updatingLayout'; };
  assert.equal(grid.autoSizeColumn(0), false);
  assert.deepEqual(pixels(grid), [100, 300]);
  assert.equal(grid.columns[0].width, '*');
  grid.updateCellRangeDrag = function() { return false; };
  grid.resizeState = { column: grid.columns[0], startX: 0, startWidth: 100, hasResized: false };
  grid.handlePointerMove({ clientX: 30, preventDefault: function() {} });
  assert.deepEqual(pixels(grid), [100, 300]);
  assert.equal(grid.columns[0].width, '*');
  grid.emit = function(name) { return name !== 'autoSizingColumn' && name !== 'resizingColumn'; };
  assert.equal(grid.autoSizeColumn(0), false);
  grid.handlePointerMove({ clientX: 30, preventDefault: function() {} });
  assert.deepEqual(pixels(grid), [100, 300]);
  assert.equal(grid.columns[0].width, '*');
});

test('non-resizable star columns still resize with their container', function() {
  var grid = createGrid([{ binding: 'a', width: '*', allowResizing: false }], 400);
  assert.equal(grid.autoSizeColumn(0), false);
  grid.bodyScroll.offsetWidth = 600;
  grid.updateLayout();
  assert.equal(grid.columns[0].renderWidth, 600);
});
