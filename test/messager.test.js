import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import fabui from '../src/fabui.js';
import {
  createMessagerFactory,
  normalizeMessagerIcon,
  normalizeMessagerLocale,
  normalizeMessagerShowType
} from '../src/messager/messager.js';

test('FabUI core publishes Messager singleton API', function() {
  assert.equal(typeof fabui.Messager, 'object');
  assert.equal(typeof fabui.Messager.alert, 'function');
  assert.equal(typeof fabui.Messager.confirm, 'function');
  assert.equal(typeof fabui.Messager.prompt, 'function');
  assert.equal(typeof fabui.Messager.show, 'function');
  assert.equal(typeof fabui.Messager.progress, 'function');
});

test('Messager exposes the documented EasyUI-compatible defaults', function() {
  assert.equal(fabui.Messager.defaults.ok, 'Ok');
  assert.equal(fabui.Messager.defaults.cancel, 'Cancel');
  assert.equal(fabui.Messager.showDefaults.showType, 'slide');
  assert.equal(fabui.Messager.showDefaults.showSpeed, 600);
  assert.equal(fabui.Messager.showDefaults.width, 250);
  assert.equal(fabui.Messager.showDefaults.height, 100);
  assert.equal(fabui.Messager.showDefaults.timeout, 4000);
  assert.equal(fabui.Messager.progressDefaults.interval, 300);
  assert.equal(fabui.Messager.progressDefaults.value, 0);
});

test('Messager normalizes locales, alert icons and toast transitions', function() {
  assert.equal(normalizeMessagerLocale('zh-TW'), 'zh-TW');
  assert.equal(normalizeMessagerLocale('zh_cn'), 'zh-CN');
  assert.equal(normalizeMessagerLocale('fr'), 'en');
  assert.equal(normalizeMessagerIcon('WARNING'), 'warning');
  assert.equal(normalizeMessagerIcon('custom'), '');
  assert.equal(normalizeMessagerShowType('fade'), 'fade');
  assert.equal(normalizeMessagerShowType('invalid'), 'slide');
});

test('Messager factory validates shared Window and Button dependencies', function() {
  assert.throws(function() {
    createMessagerFactory(null, function Button() {});
  }, /requires fabui\.Window and fabui\.Button/);
  assert.throws(function() {
    createMessagerFactory(function Window() {}, null);
  }, /requires fabui\.Window and fabui\.Button/);
});

test('Messager source composes Window and Button without another dialog renderer', function() {
  var source = fs.readFileSync('src/messager/messager.js', 'utf8');
  assert.match(source, /state\.window = new Window\(/);
  assert.match(source, /buttons\.push\(new Button\(/);
  assert.match(source, /document\.createElement\('a'\)/);
  assert.doesNotMatch(source, /document\.createElement\('button'\)/);
  assert.match(source, /show:\s*showToast/);
  assert.match(source, /alert:\s*function/);
  assert.match(source, /confirm:\s*function/);
  assert.match(source, /prompt:\s*function/);
  assert.match(source, /progress:\s*function/);
  assert.match(source, /closeAll:\s*function/);
  assert.match(source, /function destroyTransientWindow\(state\)/);
  assert.match(source, /state\.host\.parentNode\.removeChild\(state\.host\)/);
  assert.match(source, /value > 100 \? 0 : value/);
  assert.match(source, /clearInterval\(state\.timer\)/);
  assert.doesNotMatch(source, /options\.fn\(value\);\s*options\.fn\(value\);/);
});

test('Messager core publishes English labels only', function() {
  assert.deepEqual(Object.keys(fabui.Messager.locales), ['en']);
  assert.equal(fabui.Messager.locales.en.ok, 'Ok');
});

function dialogHarness(t) {
  const original = globalThis.document;
  const originalWindow = globalThis.window;
  globalThis.window = new EventTarget();
  t.after(() => {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  });
  function element(tag) {
    return Object.assign(new EventTarget(), {
      tagName: tag.toUpperCase(), style: {}, classList: { add() {} },
      setAttribute(name, value) { this[name] = value; },
      appendChild(child) { child.parentNode = this; this.firstElementChild ||= child; },
      getBoundingClientRect() { return { width: 278, height: 147 }; },
      removeChild(child) { child.parentNode = null; },
      remove() { this.parentNode = null; },
      focus() { document.activeElement = this; }
    });
  }
  globalThis.document = { createElement: element, body: element('body') };
  class Dialog {
    constructor(host, options) {
      this.frame = element('div');
      this.options = options;
      this.frame.focus();
    }
    window() { return this.frame; }
    isOpen() { return true; }
    resize(width, height) {
      if (width !== undefined) this.options.width = width;
      if (height !== undefined) this.options.height = height;
    }
    center() {}
    close() { this.options.onClose(); }
    destroy() { this.options.onDestroy(); }
  }
  class Action {
    constructor(host, options) {
      this.hostElement = host;
      this.options = options;
      this.destroyed = 0;
    }
    destroy() { this.destroyed++; }
  }
  return createMessagerFactory(Dialog, Action);
}

test('Alert and standard confirm fit omitted dimensions independently and retain configured defaults', t => {
  const messages = dialogHarness(t);
  function size(dialog) {
    const result = [dialog.options.width, dialog.options.height];
    messages.close(dialog);
    return result;
  }
  assert.deepEqual(size(messages.confirm('Title', 'Text')), [278, 147]);
  assert.deepEqual(size(messages.confirm({ width: 320, height: 'auto' })), [320, 147]);
  assert.deepEqual(size(messages.confirm({ width: 'auto', height: 200 })), [278, 200]);
  assert.deepEqual(size(messages.confirm({ width: 360, height: 180 })), [360, 180]);
  assert.deepEqual(size(messages.confirm({ buttons: [{ text: 'A' }] })), [360, 180]);
  assert.deepEqual(size(messages.alert('Title', 'Text', 'info')), [278, 147]);
  assert.deepEqual(size(messages.alert({ width: 320 })), [320, 147]);
  assert.deepEqual(size(messages.alert({ height: 200 })), [278, 200]);
  assert.deepEqual(size(messages.alert({ width: 360, height: 180 })), [360, 180]);
  assert.deepEqual(size(messages.prompt({})), [360, 180]);
  messages.defaults.width = 404;
  messages.defaults.height = 210;
  assert.deepEqual(size(messages.confirm({})), [404, 210]);
  assert.deepEqual(size(messages.alert({})), [404, 210]);
  assert.deepEqual(size(messages.alert({ width: 'auto', height: 'auto' })), [278, 147]);
});

test('Custom confirm preserves button order, explicit widths and caller-controlled settlement', t => {
  const messages = dialogHarness(t);
  const calls = [];
  const dialog = messages.confirm({
    buttons: [
      { text: 'A', width: 70, disabled: true },
      { text: 'B', width: 70, iconCls: 'icon-ok', onClick: () => calls.push('B') },
      { text: 'C', width: 70, onClick: () => messages.close(dialog) }
    ],
    fn: value => calls.push(value),
    onClose: handle => calls.push(handle === dialog)
  });
  const buttons = dialog.messager.buttons;
  assert.deepEqual(buttons.map(b => b.options.text), ['A', 'B', 'C']);
  assert.equal(buttons[1].options.iconCls, 'icon-ok');
  assert.ok(buttons.every(b => b.options.width === 70));
  assert.equal(document.activeElement, buttons[1].hostElement);
  buttons[1].options.onClick();
  assert.deepEqual(calls, ['B']);
  assert.deepEqual(messages.activeDialogs(), [dialog]);
  buttons[2].options.onClick();
  messages.close(dialog, true);
  assert.deepEqual(calls, ['B', false, true]);
  assert.deepEqual(messages.activeDialogs(), []);
  assert.ok(buttons.every(b => b.destroyed === 1));
});

test('Custom confirm skips disabled actions and only accepts an explicit positive result', t => {
  const messages = dialogHarness(t);
  const calls = [];
  const buttons = Object.freeze([Object.freeze({ text: 'A', disabled: true })]);
  const options = { buttons, fn: value => calls.push(value) };
  const first = messages.confirm(options);
  assert.equal(document.activeElement, first.window());
  messages.close(first, true);
  const second = messages.confirm(options);
  const third = messages.confirm(options);
  messages.closeAll().closeAll();
  assert.deepEqual(calls, [true, false, false]);
  assert.equal(second.messager.buttons[0].destroyed, 1);
  assert.equal(third.messager.buttons[0].destroyed, 1);
});

test('Prompt validates names and allows a veto before creating fields', t => {
  const messages = dialogHarness(t);
  const fields = [{ name: 'code' }];
  const dialog = messages.prompt({
    fields,
    onBeforeOpen(options) {
      assert.deepEqual(options.fields, fields);
      return false;
    },
    onOpen: () => assert.fail('Canceled prompt opened')
  });
  assert.equal(dialog, null);
  for (const invalid of [[{}], [{ name: ' ' }], fields.concat(fields)]) {
    assert.throws(() => messages.prompt({ fields: invalid }), /unique, non-empty names/);
  }
  assert.deepEqual(messages.activeDialogs(), []);
});

test('Default confirm calls and other dialogs retain their original actions', t => {
  const messages = dialogHarness(t);
  const results = [];
  const fn = value => results.push(value);
  const regular = messages.confirm('title', 'msg', fn);
  regular.messager.buttons[0].options.onClick();
  const empty = messages.confirm({ buttons: [], ok: 'Yes', cancel: 'No', fn });
  assert.deepEqual(empty.messager.buttons.map(b => b.options.text), ['Yes', 'No']);
  empty.messager.buttons[1].options.onClick();
  const buttons = [{ text: 'Other' }];
  const alert = messages.alert({ buttons });
  const prompt = messages.prompt({ buttons, fields: [], value: 'test', fn });
  assert.equal(alert.messager.buttons[0].options.text, 'Ok');
  assert.equal(prompt.messager.buttons.length, 2);
  prompt.messager.buttons[0].options.onClick();
  messages.closeAll();
  assert.deepEqual(results, [true, false, 'test']);
});
