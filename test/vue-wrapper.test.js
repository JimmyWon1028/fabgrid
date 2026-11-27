import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import Vue from 'vue';
import { createFabGridFactory } from '../src/grid/fabgrid.js';
import { createFabGridVue, createGridOptions, normalizeColumnProps, toKebabCase } from '../packages/fabgrid-vue/src/fabgrid-vue.js';

test('Vue wrapper converts core event names to kebab case', function() {
  assert.equal(toKebabCase('selectionChanged'), 'selection-changed');
  assert.equal(toKebabCase('cellEditEnded'), 'cell-edit-ended');
  assert.equal(toKebabCase('filterChanged'), 'filter-changed');
});

test('Vue wrapper forwards filter changed events', function() {
  var handler;
  var emitted = [];
  var Vue = { component: function() {} };
  var plugin = createFabGridVue(Vue, { FabGrid: function() {} });
  var vm = {
    control: {
      filterChanged: {
        addHandler: function(value) { handler = value; }
      }
    },
    _eventBindings: [],
    $emit: function(name, args) { emitted.push({ name: name, args: args }); }
  };

  plugin.FabGrid.methods.bindGridEvents.call(vm);
  handler(null, { source: 'clearFilter', cleared: true });

  assert.equal(emitted.length, 1);
  assert.equal(emitted[0].name, 'filter-changed');
  assert.equal(emitted[0].args.cleared, true);
});

test('Vue wrapper normalizes declarative column props without minWidth', function() {
  var cellTemplate = function(ctx) { return ctx.text; };
  assert.deepEqual(normalizeColumnProps({ binding: 'amount', width: 120, minWidth: 30, visible: true, cellTemplate: cellTemplate, ignored: 'x' }), {
    binding: 'amount', width: 120, visible: true, cellTemplate: cellTemplate
  });
});

test('Vue wrapper gives columns prop precedence over declared columns', function() {
  var vm = {
    itemsSource: [{ id: 1 }],
    columns: [{ binding: 'id' }],
    gridOptions: { rowHeight: 31 },
    getDeclaredColumns: function() { return [{ binding: 'name' }]; }
  };
  ['allowEditing', 'allowFiltering', 'allowSorting', 'allowResizing', 'alternatingRowStep', 'filterMode', 'frozenColumns', 'frozenRightColumns', 'isReadOnly', 'locale', 'pagination', 'pager', 'remote', 'url', 'method', 'loader'].forEach(function(name) {
    vm[name] = undefined;
  });
  assert.deepEqual(createGridOptions(vm), {
    rowHeight: 31,
    itemsSource: vm.itemsSource,
    columns: vm.columns
  });
});

test('Vue wrapper forwards cell selection options', function() {
  var vm = {
    itemsSource: [],
    columns: [],
    gridOptions: {},
    selectionMode: 'CellRange',
    highlightActiveRow: false,
    getDeclaredColumns: function() { return []; }
  };

  assert.equal(createGridOptions(vm).selectionMode, 'CellRange');
  assert.equal(createGridOptions(vm).highlightActiveRow, false);
});

test('Vue row-click selection prop preserves core defaults and overrides gridOptions when supplied', function() {
  var plugin = createFabGridVue(Vue, { FabGrid: function() {} });
  var Component = Vue.extend(plugin.FabGrid);
  var cases = [
    { propsData: {}, expected: undefined },
    { propsData: { gridOptions: { selectRowOnCellClick: false } }, expected: false },
    { propsData: { selectRowOnCellClick: false }, expected: false },
    { propsData: { gridOptions: { selectRowOnCellClick: false }, selectRowOnCellClick: true }, expected: true },
    { propsData: { gridOptions: { selectRowOnCellClick: true }, selectRowOnCellClick: false }, expected: false }
  ];

  cases.forEach(function(entry) {
    var vm = new Component({ propsData: entry.propsData });
    try {
      assert.equal(createGridOptions(vm).selectRowOnCellClick, entry.expected);
    } finally {
      vm.$destroy();
    }
  });
});

test('Vue row-click selection watcher updates the core property and tolerates lifecycle gaps', async function() {
  var CoreGrid = createFabGridFactory({});
  var plugin = createFabGridVue(Vue, { FabGrid: CoreGrid });
  var Component = Vue.extend(plugin.FabGrid);
  var vm = new Component();
  var grid = Object.create(CoreGrid.prototype);
  grid.options = {};
  grid.dispose = function() {};

  try {
    vm.selectRowOnCellClick = false;
    await vm.$nextTick();
    vm.control = grid;
    vm.selectRowOnCellClick = true;
    await vm.$nextTick();
    assert.equal(grid.options.selectRowOnCellClick, true);
    vm.selectRowOnCellClick = false;
    await vm.$nextTick();
    assert.equal(grid.selectRowOnCellClick, false);
    vm.selectRowOnCellClick = undefined;
    await vm.$nextTick();
    assert.equal(grid.selectRowOnCellClick, false);
  } finally {
    vm.$destroy();
  }
  assert.doesNotThrow(function() {
    plugin.FabGrid.watch.selectRowOnCellClick.call(vm, true);
  });
});

test('Vue selected-row-changed forwards core args and removes its subscription on destroy', function() {
  var CoreGrid = createFabGridFactory({});
  var plugin = createFabGridVue(Vue, { FabGrid: CoreGrid });
  var Component = Vue.extend(plugin.FabGrid);
  var vm = new Component();
  var grid = Object.create(CoreGrid.prototype);
  var received = [];
  var previousItem = { id: 1 };
  var item = { id: 2 };
  var args = {
    reason: 'selection',
    row: { index: 1, dataItem: item },
    rowIndex: 1,
    dataItem: item,
    previousRowIndex: 0,
    previousDataItem: previousItem
  };
  grid.wijmoEvents = {};
  grid.createWijmoEvents();
  grid.dispose = function() {};
  vm.control = grid;
  vm.$on('selected-row-changed', function(value) { received.push(value); });

  try {
    vm.bindGridEvents();
    grid.selectedRowChanged.raise(grid, args);
    assert.equal(received.length, 1);
    assert.equal(received[0], args);
    assert.equal(grid.selectedRowChanged._hasHandlers(), true);
    vm.destroyControl();
    assert.equal(grid.selectedRowChanged._hasHandlers(), false);
    grid.selectedRowChanged.raise(grid, { reason: 'itemsSource' });
    assert.equal(received.length, 1);
    assert.equal(vm._eventBindings.length, 0);
  } finally {
    vm.$destroy();
  }
});

test('Vue wrapper routes filter options through the core setters', function() {
  var Vue = { component: function() {} };
  var plugin = createFabGridVue(Vue, { FabGrid: function() {} });
  var calls = [];
  var vm = {
    control: {
      options: {},
      setAllowFiltering: function(value) { calls.push(value); },
      setFilterMode: function(value) { calls.push(value); },
      invalidate: function() {}
    }
  };

  plugin.FabGrid.methods.applyGridOptions.call(vm, {
    allowFiltering: false,
    filterMode: ['searchRow', 'excel'],
    rowHeight: 36
  });

  assert.deepEqual(calls, [false, ['searchRow', 'excel']]);
  assert.equal(vm.control.options.rowHeight, 36);
});

test('Vue wrapper plugin registers FabGrid components', function() {
  var registered = {};
  var Vue = { component: function(name, component) { registered[name] = component; } };
  var plugin = createFabGridVue(Vue, { FabGrid: function() {} });
  plugin.install(Vue);
  assert.equal(registered.FabGrid.name, 'FabGrid');
  assert.equal(registered.FabGridColumn.name, 'FabGridColumn');
  assert.equal(registered.FabPivotPanel.name, 'FabPivotPanel');
  assert.equal(registered.FabPivotGrid.name, 'FabPivotGrid');
  assert.equal(registered.FabPivotChart.name, 'FabPivotChart');
  assert.equal(registered.FabPivotWorkspace.name, 'FabPivotWorkspace');
  assert.equal(registered.FabPivotSlicer.name, 'FabPivotSlicer');
});

test('Vue wrapper removes event handlers and disposes the core control', function() {
  var removed = 0;
  var disposed = 0;
  var Vue = { component: function() {} };
  var plugin = createFabGridVue(Vue, { FabGrid: function() {} });
  var vm = {
    _eventBindings: [{
      event: { removeHandler: function() { removed += 1; } },
      handler: function() {}
    }],
    control: { dispose: function() { disposed += 1; } }
  };
  plugin.FabGrid.methods.destroyControl.call(vm);
  assert.equal(removed, 1);
  assert.equal(disposed, 1);
  assert.equal(vm.control, null);
});

test('Vue 2 wrapper build emits only the versioned minified browser file', function() {
  var tempRoot = mkdtempSync(path.join(tmpdir(), 'fabgrid-vue2-build-'));
  var packageDist = path.join(tempRoot, 'package');
  var sharedDist = path.join(tempRoot, 'shared');
  var result;

  try {
    result = spawnSync(process.execPath, ['build/build-vue.cjs'], {
      cwd: process.cwd(),
      encoding: 'utf8',
      env: Object.assign({}, process.env, {
        FABUI_PACKAGE_DIST_DIR: packageDist,
        FABUI_DIST_DIR: sharedDist
      })
    });

    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.deepEqual(readdirSync(packageDist).sort(), ['fabgrid-vue2.min.js']);
    assert.deepEqual(readdirSync(path.join(sharedDist, 'wrapper')).sort(), [
      'fabgrid-vue2.min.js',
      'vue.min.js'
    ]);
  } finally {
    rmSync(tempRoot, { recursive: true, force: true });
  }
});
