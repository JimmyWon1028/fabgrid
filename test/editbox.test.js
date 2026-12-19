import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import EditBox, {
  EditBox as NamedEditBox,
  editorDefinitions
} from '../src/editbox/editbox.js';
import { createColorEditBoxFactory } from '../src/editbox/color-editbox.js';
import { ColorPopup } from '../src/editbox/color-popup.js';
import { createComboBoxFactory } from '../src/editbox/combo-editbox.js';
import { createDateBoxFactory } from '../src/editbox/date-editbox.js';
import { createNumberBoxFactory } from '../src/editbox/number-editbox.js';
import { createTextBoxFactory } from '../src/editbox/text-editbox.js';
import { createTimeBoxFactory } from '../src/editbox/time-editbox.js';
import coreFabui from '../src/fabui.js';

var comboSource = readFileSync(
  new URL('../src/editbox/combo-editbox.js', import.meta.url),
  'utf8'
);
var colorSource = readFileSync(
  new URL('../src/editbox/color-editbox.js', import.meta.url),
  'utf8'
);
var colorPopupSource = readFileSync(
  new URL('../src/editbox/color-popup.js', import.meta.url),
  'utf8'
);
var colorStyle = readFileSync(
  new URL('../src/editbox/color-editbox.css', import.meta.url),
  'utf8'
);
var dateSource = readFileSync(
  new URL('../src/editbox/date-editbox.js', import.meta.url),
  'utf8'
);
var editBoxSource = readFileSync(
  new URL('../src/editbox/editbox-base.js', import.meta.url),
  'utf8'
);
var gridSource = readFileSync(
  new URL('../src/grid/fabgrid.js', import.meta.url),
  'utf8'
);
var numberSource = readFileSync(
  new URL('../src/editbox/number-editbox.js', import.meta.url),
  'utf8'
);
var textSource = readFileSync(
  new URL('../src/editbox/text-editbox.js', import.meta.url),
  'utf8'
);
var textStyle = readFileSync(
  new URL('../src/editbox/text-editbox.css', import.meta.url),
  'utf8'
);
var timeSource = readFileSync(
  new URL('../src/editbox/time-editbox.js', import.meta.url),
  'utf8'
);
var numberStyle = readFileSync(
  new URL('../src/editbox/spinner.css', import.meta.url),
  'utf8'
);
var timeStyle = readFileSync(
  new URL('../src/editbox/time-editbox.css', import.meta.url),
  'utf8'
);

test('FabUI core publishes EditBox with shared editor definitions', function() {
  assert.equal(typeof coreFabui.EditBox, 'function');
  assert.equal(coreFabui.EditBox.editorDefinitions, coreFabui.editorDefinitions);
  assert.equal(coreFabui.FabGrid.editorDefinitions, coreFabui.editorDefinitions);
  assert.equal(
    coreFabui.FabGrid.editorDefinitions.time,
    coreFabui.EditBox.editorDefinitions.time
  );
});

test('EditBox exposes one class with simplified editor type names', function() {
  assert.equal(EditBox, NamedEditBox);
  assert.equal(EditBox.defaults.focusable, true);
  assert.equal(coreFabui.EditBox.defaults.focusable, true);
  assert.deepEqual(EditBox.editorTypes, [
    'text',
    'number',
    'time',
    'date',
    'combo',
    'color',
    'combogrid',
    'datetime'
  ]);
  assert.deepEqual(Object.keys(EditBox.locales), ['en']);
  assert.equal(EditBox.themes.length, 17);
  assert.equal(typeof EditBox.prototype.setLocale, 'function');
});

test('EditBox owns the shared FabGrid editor definitions', function() {
  assert.equal(EditBox.editorDefinitions, editorDefinitions);
  assert.equal(EditBox.getEditorDefinition('text'), editorDefinitions.text);
  assert.equal(EditBox.getEditorDefinition('number'), editorDefinitions.number);
  assert.equal(EditBox.getEditorDefinition('time'), editorDefinitions.time);
  assert.equal(EditBox.getEditorDefinition('date'), editorDefinitions.date);
  assert.equal(EditBox.getEditorDefinition('combo'), editorDefinitions.combo);
  assert.ok(editorDefinitions.color);
  assert.equal(EditBox.getEditorDefinition('color'), editorDefinitions.color);
  EditBox.editorTypes.forEach(function(type) {
    assert.equal(editorDefinitions[type].autoUnmask, false);
  });
});

test('EditBox text editor uses the shared charcase definition', function() {
  var TextBox = createTextBoxFactory(editorDefinitions);

  assert.equal(TextBox.defaults.charcase, '');
  assert.equal(
    EditBox.getEditorDefinition('text').normalize('Ab中文-1', { charcase: 'upper' }),
    'AB中文-1'
  );
  [numberSource, timeSource, dateSource].forEach(function(source) {
    assert.match(source, /charcase:\s*''/);
  });
});

test('every EditBox editor type defaults autoUnmask to false', function() {
  var TextBox = createTextBoxFactory(editorDefinitions);
  var factories = [
    TextBox,
    createNumberBoxFactory(TextBox, editorDefinitions),
    createTimeBoxFactory(TextBox, editorDefinitions),
    createDateBoxFactory(TextBox, editorDefinitions),
    createComboBoxFactory(TextBox, editorDefinitions),
    createColorEditBoxFactory(TextBox, editorDefinitions)
  ];

  factories.forEach(function(factory) {
    assert.equal(factory.defaults.autoUnmask, false);
  });
});

test('DateBox only intercepts Enter before popup selection when explicitly disabled and open', function() {
  const DateBox = createDateBoxFactory(createTextBoxFactory(editorDefinitions), editorDefinitions);
  assert.equal(DateBox.defaults.selectOnEnter, true);
  const calls = [];
  const box = Object.assign(Object.create(DateBox.prototype), {
    _editor: {},
    _options: {...DateBox.defaults},
    _panelVisible: true,
    _datePopup: {
      handleKeyDown() { calls.push('popup'); return box._panelVisible; },
      hide() { calls.push('hide'); }
    },
    fix() { calls.push('fix'); }
  });
  const enter = { key: 'Enter', preventDefault() { calls.push('prevent'); } };
  box._handleKeyDown(enter);
  assert.deepEqual(calls.splice(0), ['popup']);
  box._options.selectOnEnter = false;
  box._handleKeyDown(enter);
  assert.deepEqual(calls.splice(0), ['prevent', 'hide']);
  box._panelVisible = false;
  box._handleKeyDown(enter);
  assert.deepEqual(calls.splice(0), ['popup', 'prevent', 'fix']);
  for (const state of ['readonly', 'disabled']) {
    box._options[state] = true;
    box._handleKeyDown(enter);
    assert.deepEqual(calls, []);
    box._options[state] = false;
  }
});

test('EditBox exposes a theme variable for focused editor background', function() {
  assert.match(
    textStyle,
    /\.fui-textbox-focused \.fui-textbox-text[\s\S]*?--fui-control-focus-bg/
  );
});

test('EditBox accepts the same editor aliases as FabGrid', function() {
  assert.equal(EditBox.getEditorDefinition('textbox'), editorDefinitions.text);
  assert.equal(EditBox.getEditorDefinition('numberbox'), editorDefinitions.number);
  assert.equal(EditBox.getEditorDefinition('numeric'), editorDefinitions.number);
  assert.equal(EditBox.getEditorDefinition('timebox'), editorDefinitions.time);
  assert.equal(EditBox.getEditorDefinition('datebox'), editorDefinitions.date);
  assert.equal(EditBox.getEditorDefinition('calendar'), editorDefinitions.date);
  assert.equal(EditBox.getEditorDefinition('combobox'), editorDefinitions.combo);
  assert.equal(EditBox.getEditorDefinition('select'), editorDefinitions.combo);
  assert.equal(EditBox.getEditorDefinition('dropdown'), editorDefinitions.combo);
  assert.equal(EditBox.getEditorDefinition('colour'), editorDefinitions.color);
  assert.equal(EditBox.getEditorDefinition('colorbox'), editorDefinitions.color);
  assert.equal(EditBox.getEditorDefinition('colourbox'), editorDefinitions.color);
});

test('EditBox commits only after focus leaves its control and owned popup', function() {
  var popupTarget = {};
  var outsideTarget = {};
  var fixCount = 0;
  var context = {
    _destroyed: false,
    _focusRoot: {
      contains: function() { return false; }
    },
    _focusPanel: {
      contains: function(target) { return target === popupTarget; }
    },
    _containsFocusTarget: EditBox.prototype._containsFocusTarget,
    fix: function() {
      fixCount += 1;
    }
  };

  EditBox.prototype._handleFocusOut.call(context, {
    relatedTarget: popupTarget
  });
  assert.equal(fixCount, 0);

  EditBox.prototype._handleFocusOut.call(context, {
    relatedTarget: outsideTarget
  });
  assert.equal(fixCount, 1);
});

test('Every EditBox editor type exposes a fix method for focus-leave commit', function() {
  [
    [textSource, 'TextBox'],
    [numberSource, 'NumberBox'],
    [timeSource, 'TimeBox'],
    [dateSource, 'DateBox'],
    [comboSource, 'ComboBox'],
    [colorSource, 'ColorEditBox']
  ].forEach(function(entry) {
    assert.match(
      entry[0],
      new RegExp(entry[1] + '\\.prototype\\.fix\\s*=\\s*function')
    );
  });
  assert.match(editBoxSource, /addEventListener\('focusout', this\._boundFocusOut\)/);
  assert.match(editBoxSource, /removeEventListener\('focusout', this\._boundFocusOut\)/);
});

test('Combo EditBox follows its anchor by default and supports opt-in content sizing', function() {
  assert.equal(createComboBoxFactory(createTextBoxFactory()).defaults.fitContent, false);
  assert.match(
    comboSource,
    /fitContent:\s*this\._options\.fitContent/
  );
  assert.match(
    comboSource,
    /var booleanNames = \[[^\]]*'fitContent'/
  );
});

test('Grid and EditBox color palettes close after selecting a swatch', function() {
  assert.match(
    gridSource,
    /this\.colorPopup = new ColorPopup\(\{[\s\S]*?closeOnSelect:\s*true/
  );
  assert.match(
    colorSource,
    /this\._colorPopup = new ColorPopup\(\{[\s\S]*?closeOnSelect:\s*true/
  );
});

test('Grid and EditBox share the compact 8 by 8 color palette', function() {
  var TextBox = createTextBoxFactory(editorDefinitions);
  var ColorEditBox = createColorEditBoxFactory(TextBox, editorDefinitions);

  assert.equal(ColorPopup.defaultPalette.length, 64);
  assert.deepEqual(ColorPopup.defaultPalette.slice(0, 8), [
    '#ff0000',
    '#00ff00',
    '#0000ff',
    '#ffff00',
    '#006400',
    '#ff00ff',
    '#ffa500',
    ''
  ]);
  assert.deepEqual(ColorPopup.defaultPalette.slice(8, 16), [
    '#000000',
    '#444444',
    '#666666',
    '#999999',
    '#cccccc',
    '#eeeeee',
    '#f3f3f3',
    '#fffffe'
  ]);
  assert.deepEqual(ColorPopup.defaultPalette.slice(-8), [
    '#660000',
    '#783f04',
    '#7f6000',
    '#274e13',
    '#0c343d',
    '#073763',
    '#20124d',
    '#4c1130'
  ]);
  assert.equal(ColorEditBox.defaults.panelWidth, 162);
  assert.deepEqual(ColorEditBox.defaults.palette, ColorPopup.defaultPalette);
  assert.match(colorStyle, /grid-template-columns:\s*repeat\(8,\s*20px\)/);
  assert.match(colorStyle, /grid-auto-rows:\s*20px/);
  assert.match(colorStyle, /grid-auto-flow:\s*row/);
  assert.match(colorStyle, /gap:\s*0/);
  assert.match(colorStyle, /height:\s*160px/);
  assert.match(colorStyle, /width:\s*162px/);
  assert.match(colorPopupSource, /fui-colorbox-clear icon-clear/);
  assert.doesNotMatch(colorPopupSource, /fui-colorbox-controls/);
});

test('Number EditBox supports left and right spinner controls', function() {
  assert.match(numberSource, /spinner:\s*false/);
  assert.match(numberSource, /value === true[^\n]+right/);
  assert.match(numberSource, /String\(value\)\.toLowerCase\(\) === 'left'/);
  assert.match(numberSource, /self\._spin\(button === self\._increaseButton \? 1 : -1\)/);
  assert.match(numberSource, /key === 'ArrowUp' \? 1 : -1/);
  assert.match(numberSource, /this\._options\.increment/);
  assert.match(numberSource, /iconWidth:\s*28/);
  assert.match(numberStyle, /flex:\s*0 0 28px/);
  assert.match(numberStyle, /--fui-control-trigger-bg/);
  assert.match(numberStyle, /--fui-control-icon/);
  assert.equal(EditBox.locales.en.increaseValueText, 'Increase value');
  assert.equal(EditBox.locales.en.decreaseValueText, 'Decrease value');
  assert.equal(EditBox.locales.en.invalidTimeText, 'Please enter a valid time.');
});

test('Time EditBox aligns input text to the left by default', function() {
  assert.match(timeStyle, /\.fui-timebox \.fui-textbox-text\s*\{[^}]*text-align:\s*left;/s);
});

test('DateTimeBox validates the whole local date and 24-hour time before formatting', function() {
  const datetime = EditBox.getEditorDefinition('datetime');
  assert.equal(EditBox.getEditorDefinition('datetimebox'), datetime);
  assert.equal(datetime.format('2024-02-29 23:59:59'), '2024/02/29 23:59:59');
  assert.equal(datetime.format('20240229153000', { showSeconds: false }), '2024/02/29 15:30');
  assert.equal(datetime.format('2024/02/29 00:00', { showSeconds: false, format: 'yyyy-MM-dd HH:mm' }), '2024-02-29 00:00');
  assert.equal(datetime.getDataValue(new Date(2024, 1, 29, 12, 34, 56), { autoUnmask: true }), '20240229123456');
  for (const value of ['2023/02/29 10:00:00', '2024/02/29 24:00:00', '2024/02/29 12:60:00',
    '2024/02/29 12:00:60', '2024/02/29 12:00:', '2024/02/29 12:00:00x', '2024/02/29']) {
    assert.equal(datetime.parse(value), null, value);
  }
  assert.ok(editorDefinitions.time.parse('24:00'));
});

function dynamicTextBox(initial) {
  const TextBox = createTextBoxFactory(editorDefinitions);
  const child = Object.create(TextBox.prototype);
  const box = Object.create(EditBox.prototype);
  const changes = [];
  function field() {
    return {
      value: '', validity: {}, willValidate: true,
      setCustomValidity(message) {
        this.validationMessage = message;
        this.validity.customError = !!message;
      }
    };
  }
  Object.assign(child, {
    _source: field(), _editor: field(), _listeners: {}, _iconElements: [],
    _options: {...TextBox.defaults, onChange: (value, old) => changes.push([value, old])}
  });
  Object.assign(box, {_editorType:'text', _control:child});
  child.initValue(initial);
  return {box, changes};
}

test('TextBox masks preserve value and copy policy through replacements, reset and removal', () => {
  for (const [mask, raw, display] of [
    ['9999/99/99','20261216','2026/12/16'],
    ['9999/99','202612','2026/12'],
    ['99:99','1530','15:30'],
    ['99:99:99','153012','15:30:12'],
    ['AA-99-*','Ab121','Ab-12-1']
  ]) {
    const {box, changes} = dynamicTextBox(raw);
    assert.equal(box.setMask(mask,true),box);
    assert.equal(box.getText(),display);
    assert.equal(box.getValue(),raw);
    assert.equal(box.options().value,raw);
    assert.equal(box.options().mask,mask);
    box.setMask(mask,false);
    assert.equal(box.getValue(),display);
    box.setMask(null);
    assert.equal(box.getValue(),display);
    box.setMask(mask,true).setMask(mask);
    assert.equal(box.options().autoUnmask,true);
    box.setMask(null);
    assert.equal(box.getText(),raw);
    assert.deepEqual(changes,[]);
    box.setMask(mask).clear().reset();
    assert.equal(box.getText(),display);
    assert.deepEqual(changes,[['',raw],[raw,'']]);
  }
});

test('Incompatible mask changes are atomic and preserve invalid drafts', () => {
  const {box, changes} = dynamicTextBox('abc123');
  assert.throws(()=>box.setMask('9999/99',true),RangeError);
  assert.equal(box.getValue(),'abc123');
  assert.equal(box.options().autoUnmask,false);
  box.setText('2026-12-16').setMask('9999/99/99',true);
  assert.throws(()=>box.setMask('9999/99',false),RangeError);
  assert.equal(box.options().autoUnmask,true);
  assert.equal(box.options().mask,'9999/99/99');
  assert.equal(box.getText(),'2026/12/16');
  assert.equal(box.getValue(),'20261216');
  assert.equal(changes.length,1);
  box.setText('20260230');
  assert.equal(box.textbox().validity.customError,true);
  box.setValue('20261').fix();
  assert.equal(box.getText(),'2026/1');
  assert.equal(box.textbox().validity.customError,true);
  box.setMask(null);
  assert.equal(box.textbox().validity.customError,false);
  box.clear().setMask('99:99',true).setText('2460');
  assert.equal(box.textbox().validity.customError,true);
  box.setText('2359');
  assert.equal(box.textbox().validity.customError,false);
});

test('Dynamic ASCII case updates both text and value silently, including masked text', () => {
  const {box, changes} = dynamicTextBox('abc123中文-xyz éß!');
  assert.equal(box.setCharCase('upper'),box);
  assert.equal(box.options().charcase,'upper');
  assert.equal(box.getValue(),'ABC123中文-XYZ éß!');
  assert.equal(box.getText(),box.getValue());
  box.setCharCase('lower');
  assert.equal(box.getText(),'abc123中文-xyz éß!');
  assert.equal(changes.length,0);
  box.setCharCase('').setText('AbCd');
  assert.equal(box.getValue(),'AbCd');
  box.setMask('AA-AA',true).setCharCase('upper').setValue('AbCd');
  assert.equal(box.getText(),'AB-CD');
  assert.equal(box.getValue(),'ABCD');
  assert.equal(changes.length,1);
  for (const editor of ['number','datetime','combogrid']) {
    const control = Object.assign(Object.create(EditBox.prototype),{_editorType:editor,_control:{}});
    assert.equal(control.setMask('99:99').setCharCase('lower'),control);
  }
});

test('Date spinner shares sides, initializes today and rolls calendar parts independently', () => {
  const date = editorDefinitions.date;
  const opts = {mask:'9999/99'};
  const start = date.parse('202612',opts);
  const result = (value,segment,step) => date.getDataValue(date.getSpinValue(value,segment,step,opts),opts);
  assert.equal(createDateBoxFactory(createTextBoxFactory(editorDefinitions),editorDefinitions).defaults.spinner,false);
  assert.equal(date.normalizeSpinner(true),'right');
  assert.equal(date.normalizeSpinner('left'),'left');
  assert.equal(result(start,0,1),'202712');
  assert.equal(result(start,0,-1),'202512');
  assert.equal(result(start,1,1),'202701');
  assert.equal(result(date.parse('202601',opts),1,-1),'202512');
  assert.equal(result(null,1,-1),date.getDataValue(new Date(),opts));
  assert.equal(date.getSpinValue(date.parse('999912',opts),1,1,opts),null);
  assert.equal(date.getDataValue(start,opts),'202612');
  assert.equal(date.getDataValue(date.getSpinValue(new Date(2024,1,29),0,1,{}),{}),'2025-02-28');
  assert.equal(date.getDataValue(date.getSpinValue(new Date(2024,0,31),1,1,{}),{}),'2024-02-29');
});
