import test from 'node:test';
import assert from 'node:assert/strict';
import { createFabGridFactory } from '../src/grid/fabgrid.js';
import { createTextBoxFactory } from '../src/editbox/text-editbox.js';
import { createComboGridFactory } from '../src/editbox/combogrid-editbox.js';
import { createComboGridPopupFactory } from '../src/editbox/combogrid-popup.js';
import { createEditorDefinitions } from '../src/editbox/editbox-definitions.js';
import { createEditBoxBaseFactory } from '../src/editbox/editbox-base.js';

const definitions = createEditorDefinitions();
const TextBox = createTextBoxFactory(definitions);
const ComboGrid = createComboGridFactory(TextBox, definitions, function Grid() {});

test('ComboGrid defaults and shared facade preserve single-value ComboBox API', function() {
  assert.equal(ComboGrid.defaults.editable, false);
  assert.equal(ComboGrid.defaults.clearButton, true);
  assert.equal(ComboGrid.defaults.selectOnNavigation, false);
  assert.equal(ComboGrid.defaults.autoUnmask, false);
  const EditBox = createEditBoxBaseFactory(definitions, { text: TextBox, combogrid: ComboGrid });
  assert.deepEqual(EditBox.editorTypes, ['text', 'combogrid']);
  assert.equal(EditBox.getEditorDefinition('combogrid'), definitions.combogrid);
  assert.equal(EditBox.themes.length, 17);
  for (const method of ['getValue', 'setValue', 'getText', 'setText', 'getData', 'loadData', 'clear', 'showPanel', 'hidePanel', 'destroy']) {
    assert.equal(typeof ComboGrid.prototype[method], 'function', method);
  }
});

test('ComboGrid setText maps labels to keys and unknown labels to blank', function() {
  const calls = [];
  const context = {
    _options: { valueField: 'key' },
    _findRowByText: function(text) { return text === 'Label' ? { key: 'K' } : null; },
    setValue: function(value) { calls.push(value); return this; }
  };
  assert.equal(ComboGrid.prototype.setText.call(context, 'Label'), context);
  ComboGrid.prototype.setText.call(context, 'Unknown');
  ComboGrid.prototype.setText.call(context, '');
  assert.deepEqual(calls, ['K', '', '']);
});

test('ComboGrid popup content width counts visible columns only', function() {
  const Popup = createComboGridPopupFactory(function Grid() {});
  const popup = { grid: { columns: [
    { renderWidth: 80 }, { renderWidth: 300, visible: false }, { renderWidth: 140 }
  ] } };
  assert.equal(Popup.prototype.measureContentWidth.call(popup), 222);
});

test('ComboGrid readonly and destroyed controls refuse opening', function() {
  for (const context of [{ _options: { readonly: true } }, { _options: {}, _destroyed: true }]) {
    assert.equal(ComboGrid.prototype.showPanel.call(context), context);
  }
});


test('formal Grid ComboGrid editor shares label mapping and preserves selected keys', function() {
  const Grid = createFabGridFactory(definitions);
  const column = {
    binding: 'selected',
    editor: {
      type: 'combogrid', valueField: 'key', textField: 'label',
      data: [{ key: '010', label: 'First' }, { key: '040', label: 'Second' }],
      columns: [{ binding: 'key', width: 60 }, { binding: 'label', width: 120 }]
    }
  };
  assert.equal(Grid.prototype.getEditorText('040', column), 'Second');
  assert.equal(Grid.prototype.getEditorValue.call({ editor: { value: 'Second' }, editing: { comboboxValue: '040' } }, column), '040');
  assert.equal(Grid.prototype.getEditorValue.call({ editor: { value: '' }, editing: { comboboxValue: '' } }, column), '');
});

test('formal ComboGrid navigation reuses popup without committing a preview', function() {
  const Grid = createFabGridFactory(definitions);
  const calls = [];
  const grid = {
    editing: { comboboxValue: '010' },
    editorConfig: { type: 'combogrid', options: {} },
    comboGridPopup: { visible: true, handleKeyDown: function(event) { calls.push(event.key); return true; } }
  };
  const event = { key: 'ArrowDown', stopPropagation: function() { this.stopped = true; } };
  assert.equal(Grid.prototype.handleComboGridKeyDown.call(grid, event), true);
  assert.deepEqual(calls, ['ArrowDown']);
  assert.equal(grid.editing.comboboxValue, '010');
  assert.equal(event.stopped, true);
  event.isComposing = true;
  assert.equal(Grid.prototype.handleComboGridKeyDown.call(grid, event), false);
  assert.deepEqual(calls, ['ArrowDown']);
});

test('formal ComboGrid clear changes only editor draft and hides popup', function() {
  const Grid = createFabGridFactory(definitions);
  const source = { selected: '010' };
  let focused = false;
  let hidden = false;
  const grid = {
    editing: { item: source, comboboxValue: '010' },
    editorConfig: { type: 'combogrid' },
    editor: { value: '010', focus: function() { focused = true; } },
    hideComboGridPanel: function() { hidden = true; },
    syncComboGridClearButton: Grid.prototype.syncComboGridClearButton
  };
  Grid.prototype.clearComboGridEditor.call(grid);
  assert.equal(source.selected, '010');
  assert.equal(grid.editing.comboboxValue, '');
  assert.equal(grid.editor.value, '');
  assert.equal(focused, true);
  assert.equal(hidden, true);
});


test('ComboGrid clear visibility follows blank, zero and nonempty editor text', function() {
  const Grid = createFabGridFactory(definitions);
  const calls = [];
  const grid = {
    editorConfig: { type: 'combogrid' },
    editor: { value: '' },
    editorIconHost: {
      querySelector: function() {
        return { classList: { toggle: function(name, hidden) { calls.push([name, hidden]); } } };
      }
    }
  };
  for (const text of ['', '010', '0', '040', '']) {
    grid.editor.value = text;
    Grid.prototype.syncComboGridClearButton.call(grid);
  }
  assert.deepEqual(calls.map(function(call) { return call[1]; }), [true, false, false, false, true]);
  assert.ok(calls.every(function(call) { return call[0] === 'fui-textbox-icon-hidden'; }));
});
