export function canSwitchFilterMode(options) {
  return !!(options && Array.isArray(options.filterMode) && options.filterMode.length > 1);
}

export function installFabGridFilterUi(FabGrid, context) {
  var applyMask = context.applyMask;
  var closest = context.closest;
  var countMaskCharactersBeforeCaret = context.countMaskCharactersBeforeCaret;
  var createDictionary = context.createDictionary;
  var createFilterMenuItemHandler = context.createFilterMenuItemHandler;
  var extractMaskCharacters = context.extractMaskCharacters;
  var formatMaskText = context.formatMaskText;
  var getByBinding = context.getByBinding;
  var getColumnEditorConfig = context.getColumnEditorConfig;
  var getColumnSearchIconConfigs = context.getColumnSearchIconConfigs;
  var getColumnSearchKey = context.getColumnSearchKey;
  var getColumnSearchOperatorDefinitions = context.getColumnSearchOperatorDefinitions;
  var getActiveFilterMode = context.getActiveFilterMode;
  var getComboboxTextByValue = context.getComboboxTextByValue;
  var getEditorMask = context.getEditorMask;
  var getExcelFilterValueKey = context.getExcelFilterValueKey;
  var hasFilterMode = context.hasFilterMode;
  var getMaskCaretPosition = context.getMaskCaretPosition;
  var hasClass = context.hasClass;
  var isDateLikeEditorType = context.isDateLikeEditorType;
  var normalizeColorValue = context.normalizeColorValue;
  var normalizeNumberValue = context.normalizeNumberValue;
  var rowMatchesExcelFilters = context.rowMatchesExcelFilters;
  var sanitizeDateEditorText = context.sanitizeDateEditorText;
  var toNumber = context.toNumber;
  var trimText = context.trimText;

  function matchesExcelFilterSearch(item, searchText) {
    var search = String(searchText || '').toLowerCase();
    var label = item && item.label != null ? String(item.label) : '';
    return !search || label.toLowerCase().indexOf(search) >= 0;
  }

  function hasConfiguredRowGroups(grid) {
    var groups = grid && grid.options && Array.isArray(grid.options.rowGroups) ? grid.options.rowGroups : [];
    var i;
    for (i = 0; i < groups.length; i += 1) {
      if (groups[i]) {
        return true;
      }
    }
    return false;
  }

  function hasExpandedRowGroups(grid) {
    var rows = grid && Array.isArray(grid.view) ? grid.view : [];
    var i;
    for (i = 0; i < rows.length; i += 1) {
      if (grid.isRowGroup(rows[i]) && !rows[i].collapsed) {
        return true;
      }
    }
    return false;
  }

  FabGrid.prototype.bindPopupDocumentEvents = function() {
    if (this.popupDocumentEventsBound || this.disposed) {
      return;
    }
    this.popupDocumentEventsBound = true;
    document.addEventListener('pointerdown', this._boundFilterMenuClick, true);
  };

  FabGrid.prototype.unbindPopupDocumentEvents = function() {
    if (!this.popupDocumentEventsBound) {
      return;
    }
    this.popupDocumentEventsBound = false;
    document.removeEventListener('pointerdown', this._boundFilterMenuClick, true);
  };

  FabGrid.prototype.syncPopupDocumentEvents = function() {
    if (this.isTopLeftMenuOpen() || this.isFilterMenuOpen() || this.isColumnChooserOpen()) {
      this.bindPopupDocumentEvents();
    } else {
      this.unbindPopupDocumentEvents();
    }
  };

  FabGrid.prototype.bindFilterMenuViewportEvents = function() {
    if (this.filterMenuViewportEventsBound || this.disposed) {
      return;
    }
    this.filterMenuViewportEventsBound = true;
    window.addEventListener('resize', this._boundFilterMenuViewportChange);
    window.addEventListener('scroll', this._boundFilterMenuViewportChange, true);
  };

  FabGrid.prototype.unbindFilterMenuViewportEvents = function() {
    if (!this.filterMenuViewportEventsBound) {
      return;
    }
    this.filterMenuViewportEventsBound = false;
    window.removeEventListener('resize', this._boundFilterMenuViewportChange);
    window.removeEventListener('scroll', this._boundFilterMenuViewportChange, true);
  };

  FabGrid.prototype.handleFilterMenuViewportChange = function(event) {
    var eventTarget = event && event.target;
    var hasNodeTarget = eventTarget && typeof eventTarget.nodeType === 'number';
    if (this.isTopLeftMenuOpen() && this.topLeftMenuAnchor &&
      !(hasNodeTarget && this.topLeftMenu.contains(eventTarget))) {
      this.positionTopLeftMenu(this.topLeftMenuAnchor.clientX, this.topLeftMenuAnchor.clientY);
    }
    if (!this.isFilterMenuOpen() || !hasClass(this.filterMenu, 'fg-excel-filter-menu') ||
      (hasNodeTarget && this.filterMenu.contains(eventTarget))) {
      return;
    }
    this.positionFilterMenu(this.filterMenuAnchor);
  };

  FabGrid.prototype.getFilterMenuPortalTarget = function() {
    var fullscreenElement = document.fullscreenElement || document.webkitFullscreenElement;
    if (fullscreenElement && fullscreenElement.contains(this.root)) {
      return fullscreenElement;
    }
    return document.body || this.root;
  };

  FabGrid.prototype.getPortalPopupZIndex = function(popup) {
    var node = this.root;
    var popupStyle;
    var nodeStyle;
    var value;
    var zIndex = 0;
    if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') {
      return zIndex;
    }
    if (popup) {
      popupStyle = window.getComputedStyle(popup);
      value = parseInt(popupStyle && popupStyle.zIndex, 10);
      if (Number.isFinite(value)) {
        zIndex = Math.max(zIndex, value);
      }
    }
    while (node) {
      nodeStyle = window.getComputedStyle(node);
      value = parseInt(nodeStyle && nodeStyle.zIndex, 10);
      if (Number.isFinite(value)) {
        zIndex = Math.max(zIndex, value + 1);
      }
      node = node.parentElement;
    }
    return zIndex;
  };

  FabGrid.prototype.syncPortalPopupZIndex = function(popup) {
    var zIndex;
    if (!popup || !popup.style) {
      return;
    }
    popup.style.zIndex = '';
    zIndex = this.getPortalPopupZIndex(popup);
    if (zIndex > 0) {
      popup.style.zIndex = String(zIndex);
    }
  };

  FabGrid.prototype.portalExcelFilterMenu = function() {
    var target;
    if (!this.filterMenu || !hasClass(this.filterMenu, 'fg-excel-filter-menu')) {
      return;
    }
    target = this.getFilterMenuPortalTarget();
    if (target && this.filterMenu.parentNode !== target) {
      target.appendChild(this.filterMenu);
    }
    this.syncPortalPopupZIndex(this.filterMenu);
    this.bindFilterMenuViewportEvents();
  };

  FabGrid.prototype.restoreFilterMenu = function() {
    this.unbindFilterMenuViewportEvents();
    if (this.filterMenu && this.filterMenu.style) {
      this.filterMenu.style.zIndex = '';
    }
    if (this.filterMenu && this.root && this.filterMenu.parentNode !== this.root) {
      this.root.appendChild(this.filterMenu);
    }
  };

  FabGrid.prototype.portalTopLeftMenu = function() {
    var target;
    if (!this.topLeftMenu) {
      return;
    }
    target = this.getFilterMenuPortalTarget();
    if (target && this.topLeftMenu.parentNode !== target) {
      target.appendChild(this.topLeftMenu);
    }
    this.topLeftMenu.classList.add('fg-top-left-menu-portal');
    this.syncPortalPopupZIndex(this.topLeftMenu);
    this.bindFilterMenuViewportEvents();
  };

  FabGrid.prototype.restoreTopLeftMenu = function() {
    if (this.topLeftMenu) {
      this.topLeftMenu.classList.remove('fg-top-left-menu-portal');
      if (this.topLeftMenu.style) {
        this.topLeftMenu.style.zIndex = '';
      }
    }
    if (this.topLeftMenu && this.root && this.topLeftMenu.parentNode !== this.root) {
      this.root.appendChild(this.topLeftMenu);
    }
    if (!this.isFilterMenuOpen() || !hasClass(this.filterMenu, 'fg-excel-filter-menu')) {
      this.unbindFilterMenuViewportEvents();
    }
  };

  FabGrid.prototype.handleContextMenu = function(event) {
    var headerTitle = closest(event.target, 'fg-header-title');
    if (!headerTitle) {
      if (typeof this.handleTreeContextMenu === 'function' && this.handleTreeContextMenu(event)) {
        return;
      }
      this.hideTopLeftMenu();
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.showTopLeftMenu(event.clientX, event.clientY, 'grid');
  };

  FabGrid.prototype.showTopLeftMenu = function(clientX, clientY, mode) {
    if (!this.topLeftMenu) {
      return;
    }
    this.hideFilterMenu();
    this.hideColumnChooser();
    this.topLeftMenuMode = mode || 'grid';
    this.topLeftMenuAnchor = { clientX: clientX, clientY: clientY };
    this.renderActiveTopLeftMenu();
    this.portalTopLeftMenu();
    this.topLeftMenu.style.visibility = 'hidden';
    this.topLeftMenu.style.display = 'block';
    this.positionTopLeftMenu(clientX, clientY);
    this.topLeftMenu.style.visibility = '';
    this.syncPopupDocumentEvents();
  };

  FabGrid.prototype.positionTopLeftMenu = function(clientX, clientY) {
    var viewportWidth;
    var viewportHeight;
    var menuWidth;
    var menuHeight;
    var left;
    var top;
    if (!this.topLeftMenu || this.topLeftMenu.style.display !== 'block') {
      return;
    }
    viewportWidth = Math.max(0, window.innerWidth || document.documentElement.clientWidth);
    viewportHeight = Math.max(0, window.innerHeight || document.documentElement.clientHeight);
    menuWidth = this.topLeftMenu.offsetWidth;
    menuHeight = this.topLeftMenu.offsetHeight;
    left = Math.max(8, Math.min(clientX, viewportWidth - menuWidth - 8));
    top = Math.max(8, Math.min(clientY, viewportHeight - menuHeight - 8));
    this.topLeftMenu.style.left = left + 'px';
    this.topLeftMenu.style.top = top + 'px';
  };

  FabGrid.prototype.renderActiveTopLeftMenu = function() {
    if (this.topLeftMenuMode === 'tree' && typeof this.renderTreeContextMenu === 'function') {
      this.renderTreeContextMenu();
      return;
    }
    this.topLeftMenuMode = 'grid';
    this.renderTopLeftMenu();
  };

  FabGrid.prototype.renderTopLeftMenu = function() {
    var rowHeaderMode = this.options.showRowHeaders;
    var rowHeaderItems = [
      {
        action: 'row-headers-off',
        label: this.getText('topLeftMenu.rowHeadersOff'),
        checked: rowHeaderMode === false
      },
      {
        action: 'row-headers-numbers',
        label: this.getText('topLeftMenu.rowHeadersNumbers'),
        checked: rowHeaderMode === true
      },
      {
        action: 'row-headers-cell',
        label: this.getText('topLeftMenu.rowHeadersCellOnly'),
        checked: rowHeaderMode === 'cell'
      }
    ];
    var items = [];
    if (canSwitchFilterMode(this.options)) {
      items.push({
        action: 'toggle-filter-mode',
        iconClass: 'icon-search',
        label: this.getText(getActiveFilterMode(this.options) === 'searchRow' ?
          'topLeftMenu.useExcelFilter' : 'topLeftMenu.useSearchRow')
      });
    }
    if (getActiveFilterMode(this.options)) {
      items.push({
        action: 'clear-filter',
        iconClass: 'icon-clear',
        label: this.getText('topLeftMenu.clearFilter')
      });
    }
    if (this.options.showRowHeaderMenu === true) {
      items.push({
        action: 'row-headers-menu',
        iconClass: 'icon-row-number',
        label: this.getText('topLeftMenu.rowHeaders'),
        children: rowHeaderItems
      });
    }
    if (hasConfiguredRowGroups(this)) {
      var collapseRowGroups = hasExpandedRowGroups(this);
      items.push({
        action: 'toggle-row-groups',
        iconClass: collapseRowGroups ? 'icon-collapse-all' : 'icon-expand-all',
        label: this.getText(collapseRowGroups ?
          'topLeftMenu.collapseAllGroups' : 'topLeftMenu.expandAllGroups')
      });
    }
    items.push(
      { action: 'export-excel', iconClass: 'icon-excel', label: this.getText('topLeftMenu.exportExcel') },
      { action: 'export-csv', iconClass: 'icon-export', label: this.getText('topLeftMenu.exportCsv') }
    );
    if (this.options.showFullscreenMenu === true) {
      items.push({
        action: 'fullscreen',
        iconClass: 'icon-fullscreen',
        label: this.getText(this.isFullscreen() ? 'topLeftMenu.exitFullscreen' : 'topLeftMenu.fullscreen'),
        disabled: !this.isFullscreenAvailable()
      });
    }
    var fragment = document.createDocumentFragment();
    var item;
    var icon;
    var label;
    var arrow;
    var submenuWrap;
    var submenu;
    var child;
    var childItem;
    var i;
    var j;
    if (!this.topLeftMenu) {
      return;
    }
    this.topLeftMenu.setAttribute('aria-label', this.getText('topLeftMenu.ariaLabel'));
    this.topLeftMenu.innerHTML = '';
    for (i = 0; i < items.length; i += 1) {
      item = document.createElement('button');
      icon = document.createElement('span');
      label = document.createElement('span');
      item.type = 'button';
      item.className = 'fg-top-left-menu-item' + (items[i].checked ? ' fg-top-left-menu-item-active' : '');
      item.setAttribute('role', items[i].checked == null ? 'menuitem' : 'menuitemradio');
      if (items[i].checked != null) {
        item.setAttribute('aria-checked', items[i].checked ? 'true' : 'false');
      }
      item.setAttribute('data-action', items[i].action);
      item.disabled = items[i].disabled === true;
      icon.className = 'fg-top-left-menu-icon' + (items[i].iconClass ? ' ' + items[i].iconClass : '');
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = items[i].checked ? '✓' : '';
      label.className = 'fg-top-left-menu-label';
      label.textContent = items[i].label;
      item.appendChild(icon);
      item.appendChild(label);
      if (!items[i].children) {
        fragment.appendChild(item);
        continue;
      }
      item.setAttribute('aria-haspopup', 'menu');
      item.setAttribute('aria-expanded', 'false');
      arrow = document.createElement('span');
      arrow.className = 'fg-top-left-menu-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '›';
      item.appendChild(arrow);
      submenuWrap = document.createElement('div');
      submenuWrap.className = 'fg-top-left-menu-submenu-wrap';
      submenu = document.createElement('div');
      submenu.className = 'fg-top-left-menu fg-top-left-submenu';
      submenu.setAttribute('role', 'menu');
      submenu.setAttribute('aria-label', items[i].label);
      for (j = 0; j < items[i].children.length; j += 1) {
        child = items[i].children[j];
        icon = document.createElement('span');
        label = document.createElement('span');
        childItem = document.createElement('button');
        childItem.type = 'button';
        childItem.className = 'fg-top-left-menu-item' +
          (child.checked ? ' fg-top-left-menu-item-active' : '');
        childItem.setAttribute('role', 'menuitemradio');
        childItem.setAttribute('aria-checked', child.checked ? 'true' : 'false');
        childItem.setAttribute('data-action', child.action);
        icon.className = 'fg-top-left-menu-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = child.checked ? '✓' : '';
        label.className = 'fg-top-left-menu-label';
        label.textContent = child.label;
        childItem.appendChild(icon);
        childItem.appendChild(label);
        submenu.appendChild(childItem);
      }
      submenuWrap.appendChild(item);
      submenuWrap.appendChild(submenu);
      fragment.appendChild(submenuWrap);
    }
    this.topLeftMenu.appendChild(fragment);
  };

  FabGrid.prototype.hideTopLeftMenu = function() {
    if (this.topLeftMenu) {
      this.topLeftMenu.style.display = 'none';
    }
    this.topLeftMenuAnchor = null;
    this.restoreTopLeftMenu();
    this.topLeftMenuMode = null;
    this.syncPopupDocumentEvents();
  };

  FabGrid.prototype.isTopLeftMenuOpen = function() {
    return !!(this.topLeftMenu && this.topLeftMenu.style.display === 'block');
  };

  FabGrid.prototype.handleTopLeftMenuClick = function(event) {
    var item = closest(event.target, 'fg-top-left-menu-item');
    var action;
    var submenuWrap;
    var expanded;
    var result;
    if (!item || item.disabled) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    action = item.getAttribute('data-action');
    if (action === 'row-headers-menu') {
      submenuWrap = closest(item, 'fg-top-left-menu-submenu-wrap');
      expanded = submenuWrap && !submenuWrap.classList.contains('fg-top-left-menu-submenu-open');
      if (submenuWrap) {
        submenuWrap.classList.toggle('fg-top-left-menu-submenu-open', expanded);
      }
      item.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      return;
    }
    this.hideTopLeftMenu();
    if (typeof this.handleTreeContextMenuAction === 'function' &&
      this.handleTreeContextMenuAction(action)) {
      return;
    }
    if (action === 'toggle-filter-mode') {
      this._activateFilterMode(getActiveFilterMode(this.options) === 'searchRow' ? 'excel' : 'searchRow');
      return;
    }
    if (action === 'clear-filter') {
      this.clearFilter();
      return;
    }
    if (action === 'row-headers-off') {
      this.setShowRowHeaders(false);
      return;
    }
    if (action === 'row-headers-numbers') {
      this.setShowRowHeaders(true);
      return;
    }
    if (action === 'row-headers-cell') {
      this.setShowRowHeaders('cell');
      return;
    }
    if (action === 'toggle-row-groups') {
      this.toggleAllRowGroups();
      return;
    }
    if (action === 'export-excel') {
      result = this.exportExcel();
      if (result && typeof result.catch === 'function') {
        result.catch(function() {});
      }
      return;
    }
    if (action === 'export-csv') {
      this.exportCsv();
      return;
    }
    if (action === 'fullscreen') {
      this.toggleFullscreen();
    }
  };

  FabGrid.prototype.getFullscreenElement = function() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  };

  FabGrid.prototype.isFullscreen = function() {
    return this.getFullscreenElement() === this.root;
  };

  FabGrid.prototype.isFullscreenAvailable = function() {
    return this.isFullscreen() || typeof this.root.requestFullscreen === 'function' ||
      typeof this.root.webkitRequestFullscreen === 'function';
  };

  FabGrid.prototype.toggleFullscreen = function() {
    var action;
    var context;
    var result;
    if (this.isFullscreen()) {
      action = document.exitFullscreen || document.webkitExitFullscreen;
      context = document;
    } else {
      action = this.root.requestFullscreen || this.root.webkitRequestFullscreen;
      context = this.root;
    }
    if (typeof action !== 'function') {
      return false;
    }
    try {
      result = action.call(context);
      if (result && typeof result.catch === 'function') {
        result.catch(function() {});
      }
      return result || true;
    } catch (error) {
      return false;
    }
  };

  FabGrid.prototype.handleFullscreenChange = function() {
    if (this.disposed) {
      return;
    }
    if (this.isTopLeftMenuOpen()) {
      this.renderActiveTopLeftMenu();
      this.portalTopLeftMenu();
      if (this.topLeftMenuAnchor) {
        this.positionTopLeftMenu(this.topLeftMenuAnchor.clientX, this.topLeftMenuAnchor.clientY);
      }
    }
    if (this.isFilterMenuOpen() && hasClass(this.filterMenu, 'fg-excel-filter-menu')) {
      this.portalExcelFilterMenu();
      this.positionFilterMenu(this.filterMenuAnchor);
    }
    this.invalidate();
  };

  FabGrid.prototype.showFilterMenu = function(colIndex, anchor) {
    var column = this.visibleColumns[colIndex];
    if (!getActiveFilterMode(this.options) || !column || !this.filterMenu) {
      return;
    }
    if (this.filterMenuColumn === column && this.isFilterMenuOpen()) {
      this.hideFilterMenu();
      return;
    }
    this.filterMenuColumn = column;
    this.filterMenuAnchor = anchor;
    this.renderFilterMenu(column);
    if (hasClass(this.filterMenu, 'fg-excel-filter-menu')) {
      this.portalExcelFilterMenu();
    } else {
      this.restoreFilterMenu();
    }
    this.filterMenu.style.display = 'block';
    this.positionFilterMenu(anchor);
    if (anchor) {
      anchor.setAttribute('aria-expanded', 'true');
    }
    this.syncPopupDocumentEvents();
  };

  FabGrid.prototype.renderFilterMenu = function(column) {
    if (getActiveFilterMode(this.options) === 'excel') {
      this.renderExcelFilterMenu(column);
      return;
    }
    this.restoreFilterMenu();
    this.filterMenu.className = 'fg-filter-menu';
    this.filterMenu.setAttribute('role', 'menu');
    this.filterMenu.setAttribute('aria-label', this.getText('filter.openMenu', { column: this.getHeaderCellText(column) }));
    var items = this.getColumnSearchOperatorItems(column);
    var active = this.getColumnSearchOperator(column);
    var colIndex = column ? column._viewIndex : -1;
    var fragment = document.createDocumentFragment();
    var item;
    var icon;
    var label;
    var i;
    var self = this;
    var handler;
    this.filterMenu.innerHTML = '';
    for (i = 0; i < items.length; i += 1) {
      item = document.createElement('div');
      icon = document.createElement('span');
      label = document.createElement('span');
      item.className = 'fg-filter-menu-item' +
        (items[i].operator ? '' : ' fg-filter-menu-clear') +
        (items[i].operator && items[i].operator === active ? ' fg-filter-menu-item-active' : '');
      item.setAttribute('role', 'menuitem');
      item.setAttribute('data-col', colIndex);
      item.setAttribute('data-operator', items[i].operator);
      item.setAttribute('tabindex', '-1');
      icon.className = 'fg-filter-menu-funnel';
      icon.setAttribute('aria-hidden', 'true');
      label.className = 'fg-filter-menu-label';
      label.textContent = items[i].label;
      item.appendChild(icon);
      item.appendChild(label);
      handler = createFilterMenuItemHandler(self, column, items[i].operator);
      item.addEventListener('pointerdown', handler, true);
      item.addEventListener('mousedown', handler, true);
      item.addEventListener('mouseup', handler, true);
      item.addEventListener('click', handler, true);
      fragment.appendChild(item);
    }
    this.filterMenu.appendChild(fragment);
  };

  FabGrid.prototype.renderExcelFilterMenu = function(column) {
    var filter = this.getExcelFilter(column);
    var valueItems = this.getExcelFilterValueItems(column);
    var selectedKeys = createDictionary();
    var selectedValues = filter && filter.type === 'values' ? filter.values : null;
    var container = document.createElement('div');
    var valuesPane = document.createElement('div');
    var footer = document.createElement('div');
    var i;
    var key;

    if (!this.excelFilterDraft || this.excelFilterDraft.column !== column) {
      if (selectedValues) {
        for (i = 0; i < selectedValues.length; i += 1) {
          selectedKeys[getExcelFilterValueKey(selectedValues[i], column)] = true;
        }
      } else {
        for (i = 0; i < valueItems.length; i += 1) {
          selectedKeys[valueItems[i].key] = true;
        }
      }
      this.excelFilterDraft = {
        column: column,
        search: '',
        valueItems: valueItems,
        selectedKeys: selectedKeys,
        defaultSelected: !selectedValues,
        truncated: valueItems.truncated === true
      };
    } else {
      this.excelFilterDraft.valueItems = valueItems;
      this.excelFilterDraft.truncated = valueItems.truncated === true;
      for (i = 0; i < valueItems.length; i += 1) {
        key = valueItems[i].key;
        if (!Object.prototype.hasOwnProperty.call(this.excelFilterDraft.selectedKeys, key) && !selectedValues) {
          this.excelFilterDraft.selectedKeys[key] = true;
        }
      }
    }

    container.className = 'fg-excel-filter';
    valuesPane.className = 'fg-excel-filter-pane fg-excel-filter-values-pane';
    this.renderExcelFilterValuesPane(valuesPane);

    footer.className = 'fg-excel-filter-footer';
    footer.appendChild(this.createExcelFilterButton('apply', this.getText('filter.apply')));
    footer.appendChild(this.createExcelFilterButton('cancel', this.getText('filter.cancel')));
    footer.appendChild(this.createExcelFilterButton('clear', this.getText('filter.clear')));

    container.appendChild(valuesPane);
    container.appendChild(footer);
    this.filterMenu.className = 'fg-filter-menu fg-excel-filter-menu';
    this.filterMenu.setAttribute('role', 'dialog');
    this.filterMenu.setAttribute('aria-label', this.getText('filter.openMenu', { column: this.getHeaderCellText(column) }));
    this.filterMenu.innerHTML = '';
    this.filterMenu.appendChild(container);
  };

  FabGrid.prototype.createExcelFilterButton = function(action, label, className) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = trimText((className || 'fg-excel-filter-action') + ' fg-excel-filter-button');
    button.setAttribute('data-excel-action', action);
    button.textContent = label;
    return button;
  };

  FabGrid.prototype.renderExcelFilterValuesPane = function(pane) {
    var search = document.createElement('input');
    var selectAllLabel = document.createElement('label');
    var selectAll = document.createElement('input');
    var selectAllText = document.createElement('span');
    var list = document.createElement('div');
    var firstValueItem = null;
    var item;
    var check;
    var text;
    var i;

    search.type = 'search';
    search.className = 'fg-excel-filter-search';
    search.value = this.excelFilterDraft.search;
    search.placeholder = this.getText('filter.searchValues');
    search.setAttribute('aria-label', this.getText('filter.searchValues'));

    selectAllLabel.className = 'fg-excel-filter-select-all';
    selectAll = document.createElement('input');
    selectAll.type = 'checkbox';
    selectAll.className = 'fg-excel-filter-select-all-check';
    selectAllText.textContent = this.getText('filter.selectAll');
    selectAllLabel.appendChild(selectAll);
    selectAllLabel.appendChild(selectAllText);

    list.className = 'fg-excel-filter-value-list';
    for (i = 0; i < this.excelFilterDraft.valueItems.length; i += 1) {
      item = document.createElement('label');
      check = document.createElement('input');
      text = document.createElement('span');
      item.className = 'fg-excel-filter-value-item';
      item.setAttribute('data-value-index', i);
      check.type = 'checkbox';
      check.className = 'fg-excel-filter-value-check';
      check.checked = this.excelFilterDraft.selectedKeys[this.excelFilterDraft.valueItems[i].key] === true;
      check.setAttribute('data-value-index', i);
      text.textContent = this.excelFilterDraft.valueItems[i].label;
      item.appendChild(check);
      item.appendChild(text);
      if (this.excelFilterDraft.valueItems[i].isBlank) {
        list.insertBefore(item, firstValueItem);
      } else {
        list.appendChild(item);
        if (!firstValueItem) {
          firstValueItem = item;
        }
      }
    }

    pane.appendChild(search);
    pane.appendChild(selectAllLabel);
    pane.appendChild(list);
    this.filterExcelValueList(this.excelFilterDraft.search, pane);
  };

  FabGrid.prototype.getExcelFilterValueItems = function(column, maxValues) {
    var rows = this.getExcelFilterRows(column);
    var seen = createDictionary();
    var result = [];
    var limit = maxValues === Infinity ? Infinity : Math.max(1, toNumber(maxValues, toNumber(this.options.excelFilterMaxValues, 1000)));
    var cacheKey = getColumnSearchKey(column);
    var cache = this.excelFilterValueCache && this.excelFilterValueCache[cacheKey];
    var activeFilter = typeof this.getExcelFilter === 'function' ?
      this.getExcelFilter(column) : (this.excelFilters || {})[cacheKey];
    var merged;
    var value;
    var number;
    var key;
    var label;
    var i;
    var truncated = false;
    for (i = 0; i < rows.length; i += 1) {
      value = getByBinding(rows[i], column.binding);
      number = column.dataType === 'number' ? normalizeNumberValue(value) : null;
      if (number != null) {
        value = number;
      }
      key = getExcelFilterValueKey(value, column);
      if (seen[key]) {
        continue;
      }
      seen[key] = true;
      if (result.length >= limit) {
        truncated = true;
        break;
      }
      label = this.getCellDisplayText(rows[i], column, value);
      result.push({
        key: key,
        value: value,
        label: label || this.getText('filter.blankValue'),
        isBlank: !label
      });
    }
    result.truncated = truncated;
    if (this.options.remote !== true) {
      return result;
    }
    this.excelFilterValueCache = this.excelFilterValueCache || createDictionary();
    if ((!activeFilter || activeFilter.type !== 'values') && !(this.remoteLoading && cache)) {
      this.excelFilterValueCache[cacheKey] = result.slice();
      this.excelFilterValueCache[cacheKey].truncated = result.truncated === true;
      return result;
    }
    if (!cache) {
      this.excelFilterValueCache[cacheKey] = result.slice();
      this.excelFilterValueCache[cacheKey].truncated = result.truncated === true;
      return result;
    }
    merged = [];
    seen = createDictionary();
    function append(items) {
      var item;
      var index;
      for (index = 0; index < items.length; index += 1) {
        item = items[index];
        if (seen[item.key]) {
          continue;
        }
        seen[item.key] = true;
        if (merged.length >= limit) {
          truncated = true;
          return;
        }
        merged.push(item);
      }
    }
    truncated = cache.truncated === true || result.truncated === true;
    append(cache);
    append(result);
    merged.truncated = truncated;
    return merged;
  };

  FabGrid.prototype.getExcelFilterRows = function(column) {
    var result = [];
    var filters = createDictionary();
    var columnKey = column ? getColumnSearchKey(column) : '';
    var hasOtherFilters = false;
    var key;
    var self = this;
    function append(rows) {
      var children;
      var i;
      for (i = 0; i < (rows || []).length; i += 1) {
        result.push(rows[i]);
        if (typeof self.isTreeGrid === 'function' && self.isTreeGrid()) {
          children = self.getTreeChildren(rows[i]);
          if (children && children.length) {
            append(children);
          }
        }
      }
    }
    append(this.source);
    if (!column || this.options.remote === true || getActiveFilterMode(this.options) !== 'excel') {
      return result;
    }
    for (key in this.excelFilters || {}) {
      if (Object.prototype.hasOwnProperty.call(this.excelFilters, key) &&
        key !== columnKey && this.excelFilters[key]) {
        filters[key] = this.excelFilters[key];
        hasOtherFilters = true;
      }
    }
    if (!hasOtherFilters) {
      return result;
    }
    result = result.filter(function(item) {
      return rowMatchesExcelFilters(item, self.columns, filters);
    });
    return result;
  };

  FabGrid.prototype.filterExcelValueList = function(searchText, pane) {
    var host = pane || this.filterMenu;
    var items = host ? host.querySelectorAll('.fg-excel-filter-value-item') : [];
    var search = String(searchText || '').toLowerCase();
    var i;
    for (i = 0; i < items.length; i += 1) {
      items[i].style.display = !search || items[i].textContent.toLowerCase().indexOf(search) >= 0 ? 'flex' : 'none';
    }
    this.syncExcelFilterSelectAllState(host);
  };

  FabGrid.prototype.syncExcelFilterSelectAllState = function(host) {
    var root = host || this.filterMenu;
    var selectAll = root ? root.querySelector('.fg-excel-filter-select-all-check') : null;
    var items = root ? root.querySelectorAll('.fg-excel-filter-value-item') : [];
    var visible = 0;
    var checked = 0;
    var check;
    var i;
    if (!selectAll) {
      return;
    }
    for (i = 0; i < items.length; i += 1) {
      if (items[i].style.display === 'none') {
        continue;
      }
      visible += 1;
      check = items[i].querySelector('.fg-excel-filter-value-check');
      if (check && check.checked) {
        checked += 1;
      }
    }
    selectAll.checked = visible > 0 && checked === visible;
    selectAll.indeterminate = checked > 0 && checked < visible;
  };

  FabGrid.prototype.getColumnSearchOperatorItems = function(column) {
    var definitions = getColumnSearchOperatorDefinitions(column);
    var items = [];
    var i;
    var definition;
    for (i = 0; i < definitions.length; i += 1) {
      definition = definitions[i];
      items.push({
        operator: definition.operator,
        symbol: definition.symbol,
        label: this.getColumnSearchOperatorLabel(definition)
      });
    }
    return items;
  };

  FabGrid.prototype.getColumnSearchOperatorLabel = function(definition) {
    var label;
    if (!definition.operator) {
      return this.getText('filter.clear') || 'Clear';
    }
    label = this.getText(definition.labelKey, { symbol: definition.symbol });
    return label || definition.symbol;
  };

  FabGrid.prototype.positionFilterMenu = function(anchor) {
    var rootRect;
    var anchorRect;
    var headerCell;
    var headerRect;
    var viewportWidth;
    var viewportHeight;
    var visibleLeft;
    var visibleRight;
    var visibleTop;
    var visibleBottom;
    var preferredLeft;
    var preferredTop;
    var belowTop;
    var aboveBottom;
    var availableBelow;
    var availableAbove;
    var availableHeight;
    var opensAbove;
    var valueList;
    var menuChromeHeight;
    var desiredHeight;
    var bottomShadowSpace;
    var isExcelFilterMenu;
    var menuWidth;
    var menuHeight;
    var left;
    var top;
    if (!this.filterMenu || !anchor || this.filterMenu.style.display !== 'block') {
      return;
    }
    this.filterMenu.style.height = '';
    rootRect = this.root.getBoundingClientRect();
    anchorRect = anchor.getBoundingClientRect();
    headerCell = closest(anchor, 'fg-header-cell');
    headerRect = headerCell ? headerCell.getBoundingClientRect() : anchorRect;
    viewportWidth = Math.max(0, window.innerWidth || document.documentElement.clientWidth || rootRect.right);
    viewportHeight = Math.max(0, window.innerHeight || document.documentElement.clientHeight || rootRect.bottom);
    isExcelFilterMenu = hasClass(this.filterMenu, 'fg-excel-filter-menu');
    bottomShadowSpace = isExcelFilterMenu ? 12 : 0;
    if (isExcelFilterMenu) {
      visibleLeft = 8;
      visibleRight = Math.max(visibleLeft, viewportWidth - 8);
      visibleTop = 8;
      visibleBottom = Math.max(visibleTop, viewportHeight - 8 - bottomShadowSpace);
    } else {
      visibleLeft = Math.max(rootRect.left, 8);
      visibleRight = Math.min(rootRect.right, viewportWidth - 8);
      visibleTop = Math.max(rootRect.top, 8);
      visibleBottom = Math.max(
        visibleTop,
        Math.min(rootRect.bottom - bottomShadowSpace, viewportHeight - 8 - bottomShadowSpace)
      );
    }
    menuWidth = this.filterMenu.offsetWidth;
    menuHeight = this.filterMenu.offsetHeight;
    belowTop = Math.max(anchorRect.bottom + 2, visibleTop);
    aboveBottom = Math.min(anchorRect.top - 2, visibleBottom);
    availableBelow = Math.max(0, visibleBottom - belowTop);
    availableAbove = Math.max(0, aboveBottom - visibleTop);
    desiredHeight = menuHeight;

    if (isExcelFilterMenu) {
      valueList = this.filterMenu.querySelector('.fg-excel-filter-value-list');
      if (valueList) {
        menuChromeHeight = Math.max(0, menuHeight - valueList.offsetHeight);
        desiredHeight = menuChromeHeight + valueList.scrollHeight;
      }
    }

    opensAbove = availableBelow < Math.min(desiredHeight, 280) && availableAbove > availableBelow;
    availableHeight = opensAbove ? availableAbove : availableBelow;
    if (isExcelFilterMenu) {
      menuHeight = Math.max(0, Math.min(desiredHeight, availableHeight));
      this.filterMenu.style.height = Math.floor(menuHeight) + 'px';
    }

    preferredLeft = isExcelFilterMenu ?
      headerRect.left :
      anchorRect.left - menuWidth + anchorRect.width + 4;
    preferredTop = opensAbove ? aboveBottom - menuHeight : belowTop;
    left = Math.max(visibleLeft, Math.min(preferredLeft, visibleRight - menuWidth));
    top = Math.max(visibleTop, Math.min(preferredTop, visibleBottom - menuHeight));
    if (!isExcelFilterMenu) {
      left -= rootRect.left;
      top -= rootRect.top;
    }
    this.filterMenu.style.left = left + 'px';
    this.filterMenu.style.top = top + 'px';
  };

  FabGrid.prototype.hideFilterMenu = function() {
    if (this.filterMenuAnchor) {
      this.filterMenuAnchor.setAttribute('aria-expanded', 'false');
    }
    if (this.filterMenu) {
      this.filterMenu.style.display = 'none';
      this.filterMenu.innerHTML = '';
    }
    this.restoreFilterMenu();
    this.filterMenuColumn = null;
    this.filterMenuAnchor = null;
    this.excelFilterDraft = null;
    this.syncPopupDocumentEvents();
  };

  FabGrid.prototype.isFilterMenuOpen = function() {
    return !!(this.filterMenu && this.filterMenu.style.display === 'block');
  };

  FabGrid.prototype.toggleColumnChooser = function(anchor) {
    if (this.isColumnChooserOpen()) {
      this.hideColumnChooser();
      return;
    }
    this.showColumnChooser(anchor);
  };

  FabGrid.prototype.showColumnChooser = function(anchor) {
    if (!this.columnChooser || !anchor) {
      return;
    }
    this.hideFilterMenu();
    this.columnChooserAnchor = anchor;
    this.renderColumnChooser();
    this.columnChooser.style.display = 'grid';
    this.positionColumnChooser(anchor);
    this.renderColumnChooserTrigger();
    this.syncPopupDocumentEvents();
  };

  FabGrid.prototype.renderColumnChooser = function() {
    var fragment;
    var item;
    var check;
    var label;
    var column;
    var columnCount;
    var rowsPerColumn;
    var i;
    if (!this.columnChooser) {
      return;
    }
    fragment = document.createDocumentFragment();
    columnCount = this.root && this.root.clientWidth <= 640 ? 2 : 4;
    rowsPerColumn = Math.ceil(this.columns.length / columnCount);
    this.columnChooser.style.gridTemplateRows = 'repeat(' + rowsPerColumn + ', max-content)';
    for (i = 0; i < this.columns.length; i += 1) {
      column = this.columns[i];
      item = document.createElement('label');
      check = document.createElement('input');
      label = document.createElement('span');
      item.className = 'fg-column-chooser-item';
      check.className = 'fg-column-chooser-check';
      check.type = 'checkbox';
      check.checked = column.visible !== false;
      check.setAttribute('data-column-index', i);
      label.className = 'fg-column-chooser-label';
      label.textContent = this.getHeaderCellText(column) || column.binding || String(i + 1);
      item.appendChild(check);
      item.appendChild(label);
      fragment.appendChild(item);
    }
    this.columnChooser.innerHTML = '';
    this.columnChooser.appendChild(fragment);
  };

  FabGrid.prototype.positionColumnChooser = function(anchor) {
    var rootRect;
    var anchorRect;
    var panelWidth;
    var panelHeight;
    var left;
    var top;
    if (!this.columnChooser || !anchor || this.columnChooser.style.display !== 'grid') {
      return;
    }
    rootRect = this.root.getBoundingClientRect();
    anchorRect = anchor.getBoundingClientRect();
    panelWidth = this.columnChooser.offsetWidth;
    panelHeight = this.columnChooser.offsetHeight;
    left = anchorRect.left - rootRect.left + 2;
    top = anchorRect.bottom - rootRect.top + 2;
    left = Math.max(2, Math.min(left, rootRect.width - panelWidth - 2));
    top = Math.max(2, Math.min(top, rootRect.height - panelHeight - 2));
    this.columnChooser.style.left = left + 'px';
    this.columnChooser.style.top = top + 'px';
  };

  FabGrid.prototype.hideColumnChooser = function() {
    var trigger;
    if (this.columnChooser) {
      this.columnChooser.style.display = 'none';
      this.columnChooser.innerHTML = '';
    }
    this.columnChooserAnchor = null;
    trigger = this.rowHeaderTop && this.rowHeaderTop.querySelector('.fg-column-chooser-trigger');
    if (trigger) {
      trigger.setAttribute('aria-expanded', 'false');
    }
    this.syncPopupDocumentEvents();
  };

  FabGrid.prototype.isColumnChooserOpen = function() {
    return !!(this.columnChooser && this.columnChooser.style.display === 'grid');
  };

  FabGrid.prototype.handleColumnChooserChange = function(event) {
    var check = closest(event.target, 'fg-column-chooser-check');
    var columnIndex;
    if (!check) {
      return;
    }
    columnIndex = toNumber(check.getAttribute('data-column-index'), -1);
    if (!this.setColumnVisible(this.columns[columnIndex], check.checked)) {
      return;
    }
    this.renderColumnChooser();
    this.positionColumnChooser(this.columnChooserAnchor);
  };

  FabGrid.prototype.handleFilterMenuClick = function(event) {
    var excelAction = closest(event.target, 'fg-excel-filter-button');
    var item = closest(event.target, 'fg-filter-menu-item') || this.getFilterMenuItemAtEvent(event);
    var operator;
    var colIndex;
    var column;
    if (this.isTopLeftMenuOpen() && !closest(event.target, 'fg-top-left-menu')) {
      this.hideTopLeftMenu();
    }
    if (this.isFilterMenuOpen() &&
      !closest(event.target, 'fg-filter-menu') &&
      !closest(event.target, 'fg-filter-icon')) {
      this.hideFilterMenu();
    }
    if (this.isColumnChooserOpen() &&
      !closest(event.target, 'fg-column-chooser') &&
      !closest(event.target, 'fg-column-chooser-trigger')) {
      this.hideColumnChooser();
    }
    if (excelAction) {
      event.preventDefault();
      event.stopPropagation();
      if (event.type === 'click') {
        this.handleExcelFilterMenuAction(excelAction);
      }
      return;
    }
    if (!item) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    operator = item.getAttribute('data-operator') || '';
    colIndex = toNumber(item.getAttribute('data-col'), -1);
    column = this.visibleColumns[colIndex] || this.filterMenuColumn;
    if (!column) {
      this.hideFilterMenu();
      return;
    }
    this.selectFilterMenuOperator(column, operator, event);
  };

  FabGrid.prototype.handleExcelFilterMenuAction = function(target) {
    var action = target.getAttribute('data-excel-action') || '';
    var draft = this.excelFilterDraft;
    var selectedValues = [];
    var valueItems;
    var selected;
    var i;
    if (!draft || !draft.column) {
      this.hideFilterMenu();
      return;
    }
    if (action === 'cancel') {
      this.hideFilterMenu();
      return;
    }
    if (action === 'clear') {
      this.clearExcelFilter(draft.column);
      return;
    }
    if (action !== 'apply') {
      return;
    }
    valueItems = draft.truncated ? this.getExcelFilterValueItems(draft.column, Infinity) : draft.valueItems;
    for (i = 0; i < valueItems.length; i += 1) {
      if (!matchesExcelFilterSearch(valueItems[i], draft.search)) {
        continue;
      }
      selected = Object.prototype.hasOwnProperty.call(draft.selectedKeys, valueItems[i].key) ?
        draft.selectedKeys[valueItems[i].key] === true : draft.defaultSelected === true;
      if (selected) {
        selectedValues.push(valueItems[i].value);
      }
    }
    if (selectedValues.length === valueItems.length) {
      this.clearExcelFilter(draft.column);
      return;
    }
    this.setExcelFilter(draft.column, {
      type: 'values',
      values: selectedValues
    });
  };

  FabGrid.prototype.handleExcelFilterMenuInput = function(event) {
    var draft = this.excelFilterDraft;
    var target = event.target;
    var index;
    var item;
    var visibleItems;
    var check;
    var i;
    if (!draft || !target) {
      return;
    }
    if (hasClass(target, 'fg-excel-filter-search')) {
      draft.search = target.value;
      this.filterExcelValueList(target.value);
      return;
    }
    if (hasClass(target, 'fg-excel-filter-value-check')) {
      index = toNumber(target.getAttribute('data-value-index'), -1);
      item = draft.valueItems[index];
      if (item) {
        draft.selectedKeys[item.key] = target.checked === true;
      }
      this.syncExcelFilterSelectAllState();
      return;
    }
    if (!hasClass(target, 'fg-excel-filter-select-all-check')) {
      return;
    }
    visibleItems = this.filterMenu.querySelectorAll('.fg-excel-filter-value-item');
    for (i = 0; i < visibleItems.length; i += 1) {
      if (visibleItems[i].style.display === 'none') {
        continue;
      }
      check = visibleItems[i].querySelector('.fg-excel-filter-value-check');
      index = toNumber(visibleItems[i].getAttribute('data-value-index'), -1);
      item = draft.valueItems[index];
      if (check && item) {
        check.checked = target.checked === true;
        draft.selectedKeys[item.key] = target.checked === true;
      }
    }
    this.syncExcelFilterSelectAllState();
  };

  FabGrid.prototype.selectFilterMenuOperator = function(column, operator, event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (!column) {
      this.hideFilterMenu();
      return;
    }
    this.setColumnSearchOperator(column, operator);
  };

  FabGrid.prototype.getFilterMenuItemAtEvent = function(event) {
    var x;
    var y;
    var element;
    var items;
    var rect;
    var i;
    if (!this.isFilterMenuOpen() || event.clientX == null || event.clientY == null) {
      return null;
    }
    x = event.clientX;
    y = event.clientY;
    if (document.elementFromPoint) {
      element = document.elementFromPoint(x, y);
      element = closest(element, 'fg-filter-menu-item');
      if (element) {
        return element;
      }
    }
    items = this.filterMenu.querySelectorAll('.fg-filter-menu-item');
    for (i = 0; i < items.length; i += 1) {
      rect = items[i].getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        return items[i];
      }
    }
    return null;
  };

  FabGrid.prototype.handleHeaderSearchBeforeInput = function(event) {
    var input = closest(event.target, 'fg-header-search-input');
    var colIndex;
    var column;
    var config;
    var text;
    if (!input || event.isComposing || event.data == null) {
      return;
    }
    colIndex = toNumber(input.getAttribute('data-col'), -1);
    column = this.visibleColumns[colIndex];
    if (!column) {
      return;
    }
    config = getColumnEditorConfig(column);
    text = String(event.data);
    if ((isDateLikeEditorType(config.type) || config.type === 'time') && /[^0-9]/.test(text)) {
      event.preventDefault();
    }
  };

  FabGrid.prototype.handleHeaderSearchInput = function(event) {
    var input = closest(event.target, 'fg-header-search-input');
    var colIndex;
    var column;
    var selectionStart;
    var selectionEnd;
    var config;
    var mask;
    var formatted;
    var key;
    var color;
    var value;
    if (!input || event.isComposing === true) {
      if (input) {
        this.updateHeaderSearchClearButton(input);
      }
      return;
    }
    colIndex = toNumber(input.getAttribute('data-col'), -1);
    column = this.visibleColumns[colIndex];
    if (!column) {
      return;
    }
    config = getColumnEditorConfig(column);
    mask = getEditorMask(column);
    if (mask) {
      formatted = formatMaskText(input.value, { mask: mask });
      if (formatted !== input.value) {
        input.value = formatted;
        input.setSelectionRange(formatted.length, formatted.length);
      }
    } else if (isDateLikeEditorType(config.type)) {
      formatted = sanitizeDateEditorText(input.value);
      if (formatted !== input.value) {
        input.value = formatted;
        input.setSelectionRange(formatted.length, formatted.length);
      }
    }
    this.updateHeaderSearchClearButton(input);
    if (this.dateboxTarget && this.dateboxTarget.type === 'search' && this.dateboxTarget.input === input) {
      this.syncDateboxPanelToTarget(this.dateboxTarget);
      if (this.isDateboxPanelOpen()) {
        this.renderDateboxPanel();
      }
    }
    if (this.comboboxTarget && this.comboboxTarget.type === 'search' && this.comboboxTarget.input === input && this.isComboboxPanelOpen()) {
      this.renderComboboxPanel(false);
      this.setComboboxActiveIndex(this.getComboboxInitialActiveIndex());
      this.positionHeaderSearchComboboxPanel(input);
    }
    if (this.colorTarget && this.colorTarget.type === 'search' && this.colorTarget.input === input && this.isColorPanelOpen()) {
      color = normalizeColorValue(input.value);
      if (color && this.colorPopup && !this.colorPopup.dragState) {
        this.colorPopup.setValue(input.value);
        this.positionHeaderSearchColorPanel(input);
      }
    }
    selectionStart = input.selectionStart;
    selectionEnd = input.selectionEnd;
    key = getColumnSearchKey(column);
    value = String(input.value || '').trim();
    if (value) {
      this.columnSearchValues[key] = value;
    } else {
      delete this.columnSearchValues[key];
    }
    this.updateColumnSearchState();
    this.scheduleHeaderSearch(colIndex, selectionStart, selectionEnd);
  };

  FabGrid.prototype.handleHeaderSearchCompositionStart = function(event) {
    if (closest(event.target, 'fg-header-search-input')) {
      this.headerSearchComposing = true;
      this.cancelHeaderSearchTimer();
    }
  };

  FabGrid.prototype.handleHeaderSearchCompositionEnd = function(event) {
    if (closest(event.target, 'fg-header-search-input')) {
      this.headerSearchComposing = false;
      this.handleHeaderSearchInput(event);
    }
  };

  FabGrid.prototype.handleHeaderSearchIconClick = function(event, button) {
    var colIndex = toNumber(button.getAttribute('data-col'), -1);
    var column = this.visibleColumns[colIndex];
    var icons;
    var iconIndex;
    var iconConfig;
    var handler;
    var input;
    var result;
    if (!column) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    icons = getColumnSearchIconConfigs(column);
    //2026.10.22 by codex, clear through the single-column filter pipeline and cancel pending searches.
    if (button.classList.contains('fg-header-search-clear')) {
      input = this.header.querySelector('.fg-header-search-input[data-col="' + colIndex + '"]');
      if (this.dateboxTarget && this.dateboxTarget.input === input) {
        this.hideDateboxPanel();
      }
      if (this.comboboxTarget && this.comboboxTarget.input === input) {
        this.hideComboboxPanel();
      }
      if (this.colorTarget && this.colorTarget.input === input) {
        this.hideColorPanel();
      }
      if (input) {
        input.value = '';
        this.updateHeaderSearchClearButton(input);
      }
      this.setColumnSearch(column, '');
      this.focusHeaderSearchInput(colIndex, 0, 0);
      return;
    }
    iconIndex = toNumber(button.getAttribute('data-icon-index'), -1);
    iconConfig = icons[iconIndex];
    handler = iconConfig && iconConfig.onClick;
    input = this.header.querySelector('.fg-header-search-input[data-col="' + colIndex + '"]');
    if (iconConfig && iconConfig.builtin === 'date') {
      this.showHeaderSearchDateboxPanel(input, column);
      return;
    }
    if (iconConfig && iconConfig.builtin === 'combo') {
      this.showHeaderSearchComboboxPanel(input, column, true);
      return;
    }
    if (iconConfig && iconConfig.builtin === 'color') {
      if (this.isColorPanelOpen() && this.colorTarget && this.colorTarget.input === input) {
        this.hideColorPanel();
      } else {
        this.showHeaderSearchColorPanel(input, column);
      }
      return;
    }
    if (typeof handler === 'function') {
      result = handler.call(this, this.createHeaderSearchIconArgs(event, button, input, column, iconConfig, iconIndex));
    }
    if (result !== false && (!iconConfig || iconConfig.keepFocus !== false) && input) {
      input.focus();
    }
  };

  FabGrid.prototype.createHeaderSearchIconArgs = function(event, button, input, column, iconConfig, iconIndex) {
    return {
      grid: this,
      column: column,
      col: column && typeof column._index === 'number' ? column._index : -1,
      viewCol: column ? column._viewIndex : -1,
      input: input || null,
      editor: input || null,
      value: input ? input.value : '',
      text: input ? input.value : '',
      button: button,
      icon: iconConfig || null,
      iconIndex: iconIndex == null ? -1 : iconIndex,
      icons: column ? getColumnSearchIconConfigs(column) : [],
      event: event
    };
  };

  FabGrid.prototype.handleHeaderSearchKeyDown = function(event, input) {
    var colIndex;
    var column;
    var direction;
    var nextCol;
    if (this.headerSearchComposing === true || event.isComposing === true ||
      event.keyCode === 229 || event.which === 229) {
      return false;
    }
    if (this.handleMaskedHeaderSearchDelete(event, input)) {
      return true;
    }
    colIndex = toNumber(input.getAttribute('data-col'), -1);
    column = this.visibleColumns[colIndex];
    if (this.handleDateboxKeyDown(event, input, column)) {
      return true;
    }
    if (this.handleHeaderSearchComboboxKeyDown(event, input)) {
      return true;
    }
    if (this.handleHeaderSearchColorKeyDown(event, input)) {
      return true;
    }
    if (this.handleHeaderSearchRowNavigation(event, colIndex)) {
      return true;
    }
    if (event.key !== 'Enter' && event.key !== 'Tab') {
      return false;
    }
    if (colIndex < 0) {
      return false;
    }
    event.preventDefault();
    event.stopPropagation();
    this.normalizeHeaderSearchComboboxText(input, column);
    direction = event.shiftKey ? -1 : 1;
    nextCol = colIndex + direction;
    if (nextCol < 0 || nextCol >= this.visibleColumns.length) {
      this.focusHeaderSearchInput(colIndex);
    } else {
      this.moveHeaderSearchFocus(colIndex, direction);
    }
    return true;
  };

  FabGrid.prototype.handleHeaderSearchRowNavigation = function(event, searchCol) {
    var direction;
    var currentRow;
    var targetRow;
    var col;
    if ((event.key !== 'ArrowDown' && event.key !== 'ArrowUp') ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      !this.options ||
      getActiveFilterMode(this.options) !== 'searchRow' ||
      !this.view || !this.view.length) {
      return false;
    }
    direction = event.key === 'ArrowDown' ? 1 : -1;
    currentRow = this.selection ? this.selection.row : 0;
    col = searchCol >= 0 ? searchCol : this.selection ? this.selection.col : 0;
    targetRow = direction > 0 ?
      currentRow :
      Math.max(0, Math.min(this.view.length - 1, currentRow + direction));
    event.preventDefault();
    event.stopPropagation();
    if (targetRow !== currentRow || !this.selection || this.selection.col !== col) {
      if (this.options.multiSelectRows === true) {
        this._selectVisibleCell(targetRow, col);
      } else {
        this._selectVisibleRow(targetRow, col);
      }
    }
    if (this.selection && this.selection.row === targetRow) {
      this._scrollVisibleIntoView(targetRow, col, {
        directionY: targetRow === currentRow ? 0 : direction
      });
    }
    if (direction > 0 && this.root && typeof this.root.focus === 'function') {
      this.root.focus();
    }
    return true;
  };

  FabGrid.prototype.normalizeHeaderSearchComboboxText = function(input, column) {
    var config;
    var value;
    var text;
    var key;
    if (!input || !column) {
      return;
    }
    config = getColumnEditorConfig(column);
    if (!config || config.type !== 'combo') {
      return;
    }
    value = String(input.value || '').trim();
    if (!value) {
      return;
    }
    text = getComboboxTextByValue(value, config);
    if (text !== input.value) {
      input.value = text;
      key = getColumnSearchKey(column);
      this.columnSearchValues[key] = String(text).trim();
      this.updateColumnSearchState();
    }
  };

  FabGrid.prototype.handleHeaderSearchComboboxKeyDown = function(event, input) {
    var colIndex;
    var column;
    if (!input || event.isComposing || event.keyCode === 229 || event.which === 229) {
      return false;
    }
    colIndex = toNumber(input.getAttribute('data-col'), -1);
    column = this.visibleColumns[colIndex];
    if (!column || getColumnEditorConfig(column).type !== 'combo') {
      return false;
    }
    if ((event.key === 'ArrowDown' && (event.altKey || event.metaKey)) || event.key === 'F4') {
      event.preventDefault();
      if (!this.isComboboxPanelOpen() || !this.comboboxTarget || this.comboboxTarget.input !== input) {
        this.showHeaderSearchComboboxPanel(input, column, true);
      }
      return true;
    }
    if (!this.isComboboxPanelOpen() || !this.comboboxTarget || this.comboboxTarget.input !== input) {
      return false;
    }
    return this.comboPopup.handleKeyDown(event, { wrap: false });
  };

  FabGrid.prototype.handleHeaderSearchColorKeyDown = function(event, input) {
    var colIndex;
    var column;
    if (!input) {
      return false;
    }
    colIndex = toNumber(input.getAttribute('data-col'), -1);
    column = this.visibleColumns[colIndex];
    if (!column || getColumnEditorConfig(column).type !== 'color') {
      return false;
    }
    if (event.key === 'ArrowDown' && event.altKey) {
      event.preventDefault();
      this.showHeaderSearchColorPanel(input, column);
      return true;
    }
    if (event.key === 'Escape' && this.isColorPanelOpen() && this.colorTarget && this.colorTarget.input === input) {
      event.preventDefault();
      this.hideColorPanel();
      input.focus();
      return true;
    }
    return false;
  };

  FabGrid.prototype.handleMaskedHeaderSearchDelete = function(event, input) {
    var colIndex;
    var column;
    var mask;
    var raw;
    var start;
    var end;
    var deleteStart;
    var deleteEnd;
    var nextRaw;
    var nextText;
    var nextCaret;
    if (!input || (event.key !== 'Backspace' && event.key !== 'Delete')) {
      return false;
    }
    colIndex = toNumber(input.getAttribute('data-col'), -1);
    column = this.visibleColumns[colIndex];
    mask = getEditorMask(column);
    if (!column || !mask) {
      return false;
    }
    event.preventDefault();
    event.stopPropagation();
    start = input.selectionStart == null ? input.value.length : input.selectionStart;
    end = input.selectionEnd == null ? start : input.selectionEnd;
    raw = extractMaskCharacters(input.value, mask);
    deleteStart = countMaskCharactersBeforeCaret(input.value, mask, start);
    deleteEnd = countMaskCharactersBeforeCaret(input.value, mask, end);
    if (start === end) {
      if (event.key === 'Backspace') {
        if (deleteStart <= 0) {
          return true;
        }
        deleteStart -= 1;
      } else if (deleteStart >= raw.length) {
        return true;
      } else {
        deleteEnd += 1;
      }
    }
    nextRaw = raw.slice(0, deleteStart) + raw.slice(deleteEnd);
    nextText = applyMask(nextRaw, mask);
    nextCaret = getMaskCaretPosition(nextText, mask, deleteStart);
    input.value = nextText;
    input.setSelectionRange(nextCaret, nextCaret);
    this.handleHeaderSearchInput({ target: input });
    return true;
  };

  FabGrid.prototype.moveHeaderSearchFocus = function(colIndex, direction) {
    var nextCol = colIndex + direction;
    var nextInput;
    if (nextCol < 0 || nextCol >= this.visibleColumns.length) {
      return;
    }
    this.scrollHeaderSearchColumnIntoView(nextCol, direction);
    this.render();
    nextInput = this.header.querySelector('.fg-header-search-input[data-col="' + nextCol + '"]');
    if (nextInput && nextInput.value) {
      this.requestHeaderSearchFocus(nextCol, 0, nextInput.value.length);
    } else {
      this.requestHeaderSearchFocus(nextCol);
    }
  };

  FabGrid.prototype.scrollHeaderSearchColumnIntoView = function(col, direction) {
    var column = this.visibleColumns[col];
    var viewportWidth;
    var scrollLeft;
    var columnLeft;
    var columnRight;
    var margin = 12;
    if (!column || col < this.frozenColumns || col >= this.scrollableColumnEnd) {
      return;
    }
    viewportWidth = Math.max(0, this.bodyScroll.clientWidth - this.getFixedLeftWidth() - this.frozenWidth - this.frozenRightWidth);
    scrollLeft = this.bodyScroll.scrollLeft;
    columnLeft = column._left - this.frozenWidth;
    columnRight = columnLeft + column._width;
    if (direction > 0 && columnRight + margin > scrollLeft + viewportWidth) {
      this.bodyScroll.scrollLeft = Math.max(0, columnRight - viewportWidth + margin);
    } else if (direction < 0 && columnLeft - margin < scrollLeft) {
      this.bodyScroll.scrollLeft = Math.max(0, columnLeft - margin);
    } else if (columnLeft < scrollLeft) {
      this.bodyScroll.scrollLeft = Math.max(0, columnLeft);
    } else if (columnRight > scrollLeft + viewportWidth) {
      this.bodyScroll.scrollLeft = Math.max(0, columnRight - viewportWidth);
    }
  };

  FabGrid.prototype.getActiveHeaderSearchInput = function() {
    var active = document.activeElement;
    if (!active || !this.header || !this.header.contains(active)) {
      return null;
    }
    return closest(active, 'fg-header-search-input');
  };

  FabGrid.prototype.captureActiveHeaderSearchFocus = function() {
    var input = this.getActiveHeaderSearchInput();
    var colIndex;
    if (!input) {
      return false;
    }
    colIndex = toNumber(input.getAttribute('data-col'), -1);
    if (colIndex < 0) {
      return false;
    }
    this.headerSearchFocusRequest = {
      col: colIndex,
      selectionStart: input.selectionStart,
      selectionEnd: input.selectionEnd,
      attempts: 1
    };
    return true;
  };

  FabGrid.prototype.focusInitialHeaderSearchInput = function() {
    if (this.disposed ||
      !this.options ||
      getActiveFilterMode(this.options) !== 'searchRow' ||
      !this.visibleColumns ||
      !this.visibleColumns.length) {
      return false;
    }
    return this.focusHeaderSearchInput(this.visibleColumns[0]._viewIndex);
  };

  FabGrid.prototype.focusHeaderSearchInput = function(colIndex, selectionStart, selectionEnd) {
    var input = this.header.querySelector('.fg-header-search-input[data-col="' + colIndex + '"]');
    if (!input) {
      return false;
    }
    this.headerScroll.scrollLeft = 0;
    try {
      input.focus({ preventScroll: true });
    } catch (error) {
      input.focus();
    }
    this.headerScroll.scrollLeft = 0;
    if (selectionStart != null && input.setSelectionRange) {
      input.setSelectionRange(selectionStart, selectionEnd == null ? selectionStart : selectionEnd);
    }
    return true;
  };

  FabGrid.prototype.focusHeaderSearchInputLater = function(colIndex, selectionStart, selectionEnd) {
    this.requestHeaderSearchFocus(colIndex, selectionStart, selectionEnd);
  };

  FabGrid.prototype.requestHeaderSearchFocus = function(colIndex, selectionStart, selectionEnd) {
    this.headerSearchFocusRequest = {
      col: colIndex,
      selectionStart: selectionStart,
      selectionEnd: selectionEnd,
      attempts: 4
    };
    this.restoreHeaderSearchFocus();
    this.scheduleHeaderSearchFocusRestore();
  };

  FabGrid.prototype.scheduleHeaderSearchFocusRestore = function() {
    var self = this;
    if (this.headerSearchFocusRaf || !this.headerSearchFocusRequest || this.disposed) {
      return;
    }
    this.headerSearchFocusRaf = window.requestAnimationFrame(function() {
      self.headerSearchFocusRaf = 0;
      self.restoreHeaderSearchFocus();
      if (self.headerSearchFocusRequest) {
        self.scheduleHeaderSearchFocusRestore();
      }
    });
  };

  FabGrid.prototype.restoreHeaderSearchFocus = function() {
    var request = this.headerSearchFocusRequest;
    if (!request) {
      return;
    }
    this.focusHeaderSearchInput(request.col, request.selectionStart, request.selectionEnd);
    request.attempts -= 1;
    if (request.attempts <= 0) {
      this.headerSearchFocusRequest = null;
    }
  };

  FabGrid.prototype.updateColumnSearchState = function() {
    var key;
    this.hasColumnSearch = false;
    for (key in this.columnSearchValues) {
      if (Object.prototype.hasOwnProperty.call(this.columnSearchValues, key) && String(this.columnSearchValues[key] || '').trim()) {
        this.hasColumnSearch = true;
        return;
      }
    }
  };
}
