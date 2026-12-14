//2026.12.14 by codex, Load optional language packs after the build demo has registered its components.
(function(global) {
  'use strict';

  var selected;

  async function selectLocale(locale, baseUrl) {
    if (locale !== 'en' && locale !== 'zh-TW' && locale !== 'zh-CN') return;
    selected = locale;
    var fabui = global.fabui;
    var registered = fabui.getLocales();
    var url = (baseUrl || '../../dist/locales/') + 'fabui-locale.' + locale + '.min.js';
    if (locale === 'en') {
      //2026.12.14 by codex, A new pack also updates the English fallback. Reapply English once per set of loaded packs.
      await import(url + '?packs=' + registered.length);
    } else if (registered.indexOf(locale) < 0) {
      await import(url);
    }
    if (fabui.getLocale() !== selected) fabui.setLocale(selected);
  }

  global.fabuiDemoSelectLocale = selectLocale;
  document.addEventListener('change', function(event) {
    if (event.target.matches && event.target.matches('select[id$="-locale"], select#localeSelect')) {
      selectLocale(event.target.value);
    }
  });
}(window));
