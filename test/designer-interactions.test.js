import test from 'node:test';
import assert from 'node:assert/strict';
import fabui from '../src/fabui.js';
import { normalizePropertyEditor } from '../src/propertygrid/propertygrid.js';

test('Interaction roles coexist without replacing the primary Control', () => {
  const host = Object.assign(new EventTarget(), { nodeType: 1, style: {} });
  const primary = new fabui.Control();
  fabui.Control._registerControl(host, primary);
  const types = [fabui.Draggable, fabui.Droppable, fabui.Resizable];
  const roles = types.map(Type => new Type(host));
  for (const [i, Type] of types.entries()) {
    assert.ok(roles[i] instanceof fabui.Control);
    assert.equal(Type.getControl(host), roles[i]);
    assert.equal(new Type(host, { disabled: true }), roles[i]);
    assert.equal(roles[i].options().disabled, true);
    assert.equal(roles[i].enable().cancel().disable(), roles[i]);
    assert.equal(roles[i].enable().options().disabled, false);
    assert.equal(fabui.Control.getControl(host), primary);
  }
  roles[0].dispose();
  assert.equal(fabui.Resizable.getControl(host), roles[2]);
  for (const [i, Type] of types.entries()) {
    roles[i].dispose();
    assert.equal(Type.getControl(host), null);
  }
  assert.equal(fabui.Control.getControl(host), primary);
  fabui.Control._unregisterControl(host, primary);
});

test('Prompt selection and boolean double-click are opt in', () => {
  assert.equal(fabui.Messager.defaults.selectOnOpen, false);
  assert.equal(fabui.PropertyGrid.defaults.toggleBooleanOnDblClick, false);
  assert.equal(fabui.PropertyGrid.defaults.singleSelect, true);
  assert.equal(fabui.PropertyGrid.defaults.fitColumns, null);
  assert.equal(fabui.Tabs.defaults.draggable, false);
  assert.equal(fabui.Tabs.defaults.dragGroup, null);
});

test('Multiline editor keeps options and normalizes to shared text editor', () => {
  const options = { readonly: true, height: 60 };
  const result = normalizePropertyEditor({ type: 'multiline', options });
  assert.deepEqual(result, { type: 'text', options: { multiline: true, readonly: true, height: 60 } });
  assert.equal(options.multiline, undefined);
});

test('PropertyGrid updates a different row without committing pending values or rendering the table', () => {
  const grid = Object.create(fabui.PropertyGrid.prototype);
  const rows = [{ value: 'label' }, { value: 100 }];
  const calls = [];
  Object.assign(grid, {
    _options: { valueField: 'value', groupField: 'group' },
    _rows: rows,
    _editingIndex: 0,
    _editor: { getText: () => 'draft', getValue: () => 'draft' },
    _editorType: 'text',
    _changes: { updated: [], inserted: [], deleted: [] },
    refreshRow(index) { calls.push(index); return this; },
    endEdit() { assert.fail('unexpected commit'); },
    render() { assert.fail('unexpected redraw'); }
  });
  grid.updateRow({ index: 1, row: { value: 140 }, silent: true });
  assert.deepEqual(calls, [1]);
  assert.equal(grid.getEditingIndex(), 0);
  assert.equal(grid.getEditor({index: 0, field: 'value'}).getText(), 'draft');
  assert.equal(grid.getEditor(0).getValue(), 'draft');
  assert.equal(grid.getEditor({index: 0, field: 'name'}), null);
  assert.equal(grid.getEditor(1), null);
  assert.equal(rows[0].value, 'label');
  assert.equal(rows[1].value, 140);
});

test('Tab insertion slots respect target midpoint and non-draggable destination pages', () => {
  const tabs = Object.create(fabui.Tabs.prototype);
  const source = { _tabs: [{ options: { title: 'A' } }] };
  const state = { source, fromIndex: 0, record: source._tabs[0] };
  const target = {
    getAttribute: () => '0',
    getBoundingClientRect: () => ({ left: 100, width: 80 })
  };
  tabs._options = { dragGroup: 'example' };
  tabs._tabs = [{ panel: {}, options: { draggable: false } }];
  tabs.list = { contains: () => true };
  for (const [clientX, side, index] of [[110,'before',0],[170,'after',1]]) {
    const event = { target: { closest: () => target }, clientX };
    const result = tabs._dropPosition(state, event);
    assert.equal(result.targetPanel, tabs._tabs[0].panel);
    assert.equal(result.position, side);
    assert.equal(result.toIndex, index);
    assert.equal(result.insertIndex, index);
  }
});

test('Distance is opt-in and limited to the draggable role', () => {
  const host = Object.assign(new EventTarget(), { nodeType: 1, style: {} });
  const drag = new fabui.Draggable(host);
  const size = new fabui.Resizable(host);
  assert.equal(drag.options().distance, 0);
  drag.setOptions({ distance: 6, delay: 100 });
  assert.equal(drag.options().distance, 6);
  assert.equal(size.options().distance, undefined);
  drag.dispose();
  size.dispose();
});
