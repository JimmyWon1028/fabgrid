import { ComboPopup } from './combo-popup.js?v=20261218-combo-scroll-v1';

//2026.10.30 by codex, Reuse ComboPopup lifecycle and navigation with a virtualized FabGrid body.
export function createComboGridPopupFactory(FabGrid) {
  function ComboGridPopup(options) {
    ComboPopup.call(this, Object.assign({}, options, { className: 'fui-combogrid-panel' }));
    this.panel.setAttribute('role', 'dialog');
    this.panel.removeAttribute('aria-multiselectable');
    this._onGridClick = function(event) {
      var cell = event.target.closest('.fg-cell');
      if (!cell || !this.grid.root.contains(cell)) return;
      var index = Number(cell.getAttribute('data-row'));
      var item = this.items[index];
      if (!item || item.disabled) return;
      event.stopPropagation();
      this.setActiveIndex(index, 'pointer');
      if (typeof this.options.onSelect === 'function') {
        this.options.onSelect(item, index, this, event);
      }
      if (this.options.closeOnSelect) this.hide();
    }.bind(this);
    this._onGridKeyDown = function(event) {
      if (typeof this.options.onKeyDown !== 'function' || this.options.onKeyDown(event, this) !== true) {
        this.handleKeyDown(event, { wrap: false });
      }
      event.stopPropagation();
    }.bind(this);
    this._stopKey = function(event) { event.stopPropagation(); };
    this.panel.addEventListener('click', this._onGridClick, true);
    this.panel.addEventListener('keydown', this._onGridKeyDown, true);
    this.panel.addEventListener('keyup', this._stopKey);
    this.panel.addEventListener('keypress', this._stopKey);
  }

  ComboGridPopup.prototype = Object.create(ComboPopup.prototype);
  ComboGridPopup.prototype.constructor = ComboGridPopup;

  ComboGridPopup.prototype.render = function() {
    this.activeIndex = -1;
    if (!this.options.columns) return this;
    if (!this.grid) {
      this._gridHost = document.createElement('div');
      this._gridHost.className = 'fui-combogrid-grid';
      this.panel.appendChild(this._gridHost);
      this.grid = new FabGrid(this._gridHost, {
        columns: this.options.columns,
        itemsSource: [],
        showRowHeaders: false,
        filterMode: false,
        allowSorting: false,
        allowResizing: false,
        allowDragging: false,
        allowEditing: false,
        activeCellBorder: 0,
        rowHeight: 30,
        headerHeight: 31
      });
    }
    if (this._columns !== this.options.columns) {
      this._columns = this.options.columns;
      this.grid.setColumns(this._columns);
    }
    this.grid.setItemsSource(this.items.map(function(item) { return item.data; }));
    return this;
  };

  ComboGridPopup.prototype.setActiveIndex = function(index, reason) {
    ComboPopup.prototype.setActiveIndex.call(this, index, reason);
    if (this.grid && this.activeIndex >= 0) this.grid.select(this.activeIndex);
    return this;
  };

  function isRowVisible(grid, index) {
    var top = grid.getRowTop(index) - grid.bodyScroll.scrollTop;
    return top >= 0 && top + grid.getRowHeight(index) <= grid.getScrollableContentHeight();
  }

  //2026.12.18 by codex, Skip rows already revealed by select() and use a full column index for Grid.
  ComboGridPopup.prototype._scrollRowIntoView = function(index) {
    var grid = this.grid;
    if (!this.visible || !grid || !grid.visibleColumns.length || isRowVisible(grid, index)) return;
    grid.scrollIntoView(index, grid.columns.indexOf(grid.visibleColumns[0]));
  };

  ComboGridPopup.prototype.measureContentWidth = function() {
    return this.grid ? this.grid.columns.reduce(function(total, column) {
      return total + (column.visible === false ? 0 : column.renderWidth || 100);
    }, 2) : 0;
  };

  ComboGridPopup.prototype.position = function() {
    if (!this.visible) return this;
    var anchor = this.options.anchor;
    var rect = anchor.getBoundingClientRect();
    var viewportWidth = document.documentElement.clientWidth;
    var viewportHeight = document.documentElement.clientHeight;
    var above = Math.max(0, rect.top - 6);
    var below = Math.max(0, viewportHeight - rect.bottom - 6);
    var wantedHeight = this.options.panelHeight === 'auto' ?
      33 + this.items.length * 30 : parseFloat(this.options.panelHeight) || 300;
    //2026.12.18 by codex, Apply both height bounds before choosing the opening direction.
    wantedHeight = Math.max(wantedHeight, parseFloat(this.options.panelMinHeight) || 0);
    wantedHeight = Math.min(wantedHeight, parseFloat(this.options.panelMaxHeight) || wantedHeight);
    var openAbove = this.options.panelValign === 'top' || (below < wantedHeight && above > below);
    var available = openAbove ? above : below;
    var width = parseFloat(this.options.panelWidth) || rect.width;
    var height = Math.min(wantedHeight, available);
    var node = anchor;
    var zIndex = 1;
    var target = document.fullscreenElement || document.body;
    if (this.panel.parentNode !== target) target.appendChild(this.panel);
    if (this.options.fitContent) width = Math.max(width, this.measureContentWidth());
    width = Math.max(width, parseFloat(this.options.panelMinWidth) || 0);
    width = Math.min(width, parseFloat(this.options.panelMaxWidth) || width, Math.max(0, viewportWidth - 12));
    //2026.12.18 by codex, Keep a visible preview in view without undoing manual scrolling.
    var keepActive = this.grid && this.activeIndex >= 0 &&
      (height < this._layoutHeight || width < this._layoutWidth) && isRowVisible(this.grid, this.activeIndex);
    while (node) {
      var value = parseInt(window.getComputedStyle(node).zIndex, 10);
      if (Number.isFinite(value)) zIndex = Math.max(zIndex, value + 1);
      node = node.parentElement;
    }
    this.panel.style.zIndex = String(zIndex);
    this.panel.style.width = width + 'px';
    this.panel.style.height = height + 'px';
    this.panel.style.left = Math.max(6, Math.min(
      this.options.panelAlign === 'right' ? rect.right - width : rect.left,
      viewportWidth - width - 6
    )) + 'px';
    this.panel.style.top = Math.max(6, Math.min(
      openAbove ? rect.top - height : rect.bottom,
      viewportHeight - height - 6
    )) + 'px';
    if (this.grid && (width !== this._layoutWidth || height !== this._layoutHeight)) {
      this._layoutWidth = width;
      this._layoutHeight = height;
      this.grid.refresh();
      if (keepActive) this._scrollRowIntoView(this.activeIndex);
    }
    return this;
  };

  ComboGridPopup.prototype.hide = function() {
    ComboPopup.prototype.hide.call(this);
    this._layoutWidth = null;
    this._layoutHeight = null;
    return this;
  };

  ComboGridPopup.prototype.destroy = function() {
    if (this.destroyed) return;
    this.panel.removeEventListener('click', this._onGridClick, true);
    this.panel.removeEventListener('keydown', this._onGridKeyDown, true);
    this.panel.removeEventListener('keyup', this._stopKey);
    this.panel.removeEventListener('keypress', this._stopKey);
    if (this.grid) this.grid.dispose();
    ComboPopup.prototype.destroy.call(this);
    this.grid = null;
  };
  return ComboGridPopup;
}
