//2026.12.16 by codex, Extend DateBox with a local wall-clock value and a single pending calendar and spinner selection.
export function createDateTimeBoxFactory(DateBox, TimeBox, definitions) {
  'use strict';

  function parse(value, options) {
    var text = String(value == null ? '' : value).trim();
    var match;
    var date;
    var time;
    if (value instanceof Date && isFinite(value.getTime())) {
      date = new Date(value.getTime());
      date.setMilliseconds(0);
      if (options && options.showSeconds === false) date.setSeconds(0);
      return date;
    }
    match = text.match(/^(\d{4}\/\d{2}\/\d{2}|\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(:\d{2})?$/) ||
      text.match(/^(\d{8})(\d{4})(\d{2})?$/);
    if (!match || (!match[3] && (!options || options.showSeconds !== false))) return null;
    date = definitions.date.parse(match[1]);
    time = definitions.time.parse(match[2] + (match[3] || ''), { mask: match[3] ? '99:99:99' : '99:99' });
    if (!date || !time || time.hour >= 24) return null;
    date.setHours(time.hour, time.minute, options && options.showSeconds === false ? 0 : time.second, 0);
    return date.getHours() === time.hour && date.getMinutes() === time.minute ? date : null;
  }

  function format(value, options) {
    var date = parse(value, options);
    var separator = options && /^yyyy-MM-dd/.test(options.format) ? '-' : '/';
    var dateMask = ['9999', '99', '99'].join(separator);
    if (!date) return '';
    return definitions.date.format(date, { mask: dateMask }) + ' ' +
      [date.getHours(), date.getMinutes(), date.getSeconds()]
        .slice(0, options && options.showSeconds === false ? 2 : 3)
        .map(function(part) { return ('0' + part).slice(-2); }).join(':');
  }

  function copyText(text, options) {
    return options && options.autoUnmask ? text.replace(/\D/g, '') : text;
  }

  definitions.datetime = {
    type: 'datetime',
    className: 'textbox-f fui-datetimebox-input',
    inputMode: 'text',
    autoUnmask: false,
    parse: parse,
    format: format,
    isValid: function(value, options) { return value == null || value === '' || Boolean(parse(value, options)); },
    getDataValue: function(value, options) { return copyText(format(value, options), options); },
    getCopyText: copyText
  };

  function DateTimeBox(element, options) {
    var seconds = options.showSeconds !== false;
    var pattern = /^yyyy-MM-dd/.test(options.format) ? 'yyyy-MM-dd' : 'yyyy/MM/dd';
    DateBox.call(this, element, Object.assign({}, options, {
      editorType: 'datetime',
      showSeconds: seconds,
      format: pattern + (seconds ? ' HH:mm:ss' : ' HH:mm'),
      mask: null,
      type: 'text',
      multiline: false,
      cls: ((options.cls || '') + ' fui-datetimebox').trim()
    }));
  }

  DateTimeBox.prototype = Object.create(DateBox.prototype);
  DateTimeBox.prototype.constructor = DateTimeBox;

  DateTimeBox.prototype._buildPanel = function() {
    var self = this;
    var row = document.createElement('div');
    var input = document.createElement('input');
    if (!this._options.buttons) {
      this._options.buttons = [
        {
          text: function() { return self._options.currentText; },
          handler: function() { self._accept(new Date()); }
        },
        {
          text: function() { return self._options.okText; },
          handler: function() { self._confirm(); }
        },
        { text: function() { return self._options.closeText; }, action: 'close' }
      ];
    }
    DateBox.prototype._buildPanel.call(this);
    this._datePopup.options.closeOnSelect = false;
    row.className = 'fui-datetimebox-time';
    input.className = 'fui-datetimebox-time-source';
    input.setAttribute('aria-label', DateBox.locales[this._options.locale].timeLabel);
    row.appendChild(input);
    this._panel.insertBefore(row, this._datePopup.buttonBar);
    this._timeBox = new TimeBox(input, {
      focusable: this._options.focusable,
      mask: this._options.showSeconds ? '99:99:99' : '99:99',
      spinner: true,
      width: '100%',
      locale: this._options.locale
    });
    this._onTimeKey = function(event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        self._confirm();
      } else if (event.key === 'Escape' || (event.key === 'Tab' && event.shiftKey)) {
        event.preventDefault();
        if (event.key === 'Escape') self.hidePanel();
        self.focus();
      }
    };
    this._timeBox.textbox().addEventListener('keydown', this._onTimeKey);
    this._onPanelFocusOut = function(event) {
      if (event.relatedTarget && !self._panel.contains(event.relatedTarget) &&
        !self._field.contains(event.relatedTarget)) self.hidePanel();
    };
    this._panel.addEventListener('focusout', this._onPanelFocusOut);
  };

  DateTimeBox.prototype._selectDate = function(date) {
    //2026.12.16 by codex, A calendar click only previews a day until the full value is confirmed.
    this._notifySelect(date);
  };

  DateTimeBox.prototype._confirm = function() {
    var day = this._datePopup.viewDate;
    var time = this._timeBox.getText();
    var date = parse(definitions.date.format(day) + ' ' + time, this._options);
    if (!date) {
      this._timeBox.textbox().setCustomValidity(DateBox.locales[this._options.locale].invalidTimeText || TimeBox.locales.en.invalidTimeText);
      if (this._options.focusable !== false) {
        this._timeBox.focus();
        this._timeBox.textbox().reportValidity();
      }
      return;
    }
    this._accept(date);
  };

  DateTimeBox.prototype._accept = function(date) {
    if (!this._panelVisible || this._options.disabled || this._options.readonly ||
      !this._options.validator.call(this._source, date)) return;
    this.setValue(date);
    if (this._destroyed) return;
    this.hidePanel();
    if (!this._destroyed) this.focus();
  };

  DateTimeBox.prototype._handleKeyDown = function(event) {
    if (this._panelVisible && event.key === 'Enter') {
      event.preventDefault();
      this._confirm();
    } else if (this._panelVisible && event.key === 'Tab' && !event.shiftKey) {
      event.preventDefault();
      this._timeBox.focus();
      this._timeBox.textbox().select();
    } else {
      if (event.key === 'Tab' && event.shiftKey) this.hidePanel();
      DateBox.prototype._handleKeyDown.call(this, event);
    }
  };

  DateTimeBox.prototype._readDate = function(text) {
    var value = text && this._options.parser.call(this._source, text);
    if (!(value instanceof Date) || !isFinite(value.getTime()) ||
      !this._options.validator.call(this._source, value)) return null;
    return new Date(value.getTime());
  };

  DateTimeBox.prototype._validate = function(text, date) {
    var message = text && !date ? DateBox.locales[this._options.locale].invalidDateTimeText : '';
    this._editor.setCustomValidity(message);
    this._source.setCustomValidity(message);
    if (message) this._editor.setAttribute('aria-invalid', 'true');
    else this._editor.removeAttribute('aria-invalid');
  };

  DateTimeBox.prototype._handleInput = function() {
    var text = this._editor.value.trim();
    var date = this._readDate(text);
    this._validate(text, date);
    this._source.value = date ? copyText(this._options.formatter.call(this._source, date), this._options) : text;
    this._options.value = this._source.value;
    if (this._panelVisible) this._preview(date);
  };

  DateTimeBox.prototype.setText = function(value) {
    DateBox.prototype.setText.call(this, value);
    this._handleInput();
    return this;
  };

  DateTimeBox.prototype.initValue = function(value) {
    this._initialValue = value instanceof Date ? new Date(value.getTime()) : value;
    return this.setValue(this._initialValue, true);
  };

  DateTimeBox.prototype.setValue = function(value, silent) {
    var text = value instanceof Date ? this._options.formatter.call(this._source, value) :
      String(value == null ? '' : value).trim();
    var date = this._readDate(text);
    this._validate(text, date);
    if (text && !date) {
      this._textbox.setValue(text, true);
      this._selectedDate = null;
      return this;
    }
    if (date) text = this._options.formatter.call(this._source, date);
    this._commitValue(date, text, copyText(text, this._options), silent);
    if (!this._destroyed && this._panelVisible) this._preview(date);
    return this;
  };

  DateTimeBox.prototype._preview = function(date) {
    var current = date || new Date();
    this._datePopup.setValue(date, current);
    this._timeBox.setValue(format(current, this._options).split(' ')[1], true);
  };

  DateTimeBox.prototype.showPanel = function() {
    if (this._options.disabled || this._options.readonly || this._panelVisible) return this;
    this._preview(this._readDate(this._editor.value));
    this._datePopup.show();
    return this;
  };

  DateTimeBox.prototype.setLocale = function(locale, messages) {
    DateBox.prototype.setLocale.call(this, locale, messages);
    this._timeBox.setLocale(locale, messages);
    this._timeBox.textbox().setAttribute('aria-label', DateBox.locales[this._options.locale].timeLabel);
    this._validate(this._editor.value, this._readDate(this._editor.value));
    return this;
  };

  DateTimeBox.prototype.destroy = function() {
    if (this._destroyed) return;
    this._timeBox.textbox().removeEventListener('keydown', this._onTimeKey);
    this._panel.removeEventListener('focusout', this._onPanelFocusOut);
    this._timeBox.destroy();
    this._source.setCustomValidity('');
    DateBox.prototype.destroy.call(this);
  };

  return DateTimeBox;
}
