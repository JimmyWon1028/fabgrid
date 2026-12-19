import {
  applyMask,
  countMaskCharactersBeforeCaret,
  extractMaskCharacters,
  getMaskCaretPosition,
  getMaskTokens
} from '../grid/fabgrid-editor.js';
import {
  normalizeEditorIconDescriptor,
  normalizeEditorIconDescriptors
} from './editor-icons.js?v=20260718-editor-icons-v1';

export function createTextBoxFactory(editorDefinitions) {
  'use strict';

  editorDefinitions = editorDefinitions || {};
  var editorDefinition = editorDefinitions.text || editorDefinitions.textbox || null;

  var defaults = {
    width: 200,
    height: 30,
    cls: '',
    prompt: '',
    value: '',
    autoUnmask: false,
    charcase: '',
    type: 'text',
    label: '',
    labelWidth: 80,
    labelPosition: 'before',
    labelAlign: 'left',
    multiline: false,
    editable: true,
    disabled: false,
    readonly: false,
    required: false,
    icons: [],
    iconWidth: 26,
    buttonText: '',
    buttonIcon: '',
    buttonAlign: 'right',
    clearButton: false,
    clearButtonVisible: true,
    onChange: null,
    onResize: null,
    onClickButton: null,
    onClickIcon: null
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
    if (typeof element === 'string') {
      return document.querySelector(element);
    }
    return element;
  }

  function cssSize(value, fallback) {
    if (value == null || value === '') {
      return fallback + 'px';
    }
    return typeof value === 'number' ? value + 'px' : String(value);
  }

  function normalizePosition(value, allowed, fallback) {
    return allowed.indexOf(value) >= 0 ? value : fallback;
  }

  //2026.12.18 by codex, Keep the named input and its native validation without losing textarea line breaks.
  function bindMultilineInput(source) {
    var form = source.form;
    var original = Object.getOwnPropertyDescriptor(source, 'value');
    var native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    var value = source.value;
    Object.defineProperty(source, 'value', {
      configurable: true,
      enumerable: native.enumerable,
      get: function() { return value; },
      set: function(next) {
        native.set.call(source, next);
        value = next == null ? '' : String(next);
      }
    });

    //2026.12.18 by codex, FormData reads native values directly. Preserve repeated names and their submission order.
    function serialize(event) {
      var name = source.name;
      var data = event.formData;
      if (!name || source.form !== form || source.matches(':disabled') || !/[\r\n]/.test(value)) return;
      var values = data.getAll(name);
      if (!values.length) return;
      if (values.length === 1) {
        data.set(name, value);
        return;
      }
      var index = 0;
      for (var field of form.elements) {
        if (field === source) break;
        if (field.name !== name || field.matches(':disabled, button, fieldset, output, input[type=submit], input[type=button], input[type=reset]')) continue;
        if ((field.type === 'checkbox' || field.type === 'radio') && !field.checked) continue;
        if (field.tagName === 'SELECT') index += field.querySelectorAll('option:checked:not(:disabled)').length;
        else if (field.type === 'file') index += Math.max(1, field.files.length);
        else index++;
      }
      var entries = Array.from(data);
      entries.forEach(function(entry) { data.delete(entry[0]); });
      entries.forEach(function(entry) {
        data.append(entry[0], entry[0] === name && index-- === 0 ? value : entry[1]);
      });
    }
    if (form) form.addEventListener('formdata', serialize);
    return function() {
      if (form) form.removeEventListener('formdata', serialize);
      if (original) Object.defineProperty(source, 'value', original);
      else delete source.value;
      source.value = value;
    };
  }

  function TextBox(element, options) {
    if (!(this instanceof TextBox)) {
      return new TextBox(element, options);
    }
    this._source = resolveElement(element);
    if (!this._source || !/^(INPUT|TEXTAREA)$/.test(this._source.tagName)) {
      throw new Error('fabui.TextBox requires an input or textarea element.');
    }
    if (this._source.__fabuiTextBox) {
      return this._source.__fabuiTextBox;
    }

    this._listeners = {};
    this._iconElements = [];
    this._destroyed = false;
    this._originalDisplay = this._source.style.display;
    this._initialValue = this._source.value || '';
    this._options = assign({}, defaults, this._readElementOptions(), options || {});
    if (options && Object.prototype.hasOwnProperty.call(options, 'value')) {
      this._initialValue = options.value == null ? '' : String(options.value);
    } else {
      this._options.value = this._initialValue;
    }
    this._build();
    if (this._options.multiline && this._source.tagName === 'INPUT') {
      this._releaseMultiline = bindMultilineInput(this._source);
    }
    this._bind();
    this._source.__fabuiTextBox = this;
    this.setValue(this._options.value, true);
    this._applyState();
    this.resize(this._options.width, this._options.height, true);
    //2026.12.19 by codex, Recheck wrapped lines when a hidden or percentage-sized memo changes size.
    if (this._options.multiline && this._afterAddon.firstElementChild && typeof ResizeObserver === 'function') {
      this._memoObserver = new ResizeObserver(this._updateMemoOverflow.bind(this));
      this._memoObserver.observe(this._editor);
    }
  }

  TextBox.prototype._readElementOptions = function() {
    var source = this._source;
    return {
      prompt: source.getAttribute('placeholder') || '',
      type: source.getAttribute('type') || 'text',
      multiline: source.tagName === 'TEXTAREA',
      editable: true,
      disabled: source.disabled,
      readonly: source.readOnly,
      required: source.required,
      value: source.value || ''
    };
  };

  TextBox.prototype._build = function() {
    var options = this._options;
    var parent = this._source.parentNode;
    var field = document.createElement('span');
    var label = null;
    var shell = document.createElement('span');
    var editor = document.createElement(options.multiline ? 'textarea' : 'input');
    var before = document.createElement('span');
    var after = document.createElement('span');

    field.className = 'fui-textbox-field';
    if (options.cls) {
      field.className += ' ' + options.cls;
    }
    shell.className = 'fui-textbox';
    before.className = 'fui-textbox-addon fui-textbox-addon-left';
    after.className = 'fui-textbox-addon fui-textbox-addon-right';
    editor.className = 'fui-textbox-text' + (editorDefinition && editorDefinition.className ? ' ' + editorDefinition.className : ' textbox-f fg-editor-textbox');
    editor.setAttribute('autocomplete', this._source.getAttribute('autocomplete') || 'off');
    editor.setAttribute('placeholder', options.prompt || '');
    editor.setAttribute('aria-label', options.label || this._source.getAttribute('aria-label') || options.prompt || 'TextBox');
    if (!options.multiline) {
      editor.type = options.type || 'text';
    }
    editor.inputMode = editorDefinition && editorDefinition.inputMode ? editorDefinition.inputMode : 'text';

    if (options.label) {
      label = document.createElement('label');
      label.className = 'fui-textbox-label fui-textbox-label-' + normalizePosition(options.labelPosition, ['before', 'after', 'top'], 'before');
      label.textContent = options.label;
      label.style.textAlign = normalizePosition(options.labelAlign, ['left', 'center', 'right'], 'left');
      label.style.width = cssSize(options.labelWidth, 80);
      label.addEventListener('click', function() {
        if (options.focusable !== false) editor.focus();
      });
    }

    shell.appendChild(before);
    shell.appendChild(editor);
    shell.appendChild(after);
    if (options.labelPosition === 'after') {
      field.appendChild(shell);
      if (label) field.appendChild(label);
    } else {
      if (label) field.appendChild(label);
      field.appendChild(shell);
    }
    parent.insertBefore(field, this._source);
    field.appendChild(this._source);
    this._source.style.display = 'none';
    this._source.setAttribute('aria-hidden', 'true');

    this._field = field;
    this._label = label;
    this._shell = shell;
    this._editor = editor;
    this._beforeAddon = before;
    this._afterAddon = after;
    this._renderAddons();
  };

  TextBox.prototype._renderAddons = function() {
    var options = this._options;
    var icons = normalizeEditorIconDescriptors(options.icons);
    var index;
    var descriptor;
    var icon;
    var width;
    var addon;
    this._iconElements = [];
    this._beforeAddon.textContent = '';
    this._afterAddon.textContent = '';

    if (options.clearButton) {
      icons.push(normalizeEditorIconDescriptor({
        iconCls: 'fui-textbox-clear-icon icon-clear-combo',
        align: 'right',
        width: 18,
        clear: true,
        keepFocus: options.clearButton.keepFocus !== false,
        title: 'Clear'
      }));
    }

    for (index = 0; index < icons.length; index += 1) {
      descriptor = icons[index];
      addon = descriptor.align === 'left' ? this._beforeAddon : this._afterAddon;
      icon = document.createElement('button');
      icon.type = 'button';
      icon.className = 'fui-textbox-icon' + (descriptor.iconCls ? ' ' + descriptor.iconCls : '');
      if (descriptor.overlay === true) icon.classList.add('fui-textbox-icon-overlay');
      width = descriptor.width;
      icon.style.width = cssSize(width == null || width === '' ? options.iconWidth : width, defaults.iconWidth);
      icon.setAttribute(
        'aria-label',
        descriptor.ariaLabel || 'TextBox icon ' + (index + 1)
      );
      icon.title = descriptor.title || '';
      icon.textContent = descriptor.text || '';
      icon.disabled = Boolean(descriptor.disabled);
      icon.__fabuiIcon = descriptor;
      icon.__fabuiIconIndex = index;
      addon.appendChild(icon);
      this._iconElements.push(icon);
    }

    if (options.buttonText || options.buttonIcon) {
      this._button = document.createElement('button');
      this._button.type = 'button';
      this._button.className = 'fui-textbox-button' + (options.buttonIcon ? ' ' + options.buttonIcon : '');
      this._button.classList.add(options.buttonText && options.buttonIcon ? 'fui-textbox-button-with-icon' : 'fui-textbox-button-icon-only');
      this._button.textContent = options.buttonText || '';
      this._button.setAttribute('aria-label', options.buttonText || 'TextBox button');
      if (options.buttonAlign === 'left') {
        this._beforeAddon.insertBefore(this._button, this._beforeAddon.firstChild);
      } else {
        this._afterAddon.appendChild(this._button);
      }
    } else {
      this._button = null;
    }
    this._updateClearButton();
  };

  //2026.12.16 by codex, Share time and date spinner markup without changing custom icon indexes.
  TextBox.prototype._createSpinner = function(options, className) {
    var addon;
    var spinner;
    var increaseButton;
    var decreaseButton;
    if (!options.spinner) return;
    addon = options.spinner === 'left' ? this._beforeAddon : this._afterAddon;
    spinner = document.createElement('span');
    increaseButton = document.createElement('button');
    decreaseButton = document.createElement('button');
    spinner.className = 'fui-numberbox-spinner ' + className + ' fui-numberbox-spinner-' + options.spinner;
    spinner.style.width = cssSize(options.iconWidth, 28);
    spinner.style.flexBasis = cssSize(options.iconWidth, 28);
    increaseButton.type = 'button';
    increaseButton.className = 'fui-numberbox-spinner-button fui-numberbox-spinner-up';
    increaseButton.title = options.increaseValueText;
    increaseButton.setAttribute('aria-label', options.increaseValueText);
    decreaseButton.type = 'button';
    decreaseButton.className = 'fui-numberbox-spinner-button fui-numberbox-spinner-down';
    decreaseButton.title = options.decreaseValueText;
    decreaseButton.setAttribute('aria-label', options.decreaseValueText);
    spinner.appendChild(increaseButton);
    spinner.appendChild(decreaseButton);
    if (options.spinner === 'left') addon.insertBefore(spinner, addon.firstChild);
    else addon.appendChild(spinner);
    return spinner;
  };

  TextBox.prototype._bind = function() {
    var self = this;
    this._onCompositionStart = function() {
      self._composing = true;
    };
    this._onCompositionEnd = function() {
      self._composing = false;
      if (self._textMask || self._options.charcase) self._onInput();
    };
    this._onBeforeInput = function(event) {
      if (self._textMask && !self._composing) self._prepareMaskedEdit(event);
    };
    this._onCopy = function(event) {
      var editor = self._editor;
      var mask = self._textMask;
      if (!mask || !self._options.autoUnmask || !event.clipboardData || editor.selectionStart === editor.selectionEnd) return;
      var raw = extractMaskCharacters(editor.value, mask);
      var start = countMaskCharactersBeforeCaret(editor.value, mask, editor.selectionStart);
      var end = countMaskCharactersBeforeCaret(editor.value, mask, editor.selectionEnd);
      event.clipboardData.setData('text/plain', raw.slice(start, end));
      event.preventDefault();
    };
    this._onInput = function(event) {
      var start = self._editor.selectionStart;
      var value = self._editor.value;
      var nextValue;
      var nextStart;
      if ((self._composing || (event && event.isComposing)) && (self._options.charcase || self._textMask)) return;
      if (self._textMask) {
        self._formatMaskedInput();
        self._commitEditorValue();
        return;
      }
      if (editorDefinition && typeof editorDefinition.sanitize === 'function') {
        nextValue = editorDefinition.sanitize(value, self._options);
        if (nextValue !== value) {
          nextStart = editorDefinition.sanitize(
            value.slice(0, start == null ? value.length : start),
            self._options
          ).length;
          self._editor.value = nextValue;
          if (self._editor.setSelectionRange) {
            self._editor.setSelectionRange(nextStart, nextStart);
          }
        }
      }
      self._commitEditorValue();
    };
    this._onFocus = function() {
      self._shell.classList.add('fui-textbox-focused');
    };
    this._onBlur = function() {
      self._shell.classList.remove('fui-textbox-focused');
    };
    //2026.12.16 by codex, Leave the active field in place when the clear action opts out of focus.
    this._onClearMouseDown = function(event) {
      if (event.button === 0 && event.target.closest('.fui-textbox-clear-icon')) event.preventDefault();
    };
    this._onAddonClick = function(event) {
      var target = event.target.closest('.fui-textbox-icon');
      var descriptor;
      var callback;
      var result;
      if (!target || target.disabled || self._options.disabled) return;
      descriptor = target.__fabuiIcon || {};
      if (descriptor.clear && target.classList.contains('fui-textbox-icon-hidden')) return;
      if (self._options.readonly && (descriptor.clear || descriptor.allowWhenReadonly !== true)) return;
      event.data = assign({}, event.data || {}, {
        target: self._source,
        textbox: self,
        icon: target,
        index: target.__fabuiIconIndex
      });
      if (descriptor.clear) {
        if (self._onClearButton) self._onClearButton();
        else self.clear();
        if (descriptor.keepFocus !== false) self.focus();
      }
      callback = descriptor.onClick;
      if (typeof callback === 'function') {
        result = callback.call(self, event);
      }
      self._invoke('onClickIcon', target.__fabuiIconIndex);
      self._emit('iconClick', { index: target.__fabuiIconIndex, icon: target });
      if (result !== false && descriptor.keepFocus !== false) {
        self.focus();
      }
    };
    this._onButtonClick = function() {
      if (self._options.disabled) return;
      self._invoke('onClickButton');
      self._emit('buttonClick', { button: self._button });
    };
    this._onFormReset = function() {
      window.setTimeout(function() {
        if (!self._destroyed) self.reset();
      }, 0);
    };
    this._editor.addEventListener('compositionstart', this._onCompositionStart);
    this._editor.addEventListener('compositionend', this._onCompositionEnd);
    this._editor.addEventListener('beforeinput', this._onBeforeInput);
    this._editor.addEventListener('copy', this._onCopy);
    this._editor.addEventListener('input', this._onInput);
    this._editor.addEventListener('focus', this._onFocus);
    this._editor.addEventListener('blur', this._onBlur);
    this._beforeAddon.addEventListener('click', this._onAddonClick);
    this._afterAddon.addEventListener('click', this._onAddonClick);
    if (this._options.clearButton && this._options.clearButton.keepFocus === false) {
      this._afterAddon.addEventListener('mousedown', this._onClearMouseDown);
    }
    if (this._button) this._button.addEventListener('click', this._onButtonClick);
    if (this._source.form) this._source.form.addEventListener('reset', this._onFormReset);
  };

  //2026.12.16 by codex, Map selection endpoints by data character, independently of mask separators.
  TextBox.prototype._preserveSelection = function(update, previous, next) {
    var editor = this._editor;
    var text = editor.value;
    var start = editor.selectionStart;
    var end = editor.selectionEnd;
    var direction = editor.selectionDirection;
    var left = editor.scrollLeft;
    var top = editor.scrollTop;
    function position(index) {
      if (text === editor.value || (!previous && !next)) return index;
      if (index === text.length) return editor.value.length;
      if (previous && next && previous.replace(/[^9A*]/g, '.') === next.replace(/[^9A*]/g, '.')) return index;
      var raw = countMaskCharactersBeforeCaret(text, previous || next, index);
      return next ? getMaskCaretPosition(editor.value, next, raw) : raw;
    }
    update();
    if (start != null && editor.setSelectionRange) {
      editor.setSelectionRange(position(start), position(end), direction);
      editor.scrollLeft = left;
      editor.scrollTop = top;
    }
  };

  TextBox.prototype.setMask = function(mask, autoUnmask) {
    var self = this;
    var previous = this._textMask;
    var current = this.getText();
    var raw = previous ? extractMaskCharacters(current, previous) : current;
    var next = mask == null ? null : String(mask);
    var value = next ? raw : this.getValue();
    if (this._composing) throw new RangeError('Finish composing before changing the mask.');
    if (next !== null) {
      var data = extractMaskCharacters(raw, next);
      var formatted = applyMask(data, next);
      var dateMask = /^9999[/-]99([/-]99)?$/.test(next);
      var compatible = raw === data || raw === formatted ||
        (dateMask && raw.replace(/-/g, '/') === formatted.replace(/-/g, '/'));
      if (!getMaskTokens(next).length || !compatible) {
        throw new RangeError('The mask cannot represent the current text.');
      }
    }
    this._preserveSelection(function() {
      self._textMask = next;
      self._options.mask = next;
      if (autoUnmask !== undefined) self._options.autoUnmask = autoUnmask === true;
      self.setValue(value, true);
    }, previous, next);
    return this;
  };

  TextBox.prototype._prepareMaskedEdit = function(event) {
    var editor = this._editor;
    var start = editor.selectionStart;
    var end = editor.selectionEnd;
    var mask = this._textMask;
    var text = editor.value;
    if (start == null || editor.readOnly || editor.disabled) return;
    var first = countMaskCharactersBeforeCaret(text, mask, start);
    var last = countMaskCharactersBeforeCaret(text, mask, end);
    var raw = extractMaskCharacters(text, mask);
    //2026.12.16 by codex, Let native deletion remove a data character even next to a literal.
    if (start === end && event.inputType === 'deleteContentBackward' && first) {
      editor.setSelectionRange(getMaskCaretPosition(text, mask, first) - 1, end);
    } else if (start === end && event.inputType === 'deleteContentForward' && last < raw.length) {
      editor.setSelectionRange(start, getMaskCaretPosition(text, mask, last + 1));
    } else if (event.data && end < text.length && event.inputType.indexOf('insert') === 0) {
      var capacity = getMaskTokens(mask).length;
      var inserted = extractMaskCharacters(raw.slice(0, first) + event.data, mask).length - first;
      if (raw.length + inserted - (last - first) > capacity) event.preventDefault();
    }
  };

  TextBox.prototype._formatMaskedInput = function() {
    var editor = this._editor;
    var mask = this._textMask;
    var text = editorDefinition.sanitize(editor.value, this._options);
    var formatted = applyMask(text, mask);
    if (formatted === editor.value) return;
    var index = countMaskCharactersBeforeCaret(text, mask, editor.selectionStart);
    var caret = getMaskCaretPosition(formatted, mask, index);
    if (editor.selectionStart === text.length) caret = formatted.length;
    editor.value = formatted;
    if (editor.setSelectionRange) editor.setSelectionRange(caret, caret);
  };

  TextBox.prototype._syncMaskValidity = function(raw) {
    var mask = this._textMask;
    var invalid = mask && raw && raw.length !== getMaskTokens(mask).length;
    if (mask && raw && !invalid) {
      if (/^9999[/-]99([/-]99)?$/.test(mask)) invalid = !editorDefinitions.date.parse(raw, this._options);
      if (/^99:99(:99)?$/.test(mask)) invalid = !editorDefinitions.time.parse(raw, this._options);
    }
    var message = invalid ? mask : '';
    var previous = this._maskError;
    if (!message && !previous) return;
    [this._source, this._editor].forEach(function(field) {
      if (!field.validity.customError || (previous && (!field.willValidate || field.validationMessage === previous))) {
        field.setCustomValidity(message);
      }
    });
    this._maskError = message;
  };

  TextBox.prototype._commitEditorValue = function(silent, value) {
    var oldValue = this._source.value;
    var newValue = value === undefined ? this._editor.value : value;
    if (this._textMask) {
      var raw = extractMaskCharacters(newValue, this._textMask);
      this._syncMaskValidity(raw);
      if (this._options.autoUnmask) newValue = raw;
    } else if (this._maskError) {
      this._syncMaskValidity('');
    }
    this._source.value = newValue;
    this._options.value = newValue;
    this._updateClearButton();
    if (this._options.multiline) this._updateMemoOverflow();
    if (!silent && newValue !== oldValue) {
      this._invoke('onChange', newValue, oldValue);
      this._emit('change', { value: newValue, oldValue: oldValue });
    }
  };

  TextBox.prototype.fix = function() {
    return this.setValue(this._editor.value);
  };

  TextBox.prototype._applyState = function() {
    var disabled = Boolean(this._options.disabled);
    var readonly = Boolean(this._options.readonly);
    this._editor.disabled = disabled;
    this._editor.readOnly = readonly || !this._options.editable;
    this._editor.required = Boolean(this._options.required);
    this._source.disabled = disabled;
    this._source.readOnly = readonly;
    this._field.classList.toggle('fui-textbox-disabled', disabled);
    this._field.classList.toggle('fui-textbox-readonly', readonly);
    if (this._label) this._label.classList.toggle('fui-textbox-label-disabled', disabled);
    this._iconElements.forEach(function(icon) {
      var descriptor = icon.__fabuiIcon;
      var locked = readonly && (descriptor.clear || descriptor.allowWhenReadonly !== true);
      icon.classList.toggle('fui-textbox-icon-readonly', locked);
      //2026.12.16 by codex, Restore per-icon disabled state when the field is unlocked.
      if (disabled || locked) {
        if (icon.__fabuiWasDisabled == null) icon.__fabuiWasDisabled = icon.disabled;
        icon.disabled = true;
      } else if (icon.__fabuiWasDisabled != null) {
        icon.disabled = icon.__fabuiWasDisabled;
        delete icon.__fabuiWasDisabled;
      }
    });
    if (this._button) this._button.disabled = disabled;
    this._updateClearButton();
  };

  TextBox.prototype._updateClearButton = function() {
    var hasValue = this._options.clearButtonVisible !== false &&
      !this._options.disabled && !this._options.readonly && Boolean(this._editor && this._editor.value);
    this._iconElements.forEach(function(icon) {
      if (icon.__fabuiIcon && icon.__fabuiIcon.clear) {
        icon.classList.toggle('fui-textbox-icon-hidden', !hasValue);
      }
    });
  };

  TextBox.prototype.setClearButtonVisible = function(visible) {
    this._options.clearButtonVisible = visible !== false;
    this._updateClearButton();
    return this;
  };

  TextBox.prototype._invoke = function(name) {
    var callback = this._options[name];
    if (typeof callback === 'function') {
      return callback.apply(this, Array.prototype.slice.call(arguments, 1));
    }
    return undefined;
  };

  TextBox.prototype._emit = function(name, detail) {
    var listeners = (this._listeners[name] || []).slice();
    listeners.forEach(function(listener) {
      listener(detail);
    });
  };

  TextBox.prototype.options = function() {
    return this._options;
  };

  TextBox.prototype.textbox = function() {
    return this._editor;
  };

  TextBox.prototype.button = function() {
    return this._button;
  };

  TextBox.prototype.getIcon = function(index) {
    return this._iconElements[index] || null;
  };

  TextBox.prototype.getText = function() {
    return this._editor.value;
  };

  TextBox.prototype.setText = function(value) {
    return this.setValue(value);
  };

  TextBox.prototype.getValue = function() {
    return this._source.value;
  };

  TextBox.prototype.setValue = function(value, silent) {
    var newValue = editorDefinition && typeof editorDefinition.normalize === 'function' ? editorDefinition.normalize(value, this._options) : (value == null ? '' : String(value));
    if (this._textMask) newValue = applyMask(newValue, this._textMask);
    this._editor.value = newValue;
    this._commitEditorValue(silent, this._options.multiline ? this._editor.value : newValue);
    return this;
  };

  TextBox.prototype.initValue = function(value) {
    this._initialValue = value == null ? '' : String(value);
    return this.setValue(this._initialValue, true);
  };

  TextBox.prototype.clear = function() {
    return this.setValue('');
  };

  TextBox.prototype.reset = function() {
    return this.setValue(this._initialValue);
  };

  TextBox.prototype.focus = function() {
    if (this._options.focusable !== false) this._editor.focus();
    return this;
  };

  TextBox.prototype.disable = function() {
    this._options.disabled = true;
    this._applyState();
    return this;
  };

  TextBox.prototype.enable = function() {
    this._options.disabled = false;
    this._applyState();
    return this;
  };

  TextBox.prototype.readonly = function(mode) {
    this._options.readonly = mode !== false;
    this._applyState();
    return this;
  };

  TextBox.prototype.setEditable = function(mode) {
    this._options.editable = mode !== false;
    this._applyState();
    return this;
  };

  //2026.12.19 by codex, Keep overlay actions clear of the native scrollbar without changing line wrapping.
  TextBox.prototype._updateMemoOverflow = function() {
    var addon = this._afterAddon;
    if (this._destroyed || !addon.firstElementChild) return;
    var editor = this._editor;
    var gutter = editor.offsetWidth - editor.clientWidth;
    addon.style.right = gutter && getComputedStyle(addon).position === 'absolute'
      ? 'calc(' + gutter + 'px + var(--fui-textbox-end-gap))' : '';
  };

  TextBox.prototype.resize = function(width, height, silent) {
    this._options.width = width == null ? this._options.width : width;
    this._options.height = height == null ? this._options.height : height;
    //2026.12.18 by codex, Resolve percentages once against the field's parent, not its shrink-to-fit contents.
    var size = cssSize(this._options.width, 200);
    var percent = /^\s*\+?(?:\d+(?:\.\d+)?|\.\d+)%\s*$/.test(size);
    if (percent || this._field.classList.contains('fui-textbox-percent')) {
      this._field.classList.toggle('fui-textbox-percent', percent);
      this._field.style.width = percent ? size : '';
      //2026.12.18 by codex, Use native character capacity for intrinsic sizing without measuring a live table.
      this._field.style.containIntrinsicInlineSize = percent ? (this._editor.size || this._editor.cols) + 'ch' : '';
    }
    this._shell.style.width = percent ? '100%' : size;
    this._shell.style.height = cssSize(this._options.height, 30);
    this._field.classList.toggle('fui-textbox-label-top-field', this._options.labelPosition === 'top');
    if (this._options.multiline) this._updateMemoOverflow();
    if (!silent) {
      this._invoke('onResize', this._options.width, this._options.height);
      this._emit('resize', { width: this._options.width, height: this._options.height });
    }
    return this;
  };

  TextBox.prototype.on = function(name, listener) {
    if (typeof listener !== 'function') return this;
    if (!this._listeners[name]) this._listeners[name] = [];
    this._listeners[name].push(listener);
    return this;
  };

  TextBox.prototype.off = function(name, listener) {
    var listeners = this._listeners[name];
    if (!listeners) return this;
    this._listeners[name] = listener ? listeners.filter(function(item) {
      return item !== listener;
    }) : [];
    return this;
  };

  TextBox.prototype.destroy = function() {
    var parent;
    if (this._destroyed) return;
    this._destroyed = true;
    if (this._memoObserver) this._memoObserver.disconnect();
    if (this._maskError) this._syncMaskValidity('');
    this._editor.removeEventListener('compositionstart', this._onCompositionStart);
    this._editor.removeEventListener('compositionend', this._onCompositionEnd);
    this._editor.removeEventListener('beforeinput', this._onBeforeInput);
    this._editor.removeEventListener('copy', this._onCopy);
    this._editor.removeEventListener('input', this._onInput);
    this._editor.removeEventListener('focus', this._onFocus);
    this._editor.removeEventListener('blur', this._onBlur);
    this._beforeAddon.removeEventListener('click', this._onAddonClick);
    this._afterAddon.removeEventListener('click', this._onAddonClick);
    this._afterAddon.removeEventListener('mousedown', this._onClearMouseDown);
    if (this._button) this._button.removeEventListener('click', this._onButtonClick);
    if (this._source.form) this._source.form.removeEventListener('reset', this._onFormReset);
    if (this._releaseMultiline) this._releaseMultiline();
    parent = this._field.parentNode;
    this._source.style.display = this._originalDisplay;
    this._source.removeAttribute('aria-hidden');
    delete this._source.__fabuiTextBox;
    parent.insertBefore(this._source, this._field);
    parent.removeChild(this._field);
    this._listeners = {};
  };

  TextBox.defaults = defaults;
  TextBox.editorDefinition = editorDefinition;
  return TextBox;
}
