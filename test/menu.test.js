import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import fabui from '../src/fabui.js';
import {
  createMenuFactory,
  normalizeMenuAlign,
  normalizeMenuLocale,
  normalizeMenuTheme,
  parseMenuDataOptions
} from '../src/menu/menu.js';

test('FabUI core publishes Menu', function() {
  assert.equal(typeof fabui.Menu, 'function');
});

test('Menu exposes the documented FabUI defaults', function() {
  assert.equal(fabui.Menu.defaults.zIndex, 110000);
  assert.equal(fabui.Menu.defaults.left, 0);
  assert.equal(fabui.Menu.defaults.top, 0);
  assert.equal(fabui.Menu.defaults.align, 'left');
  assert.equal(fabui.Menu.defaults.minWidth, 150);
  assert.equal(fabui.Menu.defaults.itemHeight, 32);
  assert.equal(fabui.Menu.defaults.duration, 100);
  assert.equal(fabui.Menu.defaults.hideOnUnhover, true);
  assert.equal(fabui.Menu.defaults.inline, false);
  assert.equal(fabui.Menu.defaults.fit, false);
});

test('Menu normalizes themes, alignment and locale', function() {
  assert.equal(normalizeMenuTheme('material-teal'), 'material-teal');
  assert.equal(normalizeMenuTheme('pepper'), 'pepper-grinder');
  assert.equal(normalizeMenuTheme('unknown'), 'default');
  assert.equal(normalizeMenuAlign('RIGHT'), 'right');
  assert.equal(normalizeMenuAlign('center'), 'left');
  assert.equal(normalizeMenuLocale('zh-TW'), 'zh-TW');
  assert.equal(normalizeMenuLocale('fr'), 'en');
});

test('Menu parses declarative data values without executing code', function() {
  var options = parseMenuDataOptions(
    "name:'save',iconCls:'icon-save',disabled:true,count:3,onclick:function(){throw new Error('no')}"
  );
  assert.equal(options.name, 'save');
  assert.equal(options.iconCls, 'icon-save');
  assert.equal(options.disabled, true);
  assert.equal(options.count, 3);
  assert.match(options.onclick, /^function\(\)/);
  assert.equal(typeof options.onclick, 'string');
});

test('Menu factory exposes English locale and public helpers', function() {
  function Control() {
    this._managedEventListeners = [];
  }
  Control.prototype.addEventListener = function() {};
  Control.prototype.removeEventListener = function() {};
  var Menu = createMenuFactory(Control, function() {}, function() {});
  assert.equal(typeof Menu, 'function');
  assert.deepEqual(Object.keys(Menu.locales), ['en']);
  assert.equal(Menu.locales.en.menu, 'Menu');
  assert.equal(Menu.normalizeTheme('sunny'), 'sunny');
  assert.equal(Menu.normalizeAlign('right'), 'right');
});

test('Menu source includes runtime item APIs and open-only global listeners', function() {
  var source = fs.readFileSync('src/menu/menu.js', 'utf8');
  [
    'show',
    'hide',
    'getItem',
    'setText',
    'setIcon',
    'findItem',
    'findItems',
    'navItems',
    'appendItem',
    'removeItem',
    'enableItem',
    'disableItem',
    'showItem',
    'hideItem',
    'resize'
  ].forEach(function(name) {
    assert.match(source, new RegExp('FabMenu\\.prototype\\.' + name + '\\s*='));
  });
  assert.match(source, /FabMenu\.prototype\._bindOpenEvents\s*=/);
  assert.match(source, /FabMenu\.prototype\._unbindOpenEvents\s*=/);
  assert.match(source, /addEventListener\(document,\s*'pointerdown'/);
  assert.match(source, /removeEventListener\(document,\s*'pointerdown'/);
  assert.match(source, /self\._triggerElement && self\._triggerElement\.contains\(event\.target\)/);
});

test('Menu applies explicit width and outer minimum independently of the original inline width', function() {
  const menu = Object.create(fabui.Menu.prototype);
  const style = { width: '120px', minWidth: '' };
  menu.hostElement = {
    style, classList: { toggle() {} }, parentElement: {},
    getAttribute() { return null; }
  };
  menu._options = { ...fabui.Menu.defaults, ...menu._readElementOptions(), minWidth: 150 };
  menu.resize();
  assert.deepEqual(style, { width: '120px', minWidth: '150px' });
  for (const [width, expected] of [[180, '180px'], ['60%', '60%'], ['auto', 'max-content']]) {
    menu._options.width = width;
    menu.resize();
    assert.equal(style.width, expected);
  }
  Object.assign(menu._options, { inline: true, fit: true, width: 220 });
  menu.resize();
  assert.equal(style.width, '100%');
  style.minWidth = '110px';
  assert.equal(menu._readElementOptions().minWidth, 110);
  menu.hostElement.getAttribute = key => key === 'data-options' ? 'width:180,minWidth:135' : null;
  assert.deepEqual(menu._readElementOptions(), { width: 180, minWidth: 135 });
});
