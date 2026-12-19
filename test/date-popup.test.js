import test from 'node:test';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import {
  DatePopup,
  createDatePopupDay,
  findDatePopupTheme,
  formatDatePopupLunarText,
  normalizeDatePopupTheme
} from '../src/editbox/date-popup.js';

test('DatePopup keeps lunar calendar display disabled by default', function() {
  assert.equal(DatePopup.defaults.showLunar, false);
  assert.equal(DatePopup.defaults.theme, 'default');
  assert.equal(DatePopup.defaults.currentText, 'Today');
  assert.equal(DatePopup.defaults.currentMonthText, 'Current month');
});

test('moveTo closes only an embedded day menu after validation and before rendering', function() {
  var events = [];
  var popup = Object.create(DatePopup.prototype);
  popup.options = {
    embedded: true,
    calendarMode: 'days',
    validator: function(date) { return date.getDate() !== 18; },
    onChange: function() { events.push('change'); }
  };
  popup.menuVisible = true;
  popup.selectedDate = new Date(2026, 11, 17);
  popup.render = function() { events.push(this.menuVisible ? 'menu' : 'days'); };

  popup.moveTo(new Date(2026, 11, 18));
  assert.equal(popup.menuVisible, true);
  assert.deepEqual(events, []);
  popup.moveTo(new Date(2026, 11, 17));
  assert.deepEqual(events, ['days']);
  popup.menuVisible = true;
  popup.moveTo(new Date(2027, 0, 1));
  assert.deepEqual(events, ['days', 'days', 'change']);

  popup.menuVisible = true;
  popup.options.calendarMode = 'months';
  popup.moveTo(new Date(2027, 1, 1));
  assert.equal(popup.menuVisible, true);
  popup.options.calendarMode = 'days';
  popup.options.embedded = false;
  popup.moveTo(new Date(2027, 2, 1));
  assert.equal(popup.menuVisible, true);
});

test('DatePopup normalizes supported calendar themes', function() {
  assert.equal(normalizeDatePopupTheme('material-teal'), 'material-teal');
  assert.equal(normalizeDatePopupTheme('pepper'), 'pepper-grinder');
  assert.equal(normalizeDatePopupTheme(' BLACK '), 'black');
  assert.equal(normalizeDatePopupTheme('unknown-theme'), 'default');
});

test('DatePopup resolves an inherited theme from the closest FabUI theme host', function() {
  var root = {
    classList: {
      contains: function(name) {
        return name === 'fg-theme-metro-orange';
      }
    },
    parentElement: null
  };
  var child = {
    classList: {
      contains: function() {
        return false;
      }
    },
    parentElement: root
  };
  assert.equal(findDatePopupTheme(child), 'metro-orange');
});

test('DatePopup formats traditional lunar day labels', function() {
  assert.equal(
    formatDatePopupLunarText(new Date(2026, 6, 1), 'zh-TW'),
    '十七'
  );
  assert.equal(
    formatDatePopupLunarText(new Date(2026, 6, 14), 'zh-TW'),
    '六月 初一'
  );
  assert.equal(
    formatDatePopupLunarText(new Date(2026, 6, 18), 'zh-TW'),
    '初五'
  );
});

test('Lunar months follow the new moon, including New Year and leap months', function() {
  const cases = [
    ['2027-02-05', '廿九'], ['2027-02-06', '正月 初一'], ['2027-02-07', '初二'],
    ['2027-02-20', '十五'], ['2027-03-07', '三十'], ['2027-03-08', '二月 初一'],
    ['2028-06-23', '閏五月 初一'], ['2033-12-22', '閏冬月 初一']
  ];
  for (const [iso, expected] of cases) {
    for (const time of ['00:00:00', '12:00:00', '23:59:59']) {
      assert.equal(formatDatePopupLunarText(new Date(iso + 'T' + time), 'zh-TW'), expected, iso);
    }
  }
  assert.equal(formatDatePopupLunarText(new Date(2025, 6, 25), 'zh-CN'), '闰六月 初一');
  assert.equal(formatDatePopupLunarText(new Date(2026, 11, 9), 'zh-CN'), '十一月 初一');
  assert.equal(formatDatePopupLunarText(new Date(2027, 0, 8), 'zh-CN'), '腊月 初一');
  assert.equal(formatDatePopupLunarText(new Date(NaN), 'zh-CN'), '');
});

test('Lunar day labels match the HKO daily data for 1901-2100', function() {
  //2026.12.18 by codex, Hash HKO text rows as "YYYY-MM-DD label" plus LF, normalizing month starts to FabUI labels.
  const digest = createHash('sha256');
  let count = 0;
  //2026.12.18 by codex, Visit every civil day even where a historical time zone change skipped a local date.
  class CivilDate extends Date {
    getFullYear() { return this.getUTCFullYear(); }
    getMonth() { return this.getUTCMonth(); }
    getDate() { return this.getUTCDate(); }
  }
  for (const date = new CivilDate(Date.UTC(1901, 0, 1)); date.getFullYear() <= 2100; date.setUTCDate(date.getUTCDate() + 1)) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    digest.update(date.getFullYear() + '-' + month + '-' + day + ' ' + formatDatePopupLunarText(date, 'zh-TW') + '\n');
    count += 1;
  }
  assert.equal(count, 73049);
  assert.equal(digest.digest('hex'), 'f6063c89317d151a49b3b5dc8d07b8890ae206ada49e71f624c15c3a7861b506');
});

test('Only embedded Calendar bypasses the 1900 offset for years below 100', function() {
  const leapDay = createDatePopupDay(true, 4, 1, 29);
  assert.equal(leapDay.getFullYear(), 4);
  assert.equal(leapDay.getMonth(), 1);
  assert.equal(leapDay.getDate(), 29);
  assert.equal(createDatePopupDay(true, 99, 12, 1).getFullYear(), 100);
  assert.equal(createDatePopupDay(false, 4, 1, 29).getFullYear(), 1904);
  for (const year of [1, 4, 99, 100, 1900, 2101, 9999]) {
    assert.ok(formatDatePopupLunarText(createDatePopupDay(true, year, 0, 1), 'zh-TW'));
    assert.ok(formatDatePopupLunarText(createDatePopupDay(true, year, 11, 31), 'zh-TW'));
  }
});
