import { createComboBoxFactory } from './combo-editbox.js?v=20261030-combogrid-v1';
import { createComboGridPopupFactory } from './combogrid-popup.js?v=20261030-combogrid-cell-v2';

//2026.10.30 by codex, Keep ComboBox data and value APIs while replacing only its dropdown renderer.
export function createComboGridFactory(TextBox, definitions, FabGrid) {
  var ComboBox = createComboBoxFactory(TextBox, definitions, createComboGridPopupFactory(FabGrid));

  function ComboGrid(element, options) {
    if (!(this instanceof ComboGrid)) return new ComboGrid(element, options);
    options = Object.assign({}, ComboGrid.defaults, options || {}, {
      multiple: false,
      multiline: false,
      selectOnNavigation: false,
      limitToList: true
    });
    if (options.openListText == null) delete options.openListText;
    ComboBox.call(this, element, options);
    var self = this;
    //2026.10.30 by codex, Keep the dropdown trigger at the right edge after the clear icon.
    if (this._trigger) this._trigger.parentNode.appendChild(this._trigger);
    this._editor.setAttribute('role', 'combobox');
    this._editor.setAttribute('aria-haspopup', 'dialog');
    this._editor.setAttribute('aria-expanded', 'false');
    this.on('showPanel', function() { self._editor.setAttribute('aria-expanded', 'true'); });
    this.on('hidePanel', function() {
      self._editor.setAttribute('aria-expanded', 'false');
      window.clearTimeout(self._queryTimer);
      self._syncText();
    });
    this._textbox.on('change', function() {
      if (!self._editor.value) self.clear();
    });
    this._stopKey = function(event) { event.stopPropagation(); };
    this._onShellKeyDown = function(event) {
      if (event.key === 'Escape' && self._panelVisible) {
        self._comboPopup.handleKeyDown(event);
      }
      event.stopPropagation();
    };
    this._shell.addEventListener('keydown', this._onShellKeyDown);
    this._shell.addEventListener('keyup', this._stopKey);
    this._shell.addEventListener('keypress', this._stopKey);
  }

  ComboGrid.prototype = Object.create(ComboBox.prototype);
  ComboGrid.prototype.constructor = ComboGrid;
  ComboGrid.prototype._bind = function() {
    ComboBox.prototype._bind.call(this);
    this._editor.removeEventListener('blur', this._onBlur);
    var self = this;
    this._onBlur = function() {
      window.clearTimeout(self._blurTimer);
      self._blurTimer = window.setTimeout(function() {
        if (!self._destroyed && !self._shell.contains(document.activeElement) &&
            !self._panel.contains(document.activeElement)) {
          self._fixInput();
          self.hidePanel();
        }
      }, 60);
    };
    this._editor.addEventListener('blur', this._onBlur);
  };
  ComboGrid.prototype._renderPanel = function() {
    this._comboPopup.setLayout({ columns: this._options.columns || [] });
    ComboBox.prototype._renderPanel.call(this);
    this._panel.classList.add('fui-combogrid-panel');
  };
  ComboGrid.prototype._handleKeyDown = function(event) {
    ComboBox.prototype._handleKeyDown.call(this, event);
    event.stopPropagation();
    if ((event.key === 'Delete' || event.key === 'Backspace') &&
        !this._options.disabled && !this._options.readonly && !event.isComposing) {
      event.preventDefault();
      this.clear();
    }
  };
  ComboGrid.prototype._handleInput = function() {
    if (!this._editor.value) this.clear();
    this._syncSourceValue();
    this.showPanel();
    var self = this;
    var query = this._getQueryText();
    window.clearTimeout(this._queryTimer);
    this._queryTimer = window.setTimeout(function() {
      if (self._destroyed || !self._panelVisible) return;
      self._filteredData = self._data.filter(function(row) {
        return self._options.filter.call(self, query, row) !== false;
      });
      self._renderPanel();
      self._comboPopup.setActiveIndex(0);
    }, Math.max(0, Number(this._options.delay) || 0));
  };
  ComboGrid.prototype.setText = function(text) {
    var row = this._findRowByText(text);
    return this.setValue(row ? row[this._options.valueField] : '');
  };
  ComboGrid.prototype.showPanel = function() {
    if (this._options.readonly || this._destroyed) return this;
    return ComboBox.prototype.showPanel.call(this);
  };
  ComboGrid.prototype.readonly = function(mode) {
    ComboBox.prototype.readonly.call(this, mode);
    if (this._options.readonly) this.hidePanel();
    return this;
  };
  ComboGrid.prototype.scrollTo = function(value) {
    var index = this._filteredData.indexOf(this._findRow(value));
    var grid = this._comboPopup.grid;
    if (grid && index >= 0) grid.scrollIntoView(index);
    return this;
  };
  ComboGrid.prototype.destroy = function() {
    if (this._destroyed) return;
    window.clearTimeout(this._blurTimer);
    this._shell.removeEventListener('keydown', this._onShellKeyDown);
    this._shell.removeEventListener('keyup', this._stopKey);
    this._shell.removeEventListener('keypress', this._stopKey);
    ComboBox.prototype.destroy.call(this);
  };
  ComboGrid.defaults = Object.assign({}, ComboBox.defaults, {
    columns: [],
    editable: false,
    clearButton: true,
    fitContent: false,
    panelWidth: 520
  });
  ComboGrid.locales = ComboBox.locales;
  ComboGrid.addLocale = ComboBox.addLocale;
  return ComboGrid;
}
