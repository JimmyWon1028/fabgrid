import { DatePopup, normalizeDatePopupTheme } from './date-popup.js?v=20261218-lunar-v1';
import { normalizeEditorIconDescriptors } from './editor-icons.js?v=20260718-editor-icons-v1';

export function createDateBoxFactory(TextBox, editorDefinitions) {
  'use strict';

  if (typeof TextBox !== 'function') {
    throw new Error('fabui.DateBox requires fabui.TextBox.');
  }

  editorDefinitions = editorDefinitions || {};
  var editorDefinition = editorDefinitions.date || editorDefinitions.datebox || null;

  var localePacks = {
    en: {
      openCalendarText: 'Open calendar',
      increaseValueText: 'Increase value',
      decreaseValueText: 'Decrease value',
      invalidDateTimeText: 'Please enter a valid date and time.',
      timeLabel: 'Time',
      currentText: 'Today',
      currentMonthText: 'Current month',
      closeText: 'Close',
      okText: 'Ok',
      yearText: 'Year',
      previousYearText: 'Previous year',
      nextYearText: 'Next year',
      weeks: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
      months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    }
  };

  var dateDefaults = {
    iconWidth: 26,
    spinner: false,
    selectOnEnter: true,
    panelWidth: 250,
    panelHeight: 'auto',
    theme: 'inherit',
    locale: 'en',
    openCalendarText: null,
    firstDay: 0,
    showWeek: false,
    showLunar: false,
    weekNumberHeader: '',
    currentText: null,
    currentMonthText: null,
    closeText: null,
    okText: null,
    yearText: null,
    previousYearText: null,
    nextYearText: null,
    weeks: null,
    months: null,
    buttons: null,
    sharedCalendar: null,
    validator: null,
    formatter: null,
    parser: null,
    mask: '9999/99/99',
    autoUnmask: false,
    maskValueIncludesLiterals: null,
    onSelect: null,
    onChange: null,
    onShowPanel: null,
    onHidePanel: null,
    editorType: 'datebox',
    calendarMode: 'days'
  };

  function assign(target) {
    var index;
    var source;
    var key;
    for (index = 1; index < arguments.length; index += 1) {
      source = arguments[index] || {};
      for (key in source) {
        if (Object.prototype.hasOwnProperty.call(source, key)) {
          target[key] = source[key];
        }
      }
    }
    return target;
  }

  function resolveElement(element) {
    return typeof element === 'string' ? document.querySelector(element) : element;
  }

  function cloneDate(date) {
    return date instanceof Date && isFinite(date.getTime()) ? new Date(date.getTime()) : null;
  }

  function dateOnly(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function pad(value) {
    return value < 10 ? '0' + value : String(value);
  }

  function defaultFormatter(date) {
    return pad(date.getMonth() + 1) + '/' + pad(date.getDate()) + '/' + date.getFullYear();
  }

  function defaultParser(value) {
    var text = value == null ? '' : String(value).trim();
    var parts;
    var year;
    var month;
    var day;
    var parsed;
    if (!text) return dateOnly(new Date());
    parts = text.split('/');
    month = parseInt(parts[0], 10);
    day = parseInt(parts[1], 10);
    year = parseInt(parts[2], 10);
    if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
      parsed = new Date(year, month - 1, day);
      if (parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day) {
        return parsed;
      }
    }
    return dateOnly(new Date());
  }

  function readElementOptions(element) {
    var options = {};
    var panelWidth = element.getAttribute('panelWidth');
    var panelHeight = element.getAttribute('panelHeight');
    var firstDay = element.getAttribute('firstDay');
    var showLunar = element.getAttribute('showLunar');
    var theme = element.getAttribute('theme');
    var locale = element.getAttribute('locale');
    if (panelWidth != null && panelWidth !== '') options.panelWidth = isFinite(Number(panelWidth)) ? Number(panelWidth) : panelWidth;
    if (panelHeight != null && panelHeight !== '') options.panelHeight = isFinite(Number(panelHeight)) ? Number(panelHeight) : panelHeight;
    if (firstDay != null && firstDay !== '') options.firstDay = Number(firstDay);
    if (showLunar != null) options.showLunar = showLunar !== 'false';
    if (theme) options.theme = theme;
    if (locale) options.locale = locale;
    return options;
  }

  function normalizeLocale(name) {
    name = String(name || 'en').trim().replace(/_/g, '-');
    if (localePacks[name]) return name;
    if (/^zh-(?:tw|hant)(?:-|$)/i.test(name)) {
      return localePacks['zh-TW'] ? 'zh-TW' : 'en';
    }
    if (/^zh-(?:cn|hans)(?:-|$)/i.test(name) || /^zh$/i.test(name)) {
      return localePacks['zh-CN'] ? 'zh-CN' : 'en';
    }
    return 'en';
  }

  function isYearMonthMask(mask) {
    return /^9999[\/-]99$/.test(String(mask || ''));
  }

  //2026.12.17 by codex, Keep the Grid's shared date definition independent of DateBox storage.
  function dateDataValue(box, date, text) {
    var definition = box._editorDefinition;
    if (box._unmaskDateValue && !isYearMonthMask(box._options.mask)) {
      return String(date.getFullYear()).padStart(4, '0') + pad(date.getMonth() + 1) + pad(date.getDate());
    }
    return definition && typeof definition.getDataValue === 'function' ? definition.getDataValue(date, box._options) : text;
  }

  function DateBox(element, options) {
    var source;
    var userOptions = options || {};
    var textOptions;
    var icons;
    var locale;
    var self = this;
    if (!(this instanceof DateBox)) return new DateBox(element, options);
    source = resolveElement(element);
    if (!source || !/^(INPUT|TEXTAREA)$/.test(source.tagName)) {
      throw new Error('fabui.DateBox requires an input or textarea element.');
    }
    if (source.__fabuiDateBox) return source.__fabuiDateBox;

    this._source = source;
    this._listeners = {};
    this._destroyed = false;
    this._panelVisible = false;
    this._hasCustomFormatter = typeof userOptions.formatter === 'function';
    this._hasCustomParser = typeof userOptions.parser === 'function';
    this._explicitMask = Object.prototype.hasOwnProperty.call(userOptions, 'mask');
    this._initialValue = Object.prototype.hasOwnProperty.call(userOptions, 'value') ? userOptions.value : source.value;
    this._options = assign({}, DateBox.defaults, readElementOptions(source), userOptions);
    //2026.12.17 by codex, Legacy literal flags only control copying when autoUnmask was omitted.
    this._unmaskDateValue = userOptions.autoUnmask === true && this._options.editorType === 'datebox';
    if (!Object.prototype.hasOwnProperty.call(userOptions, 'autoUnmask')) {
      this._options.autoUnmask =
        userOptions.maskValueIncludesLiterals === false ||
        userOptions.maskIncludesLiterals === false ||
        userOptions.maskLiteralsInValue === false;
    } else {
      this._options.autoUnmask = userOptions.autoUnmask === true;
    }
    this._editorDefinition = editorDefinitions[this._options.editorType] || editorDefinition;
    locale = localePacks[normalizeLocale(this._options.locale)];
    this._options.locale = normalizeLocale(this._options.locale);
    if (!Object.prototype.hasOwnProperty.call(userOptions, 'openCalendarText')) this._options.openCalendarText = locale.openCalendarText;
    if (!Object.prototype.hasOwnProperty.call(userOptions, 'currentText')) this._options.currentText = locale.currentText;
    if (!Object.prototype.hasOwnProperty.call(userOptions, 'currentMonthText')) this._options.currentMonthText = locale.currentMonthText;
    if (!Object.prototype.hasOwnProperty.call(userOptions, 'closeText')) this._options.closeText = locale.closeText;
    if (!Object.prototype.hasOwnProperty.call(userOptions, 'okText')) this._options.okText = locale.okText;
    if (!Object.prototype.hasOwnProperty.call(userOptions, 'yearText')) this._options.yearText = locale.yearText;
    if (!Object.prototype.hasOwnProperty.call(userOptions, 'previousYearText')) this._options.previousYearText = locale.previousYearText;
    if (!Object.prototype.hasOwnProperty.call(userOptions, 'nextYearText')) this._options.nextYearText = locale.nextYearText;
    if (!Object.prototype.hasOwnProperty.call(userOptions, 'weeks')) this._options.weeks = locale.weeks.slice();
    if (!Object.prototype.hasOwnProperty.call(userOptions, 'months')) this._options.months = locale.months.slice();
    this._options.spinner = this._options.editorType === 'datebox' && this._options.spinner ?
      editorDefinition.normalizeSpinner(this._options.spinner) : false;
    if (this._options.spinner) {
      if (userOptions.iconWidth == null) this._options.iconWidth = 28;
      this._options.increaseValueText = userOptions.increaseValueText || locale.increaseValueText;
      this._options.decreaseValueText = userOptions.decreaseValueText || locale.decreaseValueText;
    }
    this._configuredCalendarMode = this._options.calendarMode;
    this._normalizeCalendarOptions();

    icons = normalizeEditorIconDescriptors(userOptions.icons);
    if (!this._options.spinner) {
      icons.push({
        iconCls: 'icon-datebox fui-datebox-trigger',
        align: 'right',
        width: this._options.iconWidth,
        title: this._options.openCalendarText,
        onClick: function() {
          self.togglePanel();
        }
      });
    }
    textOptions = assign({}, userOptions, {
      cls: ((userOptions.cls || '') + ' fui-datebox').trim(),
      charcase: '',
      icons: icons,
      onChange: null
    });
    this._textbox = new TextBox(source, textOptions);
    if (textOptions.clearButton) this._textbox._onClearButton = this.clear.bind(this);
    this._options.readonly = this._textbox.options().readonly;
    this._options.disabled = this._textbox.options().disabled;
    this._editor = this._textbox.textbox();
    if (this._editorDefinition && this._editorDefinition.className) {
      this._editorDefinition.className.split(/\s+/).forEach(function(className) {
        if (className) this._editor.classList.add(className);
      }, this);
    } else {
      this._editor.classList.add('textbox-f', 'datebox-f', 'fg-editor-datebox');
    }
    this._editor.inputMode = this._editorDefinition && this._editorDefinition.inputMode ? this._editorDefinition.inputMode : 'numeric';
    this._field = this._editor.closest('.fui-textbox-field');
    this._shell = this._editor.closest('.fui-textbox');
    if (this._options.spinner) this._bindSpinner();
    else this._trigger = this._textbox.getIcon(icons.length - 1);
    this._buildPanel();
    this._bind();
    source.__fabuiDateBox = this;
    this.initValue(this._initialValue);
  }

  DateBox.prototype._normalizeCalendarOptions = function() {
    var self = this;
    var definition = this._editorDefinition;
    this._options.calendarMode = isYearMonthMask(this._options.mask) ?
      'months' :
      (this._options.calendarMode === 'months' ? 'months' : 'days');
    this._options.firstDay = Math.max(0, Math.min(6, parseInt(this._options.firstDay, 10) || 0));
    this._options.theme = this._options.theme === 'inherit' ?
      'inherit' :
      normalizeDatePopupTheme(this._options.theme);
    this._options.weeks = Array.isArray(this._options.weeks) && this._options.weeks.length === 7 ? this._options.weeks.slice() : localePacks.en.weeks.slice();
    this._options.months = Array.isArray(this._options.months) && this._options.months.length === 12 ? this._options.months.slice() : localePacks.en.months.slice();
    this._options.formatter = typeof this._options.formatter === 'function' ? this._options.formatter : (definition && typeof definition.format === 'function' ? function(date) {
      return definition.format(date, self._options || {});
    } : defaultFormatter);
    this._options.parser = typeof this._options.parser === 'function' ? this._options.parser : (definition && typeof definition.parse === 'function' ? function(value) {
      return definition.parse(value, self._options || {});
    } : defaultParser);
    this._options.validator = typeof this._options.validator === 'function' ? this._options.validator : function() { return true; };
  };

  DateBox.prototype._buildPanel = function() {
    var self = this;
    this._viewDate = dateOnly(new Date());
    this._selectedDate = null;
    this._datePopup = new DatePopup({
      anchor: this._shell,
      className: 'fui-' + this._options.editorType + '-panel',
      theme: this._options.theme,
      themeSource: this._shell,
      openClassHost: this._shell,
      sharedCalendar: this._options.sharedCalendar,
      owner: this,
      //2026.12.18 by codex, Calendar navigation rebuilds the day, month and footer controls.
      onNavigate: this._options.focusable === false ? function(year, month, popup) {
        popup.panel.querySelectorAll('button, input').forEach(function(element) {
          element.tabIndex = -1;
        });
      } : null,
      containsTarget: function(target) {
        return self._field === target || self._field.contains(target);
      },
      onSelect: function(date) {
        self._selectDate(date);
      },
      onOptionsChange: function(options) {
        if (options.calendarMode != null) self._configuredCalendarMode = options.calendarMode;
        assign(self._options, options);
        self._normalizeCalendarOptions();
        self._syncDatePopup();
        return false;
      },
      onShow: function() {
        self._panelVisible = true;
        if (typeof self._options.onShowPanel === 'function') self._options.onShowPanel.call(self);
        self._emit('showPanel', { panel: self._panel });
      },
      onHide: function(popup) {
        if (popup.sharedCalendarState && self._options.focusable === false) {
          popup.calendar.querySelectorAll('button, input').forEach(function(element) {
            element.removeAttribute('tabindex');
          });
        }
        self._panelVisible = false;
        if (typeof self._options.onHidePanel === 'function') self._options.onHidePanel.call(self);
        self._emit('hidePanel', { panel: self._panel });
      }
    });
    this._panel = this._datePopup.panel;
    this._calendar = this._datePopup.calendar;
    this._calendarController = this._datePopup.controller;
    this._syncDatePopup();
  };

  //2026.12.16 by codex, Date spinner segments exclude separators so replacement leaves adjacent fields intact.
  DateBox.prototype._activeSegment = function() {
    var caret = this._editor.selectionStart || 0;
    if (caret <= 4) return 0;
    return caret <= 7 || isYearMonthMask(this._options.mask) ? 1 : 2;
  };

  DateBox.prototype._selectSegment = function(segment) {
    var start = segment === 0 ? 0 : segment === 1 ? 5 : 8;
    this._spinIndex = segment;
    this._editor.setSelectionRange(start, start + (segment === 0 ? 4 : 2));
  };

  DateBox.prototype._readSpinDate = function(text) {
    if (!text) return null;
    if (!this._hasCustomParser && isYearMonthMask(this._options.mask) &&
        !/^[1-9]\d{3}[/-]?\d{2}$/.test(text)) return null;
    var value = cloneDate(this._options.parser.call(this._source, text));
    return value && this._options.validator.call(this._source, value) ? value : null;
  };

  DateBox.prototype._validateSpinner = function(text, date) {
    var message = text && !date ? localePacks[this._options.locale].invalidDateTimeText : '';
    this._source.setCustomValidity(message);
    this._editor.setCustomValidity(message);
    if (message) this._editor.setAttribute('aria-invalid', 'true');
    else this._editor.removeAttribute('aria-invalid');
  };

  DateBox.prototype._spin = function(direction, segment) {
    if (this._destroyed || this._options.disabled || this._options.readonly) return;
    var text = this.getText();
    var current = this._readSpinDate(text);
    if (text && !current) return;
    var next = editorDefinition.getSpinValue(current, segment, direction, this._options);
    if (!next || !this._options.validator.call(this._source, next)) return;
    this.setDate(next);
    if (this._destroyed || this._options.disabled || this._options.readonly) return;
    if (this._options.focusable !== false) this._editor.focus();
    this._selectSegment(segment);
  };

  DateBox.prototype._updateSpinner = function() {
    var self = this;
    var disabled = this._options.disabled || this._options.readonly;
    if (!this._spinner) return;
    if (disabled && this._hold) {
      this._skipSpinClick = true;
      this._stopSpin();
    }
    [this._spinner.firstChild, this._spinner.lastChild].forEach(function(button, index) {
      button.tabIndex = -1;
      button.disabled = disabled;
      button.title = index ? self._options.decreaseValueText : self._options.increaseValueText;
      button.setAttribute('aria-label', button.title);
    });
  };

  DateBox.prototype._stopSpin = function() {
    if (!this._hold) return;
    window.clearTimeout(this._hold.timer);
    this._hold = null;
    window.removeEventListener('pointerup', this._onSpinEnd, true);
    window.removeEventListener('pointercancel', this._onSpinEnd, true);
    window.removeEventListener('blur', this._onSpinEnd);
  };

  DateBox.prototype._bindSpinner = function() {
    var self = this;
    this._spinner = this._textbox._createSpinner(this._options, 'fui-datebox-spinner');
    this._spinIndex = 0;
    this._onSegmentClick = function() {
      if (self._editor.selectionStart === self._editor.selectionEnd) self._selectSegment(self._activeSegment());
    };
    this._onSpinEnd = function(event) {
      if (!self._hold || (event.pointerId != null && event.pointerId !== self._hold.id)) return;
      if (event.type !== 'pointerup') self._skipSpinClick = true;
      self._stopSpin();
    };
    this._onSpinDown = function(event) {
      var button = event.target.closest('.fui-numberbox-spinner-button');
      if (!button || button.disabled || event.button !== 0 || self._hold) return;
      event.preventDefault();
      if (document.activeElement === self._editor) self._spinIndex = self._activeSegment();
      self._skipSpinClick = false;
      var hold = { id: event.pointerId };
      self._hold = hold;
      function repeat() {
        if (self._hold !== hold) return;
        self._skipSpinClick = true;
        self._spin(button === self._spinner.firstChild ? 1 : -1, self._spinIndex);
        if (self._hold === hold) hold.timer = window.setTimeout(repeat, 100);
      }
      hold.timer = window.setTimeout(repeat, 400);
      window.addEventListener('pointerup', self._onSpinEnd, true);
      window.addEventListener('pointercancel', self._onSpinEnd, true);
      window.addEventListener('blur', self._onSpinEnd);
    };
    this._onSpinClick = function(event) {
      var button = event.target.closest('.fui-numberbox-spinner-button');
      if (!button || button.disabled || (event.detail && self._skipSpinClick)) return;
      var segment = document.activeElement === self._editor ? self._activeSegment() : self._spinIndex;
      self._spin(button === self._spinner.firstChild ? 1 : -1, segment);
    };
    this._editor.addEventListener('click', this._onSegmentClick);
    this._spinner.addEventListener('pointerdown', this._onSpinDown);
    this._spinner.addEventListener('pointerleave', this._onSpinEnd);
    this._spinner.addEventListener('click', this._onSpinClick);
    this._updateSpinner();
  };

  DateBox.prototype._bind = function() {
    var self = this;
    this._onInputKeyDown = function(event) { self._handleKeyDown(event); };
    this._onInput = function() { self._handleInput(); };
    this._onCopy = function(event) { self._handleCopy(event); };
    this._onInputBlur = function() {
      window.setTimeout(function() {
        if (!self._destroyed && !self._panel.contains(document.activeElement)) self.fix();
      }, 0);
    };
    this._onFormReset = function() {
      window.setTimeout(function() { if (!self._destroyed) self.reset(); }, 0);
    };
    this._editor.addEventListener('keydown', this._onInputKeyDown);
    this._editor.addEventListener('input', this._onInput);
    this._editor.addEventListener('copy', this._onCopy);
    this._editor.addEventListener('blur', this._onInputBlur);
    if (this._source.form) this._source.form.addEventListener('reset', this._onFormReset);
  };

  DateBox.prototype._syncDatePopup = function() {
    this._datePopup.setOptions({
      anchor: this._shell,
      className: 'fui-' + this._options.editorType + '-panel',
      theme: this._options.theme,
      themeSource: this._shell,
      panelWidth: this._options.panelWidth,
      panelHeight: this._options.panelHeight,
      firstDay: this._options.firstDay,
      showWeek: this._options.showWeek,
      showLunar: this._options.showLunar,
      weekNumberHeader: this._options.weekNumberHeader,
      locale: this._options.locale,
      currentText: this._options.currentText,
      currentMonthText: this._options.currentMonthText,
      closeText: this._options.closeText,
      yearText: this._options.yearText,
      previousYearText: this._options.previousYearText,
      nextYearText: this._options.nextYearText,
      weeks: this._options.weeks,
      months: this._options.months,
      buttons: this._options.buttons,
      calendarMode: this._options.calendarMode,
      validator: this._options.validator,
      validatorContext: this._source
    });
    this._datePopup.setValue(this._selectedDate, this._viewDate);
    this._calendar = this._datePopup.calendar;
    this._calendarController = this._datePopup.controller;
  };

  DateBox.prototype._renderCalendar = function() {
    this._syncDatePopup();
  };

  DateBox.prototype._renderButtons = function() {
    this._syncDatePopup();
  };

  DateBox.prototype._handleKeyDown = function(event) {
    var key = event.key;
    var definition = this._editorDefinition;
    if (this._options.readonly || this._options.disabled) return;
    if (this._spinner && !this._panelVisible && !event.altKey && !event.metaKey && !event.ctrlKey &&
        !event.isComposing && (key === 'ArrowUp' || key === 'ArrowDown')) {
      event.preventDefault();
      this._spin(key === 'ArrowUp' ? 1 : -1, this._activeSegment());
      return;
    }
    if (!this._editor.readOnly && (key === 'Backspace' || key === 'Delete') && definition && typeof definition.handleDelete === 'function' && !this._hasCustomFormatter && !this._hasCustomParser) {
      event.preventDefault();
      definition.handleDelete(this._editor, key, this._options);
      this._handleInput();
      return;
    }
    if (!event.ctrlKey && !event.metaKey && !event.altKey && !event.isComposing && key.length === 1 && definition && typeof definition.isTextAllowed === 'function') {
      if (!definition.isTextAllowed(this._editor, key, this._options)) event.preventDefault();
      return;
    }
    if ((key === 'ArrowDown' && (event.altKey || event.metaKey)) || key === 'F4') {
      event.preventDefault();
      this.showPanel();
      return;
    }
    //2026.12.18 by codex, Close without selecting the calendar cursor and keep Enter available to form navigation.
    if (key === 'Enter' && this._panelVisible && this._options.selectOnEnter === false) {
      event.preventDefault();
      this.hidePanel();
      return;
    }
    if (this._datePopup.handleKeyDown(event)) return;
    if (key === 'Enter') {
      event.preventDefault();
      this.fix();
      return;
    }
  };

  //2026.12.17 by codex, Synchronize a typed value without advancing the change event baseline.
  DateBox.prototype._syncDateInput = function(date, text) {
    this._source.value = date ? dateDataValue(this, date, text) : text;
    if (!text || this._unmaskDateValue || isYearMonthMask(this._options.mask)) this._options.value = this._source.value;
  };

  DateBox.prototype._handleInput = function() {
    var text;
    var date;
    var definition = this._editorDefinition;
    if (!definition || typeof definition.sanitize !== 'function') return;
    if (this._hasCustomFormatter || this._hasCustomParser) {
      text = this._editor.value;
      if (!text || (this._unmaskDateValue && !isYearMonthMask(this._options.mask))) {
        date = text ? cloneDate(this._options.parser.call(this._source, text)) : null;
        this._syncDateInput(date, text);
      }
      return;
    }
    if (this._spinner) {
      var input = this._editor.value;
      var caret = this._editor.selectionStart;
      var digits = input.replace(/\D/g, '');
      var rawIndex = input.slice(0, caret).replace(/\D/g, '').length;
      text = definition.sanitize(digits, this._options);
      if (text !== input) {
        this._editor.value = text;
        var position = caret === input.length ? text.length : definition.getCaretPosition(text, rawIndex);
        this._editor.setSelectionRange(position, position);
      }
      date = this._readSpinDate(text);
      this._validateSpinner(text, date);
    } else {
      text = definition.sanitize(this._editor.value, this._options);
      if (text !== this._editor.value) {
        this._editor.value = text;
        if (this._editor.setSelectionRange) this._editor.setSelectionRange(text.length, text.length);
      }
      date = definition.parse(text, this._options);
    }
    this._syncDateInput(date, text);
    this._textbox._updateClearButton();
  };

  DateBox.prototype._handleCopy = function(event) {
    var start = this._editor.selectionStart;
    var end = this._editor.selectionEnd;
    var clipboardData;
    var text;
    var definition = this._editorDefinition;
    if (!definition || typeof definition.getCopyText !== 'function' || start == null || end == null || start === end) return;
    text = this._editor.value.slice(Math.min(start, end), Math.max(start, end));
    if (this._spinner) {
      if (!this._options.autoUnmask) return;
      text = text.replace(/\D/g, '');
    } else {
      text = definition.getCopyText(text, this._options);
    }
    clipboardData = event.clipboardData || window.clipboardData;
    if (!clipboardData || !clipboardData.setData) return;
    clipboardData.setData('text/plain', text);
    event.preventDefault();
    event.stopPropagation();
  };

  DateBox.prototype._selectDate = function(date) {
    var value = cloneDate(date);
    if (!value || !this._options.validator.call(this._source, value)) return this;
    this.setDate(value);
    this._notifySelect(value);
    this.hidePanel();
    return this;
  };

  DateBox.prototype._notifySelect = function(value) {
    if (typeof this._options.onSelect === 'function') this._options.onSelect.call(this._source, cloneDate(value));
    this._emit('select', { date: cloneDate(value) });
  };

  DateBox.prototype._positionPanel = function() {
    this._datePopup.position();
  };

  DateBox.prototype._emit = function(name, detail) {
    var listeners = (this._listeners[name] || []).slice();
    listeners.forEach(function(listener) { listener(detail); });
  };

  DateBox.prototype.options = function() { return this._options; };
  DateBox.prototype.calendar = function() { return this._calendarController; };
  DateBox.prototype.panel = function() { return this._panel; };
  DateBox.prototype.textbox = function() { return this._editor; };
  DateBox.prototype.getIcon = function(index) { return this._textbox.getIcon(index); };
  DateBox.prototype.getText = function() { return this._editor.value; };
  DateBox.prototype.getValue = function() { return this._source.value; };
  DateBox.prototype.getDate = function() { return cloneDate(this._selectedDate); };

  DateBox.prototype.setMask = function(mask, autoUnmask) {
    var self = this;
    var next = mask == null ? DateBox.defaults.mask : String(mask);
    var previous = this._options.mask;
    var text = this.getText();
    var unmask = autoUnmask === undefined ? this._unmaskDateValue : autoUnmask === true;
    var formatChanged = unmask !== this._unmaskDateValue && !isYearMonthMask(next);
    if (!/^9999[/-]99([/-]99)?$/.test(next)) throw new RangeError('Unsupported date mask.');
    if (text && next !== previous && (isYearMonthMask(next) !== isYearMonthMask(previous) ||
        !(this._spinner ? this._readSpinDate(text) : this._options.parser.call(this._source, text)))) {
      throw new RangeError('The mask cannot represent the current date.');
    }
    this._textbox._preserveSelection(function() {
      if (self._spinner && previous !== next) {
        self._stopSpin();
        self._spinIndex = 0;
      }
      self._options.mask = next;
      if (autoUnmask !== undefined) self._options.autoUnmask = autoUnmask === true;
      self._unmaskDateValue = unmask;
      self._options.calendarMode = isYearMonthMask(next) ? 'months' : self._configuredCalendarMode;
      if (next !== previous) self.setValue(text, true);
      else if (formatChanged) {
        //2026.12.17 by codex, Reformat the stored values without committing or erasing a draft.
        var committed = editorDefinition.parse(self._lastCommittedValue, self._options);
        var current = editorDefinition.parse(self._source.value, self._options);
        if (committed) self._lastCommittedValue = dateDataValue(self, committed, self._lastCommittedValue);
        if (current) self._source.value = dateDataValue(self, current, self._source.value);
        self._options.value = self._source.value;
      }
    }, previous, next);
    return this;
  };

  DateBox.prototype.setText = function(value) {
    var text = value == null ? '' : String(value);
    this._textbox.setValue(text, true);
    this._source.value = text;
    if (this._spinner) this._handleInput();
    else if (!text || (this._unmaskDateValue && !isYearMonthMask(this._options.mask))) {
      this._syncDateInput(text ? cloneDate(this._options.parser.call(this._source, text)) : null, text);
    }
    return this;
  };

  DateBox.prototype.setValue = function(value, silent) {
    var text = value == null ? '' : String(value).trim();
    var date = null;
    var dataValue = '';
    if (this._spinner) {
      if (value instanceof Date && isFinite(value.getTime())) text = this._options.formatter.call(this._source, value);
      date = this._readSpinDate(text);
      this._validateSpinner(text, date);
      if (text && !date) {
        this._textbox.setValue(text, true);
        this._selectedDate = null;
        return this;
      }
    } else if (value instanceof Date) date = cloneDate(value);
    else if (text) date = cloneDate(this._options.parser.call(this._source, text));
    if (date) {
      date = dateOnly(date);
      text = String(this._options.formatter.call(this._source, date));
      dataValue = dateDataValue(this, date, text);
    } else {
      text = '';
    }
    return this._commitValue(date, text, dataValue, silent);
  };

  DateBox.prototype._commitValue = function(date, text, dataValue, silent) {
    var oldValue = this._lastCommittedValue || '';
    this._selectedDate = date;
    if (date) this._viewDate = cloneDate(date);
    this._textbox.setValue(text, true);
    this._source.value = dataValue;
    this._options.value = dataValue;
    this._lastCommittedValue = dataValue;
    this._renderCalendar();
    if (!silent && dataValue !== oldValue) {
      if (typeof this._options.onChange === 'function') this._options.onChange.call(this, dataValue, oldValue);
      this._emit('change', { value: dataValue, oldValue: oldValue });
    }
    return this;
  };

  DateBox.prototype.setDate = function(date, silent) {
    var value = cloneDate(date);
    return this.setValue(value ? this._options.formatter.call(this._source, value) : '', silent);
  };

  DateBox.prototype.fix = function() { return this.setValue(this._editor.value); };

  DateBox.prototype.initValue = function(value) {
    this._initialValue = value instanceof Date ? cloneDate(value) : value == null ? '' : String(value);
    return this.setValue(this._initialValue, true);
  };

  DateBox.prototype.clear = function() { return this.setValue(''); };
  DateBox.prototype.reset = function() { return this.setValue(this._initialValue); };
  DateBox.prototype.focus = function() { this._textbox.focus(); return this; };

  DateBox.prototype.setTheme = function(theme) {
    this._options.theme = theme === 'inherit' ? 'inherit' : normalizeDatePopupTheme(theme);
    this._syncDatePopup();
    return this;
  };

  DateBox.prototype.setLocale = function(locale, messages) {
    var name = String(locale || 'en').trim().replace(/_/g, '-');
    var pack;
    if (messages) localePacks[name] = assign({}, localePacks.en, messages);
    this._options.locale = normalizeLocale(name);
    pack = localePacks[this._options.locale] || localePacks.en;
    this._options.openCalendarText = pack.openCalendarText;
    this._options.currentText = pack.currentText;
    this._options.currentMonthText = pack.currentMonthText;
    this._options.closeText = pack.closeText;
    this._options.okText = pack.okText;
    this._options.yearText = pack.yearText;
    this._options.previousYearText = pack.previousYearText;
    this._options.nextYearText = pack.nextYearText;
    this._options.weeks = pack.weeks.slice();
    this._options.months = pack.months.slice();
    if (this._spinner) {
      this._options.increaseValueText = pack.increaseValueText;
      this._options.decreaseValueText = pack.decreaseValueText;
      this._updateSpinner();
      this._validateSpinner(this.getText(), this._readSpinDate(this.getText()));
    }
    if (this._trigger) {
      this._trigger.title = this._options.openCalendarText;
      this._trigger.setAttribute('aria-label', this._options.openCalendarText);
    }
    this._syncDatePopup();
    return this;
  };

  DateBox.prototype.showPanel = function() {
    if (this._options.disabled || this._options.readonly || this._panelVisible) return this;
    if (this._editor.value) this.setValue(this._editor.value, true);
    this._renderCalendar();
    this._datePopup.show();
    return this;
  };

  DateBox.prototype.hidePanel = function() {
    this._datePopup.hide();
    return this;
  };

  DateBox.prototype.togglePanel = function() {
    return this._panelVisible ? this.hidePanel() : this.showPanel();
  };

  DateBox.prototype.resize = function(width, height) {
    this._textbox.resize(width, height);
    this._options.width = this._textbox.options().width;
    this._options.height = this._textbox.options().height;
    this._positionPanel();
    return this;
  };

  DateBox.prototype.disable = function() {
    this.hidePanel();
    this._textbox.disable();
    this._options.disabled = true;
    this._updateSpinner();
    return this;
  };

  DateBox.prototype.enable = function() {
    this._textbox.enable();
    this._options.disabled = false;
    this._updateSpinner();
    return this;
  };

  DateBox.prototype.readonly = function(mode) {
    this._textbox.readonly(mode);
    this._options.readonly = mode !== false;
    if (this._options.readonly) this.hidePanel();
    this._updateSpinner();
    return this;
  };
  DateBox.prototype.setEditable = function(mode) { this._textbox.setEditable(mode); this._options.editable = mode !== false; return this; };

  DateBox.prototype.cloneFrom = function(from) {
    var source = from instanceof DateBox ? from : resolveElement(from);
    var instance = source instanceof DateBox ? source : source && source.__fabuiDateBox;
    if (!instance) throw new Error('fabui.DateBox cloneFrom requires another DateBox.');
    assign(this._options, instance.options(), { focusable: this._options.focusable });
    this._unmaskDateValue = instance._unmaskDateValue;
    this._configuredCalendarMode = instance._configuredCalendarMode;
    this._normalizeCalendarOptions();
    this._renderButtons();
    this.resize(this._options.width, this._options.height);
    return this.setValue(instance.getValue(), true);
  };

  DateBox.prototype.on = function(name, listener) {
    if (typeof listener !== 'function') return this;
    if (!this._listeners[name]) this._listeners[name] = [];
    this._listeners[name].push(listener);
    return this;
  };

  DateBox.prototype.off = function(name, listener) {
    var listeners = this._listeners[name];
    if (!listeners) return this;
    this._listeners[name] = listener ? listeners.filter(function(item) { return item !== listener; }) : [];
    return this;
  };

  DateBox.prototype.destroy = function() {
    if (this._destroyed) return;
    this._destroyed = true;
    if (this._spinner) {
      this._stopSpin();
      this._editor.removeEventListener('click', this._onSegmentClick);
      this._spinner.removeEventListener('pointerdown', this._onSpinDown);
      this._spinner.removeEventListener('pointerleave', this._onSpinEnd);
      this._spinner.removeEventListener('click', this._onSpinClick);
      this._source.setCustomValidity('');
    }
    this._editor.removeEventListener('keydown', this._onInputKeyDown);
    this._editor.removeEventListener('input', this._onInput);
    this._editor.removeEventListener('copy', this._onCopy);
    this._editor.removeEventListener('blur', this._onInputBlur);
    if (this._source.form) this._source.form.removeEventListener('reset', this._onFormReset);
    this._datePopup.destroy();
    delete this._source.__fabuiDateBox;
    this._textbox.destroy();
    this._listeners = {};
  };

  DateBox.defaults = assign({}, TextBox.defaults || {}, dateDefaults, localePacks.en, {
    formatter: editorDefinition ? null : defaultFormatter,
    parser: editorDefinition ? null : defaultParser
  });
  DateBox.editorDefinition = editorDefinition;
  DateBox.locales = localePacks;
  DateBox.addLocale = function(name, pack) {
    if (name && pack) localePacks[name] = assign({}, localePacks.en, pack);
    return DateBox;
  };
  return DateBox;
}
