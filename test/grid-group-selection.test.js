import test from 'node:test';
import assert from 'node:assert/strict';
import { createFabGridFactory } from '../src/grid/fabgrid.js';

function createGroupedGrid(groups, options) {
  var FabGrid = createFabGridFactory({});
  var grid = Object.create(FabGrid.prototype);
  grid.options = Object.assign({
    multiSelectRows: true,
    rowGroups: (groups || ['category']).map(function(binding) { return { binding: binding }; }),
    filterMode: false,
    remote: false,
    pagination: false
  }, options);
  grid.source = [
    { id: 1, category: 'A', section: 'X' },
    { id: 2, category: 'A', section: 'Y' },
    { id: 3, category: 'B', section: 'X' }
  ];
  grid.view = [];
  grid.columns = [{ binding: 'id', _index: 0 }];
  grid.visibleColumns = grid.columns;
  grid.selection = { row: 0, col: 0 };
  grid.selectionAnchor = { row: 0, col: 0 };
  grid.rowSelection = null;
  grid.selectedRowMap = {};
  grid.rowGroupState = Object.create(null);
  grid.resetSelectedItemSelection([]);
  grid.getSortStates = function() { return []; };
  grid.refreshInvalidItemRows = function() {};
  grid.syncEditingWithView = function() {};
  grid.render = function() {};
  grid.emit = function() { return true; };
  grid.applyView();
  return grid;
}

test('selectedItems retains checked details through group collapse and expansion', function() {
  var grid = createGroupedGrid();
  grid.toggleRowSelection(0, 0, true);
  grid.toggleRowGroup(0);
  assert.deepEqual(grid.selectedItems, grid.source.slice(0, 2));
  grid.selectedItems.length = 0;
  assert.deepEqual(grid.selectedItems, grid.source.slice(0, 2));
  grid.toggleRowGroup(0);
  assert.deepEqual(grid.selectedItems, grid.source.slice(0, 2));
  assert.equal(grid.isRowSelected(1), true);
  assert.equal(grid.isRowSelected(2), true);
});

test('collapsed group checkboxes select and clear details including partial selection', function() {
  var grid = createGroupedGrid();
  grid.toggleRowSelection(2, 0, true);
  grid.toggleRowGroup(0);
  assert.deepEqual(grid.selectedItems, [grid.source[1]]);
  assert.equal(grid.getRowGroupSelectionState(grid.view[0]).indeterminate, true);
  grid.toggleRowSelection(0, 0, true);
  assert.deepEqual(grid.selectedItems, grid.source.slice(0, 2));
  grid.unselectRow(0);
  assert.deepEqual(grid.selectedItems, []);
});

test('nested collapsed groups return selected details once and exclude group rows', function() {
  var grid = createGroupedGrid(['category', 'section']);
  grid.setAllRowsSelected(true);
  grid.toggleRowGroup(1);
  assert.deepEqual(grid.selectedItems, grid.source);
  grid.toggleRowGroup(0);
  assert.deepEqual(grid.selectedItems, grid.source);
  grid.toggleAllRowGroups();
  assert.deepEqual(grid.selectedItems, grid.source);
  grid.setAllRowsSelected(false);
  assert.deepEqual(grid.selectedItems, []);
});

test('collapsed selectedItems respects current filtering and local pagination', function() {
  var grid = createGroupedGrid(null, { pagination: true, pageSize: 2, pageNumber: 1 });
  grid.setAllRowsSelected(true);
  grid.toggleRowGroup(0);
  assert.deepEqual(grid.selectedItems, grid.source.slice(0, 2));
  grid.options.pageNumber = 2;
  grid.applyView();
  assert.deepEqual(grid.selectedItems, []);
  grid.options.pagination = false;
  grid.filterPredicate = function(item) { return item.id === 2; };
  grid.applyView();
  assert.deepEqual(grid.selectedItems, [grid.source[1]]);
});
