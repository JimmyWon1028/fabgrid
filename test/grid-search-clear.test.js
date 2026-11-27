import test from 'node:test';
import assert from 'node:assert/strict';
import { createFabGridFactory } from '../src/grid/fabgrid.js';

function createClearGrid(remote) {
  var FabGrid = createFabGridFactory({});
  var grid = Object.create(FabGrid.prototype);
  var input = { value: 'A', style: {} };
  grid.options = {
    remote: remote, filterMode: ['searchRow'], pageNumber: 3, pager: { pageNumber: 3 },
    filterRules: [{ field: 'code', op: 'starts', value: 'A' }, { field: 'status', op: 'eq', value: 'Open' }]
  };
  grid.columns = [{ binding: 'id', visible: false }, { binding: 'code', _index: 1 }, { binding: 'status', _index: 2 }];
  grid.visibleColumns = grid.columns.slice(1);
  grid.columnSearchValues = { 'binding:code': 'A', 'binding:status': 'Open' };
  grid.columnSearchOperators = { 'binding:code': 'starts', 'binding:status': 'eq' };
  grid.excelFilters = { 'binding:extra': { type: 'values', values: ['kept'] } };
  grid.searchText = 'quick';
  grid.filterPredicate = function() { return true; };
  grid.header = { querySelector: function() { return input; } };
  grid.focusHeaderSearchInput = function(col) { this.focusedCol = col; };
  grid.syncCollectionViewFilter = function() {};
  grid.applyView = function() { this.viewApplications = (this.viewApplications || 0) + 1; };
  grid.syncSelectionFromCollectionView = function() {};
  grid.resetVerticalScroll = function() {};
  grid.refresh = function() {};
  grid.view = [];
  grid.events = [];
  grid.loads = [];
  grid.emit = function(name, args) { this.events.push({ name: name, args: args }); };
  grid.load = function(params, options) { this.loads.push({ rules: this.getFilterRules(), options: options }); };
  grid.cancelHeaderSearchTimer = function() { this.timerCanceled = true; };
  grid.input = input;
  return grid;
}

function clear(grid, viewCol) {
  grid.handleHeaderSearchIconClick({ preventDefault: function() {}, stopPropagation: function() {} }, {
    getAttribute: function(name) { return name === 'data-col' ? String(viewCol) : null; },
    classList: { contains: function(name) { return name === 'fg-header-search-clear'; } }
  });
}

test('clear uses the visible column object, preserves other filters and applies the view once', function() {
  var grid = createClearGrid(false);
  var predicate = grid.filterPredicate;
  clear(grid, 0);
  assert.deepEqual(grid.columnSearchValues, { 'binding:status': 'Open' });
  assert.deepEqual(grid.columnSearchOperators, { 'binding:code': 'starts', 'binding:status': 'eq' });
  assert.deepEqual(grid.getFilterRules(), [{ field: 'status', op: 'eq', value: 'Open' }]);
  assert.equal(grid.searchText, 'quick');
  assert.equal(grid.filterPredicate, predicate);
  assert.deepEqual(grid.excelFilters, { 'binding:extra': { type: 'values', values: ['kept'] } });
  assert.equal(grid.input.value, '');
  assert.equal(grid.focusedCol, 0);
  assert.equal(grid.timerCanceled, true);
  assert.equal(grid.viewApplications, 1);
  assert.equal(grid.loads.length, 0);
  assert.equal(grid.events[0].name, 'filterChanged');
  assert.equal(grid.events[0].args.active, true);
});

test('remote clear drops its configured rule, retains the other rule and sends one background load', function() {
  var grid = createClearGrid(true);
  clear(grid, 0);
  assert.equal(grid.loads.length, 1);
  assert.deepEqual(grid.loads[0], {
    rules: [{ field: 'status', op: '=', value: 'Open' }], options: { background: true }
  });
  assert.equal(grid.options.pageNumber, 1);
  assert.equal(grid.options.pager.pageNumber, 1);
});

test('clearing the final column value deactivates the search while preserving its operator preference', function() {
  var grid = createClearGrid(false);
  grid.columnSearchValues = { 'binding:code': 'A' };
  grid.searchText = '';
  grid.filterPredicate = null;
  grid.excelFilters = {};
  clear(grid, 0);
  assert.equal(grid.hasColumnSearch, false);
  assert.equal(grid.events[0].args.active, false);
  assert.equal(grid.events[0].args.cleared, true);
  assert.equal(grid.columnSearchOperators['binding:code'], 'starts');
});

test('clear closes the target search popup before applying the new filter', function() {
  var grid = createClearGrid(false);
  grid.dateboxTarget = { input: grid.input };
  grid.hideDateboxPanel = function() { this.popupClosed = true; };
  clear(grid, 0);
  assert.equal(grid.popupClosed, true);
});

test('clear visibility and padding follow raw input content without changing custom icons', function() {
  var FabGrid = createFabGridFactory({});
  var grid = Object.create(FabGrid.prototype);
  var button = {};
  var input = {
    value: '', style: {}, getAttribute: function() { return '0'; },
    parentElement: { querySelector: function() { return button; } }
  };
  grid.visibleColumns = [{ searchIcons: [{ iconCls: 'custom', width: 28 }] }];
  grid.updateHeaderSearchClearButton(input);
  assert.equal(button.hidden, true);
  assert.equal(input.style.paddingRight, '35px');
  input.value = '0';
  grid.updateHeaderSearchClearButton(input);
  assert.equal(button.hidden, false);
  assert.equal(input.style.paddingRight, '57px');
  input.value = '';
  grid.visibleColumns = [{}];
  grid.updateHeaderSearchClearButton(input);
  assert.equal(button.hidden, true);
  assert.equal(input.style.paddingRight, '');
});

test('custom search icon indexes and callbacks retain their original contract', function() {
  var grid = createClearGrid(false);
  var received;
  grid.visibleColumns[0].searchIcons = [{ onClick: function(args) { received = args; return false; } }];
  grid.handleHeaderSearchIconClick({ preventDefault: function() {}, stopPropagation: function() {} }, {
    getAttribute: function(name) { return name === 'data-col' || name === 'data-icon-index' ? '0' : null; },
    classList: { contains: function() { return false; } }
  });
  assert.equal(received.iconIndex, 0);
  assert.equal(received.col, 1);
  assert.equal(grid.columnSearchValues['binding:code'], 'A');
  assert.equal(grid.viewApplications, undefined);
});
