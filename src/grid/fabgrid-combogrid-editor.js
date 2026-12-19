import { createComboGridPopupFactory } from '../editbox/combogrid-popup.js?v=20261218-combogrid-scroll-v1';

//2026.10.30 by codex, Share the native ComboGrid popup while retaining the Grid editor lifecycle.
export function installFabGridComboGridEditor(FabGrid, context) {
  var ComboGridPopup = createComboGridPopupFactory(FabGrid);
  var getColumnEditorConfig = context.getColumnEditorConfig;
  var getComboboxData = context.getComboboxData;
  var getComboboxItemText = context.getComboboxItemText;
  var getComboboxItemValue = context.getComboboxItemValue;
  var normalizeEditorCharcase = context.normalizeEditorCharcase;

  FabGrid.prototype.ensureComboGridPopup = function() {
    if (this.comboGridPopup) return this.comboGridPopup;
    var self = this;
    this.comboGridPopup = new ComboGridPopup({
      anchor: this.editor,
      containsTarget: function(target) {
        return self.editor === target || self.editorIconHost.contains(target);
      },
      onSelect: function(descriptor) {
        if (!self.editing || !self.editorConfig || self.editorConfig.type !== 'combogrid') return;
        self.editing.comboboxValue = getComboboxItemValue(descriptor.data, self.editorConfig);
        self.editor.value = normalizeEditorCharcase(getComboboxItemText(descriptor.data, self.editorConfig), self.editorConfig);
        self.syncComboGridClearButton();
        self.hideComboGridPanel();
        self.editor.focus();
      },
      onHide: function() {
        if (self.editing && self.comboGridPanel && self.comboGridPanel.contains(document.activeElement)) {
          self.editor.focus();
        }
      },
      onKeyDown: function(event) {
        if (event.key !== 'Tab') return false;
        event.preventDefault();
        self.hideComboGridPanel();
        if (self.options.editOnSelect !== true) self.finishEditing(true);
        else if (event.shiftKey) self.commitEditingAndMoveLeft();
        else self.commitEditingAndMoveRight();
        return true;
      }
    });
    this.comboGridPanel = this.comboGridPopup.panel;
    this.comboGridPanel.addEventListener('focusout', this._boundFocusOut);
    return this.comboGridPopup;
  };

  FabGrid.prototype.renderComboGridPanel = function(showAll) {
    if (!this.editing || !this.editorConfig || this.editorConfig.type !== 'combogrid') return;
    var config = this.editorConfig;
    var options = config.options || {};
    var query = showAll ? '' : this.editor.value.toLowerCase();
    var value = this.getEditorValue();
    var popup = this.ensureComboGridPopup();
    var items = getComboboxData(config).filter(function(row) {
      return !query || getComboboxItemText(row, config).toLowerCase().indexOf(query) >= 0 ||
        String(getComboboxItemValue(row, config)).toLowerCase().indexOf(query) >= 0;
    }).map(function(row) {
      return {
        data: row,
        value: getComboboxItemValue(row, config),
        text: getComboboxItemText(row, config),
        disabled: Boolean(row && row.disabled),
        selected: String(getComboboxItemValue(row, config)) === String(value)
      };
    });
    popup.setOptions({
      anchor: this.editor,
      className: 'fui-combogrid-panel fui-grid-combogrid-popup',
      ariaLabel: this.getText('aria.comboBoxOptions'),
      columns: options.columns || [],
      items: items,
      panelWidth: options.panelWidth == null ? 520 : options.panelWidth,
      panelHeight: options.panelHeight == null ? 300 : options.panelHeight,
      panelMinWidth: options.panelMinWidth,
      panelMaxWidth: options.panelMaxWidth,
      panelMinHeight: options.panelMinHeight,
      panelMaxHeight: options.panelMaxHeight,
      panelAlign: options.panelAlign,
      panelValign: options.panelValign,
      fitContent: options.fitContent === true,
      closeOnSelect: true,
      multiple: false
    });
  };

  FabGrid.prototype.showComboGridPanel = function() {
    if (!this.editing || !this.editorConfig || this.editorConfig.type !== 'combogrid') return;
    this.hideDateboxPanel();
    this.hideComboboxPanel();
    this.hideColorPanel();
    this.renderComboGridPanel(true);
    var popup = this.comboGridPopup;
    var value = this.getEditorValue();
    var index = popup.items.findIndex(function(item) { return String(item.value) === String(value); });
    popup.show();
    popup.setActiveIndex(index < 0 ? 0 : index);
  };

  FabGrid.prototype.positionComboGridPanel = function() {
    if (!this.comboGridPopup || !this.comboGridPopup.visible) return;
    var rect = this.editor.getBoundingClientRect();
    var body = this.body.getBoundingClientRect();
    if (rect.bottom <= body.top || rect.top >= body.bottom ||
        rect.right <= body.left || rect.left >= body.right) this.hideComboGridPanel();
    else this.comboGridPopup.position();
  };

  FabGrid.prototype.hideComboGridPanel = function() {
    if (this.comboGridPopup) this.comboGridPopup.hide();
  };

  FabGrid.prototype.handleComboGridKeyDown = function(event) {
    if (!this.editing || !this.editorConfig || this.editorConfig.type !== 'combogrid' ||
        event.isComposing || event.keyCode === 229 || event.which === 229) return false;
    var key = event.key;
    if ((key === 'Delete' || key === 'Backspace') && this.editorConfig.options.editable !== true) {
      event.preventDefault();
      event.stopPropagation();
      this.clearComboGridEditor();
      return true;
    }
    if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'F4') {
      if (!this.comboGridPopup || !this.comboGridPopup.visible) this.showComboGridPanel();
    }
    if (this.comboGridPopup && this.comboGridPopup.handleKeyDown(event, { wrap: false })) {
      event.stopPropagation();
      return true;
    }
    return false;
  };

  //2026.10.30 by codex, Match the shared EditBox clear-button visibility without shifting the dropdown trigger.
  FabGrid.prototype.syncComboGridClearButton = function() {
    if (!this.editorConfig || this.editorConfig.type !== 'combogrid' || !this.editorIconHost) return;
    var clear = this.editorIconHost.querySelector('.fg-editor-trigger-combogrid-clear');
    if (clear) clear.classList.toggle('fui-textbox-icon-hidden', this.editor.value === '');
  };

  FabGrid.prototype.clearComboGridEditor = function() {
    if (!this.editing || !this.editorConfig || this.editorConfig.type !== 'combogrid') return;
    this.editing.comboboxValue = '';
    this.editor.value = '';
    this.syncComboGridClearButton();
    this.hideComboGridPanel();
    this.editor.focus();
  };

  FabGrid.prototype.syncComboGridEditorLocale = function() {
    if (this.comboGridPopup) {
      this.comboGridPopup.options.ariaLabel = this.getText('aria.comboBoxOptions');
      this.comboGridPanel.setAttribute('aria-label', this.getText('aria.comboBoxOptions'));
    }
    var clear = this.editorIconHost.querySelector('.fg-editor-trigger-combogrid-clear');
    if (clear) {
      clear.title = this.getText('filter.clear');
      clear.setAttribute('aria-label', clear.title);
    }
  };

  FabGrid.prototype.disposeComboGridPopup = function() {
    if (!this.comboGridPopup) return;
    this.comboGridPanel.removeEventListener('focusout', this._boundFocusOut);
    this.comboGridPopup.destroy();
    this.comboGridPopup = null;
    this.comboGridPanel = null;
  };
}
