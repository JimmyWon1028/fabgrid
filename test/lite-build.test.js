import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(testDir, '..');
const distDir = path.join(root, 'dist');
function getLiteOutputPath(extension) {
  const regular = path.join(distDir, 'fabui.lite.' + extension);
  return fs.existsSync(regular) ? regular : path.join(distDir, 'fabui.lite.min.' + extension);
}
const excludedApis = [
  'Accordion',
  'Button',
  'Calendar',
  'CheckBox',
  'CheckGroup',
  'Diagram',
  'FileBox',
  'Form',
  'Layout',
  'Menu',
  'MenuButton',
  'Messager',
  'Panel',
  'PropertyGrid',
  'RadioButton',
  'RadioGroup',
  'SplitButton',
  'SwitchButton',
  'Tabs',
  'Tooltip',
  'Tree',
  'Window'
];

test('FabUI Lite browser bundle publishes FabGrid with TreeGrid, Pivot, Chart and shared dependencies', function() {
  const source = fs.readFileSync(getLiteOutputPath('js'), 'utf8');
  const context = {};
  vm.createContext(context);
  vm.runInContext(source, context);

  assert.equal(typeof context.fabui.FabGrid, 'function');
  assert.equal(typeof context.fabui.FabGrid.prototype.showComboGridPanel, 'function');
  assert.equal(typeof context.fabui.FabGrid.prototype.handleComboGridKeyDown, 'function');
  assert.equal(typeof context.fabui.FabGrid.prototype.disposeComboGridPopup, 'function');
  assert.equal(typeof context.fabui.EditBox, 'function');
  assert.deepEqual(Array.from(context.fabui.EditBox.editorTypes), ['text', 'combo', 'combogrid']);
  assert.equal(context.fabui.ComboBox, undefined);
  assert.equal(context.fabui.ComboGrid, undefined);
  assert.equal(typeof context.fabui.Excel.getBlob, 'function');
  assert.equal(typeof context.fabui.Excel.export, 'function');
  assert.equal(typeof context.fabui.chart, 'object');
  assert.equal(typeof context.fabui.chart.Chart, 'function');
  assert.equal(typeof context.fabui.chart.Pie, 'function');
  assert.equal(context.fabui.chart.Position.Top, 'Top');
  assert.equal(typeof context.fabui.chart.animation, 'object');
  assert.equal(typeof context.fabui.collections.CollectionView, 'function');
  assert.equal(context.fabui.chart.Chart.prototype.bindSelectionSource, undefined);
  assert.equal(context.fabui.Chart, undefined);
  assert.equal(typeof context.fabui.Control, 'function');
  assert.equal(typeof context.fabui.setConfig, 'function');
  assert.equal(typeof context.fabui.getConfig, 'function');
  assert.equal(context.fabui.getConfig().request.credentials, 'same-origin');
  context.fabui.setConfig({ request: { credentials: 'include' } });
  assert.equal(context.fabui.getConfig().request.credentials, 'include');
  assert.equal(typeof context.fabui.FabGrid.prototype.isTreeGrid, 'function');
  assert.equal(typeof context.fabui.FabGrid.prototype.setChildItemsPath, 'function');
  assert.equal(typeof context.fabui.FabGrid.prototype.expandAllTreeNodes, 'function');
  assert.equal(typeof context.fabui.pivot.PivotEngine, 'function');
  assert.equal(typeof context.fabui.pivot.PivotGrid, 'function');
  assert.equal(typeof context.fabui.pivot.PivotChart, 'function');
  excludedApis.forEach(function(name) {
    assert.equal(context.fabui[name], undefined, name + ' must not be published by FabUI Lite');
  });
});

test('FabUI Lite CSS excludes unrelated component styles', function() {
  const css = fs.readFileSync(getLiteOutputPath('css'), 'utf8');

  assert.match(css, /\.fg-root/);
  assert.match(css, /\.fui-textbox-text/);
  assert.match(css, /\.fui-combobox-panel/);
  assert.match(css, /\.fui-combogrid-panel/);
  assert.match(css, /\.fg-pivot-workspace/);
  assert.match(css, /\.fui-chart/);
  assert.doesNotMatch(css, /\.fui-diagram/);
  assert.doesNotMatch(css, /:root \.fui-window\s*\{/);
  assert.doesNotMatch(css, /\.fui-menu(?:\s|\{|\.)/);
  assert.doesNotMatch(css, /\.fui-button(?:\s|\{|\.)/);
  assert.doesNotMatch(css, /:root \.fui-tabs\s*\{/);
});

test('full browser bundle covers every public Lite API and editor type', function() {
  const liteContext = {};
  const fullContext = {};
  liteContext.window = liteContext;
  fullContext.window = fullContext;
  vm.createContext(liteContext);
  vm.createContext(fullContext);
  vm.runInContext(fs.readFileSync(path.join(distDir, 'fabui.lite.min.js'), 'utf8'), liteContext);
  vm.runInContext(fs.readFileSync(path.join(distDir, 'fabui.min.js'), 'utf8'), fullContext);
  const seen = new Set();
  function compare(lite, full, name) {
    if (lite == null || typeof lite !== 'object' && typeof lite !== 'function' || seen.has(lite)) return;
    seen.add(lite);
    Object.getOwnPropertyNames(lite).forEach(function(key) {
      if (key.charAt(0) === '_' || ['name', 'length', 'caller', 'arguments'].includes(key)) return;
      const member = name + '.' + key;
      assert.ok(key in full, member + ' must be included in the full bundle');
      const descriptor = Object.getOwnPropertyDescriptor(lite, key);
      if (descriptor.get || descriptor.set) {
        const fullDescriptor = Object.getOwnPropertyDescriptor(full, key);
        assert.equal(typeof fullDescriptor.get, typeof descriptor.get, member + ' getter');
        assert.equal(typeof fullDescriptor.set, typeof descriptor.set, member + ' setter');
        return;
      }
      assert.equal(typeof full[key], typeof lite[key], member);
      compare(lite[key], full[key], member);
    });
  }
  compare(liteContext.fabui, fullContext.fabui, 'fabui');
  Array.from(liteContext.fabui.EditBox.editorTypes).forEach(function(type) {
    assert.ok(fullContext.fabui.EditBox.editorTypes.includes(type), type + ' editor');
  });
});
