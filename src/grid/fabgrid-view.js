export function applyHeaderCellStyle(targetStyle, customStyle) {
  var key;
  var value;
  if (!targetStyle || !customStyle) {
    return;
  }
  for (key in customStyle) {
    if (!Object.prototype.hasOwnProperty.call(customStyle, key)) {
      continue;
    }
    value = customStyle[key];
    if (value == null) {
      continue;
    }
    if ((key.indexOf('-') >= 0 || key.indexOf('--') === 0) && typeof targetStyle.setProperty === 'function') {
      targetStyle.setProperty(key, String(value));
    } else {
      targetStyle[key] = String(value);
    }
  }
}

export function getSizeLayerWidth(fixedLeftWidth, frozenWidth, scrollableWidth, frozenRightWidth) {
  return Math.max(0, fixedLeftWidth + frozenWidth + scrollableWidth + frozenRightWidth);
}

export function getSizeLayerHeight(totalHeight, footerHeight, horizontalOverlayInset) {
  return Math.max(0, totalHeight + footerHeight + horizontalOverlayInset);
}

export function installFabGridView(FabGrid, context) {
  var CellType = context.CellType;
  var DEFAULT_OPTIONS = context.DEFAULT_OPTIONS;
  var clamp = context.clamp;
  var closest = context.closest;
  var escapeHtml = context.escapeHtml;
  var findColumnByOffset = context.findColumnByOffset;
  var formatMaskText = context.formatMaskText;
  var formatNumberDisplayText = context.formatNumberDisplayText;
  var getByBinding = context.getByBinding;
  var getColumnEditorConfig = context.getColumnEditorConfig;
  var getColumnSearchIconConfigs = context.getColumnSearchIconConfigs;
  var getColumnSearchKey = context.getColumnSearchKey;
  var getColumnSearchOperatorSymbol = context.getColumnSearchOperatorSymbol;
  var getActiveFilterMode = context.getActiveFilterMode;
  var getComboboxTextByValue = context.getComboboxTextByValue;
  var getEditorMask = context.getEditorMask;
  var getExplicitEditorMask = context.getExplicitEditorMask;
  var getIconConfigWidth = context.getIconConfigWidth;
  var getMaskOptions = context.getMaskOptions;
  var getNumberPrecision = context.getNumberPrecision;
  var hasClass = context.hasClass;
  var hasExcelFilterEntries = context.hasExcelFilterEntries;
  var isDateLikeEditorType = context.isDateLikeEditorType;
  var measureNativeScrollbarGutters = context.measureNativeScrollbarGutters;
  var normalizeClassName = context.normalizeClassName;
  var normalizeColorValue = context.normalizeColorValue;
  var normalizeColumnSearchOperator = context.normalizeColumnSearchOperator;
  var normalizeAlternatingRowStep = context.normalizeAlternatingRowStep;
  var normalizeGridOptions = context.normalizeGridOptions;
  var normalizeJustifyContent = context.normalizeJustifyContent;
  var normalizeNonNegativeInteger = context.normalizeNonNegativeInteger;
  var normalizeNumberValue = context.normalizeNumberValue;
  var normalizePositiveNumber = context.normalizePositiveNumber;
  var normalizeTextAlign = context.normalizeTextAlign;
  var shouldUseThousandsSeparator = context.shouldUseThousandsSeparator;
  var toNumber = context.toNumber;
  var trimText = context.trimText;
  var CELL_TEMPLATE_LAYOUT_STYLES = {
    position: true,
    inset: true,
    'inset-block': true,
    'inset-block-end': true,
    'inset-block-start': true,
    'inset-inline': true,
    'inset-inline-end': true,
    'inset-inline-start': true,
    top: true,
    right: true,
    bottom: true,
    left: true,
    width: true,
    'min-width': true,
    'max-width': true,
    height: true,
    'min-height': true,
    'max-height': true,
    transform: true,
    translate: true,
    rotate: true,
    scale: true,
    'box-sizing': true
  };

  //2026.11.27 by codex, Integrate opt-in viewport row measurement and retain fixed-height defaults.
  function rowAt(offsets, position) {
    var low = 0;
    var high = offsets.length - 1;
    while (low < high) {
      var middle = Math.floor((low + high + 1) / 2);
      if (offsets[middle] <= position) low = middle;
      else high = middle - 1;
    }
    return low;
  }

  FabGrid.prototype.prepareAutoRowHeights = function() {
    if (this.options.autoRowHeights !== true) return null;
    var previous = this._autoRowHeightState;
    var columns = this.visibleColumns || [];
    var font = this.root ? window.getComputedStyle(this.root).font : '';
    var signature = font + '|' + columns.map(function(column) {
      return column._index + ':' + column._width + ':' + column.wordWrap;
    }).join('|');
    var base = Number(this.options.rowHeight) || 31;
    if (previous && previous.view === this.view && previous.signature === signature && previous.base === base) return previous;
    var cache = previous && previous.signature === signature && previous.source === this.source
      ? previous.cache : new Map();
    var state = {
      view: this.view, source: this.source, signature: signature, base: base,
      cache: cache, heights: [], offsets: [0],
      measurements: previous ? previous.measurements : 0
    };
    for (var index = 0; index < this.view.length; index++) {
      var cells = cache.get(this.view[index]);
      var height = base;
      for (var col = 0; cells && col < columns.length; col++) {
        var measured = cells[columns[col]._index];
        if (measured) height = Math.max(height, measured.height);
      }
      state.heights.push(height);
      state.offsets.push(state.offsets[index] + height);
    }
    this._autoRowHeightState = state;
    return state;
  };

  FabGrid.prototype.getAutoRowHeightState = function() {
    var state = this._autoRowHeightState;
    return state && state.view === this.view ? state : this.prepareAutoRowHeights();
  };

  FabGrid.prototype.getRowTop = function(index) {
    if (this.options.autoRowHeights !== true) return index * this.options.rowHeight;
    var state = this.getAutoRowHeightState();
    return state.offsets[Math.max(0, Math.min(index, this.view.length))];
  };

  FabGrid.prototype.getRowHeight = function(index) {
    if (this.options.autoRowHeights !== true) return this.options.rowHeight;
    return this.getAutoRowHeightState().heights[index] || this.options.rowHeight;
  };

  FabGrid.prototype.getRowsHeight = function() {
    return this.getRowTop(this.view.length);
  };

  FabGrid.prototype.getRowIndexAtOffset = function(position) {
    if (this.options.autoRowHeights !== true) return Math.floor(position / this.options.rowHeight);
    return position < 0 ? -1 : rowAt(this.getAutoRowHeightState().offsets, position);
  };

  FabGrid.prototype.getAutoRowRange = function(viewport) {
    var overscan = Math.max(0, Number(this.options.overscanRows) || 0);
    var extra = this.scrollState ? this.scrollState.extraRows || 0 : 0;
    var before = overscan + (this.scrollState && this.scrollState.directionY < 0 ? extra : 0);
    var after = overscan + (this.scrollState && this.scrollState.directionY > 0 ? extra : 0);
    return {
      start: Math.max(0, this.getRowIndexAtOffset(viewport.scrollTop) - before),
      end: Math.min(this.view.length, this.getRowIndexAtOffset(viewport.scrollTop + viewport.contentHeight) + 1 + after)
    };
  };

  FabGrid.prototype.measureAutoRowHeights = function(beforeRender) {
    var state = this.getAutoRowHeightState();
    if (!state || !this.view.length || !this.root.getBoundingClientRect().width) return false;
    var first = Math.max(0, this.getRowIndexAtOffset(this.bodyScroll.scrollTop));
    var last = Math.min(this.view.length, this.getRowIndexAtOffset(this.bodyScroll.scrollTop + this.getScrollableContentHeight()) + 1);
    var pending = [];
    var columns = this.visibleColumns;
    var box = document.createElement('div');
    box.className = 'fg-auto-row-measure';
    box.style.cssText = 'position:absolute;left:-100000px;top:0;visibility:hidden;pointer-events:none;contain:layout style;';
    for (var index = first; index < last; index++) {
      var item = this.view[index];
      if (this.isRowGroup(item)) continue;
      var cells = state.cache.get(item);
      if (!cells) { cells = Object.create(null); state.cache.set(item, cells); }
      for (var col = 0; col < columns.length; col++) {
        var column = columns[col];
        var value = this.getPanelCellData(this.cells, index, column._index, false);
        var key = value && typeof value === 'object' ? JSON.stringify(value) : value;
        if (cells[column._index] && cells[column._index].value === key) continue;
        var existing = beforeRender ? null : this.root.querySelector('.fg-cell[data-row="' + index + '"][data-col="' + col + '"]');
        var clone = existing ? existing.cloneNode(true) : this.createBodyCell(index, col, 'scroll', null);
        if (!clone) continue;
        clone.removeAttribute('data-row');
        clone.removeAttribute('data-col');
        clone.style.position = 'relative';
        clone.style.left = '0';
        clone.style.top = '0';
        clone.style.height = 'auto';
        clone.style.minHeight = '0';
        clone.style.maxHeight = 'none';
        clone.style.display = 'block';
        clone.style.overflow = 'visible';
        clone.querySelectorAll('.fg-cell-maker').forEach(function(maker) {
          maker.style.height = 'auto';
          maker.style.whiteSpace = 'inherit';
        });
        box.appendChild(clone);
        pending.push({cell: clone, cells: cells, column: column._index, value: key});
      }
    }
    if (!pending.length) return false;
    this.root.appendChild(box);
    //2026.11.27 by codex, Batch DOM writes before layout reads and rebuild offsets once per measurement batch.
    try {
      pending.forEach(function(entry) {
        entry.cells[entry.column] = {value: entry.value, height: Math.ceil(entry.cell.getBoundingClientRect().height)};
      });
      state.measurements += pending.length;
    } finally { box.remove(); }
    var changed = false;
    for (var row = first; row < last; row++) {
      var measuredCells = state.cache.get(this.view[row]);
      var rowHeight = state.base;
      for (var c = 0; measuredCells && c < columns.length; c++) {
        var measuredCell = measuredCells[columns[c]._index];
        if (measuredCell) rowHeight = Math.max(rowHeight, measuredCell.height);
      }
      if (rowHeight !== state.heights[row]) { state.heights[row] = rowHeight; changed = true; }
    }
    if (changed) {
      for (var next = first; next < this.view.length; next++) state.offsets[next + 1] = state.offsets[next] + state.heights[next];
    }
    return changed;
  };

  //2026.10.22 by codex, accept finite positive decimal star weights only.
  function getStarColumnWeight(width) {
    var match = typeof width === 'string' && /^\s*((?:\d+(?:\.\d*)?|\.\d+)?)\*\s*$/.exec(width);
    var weight = match ? (match[1] ? Number(match[1]) : 1) : 0;
    return isFinite(weight) && weight > 0 ? weight : 0;
  }

  //2026.10.22 by codex, resolve coupled scrollbar occupancy independently of stale content sizes.
  function getStarSizingViewportWidth(grid, minimumContentWidth) {
    var scroll = grid.bodyScroll;
    var gutters;
    var customGutter;
    var width;
    var height;
    var contentHeight;
    var vertical = false;
    var horizontal = false;
    var i;
    if (!scroll) {
      return 0;
    }
    if (grid.body) {
      grid.syncHeaderLayout();
      grid.body.style.bottom = grid.getPaginationHeight() + 'px';
    }
    width = toNumber(scroll.offsetWidth, scroll.clientWidth);
    height = toNumber(scroll.offsetHeight, scroll.clientHeight);
    gutters = grid.getNativeScrollbarGutters();
    customGutter = grid.root ?
      Math.max(0, parseFloat(window.getComputedStyle(grid.root).getPropertyValue('--fg-scrollbar-size')) || 0) : 0;
    contentHeight = (grid.options.autoRowHeights === true ? grid.getRowsHeight() :
      (grid.view || []).length * grid.options.rowHeight) + grid.getFooterHeight();
    for (i = 0; i < 3; i += 1) {
      horizontal = minimumContentWidth > width - (vertical ? Math.max(gutters.width, customGutter) : 0);
      vertical = contentHeight > height - (horizontal ? Math.max(gutters.height, customGutter) : 0);
    }
    return Math.max(0, width - (vertical ? Math.max(gutters.width, customGutter) : 0));
  }

  //2026.10.22 by codex, distribute remaining pixels while retaining star definitions and global limits.
  function resolveStarColumnWidths(grid, columns) {
    var stars = [];
    var fixedWidth = 0;
    var minimum = Math.ceil(grid.options.columnMinWidth);
    var maximumWeight = 0;
    var totalWeight = 0;
    var remaining;
    var weight;
    var column;
    var i;
    var used = 0;
    var cumulativeWeight = 0;
    var boundary;
    for (i = 0; i < columns.length; i += 1) {
      column = columns[i];
      weight = getStarColumnWeight(column.width);
      if (weight) {
        stars.push({ column: column, weight: weight, index: i });
        maximumWeight = Math.max(maximumWeight, weight);
        column._starSized = true;
      } else {
        if (column._starSized) {
          column._width = Math.max(1, toNumber(column.width, grid.options.columnMinWidth));
          column._starSized = false;
        }
        fixedWidth += column._width;
      }
    }
    grid._hasStarColumns = stars.length > 0;
    if (!stars.length) {
      grid._starSizingLayoutPending = false;
      return;
    }
    grid._starSizingLayoutPending = !grid.bodyScroll;
    fixedWidth += grid.getFixedLeftWidth();
    remaining = Math.max(minimum * stars.length, Math.floor(
      getStarSizingViewportWidth(grid, fixedWidth + minimum * stars.length) - fixedWidth
    ));
    for (i = 0; i < stars.length; i += 1) {
      stars[i].weight /= maximumWeight;
      totalWeight += stars[i].weight;
    }
    stars.sort(function(a, b) { return a.weight - b.weight || a.index - b.index; });
    for (i = 0; i < stars.length; i += 1) {
      if (remaining * (stars[i].weight / totalWeight) >= minimum) {
        break;
      }
      stars[i].column._width = minimum;
      remaining -= minimum;
      totalWeight -= stars[i].weight;
    }
    for (; i < stars.length; i += 1) {
      cumulativeWeight += stars[i].weight;
      boundary = i === stars.length - 1 ? remaining : Math.floor(remaining * (cumulativeWeight / totalWeight));
      stars[i].column._width = boundary - used;
      used = boundary;
    }
  }

  function captureCellInlineStyle(style) {
    var declarations = Object.create(null);
    var order = [];
    var i;
    var name;
    for (i = 0; i < style.length; i += 1) {
      name = style.item(i);
      order.push(name);
      declarations[name] = {
        value: style.getPropertyValue(name),
        priority: style.getPropertyPriority(name)
      };
    }
    return {
      cssText: style.cssText,
      declarations: declarations,
      order: order
    };
  }

  function restoreCellTemplateStyle(cell, originalStyle) {
    var currentStyle = captureCellInlineStyle(cell.style);
    var customStyles = [];
    var original;
    var current;
    var name;
    var i;
    for (i = 0; i < currentStyle.order.length; i += 1) {
      name = currentStyle.order[i];
      if (CELL_TEMPLATE_LAYOUT_STYLES[name]) {
        continue;
      }
      original = originalStyle.declarations[name];
      current = currentStyle.declarations[name];
      if (!original || original.value !== current.value || original.priority !== current.priority) {
        customStyles.push({
          name: name,
          value: current.value,
          priority: current.priority
        });
      }
    }
    cell.style.cssText = originalStyle.cssText;
    for (i = 0; i < customStyles.length; i += 1) {
      cell.style.setProperty(customStyles[i].name, customStyles[i].value, customStyles[i].priority);
    }
  }

  function findCellTemplateExpressionEnd(source, start) {
    var depth = 1;
    var quote = '';
    var escaped = false;
    var i;
    var character;
    for (i = start; i < source.length; i += 1) {
      character = source.charAt(i);
      if (quote) {
        if (escaped) {
          escaped = false;
        } else if (character === '\\') {
          escaped = true;
        } else if (character === quote) {
          quote = '';
        }
      } else if (character === '"' || character === "'" || character === '`') {
        quote = character;
      } else if (character === '{') {
        depth += 1;
      } else if (character === '}') {
        depth -= 1;
        if (depth === 0) {
          return i;
        }
      }
    }
    return -1;
  }

  function compileCellTemplateExpression(expression) {
    return new Function(
      'ctx',
      '"use strict"; var value = ctx.value, text = ctx.text, col = ctx.col, row = ctx.row, item = ctx.item; ' +
        'return (' + expression + ');'
    );
  }

  function compileCellTemplateString(template) {
    var source = String(template);
    var parts = [];
    var index = 0;
    var marker;
    var end;
    var expression;
    while (index < source.length) {
      marker = source.indexOf('${', index);
      if (marker < 0) {
        parts.push(source.slice(index));
        break;
      }
      if (marker > index) {
        parts.push(source.slice(index, marker));
      }
      end = findCellTemplateExpressionEnd(source, marker + 2);
      if (end < 0) {
        throw new SyntaxError('Unclosed cellTemplate expression.');
      }
      expression = source.slice(marker + 2, end).trim();
      parts.push(compileCellTemplateExpression(expression));
      index = end + 1;
    }
    if (!source.length) {
      parts.push('');
    }
    return function(ctx) {
      var output = '';
      var value;
      var i;
      for (i = 0; i < parts.length; i += 1) {
        if (typeof parts[i] === 'function') {
          value = parts[i](ctx);
          output += value == null ? '' : String(value);
        } else {
          output += parts[i];
        }
      }
      return output;
    };
  }

  function createCellMakerRenderer(value, fallback) {
    if (typeof value === 'function') {
      return value;
    }
    return compileCellTemplateString(value == null ? fallback : String(value));
  }

  function makeLinkCellTemplate(options) {
    var settings = options || {};
    var textRenderer = createCellMakerRenderer(settings.text, '${text}');
    var hrefRenderer = createCellMakerRenderer(settings.href, '#');
    var titleRenderer = settings.title == null ? null : createCellMakerRenderer(settings.title, '');
    return function(ctx, cell) {
      var ownerDocument = cell && cell.ownerDocument;
      var anchor;
      var href;
      var className;
      var content;
      if (!ownerDocument || typeof ownerDocument.createElement !== 'function') {
        throw new Error('FabGrid.CellMaker.makeLink requires a DOM cell.');
      }
      anchor = ownerDocument.createElement('a');
      href = hrefRenderer(ctx);
      className = trimText('fg-cell-maker ' + (settings.cssClass || settings.className || ''));
      anchor.className = className;
      anchor.href = href == null || href === '' ? '#' : String(href);
      content = textRenderer(ctx);
      anchor.innerHTML = content == null ? '' : String(content);
      if (titleRenderer) {
        anchor.title = String(titleRenderer(ctx) || '');
      }
      if (settings.target) {
        anchor.target = String(settings.target);
      }
      anchor.onclick = function(event) {
        if (typeof settings.click === 'function') {
          event.preventDefault();
          return settings.click(event, ctx);
        }
      };
      cell.textContent = '';
      cell.appendChild(anchor);
      return null;
    };
  }

  FabGrid.CellMaker = {
    makeLink: makeLinkCellTemplate
  };

  FabGrid.prototype.updateLayout = function() {
    var i;
    var j;
    var left = 0;
    var visibleColumns = [];
    var groups = this._columnHeaderGroups || [];
    var group;
    var leaf;
    var frozenCount;
    var frozenRightCount;
    var frozenSourceEnd;
    var frozenRightSourceStart;

    if (this.emit('updatingLayout', {}) === false) {
      return false;
    }
    normalizeGridOptions(this.options);
    this.options.stopNavigation = this._stopNavigation === true;
    frozenSourceEnd = Math.min(
      normalizeNonNegativeInteger(this.options.frozenColumns, 0),
      this.columns.length
    );
    frozenRightSourceStart = Math.max(
      frozenSourceEnd,
      this.columns.length - normalizeNonNegativeInteger(this.options.frozenRightColumns, 0)
    );
    frozenCount = 0;
    frozenRightCount = 0;
    for (i = 0; i < this.columns.length; i += 1) {
      this.columns[i]._index = i;
      if (this.columns[i].visible !== false) {
        visibleColumns.push(this.columns[i]);
        if (i < frozenSourceEnd) {
          frozenCount += 1;
        } else if (i >= frozenRightSourceStart) {
          frozenRightCount += 1;
        }
      }
    }
    this.visibleColumns = visibleColumns;
    this._frozenColumns = frozenCount;
    this._frozenRightColumns = frozenRightCount;
    this.columnOffsets = [];

    for (i = 0; i < visibleColumns.length; i += 1) {
      visibleColumns[i]._viewIndex = i;
    }

    this._visibleColumnHeaderDepth = 1;
    for (i = 0; i < visibleColumns.length; i += 1) {
      this._visibleColumnHeaderDepth = Math.max(
        this._visibleColumnHeaderDepth,
        toNumber(visibleColumns[i]._headerDepth, 0) + 1
      );
    }
    for (i = 0; i < groups.length; i += 1) {
      group = groups[i];
      group._visibleViewStart = -1;
      group._visibleViewEnd = -1;
      for (j = 0; j < group._leaves.length; j += 1) {
        leaf = group._leaves[j];
        if (leaf.visible === false || leaf._viewIndex == null) {
          continue;
        }
        if (group._visibleViewStart < 0 || leaf._viewIndex < group._visibleViewStart) {
          group._visibleViewStart = leaf._viewIndex;
        }
        if (leaf._viewIndex > group._visibleViewEnd) {
          group._visibleViewEnd = leaf._viewIndex;
        }
      }
    }

    resolveStarColumnWidths(this, visibleColumns);
    for (i = 0; i < visibleColumns.length; i += 1) {
      visibleColumns[i]._left = left;
      this.columnOffsets.push(left);
      left += visibleColumns[i]._width;
    }
    this.totalWidth = left;
    this.scrollableColumnEnd = Math.max(frozenCount, visibleColumns.length - frozenRightCount);
    this.frozenWidth = frozenCount > 0 ? visibleColumns[frozenCount - 1]._left + visibleColumns[frozenCount - 1]._width : 0;
    this.frozenRightStartLeft = frozenRightCount > 0 && visibleColumns[this.scrollableColumnEnd] ? visibleColumns[this.scrollableColumnEnd]._left : this.totalWidth;
    this.frozenRightWidth = frozenRightCount > 0 ? this.totalWidth - this.frozenRightStartLeft : 0;
    this.scrollableWidth = Math.max(0, this.totalWidth - this.frozenWidth - this.frozenRightWidth);
    this._layoutReadyForRender = true;
    if (typeof this.refreshInvalidItemRows === 'function') {
      this.refreshInvalidItemRows();
    }
    this.emit('updatedLayout', {});
    return true;
  };

  FabGrid.prototype.resetScroll = function() {
    if (this.bodyScroll) {
      this.bodyScroll.scrollTop = 0;
      this.bodyScroll.scrollLeft = 0;
    }
  };

  FabGrid.prototype.resetVerticalScroll = function() {
    if (this.bodyScroll) {
      this.bodyScroll.scrollTop = 0;
    }
  };

  FabGrid.prototype.scheduleRender = function(scrollOnly) {
    var self = this;
    if (this.isUpdating) {
      this._updatePendingInvalidate = true;
      return;
    }
    if (scrollOnly !== true) {
      this._scheduledRenderScrollOnly = false;
    } else if (this._scheduledRenderScrollOnly == null) {
      this._scheduledRenderScrollOnly = true;
    }
    if (this.raf || this.disposed) {
      return;
    }
    this.raf = requestAnimationFrame(function() {
      var scheduledScrollOnly = self._scheduledRenderScrollOnly === true;
      self.raf = 0;
      self._scheduledRenderScrollOnly = null;
      self.render(true, scheduledScrollOnly);
    });
  };

  FabGrid.prototype.handleScroll = function() {
    if (typeof this._isHostLayoutHidden === 'function' && this._isHostLayoutHidden()) {
      return;
    }
    var previousTop = this.scrollState ? this.scrollState.top : this.bodyScroll.scrollTop;
    var previousLeft = this.scrollState ? this.scrollState.left : this.bodyScroll.scrollLeft;
    var verticalChanged;
    var horizontalChanged;
    this.hideInvalidTip();
    if (this.isFilterMenuOpen()) {
      this.hideFilterMenu();
    }
    if (this.isColumnChooserOpen()) {
      this.hideColumnChooser();
    }
    if (this.isDateboxPanelOpen()) {
      this.hideDateboxPanel();
    }
    if (this.isComboboxPanelOpen()) {
      this.hideComboboxPanel();
    }
    if (this.isColorPanelOpen()) {
      this.hideColorPanel();
    }
    this.updateScrollState();
    verticalChanged = this.bodyScroll.scrollTop !== previousTop;
    horizontalChanged = this.bodyScroll.scrollLeft !== previousLeft;
    if (verticalChanged) {
      this.syncFixedPaneScrollOffset();
      this.updateVerticalScrollbarPosition();
    }
    if (horizontalChanged) {
      this.syncHeaderFooterScrollPosition();
      this.updateHorizontalScrollbarPosition();
    }
    if (this.shouldRenderScrollImmediately(horizontalChanged)) {
      var scrollOnly = this._scheduledRenderScrollOnly !== false;
      if (this.raf) {
        cancelAnimationFrame(this.raf);
        this.raf = 0;
      }
      this._scheduledRenderScrollOnly = null;
      this.render(true, scrollOnly);
    } else if (this.options.syncScrollRender === false) {
      this.scheduleRender(true);
    }
    if (this.editing) {
      this.positionEditor();
    }
    this.emit('scrollPositionChanged', {
      scrollTop: this.bodyScroll.scrollTop,
      scrollLeft: this.bodyScroll.scrollLeft
    });
  };

  FabGrid.prototype.updateScrollState = function() {
    var top = this.bodyScroll ? this.bodyScroll.scrollTop : 0;
    var left = this.bodyScroll ? this.bodyScroll.scrollLeft : 0;
    var rowHeight = Math.max(1, toNumber(this.options.rowHeight, DEFAULT_OPTIONS.rowHeight));
    var maxExtraRows = Math.max(0, toNumber(this.options.fastScrollOverscanRows, 64));
    var rowDelta = Math.ceil(Math.abs(top - this.scrollState.top) / rowHeight);
    var targetExtraRows = Math.min(maxExtraRows, rowDelta * 2);
    if (top > this.scrollState.top) {
      this.scrollState.directionY = 1;
    } else if (top < this.scrollState.top) {
      this.scrollState.directionY = -1;
    }
    this.scrollState.extraRows = Math.max(targetExtraRows, Math.floor(this.scrollState.extraRows * 0.65));
    this.scrollState.top = top;
    this.scrollState.left = left;
  };

  FabGrid.prototype.syncFixedPaneScrollOffset = function() {
    var offset;
    var transform;
    if (!this.bodyScroll) {
      return;
    }
    offset = this.renderedScrollTop - this.bodyScroll.scrollTop;
    transform = offset ? 'translate3d(0,' + offset + 'px,0)' : '';
    this.frozenLayer.style.transform = transform;
    this.frozenRightLayer.style.transform = transform;
    this.rowHeaderLayer.style.transform = transform;
    this.selectionLayer.style.transform = transform;
  };

  FabGrid.prototype.syncHeaderFooterScrollPosition = function() {
    var scrollLeft;
    var transform;
    if (!this.bodyScroll) {
      return;
    }
    this.headerScroll.scrollLeft = 0;
    this.footerScroll.scrollLeft = 0;
    if (this.useScrollLinkedHorizontal) {
      return;
    }
    scrollLeft = this.bodyScroll.scrollLeft;
    transform = scrollLeft ? 'translate3d(' + (-scrollLeft) + 'px,0,0)' : '';
    this.headerCanvas.style.transform = transform;
    this.footerCanvas.style.transform = transform;
  };

  FabGrid.prototype.updateScrollLinkedHorizontalDistance = function() {
    var maxScrollLeft;
    if (!this.useScrollLinkedHorizontal || !this.bodyScroll) {
      return;
    }
    maxScrollLeft = Math.max(0, this.bodyScroll.scrollWidth - this.bodyScroll.clientWidth);
    this.root.style.setProperty('--fg-scroll-linked-horizontal-distance', (-maxScrollLeft) + 'px');
  };

  FabGrid.prototype.scheduleScrollLinkedHorizontalDistanceUpdate = function() {
    var self = this;
    if (!this.useScrollLinkedHorizontal || !this.bodyScroll || this.scrollLinkedHorizontalRaf || this.disposed) {
      return;
    }
    this.scrollLinkedHorizontalRaf = requestAnimationFrame(function() {
      self.scrollLinkedHorizontalRaf = 0;
      if (!self.disposed) {
        self.updateScrollLinkedHorizontalDistance();
      }
    });
  };

  FabGrid.prototype.resetFixedPaneScrollOffset = function() {
    this.renderedScrollTop = this.bodyScroll ? this.bodyScroll.scrollTop : 0;
    this.frozenLayer.style.transform = '';
    this.frozenRightLayer.style.transform = '';
    this.rowHeaderLayer.style.transform = '';
    this.selectionLayer.style.transform = '';
  };

  FabGrid.prototype.reconcileVerticalScrollAfterContentResize = function(metrics, totalHeight) {
    var maxScrollTop;
    var scrollTop;
    if (!this.bodyScroll || !metrics) {
      return false;
    }
    maxScrollTop = Math.max(
      0,
      toNumber(totalHeight, 0) - Math.max(0, toNumber(metrics.contentHeight, 0))
    );
    scrollTop = Math.min(this.bodyScroll.scrollTop, maxScrollTop);
    if (scrollTop !== this.bodyScroll.scrollTop) {
      this.bodyScroll.scrollTop = scrollTop;
    }
    if (scrollTop === metrics.scrollTop) {
      return false;
    }
    metrics.scrollTop = scrollTop;
    this.resetFixedPaneScrollOffset();
    return true;
  };

  FabGrid.prototype.updateVerticalScrollbar = function(metrics, totalHeight, bodyPaneBottom) {
    var footerHeight;
    var scrollbarGutterSize;
    var footerOffsetBottom;
    var trackHeight;
    var contentHeight;
    var maxScrollTop;
    var thumbHeight;
    var maxThumbTop;
    var thumbTop;
    if (!this.verticalScrollbar || !this.verticalScrollbarThumb || !this.bodyScroll) {
      return;
    }
    metrics = metrics || this.getViewportMetrics();
    totalHeight = totalHeight == null ? (this.options.autoRowHeights === true ? this.getRowsHeight() : this.view.length * this.options.rowHeight) : totalHeight;
    scrollbarGutterSize = this.getScrollbarGutterSize();
    if (bodyPaneBottom == null) {
      footerHeight = this.getFooterHeight();
      footerOffsetBottom = footerHeight > 0 && totalHeight < metrics.contentHeight ?
        Math.max(0, metrics.height - scrollbarGutterSize - totalHeight - footerHeight) :
        scrollbarGutterSize;
      bodyPaneBottom = footerOffsetBottom + footerHeight;
    }
    trackHeight = Math.max(0, this.bodyScroll.offsetHeight - bodyPaneBottom);
    contentHeight = Math.max(0, metrics.contentHeight);
    maxScrollTop = Math.max(0, totalHeight - contentHeight);
    if (trackHeight <= 0 || maxScrollTop <= 0) {
      this._verticalScrollbarState = null;
      this.verticalScrollbar.style.display = 'none';
      return;
    }
    thumbHeight = Math.max(24, Math.min(trackHeight, Math.round(trackHeight * contentHeight / Math.max(contentHeight, totalHeight))));
    maxThumbTop = Math.max(0, trackHeight - thumbHeight);
    thumbTop = maxThumbTop > 0 ? Math.round((this.bodyScroll.scrollTop / maxScrollTop) * maxThumbTop) : 0;
    this.verticalScrollbar.style.display = 'block';
    this.verticalScrollbar.style.bottom = bodyPaneBottom + 'px';
    this.verticalScrollbarThumb.style.height = thumbHeight + 'px';
    this._verticalScrollbarState = {
      maxScrollTop: maxScrollTop,
      maxThumbTop: maxThumbTop
    };
    this.updateVerticalScrollbarPosition();
  };

  FabGrid.prototype.updateVerticalScrollbarPosition = function() {
    var state = this._verticalScrollbarState;
    var thumbTop;
    if (!state || !this.verticalScrollbarThumb || !this.bodyScroll) {
      return;
    }
    thumbTop = state.maxThumbTop > 0 ?
      Math.round((this.bodyScroll.scrollTop / state.maxScrollTop) * state.maxThumbTop) : 0;
    this.verticalScrollbarThumb.style.transform = 'translate3d(0,' + thumbTop + 'px,0)';
  };

  FabGrid.prototype.updateHorizontalScrollbar = function() {
    var trackWidth;
    var contentWidth;
    var maxScrollLeft;
    var thumbWidth;
    var maxThumbLeft;
    var thumbLeft;
    if (!this.horizontalScrollbar || !this.horizontalScrollbarThumb || !this.bodyScroll) {
      return;
    }
    trackWidth = Math.max(0, this.bodyScroll.clientWidth);
    contentWidth = Math.max(trackWidth, this.bodyScroll.scrollWidth);
    maxScrollLeft = Math.max(0, contentWidth - trackWidth);
    if (trackWidth <= 0 || maxScrollLeft <= 0) {
      this._horizontalScrollbarState = null;
      this.horizontalScrollbar.style.display = 'none';
      return;
    }
    thumbWidth = Math.max(24, Math.min(trackWidth, Math.round(trackWidth * trackWidth / contentWidth)));
    maxThumbLeft = Math.max(0, trackWidth - thumbWidth);
    thumbLeft = maxThumbLeft > 0 ? Math.round((this.bodyScroll.scrollLeft / maxScrollLeft) * maxThumbLeft) : 0;
    this.horizontalScrollbar.style.display = 'block';
    this.horizontalScrollbar.style.right = this.getVerticalScrollbarGutterSize() + 'px';
    this.horizontalScrollbarThumb.style.width = thumbWidth + 'px';
    this._horizontalScrollbarState = {
      maxScrollLeft: maxScrollLeft,
      maxThumbLeft: maxThumbLeft
    };
    this.updateHorizontalScrollbarPosition();
  };

  FabGrid.prototype.updateHorizontalScrollbarPosition = function() {
    var state = this._horizontalScrollbarState;
    var thumbLeft;
    if (!state || !this.horizontalScrollbarThumb || !this.bodyScroll) {
      return;
    }
    thumbLeft = state.maxThumbLeft > 0 ?
      Math.round((this.bodyScroll.scrollLeft / state.maxScrollLeft) * state.maxThumbLeft) : 0;
    this.horizontalScrollbarThumb.style.transform = 'translate3d(' + thumbLeft + 'px,0,0)';
  };

  FabGrid.prototype.getVerticalScrollbarDragInfo = function() {
    var metrics = this.getViewportMetrics();
    var totalHeight = (this.options.autoRowHeights === true ? this.getRowsHeight() : this.view.length * this.options.rowHeight);
    var contentHeight = Math.max(0, metrics.contentHeight);
    var maxScrollTop = Math.max(0, totalHeight - contentHeight);
    var trackRect;
    var thumbRect;
    var trackHeight;
    var thumbHeight;
    if (!this.verticalScrollbarTrack || !this.verticalScrollbarThumb || maxScrollTop <= 0) {
      return null;
    }
    trackRect = this.verticalScrollbarTrack.getBoundingClientRect();
    thumbRect = this.verticalScrollbarThumb.getBoundingClientRect();
    trackHeight = Math.max(0, trackRect.height);
    thumbHeight = Math.max(0, thumbRect.height);
    if (trackHeight <= 0 || thumbHeight <= 0 || trackHeight <= thumbHeight) {
      return null;
    }
    return {
      maxScrollTop: maxScrollTop,
      maxThumbTop: trackHeight - thumbHeight,
      trackTop: trackRect.top,
      thumbHeight: thumbHeight
    };
  };

  FabGrid.prototype.handleVerticalScrollbarPointerDown = function(event) {
    var info;
    var thumbTop;
    if (this._stopNavigation === true) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (this.busy || !this.bodyScroll) {
      return;
    }
    info = this.getVerticalScrollbarDragInfo();
    if (!info) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.target !== this.verticalScrollbarThumb) {
      thumbTop = clamp(event.clientY - info.trackTop - info.thumbHeight / 2, 0, info.maxThumbTop);
      this.bodyScroll.scrollTop = info.maxScrollTop * (thumbTop / info.maxThumbTop);
    }
    if (this.verticalScrollbar && this.verticalScrollbar.setPointerCapture && event.pointerId != null) {
      this.verticalScrollbar.setPointerCapture(event.pointerId);
    }
    this.verticalScrollbarDrag = {
      startY: event.clientY,
      startScrollTop: this.bodyScroll.scrollTop,
      maxScrollTop: info.maxScrollTop,
      maxThumbTop: info.maxThumbTop,
      pointerId: event.pointerId
    };
    this.bindVerticalScrollbarDragEvents();
    this.root.classList.add('fg-scrollbar-v-dragging');
  };

  FabGrid.prototype.bindVerticalScrollbarDragEvents = function() {
    if (this.verticalScrollbarDragEventsBound) {
      return;
    }
    document.addEventListener('pointermove', this._boundVerticalScrollbarPointerMove);
    document.addEventListener('pointerup', this._boundVerticalScrollbarPointerUp);
    document.addEventListener('pointercancel', this._boundVerticalScrollbarPointerUp);
    this.verticalScrollbarDragEventsBound = true;
  };

  FabGrid.prototype.unbindVerticalScrollbarDragEvents = function() {
    if (!this.verticalScrollbarDragEventsBound) {
      return;
    }
    document.removeEventListener('pointermove', this._boundVerticalScrollbarPointerMove);
    document.removeEventListener('pointerup', this._boundVerticalScrollbarPointerUp);
    document.removeEventListener('pointercancel', this._boundVerticalScrollbarPointerUp);
    this.verticalScrollbarDragEventsBound = false;
  };

  FabGrid.prototype.handleVerticalScrollbarPointerMove = function(event) {
    var state = this.verticalScrollbarDrag;
    var delta;
    if (!state || !this.bodyScroll) {
      return;
    }
    if (state.pointerId != null && event.pointerId != null && state.pointerId !== event.pointerId) {
      return;
    }
    event.preventDefault();
    delta = event.clientY - state.startY;
    this.bodyScroll.scrollTop = clamp(state.startScrollTop + (delta / state.maxThumbTop) * state.maxScrollTop, 0, state.maxScrollTop);
  };

  FabGrid.prototype.handleVerticalScrollbarPointerUp = function(event) {
    var state = this.verticalScrollbarDrag;
    if (!state || (state.pointerId != null && event.pointerId != null && state.pointerId !== event.pointerId)) {
      return;
    }
    if (this.verticalScrollbar && this.verticalScrollbar.releasePointerCapture && event.pointerId != null) {
      try {
        this.verticalScrollbar.releasePointerCapture(event.pointerId);
      } catch (error) {
        // Pointer capture may already be released by the browser.
      }
    }
    this.verticalScrollbarDrag = null;
    this.root.classList.remove('fg-scrollbar-v-dragging');
    this.unbindVerticalScrollbarDragEvents();
  };

  FabGrid.prototype.handleVerticalScrollbarWheel = function(event) {
    var maxScrollTop;
    var nextTop;
    if (this._stopNavigation === true) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (!this.bodyScroll) {
      return;
    }
    maxScrollTop = Math.max(0, this.bodyScroll.scrollHeight - this.bodyScroll.clientHeight);
    nextTop = clamp(this.bodyScroll.scrollTop + event.deltaY, 0, maxScrollTop);
    if (nextTop === this.bodyScroll.scrollTop) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.bodyScroll.scrollTop = nextTop;
  };

  FabGrid.prototype.getHorizontalScrollbarDragInfo = function() {
    var maxScrollLeft = Math.max(0, this.bodyScroll.scrollWidth - this.bodyScroll.clientWidth);
    var trackRect;
    var thumbRect;
    var trackWidth;
    var thumbWidth;
    if (!this.horizontalScrollbarTrack || !this.horizontalScrollbarThumb || maxScrollLeft <= 0) {
      return null;
    }
    trackRect = this.horizontalScrollbarTrack.getBoundingClientRect();
    thumbRect = this.horizontalScrollbarThumb.getBoundingClientRect();
    trackWidth = Math.max(0, trackRect.width);
    thumbWidth = Math.max(0, thumbRect.width);
    if (trackWidth <= 0 || thumbWidth <= 0 || trackWidth <= thumbWidth) {
      return null;
    }
    return {
      maxScrollLeft: maxScrollLeft,
      maxThumbLeft: trackWidth - thumbWidth,
      trackLeft: trackRect.left,
      thumbWidth: thumbWidth
    };
  };

  FabGrid.prototype.handleHorizontalScrollbarPointerDown = function(event) {
    var info;
    var thumbLeft;
    if (this._stopNavigation === true) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (this.busy || !this.bodyScroll) {
      return;
    }
    info = this.getHorizontalScrollbarDragInfo();
    if (!info) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.target !== this.horizontalScrollbarThumb) {
      thumbLeft = clamp(event.clientX - info.trackLeft - info.thumbWidth / 2, 0, info.maxThumbLeft);
      this.bodyScroll.scrollLeft = info.maxScrollLeft * (thumbLeft / info.maxThumbLeft);
    }
    if (this.horizontalScrollbar && this.horizontalScrollbar.setPointerCapture && event.pointerId != null) {
      this.horizontalScrollbar.setPointerCapture(event.pointerId);
    }
    this.horizontalScrollbarDrag = {
      startX: event.clientX,
      startScrollLeft: this.bodyScroll.scrollLeft,
      maxScrollLeft: info.maxScrollLeft,
      maxThumbLeft: info.maxThumbLeft,
      pointerId: event.pointerId
    };
    this.bindHorizontalScrollbarDragEvents();
    this.root.classList.add('fg-scrollbar-h-dragging');
  };

  FabGrid.prototype.bindHorizontalScrollbarDragEvents = function() {
    if (this.horizontalScrollbarDragEventsBound) {
      return;
    }
    document.addEventListener('pointermove', this._boundHorizontalScrollbarPointerMove);
    document.addEventListener('pointerup', this._boundHorizontalScrollbarPointerUp);
    document.addEventListener('pointercancel', this._boundHorizontalScrollbarPointerUp);
    this.horizontalScrollbarDragEventsBound = true;
  };

  FabGrid.prototype.unbindHorizontalScrollbarDragEvents = function() {
    if (!this.horizontalScrollbarDragEventsBound) {
      return;
    }
    document.removeEventListener('pointermove', this._boundHorizontalScrollbarPointerMove);
    document.removeEventListener('pointerup', this._boundHorizontalScrollbarPointerUp);
    document.removeEventListener('pointercancel', this._boundHorizontalScrollbarPointerUp);
    this.horizontalScrollbarDragEventsBound = false;
  };

  FabGrid.prototype.handleHorizontalScrollbarPointerMove = function(event) {
    var state = this.horizontalScrollbarDrag;
    var delta;
    if (!state || !this.bodyScroll) {
      return;
    }
    if (state.pointerId != null && event.pointerId != null && state.pointerId !== event.pointerId) {
      return;
    }
    event.preventDefault();
    delta = event.clientX - state.startX;
    this.bodyScroll.scrollLeft = clamp(state.startScrollLeft + (delta / state.maxThumbLeft) * state.maxScrollLeft, 0, state.maxScrollLeft);
  };

  FabGrid.prototype.handleHorizontalScrollbarPointerUp = function(event) {
    var state = this.horizontalScrollbarDrag;
    if (!state || (state.pointerId != null && event.pointerId != null && state.pointerId !== event.pointerId)) {
      return;
    }
    if (this.horizontalScrollbar && this.horizontalScrollbar.releasePointerCapture && event.pointerId != null) {
      try {
        this.horizontalScrollbar.releasePointerCapture(event.pointerId);
      } catch (error) {
        // Pointer capture may already be released by the browser.
      }
    }
    this.horizontalScrollbarDrag = null;
    this.root.classList.remove('fg-scrollbar-h-dragging');
    this.unbindHorizontalScrollbarDragEvents();
  };

  FabGrid.prototype.shouldRenderScrollImmediately = function(horizontalChanged) {
    var metrics;
    var visibleRowStart;
    var visibleRowEnd;
    var viewportWidth;
    var nextColumnRange;
    var state;
    var row;
    if (this.options.autoRowHeights === true && this.bodyScroll && this.view.length) {
      metrics = this.getViewportMetrics();
      visibleRowStart = Math.max(0, this.getRowIndexAtOffset(metrics.scrollTop));
      visibleRowEnd = Math.min(this.view.length,
        this.getRowIndexAtOffset(metrics.scrollTop + metrics.contentHeight) + 1);
      state = this.getAutoRowHeightState();
      for (row = visibleRowStart; row < visibleRowEnd; row += 1) {
        if (!this.isRowGroup(this.view[row]) && !state.cache.has(this.view[row])) return true;
      }
    }
    if (this.options.syncScrollRender === false || !this.bodyScroll || !this.view.length) {
      return false;
    }
    metrics = this.getViewportMetrics();
    visibleRowStart = this.options.autoRowHeights === true ?
      this.getRowIndexAtOffset(metrics.scrollTop) : Math.floor(metrics.scrollTop / this.options.rowHeight);
    visibleRowEnd = Math.min(this.view.length, this.options.autoRowHeights === true ?
      this.getRowIndexAtOffset(metrics.scrollTop + metrics.contentHeight) + 1 :
      Math.ceil((metrics.scrollTop + metrics.contentHeight) / this.options.rowHeight));
    if (
      visibleRowStart < this.rowRange.start ||
      visibleRowEnd > this.rowRange.end
    ) {
      return true;
    }
    if (horizontalChanged === false) {
      return false;
    }
    viewportWidth = Math.max(
      0,
      metrics.width - this.getFixedLeftWidth() - this.frozenWidth - this.frozenRightWidth
    );
    nextColumnRange = this.getColumnRange(metrics.scrollLeft, viewportWidth);
    return nextColumnRange.start < this.columnRange.start ||
      nextColumnRange.end > this.columnRange.end;
  };

  FabGrid.prototype.render = function(skipLayout, scrollOnly) {
    var metrics;
    var rowRange;
    var colRange;
    var scrollLeft;
    var scrollableViewportWidth;
    var totalHeight;
    var renderedCells;
    var rowHeaderWidth;
    var selectionCheckboxWidth;
    var fixedLeftWidth;
    var scrollbarGutterSize;
    var verticalScrollbarGutterSize;
    var frozenRightOffset;
    var footerHeight;
    var footerOffsetBottom;
    var footerTop;
    var bodyPaneBottom;
    var headerHeight;
    var paginationHeight;
    var renderStaticColumns;
    var renderFooterColumns;
    var sizeLayerHeight;
    var horizontalScrollbarOverlayInset;
    var contentHeightChanged;

    if (this.disposed) {
      return;
    }
    if (this.isUpdating) {
      this._updatePendingRender = true;
      if (skipLayout !== true) {
        this._updatePendingSkipLayout = false;
      }
      if (scrollOnly !== true) {
        this._updatePendingScrollOnly = false;
      }
      return;
    }

    if (this.emit('updatingView', {}) === false) {
      return false;
    }
    if (this._starSizingLayoutPending) {
      skipLayout = false;
    }
    if (skipLayout === true) {
      this._layoutReadyForRender = false;
    } else if (this._layoutReadyForRender && !this._starSizingLayoutPending) {
      this._layoutReadyForRender = false;
    } else {
      if (this.updateLayout() === false) {
        this._layoutReadyForRender = false;
        return false;
      }
      this._layoutReadyForRender = false;
    }
    if (this.options.autoRowHeights === true) {
      this.prepareAutoRowHeights();
      this.measureAutoRowHeights(true);
    }
    this.captureActiveHeaderSearchFocus();
    this.resetFixedPaneScrollOffset();
    this.syncHeaderLayout();
    footerHeight = this.getFooterHeight();
    paginationHeight = this.getPaginationHeight();
    headerHeight = this.getHeaderHeight();
    this.body.style.bottom = paginationHeight + 'px';
    metrics = this.getViewportMetrics();
    scrollbarGutterSize = this.getScrollbarGutterSize();
    horizontalScrollbarOverlayInset = this.getHorizontalScrollbarOverlayInset();
    verticalScrollbarGutterSize = this.getVerticalScrollbarGutterSize();
    this.root.style.setProperty('--fg-scrollbar-gutter-size', scrollbarGutterSize + 'px');
    rowHeaderWidth = this.getRowHeaderWidth();
    selectionCheckboxWidth = this.getSelectionCheckboxWidth();
    fixedLeftWidth = rowHeaderWidth + selectionCheckboxWidth;
    //2026.12.02 by codex, Keep right frozen columns adjacent to content when columns fit the viewport.
    frozenRightOffset = this.frozenRightWidth > 0 ? Math.max(
      verticalScrollbarGutterSize,
      this.bodyScroll.offsetWidth - fixedLeftWidth - this.totalWidth
    ) : verticalScrollbarGutterSize;
    rowRange = this.getRowRange(metrics);
    this.renderContentHeight = metrics.contentHeight;
    scrollableViewportWidth = Math.max(0, metrics.width - fixedLeftWidth - this.frozenWidth - this.frozenRightWidth);
    scrollLeft = this.bodyScroll.scrollLeft;
    colRange = this.getColumnRange(scrollLeft, scrollableViewportWidth);
    renderStaticColumns = this.shouldRenderStaticColumns(skipLayout, colRange);
    renderFooterColumns = this.shouldRenderFooterColumns(renderStaticColumns);

    this.rowRange = rowRange;
    this.columnRange = colRange;
    totalHeight = (this.options.autoRowHeights === true ? this.getRowsHeight() : this.view.length * this.options.rowHeight);
    footerOffsetBottom = footerHeight > 0 && totalHeight < metrics.contentHeight ?
      Math.max(0, metrics.height - scrollbarGutterSize - totalHeight - footerHeight) :
      scrollbarGutterSize;
    footerTop = footerHeight > 0 && footerOffsetBottom > scrollbarGutterSize ?
      headerHeight + totalHeight :
      null;
    bodyPaneBottom = footerOffsetBottom + footerHeight;

    // Let CSS min-width track the live client width after a vertical scrollbar appears.
    this.sizeLayer.style.width = getSizeLayerWidth(
      fixedLeftWidth,
      this.frozenWidth,
      this.scrollableWidth,
      this.frozenRightWidth
    ) + 'px';
    sizeLayerHeight = getSizeLayerHeight(
      totalHeight,
      footerHeight,
      horizontalScrollbarOverlayInset
    ) + 'px';
    contentHeightChanged = this.sizeLayer.style.height !== sizeLayerHeight;
    this.sizeLayer.style.height = sizeLayerHeight;
    // Clamp before the browser dispatches its delayed scroll event after resizing.
    if (contentHeightChanged && this.reconcileVerticalScrollAfterContentResize(metrics, totalHeight)) {
      rowRange = this.getRowRange(metrics);
      this.rowRange = rowRange;
    }
    this.rowHeaderTop.style.width = rowHeaderWidth + 'px';
    this.rowHeaderTop.style.height = this.getHeaderHeight() + 'px';
    this.rowHeaderTop.style.display = rowHeaderWidth > 0 ? 'flex' : 'none';
    this.renderTopLeftHeader(this.rowHeaderTop, this.shouldShowRowHeaderText() ? this.options.rowHeaderHeader : '');
    this.renderColumnChooserTrigger();
    if (rowHeaderWidth > 0) {
      this.raiseFormatItem(this.createFormatItemEventArgs(this.topLeftCells, this.rowHeaderTop, 0, 0, {
        value: this.options.rowHeaderHeader
      }));
    }
    this.rowHeaderPane.style.width = rowHeaderWidth + 'px';
    this.rowHeaderPane.style.bottom = bodyPaneBottom + 'px';
    this.rowHeaderPane.style.display = rowHeaderWidth > 0 ? 'block' : 'none';
    this.selectionTop.style.left = rowHeaderWidth + 'px';
    this.selectionTop.style.width = selectionCheckboxWidth + 'px';
    this.selectionTop.style.height = this.getHeaderHeight() + 'px';
    this.selectionTop.style.display = selectionCheckboxWidth > 0 ? 'flex' : 'none';
    this.renderTopLeftHeader(this.selectionTop, '');
    this.selectionPane.style.left = rowHeaderWidth + 'px';
    this.selectionPane.style.width = selectionCheckboxWidth + 'px';
    this.selectionPane.style.bottom = bodyPaneBottom + 'px';
    this.selectionPane.style.display = selectionCheckboxWidth > 0 ? 'block' : 'none';
    this.headerFrozen.style.width = this.frozenWidth + 'px';
    this.headerFrozen.style.left = fixedLeftWidth + 'px';
    this.headerScroll.style.left = (fixedLeftWidth + this.frozenWidth) + 'px';
    this.headerScroll.style.right = (this.frozenRightWidth + frozenRightOffset) + 'px';
    this.frozenPane.style.width = this.frozenWidth + 'px';
    this.frozenPane.style.left = fixedLeftWidth + 'px';
    this.frozenPane.style.bottom = bodyPaneBottom + 'px';
    this.frozenPane.style.display = this.frozenWidth > 0 ? 'block' : 'none';
    this.headerFrozenRight.style.width = this.frozenRightWidth + 'px';
    this.headerFrozenRight.style.right = frozenRightOffset + 'px';
    this.headerFrozenRight.style.display = this.frozenRightWidth > 0 ? 'block' : 'none';
    this.frozenRightPane.style.width = this.frozenRightWidth + 'px';
    this.frozenRightPane.style.right = frozenRightOffset + 'px';
    this.frozenRightPane.style.bottom = bodyPaneBottom + 'px';
    this.frozenRightPane.style.display = this.frozenRightWidth > 0 ? 'block' : 'none';
    this.headerCanvas.style.width = this.scrollableWidth + 'px';
    if (!this.useScrollLinkedHorizontal) {
      this.headerCanvas.style.transform = 'translate3d(' + (-scrollLeft) + 'px,0,0)';
    }
    this.footer.style.height = footerHeight + 'px';
    this.footer.style.top = footerTop == null ? '' : footerTop + 'px';
    this.footer.style.bottom = footerTop == null ? (scrollbarGutterSize + paginationHeight) + 'px' : '';
    this.footer.style.display = footerHeight > 0 ? 'block' : 'none';
    this.footerRowHeader.style.width = rowHeaderWidth + 'px';
    this.footerRowHeader.style.display = rowHeaderWidth > 0 ? 'block' : 'none';
    this.renderFooterRowHeaders();
    this.footerSelection.style.left = rowHeaderWidth + 'px';
    this.footerSelection.style.width = selectionCheckboxWidth + 'px';
    this.footerSelection.style.display = selectionCheckboxWidth > 0 ? 'block' : 'none';
    this.footerFrozen.style.left = fixedLeftWidth + 'px';
    this.footerFrozen.style.width = this.frozenWidth + 'px';
    this.footerFrozen.style.display = this.frozenWidth > 0 ? 'block' : 'none';
    this.footerScroll.style.left = (fixedLeftWidth + this.frozenWidth) + 'px';
    this.footerScroll.style.right = (this.frozenRightWidth + frozenRightOffset) + 'px';
    this.footerFrozenRight.style.right = frozenRightOffset + 'px';
    this.footerFrozenRight.style.width = this.frozenRightWidth + 'px';
    this.footerFrozenRight.style.display = this.frozenRightWidth > 0 ? 'block' : 'none';
    this.footerCanvas.style.width = this.scrollableWidth + 'px';
    if (!this.useScrollLinkedHorizontal) {
      this.footerCanvas.style.transform = 'translate3d(' + (-scrollLeft) + 'px,0,0)';
    }
    this.updateVerticalScrollbar(metrics, totalHeight, bodyPaneBottom);
    this.updateHorizontalScrollbar();
    // Read the final scroll width after all pane sizes have been committed.
    this.updateScrollLinkedHorizontalDistance();
    if (skipLayout !== true) {
      this.scheduleScrollLinkedHorizontalDistanceUpdate();
    }

    if (renderStaticColumns) {
      //2026.12.14 by codex, Keep focus in the Grid while replacing a focused search input during editing.
      if (this.editing && this.headerSearchFocusRequest && this.getActiveHeaderSearchInput()) {
        this.root.focus({ preventScroll: true });
      }
      this.renderHeaders(colRange);
    }
    if (renderFooterColumns) {
      this.renderFooter(colRange);
    }
    this.renderRowHeaders(rowRange, scrollOnly === true);
    this.renderSelectionCheckboxes(rowRange, scrollOnly === true);
    renderedCells = this.renderBody(rowRange, colRange, scrollOnly === true);
    this.renderSelection();
    if (skipLayout !== true) {
      this.renderPagination();
    }
    this.emit('viewportChanged', {
      rowStart: rowRange.start,
      rowEnd: rowRange.end,
      columnStart: colRange.start,
      columnEnd: colRange.end,
      renderedCells: renderedCells,
      totalRows: this.view.length
    });
    this.emit('updatedView', {
      rowStart: rowRange.start,
      rowEnd: rowRange.end,
      columnStart: colRange.start,
      columnEnd: colRange.end,
      renderedCells: renderedCells,
      totalRows: this.view.length
    });
    this.restoreHeaderSearchFocus();
    if (this.options.autoRowHeights === true && !this.disposed && !this.isUpdating &&
        !this._autoRowHeightRerender && this.measureAutoRowHeights()) {
      this._autoRowHeightRerender = true;
      try {
        return this.render(true, true);
      } finally {
        this._autoRowHeightRerender = false;
        this.scheduleRender(true);
      }
    }
    return true;
  };

  FabGrid.prototype.getViewportMetrics = function() {
    return {
      width: this.bodyScroll.clientWidth,
      height: this.bodyScroll.clientHeight,
      contentHeight: this.getScrollableContentHeight(),
      scrollTop: this.bodyScroll.scrollTop,
      scrollLeft: this.bodyScroll.scrollLeft
    };
  };

  FabGrid.prototype.getScrollableContentHeight = function() {
    var height = this.bodyScroll ? this.bodyScroll.clientHeight : 0;
    height -= this.getFooterHeight();
    height -= this.getHorizontalScrollbarOverlayInset();
    return Math.max(0, height);
  };

  FabGrid.prototype.getHorizontalScrollbarOverlayInset = function() {
    var nativeGutter;
    if (!this.bodyScroll) {
      return 0;
    }
    nativeGutter = Math.max(0, this.bodyScroll.offsetHeight - this.bodyScroll.clientHeight);
    return Math.max(0, this.getScrollbarGutterSize() - nativeGutter);
  };

  FabGrid.prototype.getRowRange = function(metrics) {
    if (this.options.autoRowHeights === true) {
      return this.getAutoRowRange(metrics);
    }
    var rowHeight = normalizePositiveNumber(this.options.rowHeight, DEFAULT_OPTIONS.rowHeight);
    var overscanRows = Math.max(0, toNumber(this.options.overscanRows, 8));
    var extraRows = this.scrollState ? Math.max(0, toNumber(this.scrollState.extraRows, 0)) : 0;
    var beforeRows = overscanRows;
    var afterRows = overscanRows;
    var visibleStart = Math.floor(metrics.scrollTop / rowHeight);
    var visibleCount = Math.ceil(metrics.contentHeight / rowHeight);
    var start;
    var count;
    if (this.scrollState && this.scrollState.directionY > 0) {
      afterRows += extraRows;
    } else if (this.scrollState && this.scrollState.directionY < 0) {
      beforeRows += extraRows;
    } else {
      beforeRows += Math.ceil(extraRows / 2);
      afterRows += Math.ceil(extraRows / 2);
    }
    start = visibleStart - beforeRows;
    count = visibleCount + beforeRows + afterRows + 1;
    start = Math.max(0, start);
    return {
      start: start,
      end: Math.min(this.view.length, start + count)
    };
  };

  FabGrid.prototype.getScrollbarGutterSize = function() {
    var nativeGutter = Math.max(0, this.bodyScroll.offsetHeight - this.bodyScroll.clientHeight);
    var contentWidth = this.getFixedLeftWidth() + this.frozenWidth + this.scrollableWidth + this.frozenRightWidth;
    var hasHorizontalOverflow = contentWidth > this.bodyScroll.clientWidth;
    var measuredGutter = hasHorizontalOverflow ? this.getNativeScrollbarGutters().height : 0;
    var customGutter = hasHorizontalOverflow ?
      Math.max(0, parseFloat(window.getComputedStyle(this.root).getPropertyValue('--fg-scrollbar-size')) || 0) :
      0;
    return Math.max(nativeGutter, measuredGutter, customGutter);
  };

  FabGrid.prototype.getVerticalScrollbarGutterSize = function() {
    var nativeGutter = Math.max(0, this.bodyScroll.offsetWidth - this.bodyScroll.clientWidth);
    var totalHeight = (this.options.autoRowHeights === true ? this.getRowsHeight() : this.view.length * this.options.rowHeight) + this.getFooterHeight();
    var hasVerticalOverflow = totalHeight > this.bodyScroll.clientHeight;
    var measuredGutter = hasVerticalOverflow ? this.getNativeScrollbarGutters().width : 0;
    var customGutter = hasVerticalOverflow ?
      Math.max(0, parseFloat(window.getComputedStyle(this.root).getPropertyValue('--fg-scrollbar-size')) || 0) :
      0;
    return Math.max(nativeGutter, measuredGutter, customGutter);
  };

  FabGrid.prototype.getNativeScrollbarGutters = function() {
    if (!this.nativeScrollbarGutters) {
      this.nativeScrollbarGutters = measureNativeScrollbarGutters();
    }
    return this.nativeScrollbarGutters;
  };

  FabGrid.prototype.getColumnRange = function(scrollLeft, viewportWidth) {
    var columns = this.visibleColumns;
    var frozen = this.frozenColumns;
    var scrollEnd = this.scrollableColumnEnd;
    var start;
    var end;
    var limit;
    var i;
    var overscanColumns = normalizeNonNegativeInteger(this.options.overscanColumns, DEFAULT_OPTIONS.overscanColumns);

    if (scrollEnd <= frozen || viewportWidth <= 0) {
      return { start: frozen, end: frozen };
    }

    start = findColumnByOffset(columns, frozen, scrollEnd, this.frozenWidth + scrollLeft);
    start = Math.max(frozen, start - overscanColumns);
    limit = this.frozenWidth + scrollLeft + viewportWidth;
    end = start;
    for (i = start; i < scrollEnd; i += 1) {
      end = i + 1;
      if (columns[i]._left > limit) {
        break;
      }
    }
    end = Math.min(scrollEnd, end + overscanColumns);
    return { start: start, end: end };
  };

  FabGrid.prototype.shouldRenderStaticColumns = function(skipLayout, nextRange) {
    var currentRange = this.columnRange;
    return skipLayout !== true ||
      !currentRange ||
      currentRange.start !== nextRange.start ||
      currentRange.end !== nextRange.end;
  };

  FabGrid.prototype.shouldRenderFooterColumns = function(renderStaticColumns) {
    return renderStaticColumns || this._footerAggregateCacheDirty === true;
  };

  FabGrid.prototype.getRowHeaderWidth = function() {
    if (this.options.showRowHeaders === false) {
      return 0;
    }
    if (this.options.showRowHeaders === 'cell') {
      return 18;
    }
    return Math.max(0, toNumber(this.options.rowHeaderWidth, DEFAULT_OPTIONS.rowHeaderWidth));
  };

  FabGrid.prototype.shouldShowRowHeaderText = function() {
    return this.options.showRowHeaders !== false && this.options.showRowHeaders !== 'cell';
  };

  FabGrid.prototype.getSelectionCheckboxWidth = function() {
    if (this.options.multiSelectRows !== true) {
      return 0;
    }
    return Math.max(28, toNumber(this.options.selectionCheckboxWidth, 44));
  };

  FabGrid.prototype.getFooterRows = function() {
    var configured = this.options && Array.isArray(this.options.footerRows) ? this.options.footerRows : null;
    var rows = [];
    var definition;
    var key;
    var label;
    var i;
    if (!configured || !configured.length) {
      return [{
        index: 0,
        key: 0,
        label: this.options && this.options.footerLabel != null ? String(this.options.footerLabel) : ''
      }];
    }
    for (i = 0; i < configured.length; i += 1) {
      definition = configured[i];
      if (definition && typeof definition === 'object') {
        key = Object.prototype.hasOwnProperty.call(definition, 'key') ? definition.key : i;
        label = definition.label == null ? '' : String(definition.label);
      } else {
        key = definition == null ? i : definition;
        label = definition == null ? '' : String(definition);
      }
      rows.push({ index: i, key: key, label: label });
    }
    return rows;
  };

  FabGrid.prototype.getFooterRowCount = function() {
    return this.getFooterRows().length;
  };

  FabGrid.prototype.getFooterRowHeight = function() {
    return Math.max(0, toNumber(this.options.footerHeight, DEFAULT_OPTIONS.footerHeight));
  };

  FabGrid.prototype.getFooterHeight = function() {
    if (this.options.showFooter !== true) {
      return 0;
    }
    return this.getFooterRowHeight() * this.getFooterRowCount();
  };

  FabGrid.prototype.resolveFooterRowIndex = function(row) {
    var rows = this.getFooterRows();
    var numeric;
    var i;
    if (row && typeof row === 'object') {
      if (typeof row.index === 'number') {
        row = row.index;
      } else if (Object.prototype.hasOwnProperty.call(row, 'key')) {
        row = row.key;
      }
    }
    if (typeof row === 'number' && isFinite(row) && Math.floor(row) === row) {
      return row >= 0 && row < rows.length ? row : -1;
    }
    for (i = 0; i < rows.length; i += 1) {
      if (String(rows[i].key) === String(row)) {
        return i;
      }
    }
    numeric = typeof row === 'string' && /^\d+$/.test(row.trim()) ? Number(row) : -1;
    return numeric >= 0 && numeric < rows.length ? numeric : -1;
  };

  FabGrid.prototype.getFooterRowLabel = function(row) {
    var rowIndex = this.resolveFooterRowIndex(row);
    var rows;
    if (rowIndex < 0) {
      return undefined;
    }
    if (this._footerRowLabels && Object.prototype.hasOwnProperty.call(this._footerRowLabels, rowIndex)) {
      return this._footerRowLabels[rowIndex];
    }
    rows = this.getFooterRows();
    return rows[rowIndex].label;
  };

  FabGrid.prototype.setFooterRowLabel = function(row, label, refresh) {
    var rowIndex = this.resolveFooterRowIndex(row);
    if (rowIndex < 0) {
      return false;
    }
    this._footerRowLabels = this._footerRowLabels || [];
    this._footerRowLabels[rowIndex] = label == null ? '' : String(label);
    if (refresh !== false && !this.disposed && this.footerRowHeader) {
      this.renderFooterRowHeaders();
    }
    return true;
  };

  FabGrid.prototype.renderFooterRowHeaders = function() {
    var rowHeight;
    var rowCount;
    var label;
    var cell;
    var r;
    if (!this.footerRowHeader) {
      return;
    }
    this.footerRowHeader.innerHTML = '';
    if (!this.getFooterHeight() || !this.getRowHeaderWidth()) {
      return;
    }
    rowHeight = this.getFooterRowHeight();
    rowCount = this.getFooterRowCount();
    for (r = 0; r < rowCount; r += 1) {
      label = this.getFooterRowLabel(r);
      cell = document.createElement('div');
      cell.className = 'fg-footer-row-header-cell' + (r < rowCount - 1 ? ' fg-footer-row-divider' : '');
      cell.style.top = (r * rowHeight) + 'px';
      cell.style.height = rowHeight + 'px';
      cell.setAttribute('data-row', r);
      cell.textContent = this.shouldShowRowHeaderText() ? label : '';
      this.footerRowHeader.appendChild(cell);
      this.raiseFormatItem(this.createFormatItemEventArgs(this.bottomLeftCells, cell, r, 0, {
        value: label,
        footerRow: this.getFooterRows()[r]
      }));
    }
  };

  FabGrid.prototype.getPaginationHeight = function() {
    if (this.options.pagination !== true) {
      return 0;
    }
    return Math.max(28, toNumber(this.options.paginationHeight, DEFAULT_OPTIONS.paginationHeight));
  };

  FabGrid.prototype.renderPagination = function() {
    var height = this.getPaginationHeight();
    var pager = this._pagerElement || (this.pager && this.pager.style ? this.pager : null);
    var pagination = this._paginationElement || (this.pagination && this.pagination.style ? this.pagination : null);
    var total = this.paginationTotal;
    var pageSize = Math.max(1, this.options.pageSize);
    var pageCount = Math.max(1, Math.ceil(total / pageSize));
    var pageNumber = clamp(this.options.pageNumber, 1, pageCount);
    var start = total ? (pageNumber - 1) * pageSize + 1 : 0;
    var end = Math.min(total, pageNumber * pageSize);
    var pageList = Array.isArray(this.options.pageList) && this.options.pageList.length ? this.options.pageList : DEFAULT_OPTIONS.pageList;
    var listHtml = [];
    var pageListHtml = '';
    var pageInfoHtml = '';
    var refreshHtml = '';
    var i;
    var value;
    if (!pager || !pagination) {
      return;
    }
    pager.style.height = height + 'px';
    pager.style.display = height ? 'block' : 'none';
    pagination.setAttribute('aria-label', this.getText('pagination.ariaLabel'));
    pagination.style.height = '100%';
    pagination.style.display = height ? 'flex' : 'none';
    if (!height) {
      pagination.innerHTML = '';
      return;
    }
    for (i = 0; i < pageList.length; i += 1) {
      value = Math.max(1, Math.floor(toNumber(pageList[i], pageSize)));
      listHtml.push('<option value="' + value + '"' + (value === pageSize ? ' selected' : '') + '>' + value + '</option>');
    }
    if (this.options.showPageList === true) {
      pageListHtml = '<select class="fg-pagination-page-list" aria-label="' + escapeHtml(this.getText('pagination.pageSize')) + '">' +
        listHtml.join('') + '</select><span class="fg-pagination-separator"></span>';
    }
    if (this.options.showPageInfo !== false) {
      pageInfoHtml = '<div class="fg-pagination-info">' +
        escapeHtml(this.getText('pagination.displayMsg', { from: start, to: end, total: total })) + '</div>';
    }
    if (this.options.showRefresh !== false) {
      refreshHtml = '<span class="fg-pagination-separator"></span>' +
        this.createPaginationButton('refresh', 'pagination-load', this.getText('pagination.refresh'), false);
    }
    pagination.innerHTML =
      '<div class="fg-pagination-controls">' +
        pageListHtml +
        this.createPaginationButton('first', 'pagination-first', this.getText('pagination.first'), pageNumber <= 1) +
        this.createPaginationButton('prev', 'pagination-prev', this.getText('pagination.previous'), pageNumber <= 1) +
        '<span class="fg-pagination-separator"></span>' +
        '<span class="fg-pagination-before">' + escapeHtml(this.getText('pagination.beforePageText')) + '</span>' +
        '<input class="fg-pagination-number" type="text" inputmode="numeric" value="' + pageNumber + '" aria-label="' + escapeHtml(this.getText('pagination.pageNumber')) + '">' +
        '<span class="fg-pagination-after">' + escapeHtml(this.getText('pagination.afterPageText', { pages: pageCount })) + '</span>' +
        '<span class="fg-pagination-separator"></span>' +
        this.createPaginationButton('next', 'pagination-next', this.getText('pagination.next'), pageNumber >= pageCount) +
        this.createPaginationButton('last', 'pagination-last', this.getText('pagination.last'), pageNumber >= pageCount) +
        refreshHtml +
      '</div>' + pageInfoHtml;
  };

  FabGrid.prototype.createPaginationButton = function(action, iconClass, label, disabled) {
    return '<button class="fg-pagination-button" type="button" data-page-action="' + action + '" aria-label="' +
      escapeHtml(label) + '" title="' + escapeHtml(label) + '"' + (disabled ? ' disabled' : '') + '>' +
      '<span class="fg-pagination-icon ' + iconClass + '" aria-hidden="true"></span></button>';
  };

  FabGrid.prototype.handlePaginationClick = function(event) {
    var button = closest(event.target, 'fg-pagination-button');
    var action;
    var pageCount;
    var nextPage;
    if (!button || button.disabled) {
      return;
    }
    action = button.getAttribute('data-page-action');
    pageCount = Math.max(1, Math.ceil(this.paginationTotal / this.options.pageSize));
    nextPage = this.options.pageNumber;
    if (action === 'first') {
      nextPage = 1;
    } else if (action === 'prev') {
      nextPage -= 1;
    } else if (action === 'next') {
      nextPage += 1;
    } else if (action === 'last') {
      nextPage = pageCount;
    } else if (action === 'refresh') {
      if (this.options.remote === true) {
        this.reload();
        return;
      }
      this.applyView();
      this.resetVerticalScroll();
      this.refresh();
      this.emit('pageChanged', { pageNumber: this.options.pageNumber, pageSize: this.options.pageSize, total: this.paginationTotal, refresh: true });
      return;
    }
    this.selectPage(nextPage, this.options.pageSize);
  };

  FabGrid.prototype.handlePaginationChange = function(event) {
    if (hasClass(event.target, 'fg-pagination-page-list')) {
      this.selectPage(1, event.target.value);
    }
  };

  FabGrid.prototype.handlePaginationKeyDown = function(event) {
    if (event.key === 'Enter' && hasClass(event.target, 'fg-pagination-number')) {
      event.preventDefault();
      this.selectPage(event.target.value, this.options.pageSize);
    }
  };

  FabGrid.prototype.renderTopLeftHeader = function(element, title) {
    var label = element.querySelector('.fg-top-title');
    if (!label) {
      label = document.createElement('span');
      label.className = 'fg-top-title';
      element.insertBefore(label, element.firstChild);
    }
    label.textContent = title || '';
  };

  FabGrid.prototype.renderColumnChooserTrigger = function() {
    var trigger = this.rowHeaderTop.querySelector('.fg-column-chooser-trigger');
    var canShow = this.options.showColumnChooser === true && this.getRowHeaderWidth() > 0;
    if (!canShow) {
      if (trigger) {
        trigger.remove();
      }
      this.hideColumnChooser();
      return;
    }
    if (!trigger) {
      trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'fg-column-chooser-trigger';
      this.rowHeaderTop.appendChild(trigger);
    }
    trigger.title = this.getText('aria.openColumnChooser');
    trigger.setAttribute('aria-label', this.getText('aria.openColumnChooser'));
    trigger.setAttribute('aria-expanded', this.isColumnChooserOpen() ? 'true' : 'false');
  };

  FabGrid.prototype.hasActiveFilter = function() {
    return !!this.filterPredicate ||
      !!this.searchText ||
      (getActiveFilterMode(this.options) === 'searchRow' && this.hasColumnSearch) ||
      (getActiveFilterMode(this.options) === 'excel' && hasExcelFilterEntries(this.excelFilters));
  };

  FabGrid.prototype.getFixedLeftWidth = function() {
    return this.getRowHeaderWidth() + this.getSelectionCheckboxWidth();
  };

  FabGrid.prototype.renderHeaders = function(colRange) {
    var frozenFragment = document.createDocumentFragment();
    var frozenRightFragment = document.createDocumentFragment();
    var scrollFragment = document.createDocumentFragment();
    var textMeasureContext = this.getAutoSizeCanvasContext();
    var i;
    var col;

    this.headerFrozen.innerHTML = '';
    this.headerFrozenRight.innerHTML = '';
    this.headerCanvas.innerHTML = '';

    this.renderHeaderGroups(frozenFragment, 0, this.frozenColumns, 0, 'left');
    this.renderHeaderGroups(
      scrollFragment,
      this.frozenColumns,
      this.scrollableColumnEnd,
      this.frozenWidth,
      'scroll'
    );
    this.renderHeaderGroups(
      frozenRightFragment,
      this.scrollableColumnEnd,
      this.visibleColumns.length,
      this.frozenRightStartLeft,
      'right'
    );

    for (i = 0; i < this.frozenColumns; i += 1) {
      col = this.visibleColumns[i];
      frozenFragment.appendChild(this.createHeaderCell(col, col._left, 'left', textMeasureContext));
    }

    for (i = colRange.start; i < colRange.end; i += 1) {
      col = this.visibleColumns[i];
      scrollFragment.appendChild(this.createHeaderCell(col, col._left - this.frozenWidth, false, textMeasureContext));
    }

    for (i = this.scrollableColumnEnd; i < this.visibleColumns.length; i += 1) {
      col = this.visibleColumns[i];
      frozenRightFragment.appendChild(this.createHeaderCell(
        col,
        col._left - this.frozenRightStartLeft,
        'right',
        textMeasureContext
      ));
    }

    this.headerFrozen.appendChild(frozenFragment);
    this.headerFrozenRight.appendChild(frozenRightFragment);
    this.headerCanvas.appendChild(scrollFragment);
  };

  FabGrid.prototype.renderHeaderGroups = function(fragment, paneStart, paneEnd, paneOffset, pane) {
    var groups = this._columnHeaderGroups || [];
    var group;
    var start;
    var end;
    var first;
    var last;
    var i;
    if (paneStart >= paneEnd) {
      return;
    }
    for (i = 0; i < groups.length; i += 1) {
      group = groups[i];
      start = Math.max(paneStart, group._visibleViewStart);
      end = Math.min(paneEnd - 1, group._visibleViewEnd);
      if (start < 0 || end < start) {
        continue;
      }
      first = this.visibleColumns[start];
      last = this.visibleColumns[end];
      fragment.appendChild(this.createHeaderGroupCell(
        group,
        first._left - paneOffset,
        last._left + last._width - first._left,
        pane,
        start,
        end
      ));
    }
  };

  FabGrid.prototype.createHeaderGroupCell = function(group, left, width, pane, viewStart, viewEnd) {
    var cell = document.createElement('div');
    var title = document.createElement('span');
    var label = document.createElement('span');
    var firstColumn = this.visibleColumns[viewStart];
    var lastColumn = this.visibleColumns[viewEnd];
    var headerText = group.header == null ? '' : String(group.header);
    cell.className = 'fg-header-cell fg-header-group-cell';
    this.decorateFrozenDividerCell(
      cell,
      pane === 'right' ? viewStart : viewEnd,
      pane
    );
    if (group.align) {
      cell.className += ' fg-header-align-' + group.align;
    }
    cell.style.left = left + 'px';
    cell.style.top = toNumber(group._headerDepth, 0) * this.getHeaderRowHeight() + 'px';
    cell.style.width = width + 'px';
    cell.style.height = this.getHeaderRowHeight() + 'px';
    cell.setAttribute('data-header-row', toNumber(group._headerDepth, 0));
    cell.setAttribute('data-view-col-start', viewStart);
    cell.setAttribute('data-view-col-end', viewEnd);
    cell.setAttribute('data-col-start', firstColumn ? firstColumn._index : -1);
    cell.setAttribute('data-col-end', lastColumn ? lastColumn._index : -1);
    cell.setAttribute('data-frozen', pane === 'left' || pane === 'right' ? '1' : '0');
    title.className = 'fg-header-title fg-header-group-title';
    title.style.height = this.getHeaderRowHeight() + 'px';
    label.className = 'fg-header-label';
    label.textContent = headerText;
    title.appendChild(label);
    cell.appendChild(title);
    return cell;
  };

  FabGrid.prototype.renderVisibleRows = function() {
    this.resetFixedPaneScrollOffset();
    this.renderRowHeaders(this.rowRange);
    this.renderSelectionCheckboxes(this.rowRange);
    this.renderBody(this.rowRange, this.columnRange);
    this.renderSelection();
  };

  FabGrid.prototype.renderFooter = function(colRange) {
    var frozenFragment = document.createDocumentFragment();
    var frozenRightFragment = document.createDocumentFragment();
    var scrollFragment = document.createDocumentFragment();
    var i;
    var r;
    var col;
    var rowCount;

    this._footerAggregateCacheDirty = false;
    this.footerFrozen.innerHTML = '';
    this.footerFrozenRight.innerHTML = '';
    this.footerCanvas.innerHTML = '';
    if (!this.getFooterHeight()) {
      return;
    }
    rowCount = this.getFooterRowCount();

    for (i = 0; i < this.frozenColumns; i += 1) {
      col = this.visibleColumns[i];
      for (r = 0; r < rowCount; r += 1) {
        frozenFragment.appendChild(this.createFooterCell(col, col._left, 'left', r));
      }
    }

    for (i = colRange.start; i < colRange.end; i += 1) {
      col = this.visibleColumns[i];
      for (r = 0; r < rowCount; r += 1) {
        scrollFragment.appendChild(this.createFooterCell(col, col._left - this.frozenWidth, 'scroll', r));
      }
    }

    for (i = this.scrollableColumnEnd; i < this.visibleColumns.length; i += 1) {
      col = this.visibleColumns[i];
      for (r = 0; r < rowCount; r += 1) {
        frozenRightFragment.appendChild(this.createFooterCell(col, col._left - this.frozenRightStartLeft, 'right', r));
      }
    }

    this.footerFrozen.appendChild(frozenFragment);
    this.footerFrozenRight.appendChild(frozenRightFragment);
    this.footerCanvas.appendChild(scrollFragment);
  };

  FabGrid.prototype.createFooterCell = function(column, left, pane, rowIndex) {
    var cell = document.createElement('div');
    var label = document.createElement('span');
    var rowHeight = this.getFooterRowHeight();
    var rowCount = this.getFooterRowCount();
    var align;
    var isNumberValue;
    var value;
    var text;
    rowIndex = rowIndex == null ? 0 : rowIndex;
    value = this.getFooterCellValue(rowIndex, column);
    text = this.formatFooterCellValue(column, value, rowIndex);
    isNumberValue = typeof value === 'number' && isFinite(value);
    align = isNumberValue ? 'right' : column.align;
    cell.className = 'fg-footer-cell' + (rowIndex < rowCount - 1 ? ' fg-footer-row-divider' : '');
    this.decorateFrozenDividerCell(cell, column._viewIndex, pane);
    if (align) {
      cell.className += ' fg-align-' + align;
    }
    if (column.color) {
      cell.style.color = column.color;
    }
    cell.style.left = left + 'px';
    cell.style.top = (rowIndex * rowHeight) + 'px';
    cell.style.width = column._width + 'px';
    cell.style.height = rowHeight + 'px';
    cell.style.textAlign = normalizeTextAlign(align);
    cell.style.justifyContent = normalizeJustifyContent(align);
    cell.setAttribute('data-col', column._viewIndex);
    cell.setAttribute('data-row', rowIndex);
    label.className = 'fg-footer-label';
    label.style.textAlign = normalizeTextAlign(align);
    label.textContent = text;
    cell.appendChild(label);
    this.raiseFormatItem(this.createFormatItemEventArgs(this.columnFooters, cell, rowIndex, column._index, {
      column: column,
      value: value,
      footerRow: this.getFooterRows()[rowIndex]
    }));
    return cell;
  };

  FabGrid.prototype.resolveFooterColumnIndex = function(column) {
    var columnIndex;
    var target;
    if (column && typeof column === 'object') {
      columnIndex = (this.columns || []).indexOf(column);
      return columnIndex >= 0 ? columnIndex :
        (typeof column._index === 'number' ? column._index : -1);
    }
    columnIndex = FabGrid.prototype._getColumnIndex.call(this, column);
    if (columnIndex >= 0) {
      return columnIndex;
    }
    if (typeof column === 'string' && typeof this.getColumn === 'function') {
      target = this.getColumn(column);
      return target ? this.columns.indexOf(target) : -1;
    }
    return -1;
  };

  FabGrid.prototype.getFooterRowDefinition = function(rowIndex) {
    var configured = this.options && Array.isArray(this.options.footerRows) ? this.options.footerRows : null;
    return configured && configured[rowIndex] && typeof configured[rowIndex] === 'object' ? configured[rowIndex] : null;
  };

  FabGrid.prototype.setFooterCellData = function(row, column, value, refresh) {
    var rowIndex = this.resolveFooterRowIndex(row);
    var columnIndex = this.resolveFooterColumnIndex(column);
    if (rowIndex < 0 || columnIndex < 0) {
      return false;
    }
    this._footerCellValues = this._footerCellValues || [];
    this._footerCellValues[rowIndex] = this._footerCellValues[rowIndex] || {};
    this._footerCellValues[rowIndex][columnIndex] = value;
    if (refresh !== false) {
      this.refreshFooter();
    }
    return true;
  };

  FabGrid.prototype.getFooterCellValue = function(row, column) {
    var args;
    var suppliedColumn;
    var definition;
    var values;
    var rowIndex;
    var columnIndex;
    if (arguments.length < 2) {
      column = row;
      row = 0;
    }
    suppliedColumn = column;
    rowIndex = this.resolveFooterRowIndex(row);
    columnIndex = this.resolveFooterColumnIndex(column);
    column = columnIndex >= 0 && this.columns ? this.columns[columnIndex] : null;
    column = column || (suppliedColumn && typeof suppliedColumn === 'object' ? suppliedColumn : null);
    if (rowIndex < 0 || !column) {
      return undefined;
    }
    if (this._footerCellValues && this._footerCellValues[rowIndex] &&
        Object.prototype.hasOwnProperty.call(this._footerCellValues[rowIndex], columnIndex)) {
      return this._footerCellValues[rowIndex][columnIndex];
    }
    definition = this.getFooterRowDefinition(rowIndex);
    values = definition && definition.values;
    if (values && typeof values === 'object') {
      if (column.binding && Object.prototype.hasOwnProperty.call(values, column.binding)) {
        return values[column.binding];
      }
      if (Object.prototype.hasOwnProperty.call(values, columnIndex)) {
        return values[columnIndex];
      }
    }
    if (rowIndex !== 0) {
      return '';
    }
    if (typeof column.footer === 'function') {
      args = {
        grid: this,
        column: column,
        rows: this.view,
        aggregate: column.aggregate,
        rowIndex: rowIndex,
        footerRow: this.getFooterRows()[rowIndex]
      };
      return column.footer(args);
    }
    if (column.footer != null) {
      return column.footer;
    }
    if (!column.aggregate) {
      return '';
    }
    return this.getCachedFooterAggregateValue(column);
  };

  FabGrid.prototype.getCachedFooterAggregateValue = function(column) {
    var columnIndex = column && column._index;
    var cache;
    var entry;
    var value;
    if (typeof columnIndex !== 'number' || columnIndex < 0) {
      return this.calculateAggregate(column.aggregate, column);
    }
    cache = this._footerAggregateCache || (this._footerAggregateCache = []);
    entry = cache[columnIndex];
    if (entry &&
        entry.column === column &&
        entry.aggregate === column.aggregate &&
        entry.binding === column.binding) {
      return entry.value;
    }
    value = this.calculateAggregate(column.aggregate, column);
    cache[columnIndex] = {
      column: column,
      aggregate: column.aggregate,
      binding: column.binding,
      value: value
    };
    return value;
  };

  FabGrid.prototype._invalidateFooterAggregateCache = function() {
    this._footerAggregateCache = [];
    this._footerAggregateCacheDirty = true;
  };

  FabGrid.prototype.refreshFooter = function() {
    this._invalidateFooterAggregateCache();
    if (this.disposed || !this.footerFrozen || !this.footerFrozenRight || !this.footerCanvas || !this.columnRange) {
      return false;
    }
    if (this.isUpdating) {
      this._updatePendingRender = true;
      this._updatePendingSkipLayout = false;
      this._updatePendingScrollOnly = false;
      return true;
    }
    this.renderFooterRowHeaders();
    this.renderFooter(this.columnRange);
    return true;
  };

  FabGrid.prototype.getFooterCellText = function(row, column) {
    var rowIndex;
    var suppliedColumn;
    var value;
    if (arguments.length < 2) {
      column = row;
      row = 0;
    }
    suppliedColumn = column;
    rowIndex = this.resolveFooterRowIndex(row);
    value = this.getFooterCellValue(rowIndex, column);
    column = this.columns && this.columns[this.resolveFooterColumnIndex(column)] ||
      (suppliedColumn && typeof suppliedColumn === 'object' ? suppliedColumn : null);
    return column ? this.formatFooterCellValue(column, value, rowIndex) : '';
  };

  FabGrid.prototype.getFooterCellData = function(row, column, formatted) {
    return formatted === true ? this.getFooterCellText(row, column) : this.getFooterCellValue(row, column);
  };

  FabGrid.prototype.formatFooterCellValue = function(column, value, rowIndex) {
    var numberColumn;
    var formatted;
    if (value == null) {
      return '';
    }
    if (typeof column.footerFormatter === 'function') {
      formatted = column.footerFormatter(
        value,
        column,
        this.dataView || this.view,
        rowIndex == null ? 0 : rowIndex,
        this.getFooterRows()[rowIndex == null ? 0 : rowIndex]
      );
      return formatted == null ? '' : String(formatted);
    }
    if (typeof value === 'number' && isFinite(value)) {
      numberColumn = Object.create(column || null);
      numberColumn.thousandsSeparator = true;
      return formatNumberDisplayText(value, numberColumn);
    }
    if (!column.aggregate || column.footer != null) {
      return String(value);
    }
    return this.formatAggregateValue(value, column);
  };

  FabGrid.prototype.reconcileRenderedLayer = function(layer, descriptors, createCell, updateCell) {
    var existing = {};
    var children = Array.prototype.slice.call(layer.children || []);
    var stats = { rendered: 0, reused: 0, created: 0, removed: 0 };
    var desired = {};
    var desiredCells = [];
    var scrollTop;
    var child;
    var key;
    var descriptor;
    var cell;
    var cursor;
    var i;
    for (i = 0; i < children.length; i += 1) {
      child = children[i];
      key = child.getAttribute('data-render-key');
      if (key != null && !Object.prototype.hasOwnProperty.call(existing, key)) {
        existing[key] = child;
      }
    }
    for (i = 0; i < descriptors.length; i += 1) {
      descriptor = descriptors[i];
      cell = existing[descriptor.key];
      if (cell) {
        delete existing[descriptor.key];
        //2026.12.14 by codex, Share the offset only across consecutive reused cells in one fixed pane.
        if (scrollTop == null && descriptor.pane !== 'scroll' && this.bodyScroll &&
            this.getVisibleRowHeight === defaultVisibleRowHeight &&
            this.getRowTop === defaultRowTop && this.getRowHeight === defaultRowHeight) {
          scrollTop = this.bodyScroll.scrollTop;
        }
        updateCell(cell, descriptor, scrollTop);
        stats.reused += 1;
      } else {
        //2026.12.14 by codex, New cells can run formatters that change the scroll position.
        scrollTop = undefined;
        cell = createCell(descriptor);
        if (!cell) {
          continue;
        }
        cell.setAttribute('data-render-key', descriptor.key);
        stats.created += 1;
      }
      desired[descriptor.key] = cell;
      desiredCells.push(cell);
      stats.rendered += 1;
    }

    // Remove stale cells first so retained cells stay attached and keep their compositor state.
    for (i = 0; i < children.length; i += 1) {
      child = children[i];
      key = child.getAttribute('data-render-key');
      if (key == null || desired[key] !== child) {
        layer.removeChild(child);
        stats.removed += 1;
      }
    }

    cursor = layer.firstChild;
    for (i = 0; i < desiredCells.length; i += 1) {
      cell = desiredCells[i];
      if (cell === cursor) {
        cursor = cursor.nextSibling;
      } else {
        layer.insertBefore(cell, cursor);
      }
    }
    return stats;
  };

  FabGrid.prototype.updateFixedRowCellPosition = function(cell, rowIndex, scrollTop = null) {
    var top = (this.options.autoRowHeights === true ? this.getRowTop(rowIndex) :
      rowIndex * this.options.rowHeight) - (scrollTop == null ? this.bodyScroll.scrollTop : scrollTop);
    cell.style.top = top + 'px';
    cell.style.height = this.getVisibleRowHeight(top, rowIndex) + 'px';
  };

  FabGrid.prototype.updateReusedRowHeaderCell = function(cell, rowIndex, scrollTop = null) {
    this.updateFixedRowCellPosition(cell, rowIndex, scrollTop);
    cell.classList.toggle('fg-row-hovered', this.hoverRow === rowIndex);
    cell.classList.toggle('fg-row-selected', this.shouldHighlightRow(rowIndex));
    if (this._isRowHeaderCellSelected(rowIndex)) {
      cell.setAttribute('aria-selected', 'true');
    } else {
      cell.removeAttribute('aria-selected');
    }
  };

  FabGrid.prototype.updateReusedSelectionCell = function(cell, rowIndex, scrollTop = null) {
    var row = this.view[rowIndex];
    var checkbox = cell.querySelector('.fg-selection-check');
    var groupSelectionState = this.isRowGroup(row) ? this.getRowGroupSelectionState(row) : null;
    this.updateFixedRowCellPosition(cell, rowIndex, scrollTop);
    cell.classList.toggle('fg-row-hovered', this.hoverRow === rowIndex);
    cell.classList.toggle('fg-row-selected', this.shouldHighlightRow(rowIndex));
    if (checkbox) {
      checkbox.checked = groupSelectionState ? groupSelectionState.checked : this.isRowSelected(rowIndex);
      checkbox.indeterminate = groupSelectionState ? groupSelectionState.indeterminate : false;
    }
  };

  FabGrid.prototype.renderRowHeaders = function(rowRange, reuseExisting) {
    var fragment = document.createDocumentFragment();
    var descriptors;
    var stats;
    var self = this;
    var r;
    var cell;
    if (!this.getRowHeaderWidth()) {
      this.rowHeaderLayer.innerHTML = '';
      return;
    }
    if (reuseExisting === true && this.rowHeaderLayer.children.length) {
      descriptors = [];
      for (r = rowRange.start; r < rowRange.end; r += 1) {
        descriptors.push({ key: 'r:' + r, row: r });
      }
      stats = this.reconcileRenderedLayer(this.rowHeaderLayer, descriptors, function(descriptor) {
        return self.createRowHeaderCell(descriptor.row);
      }, function(existingCell, descriptor, scrollTop) {
        self.updateReusedRowHeaderCell(existingCell, descriptor.row, scrollTop);
      });
      this._accumulateScrollRenderStats(stats);
      return;
    }
    this.rowHeaderLayer.innerHTML = '';
    for (r = rowRange.start; r < rowRange.end; r += 1) {
      cell = this.createRowHeaderCell(r);
      if (cell) {
        cell.setAttribute('data-render-key', 'r:' + r);
        fragment.appendChild(cell);
      }
    }
    this.rowHeaderLayer.appendChild(fragment);
  };

  FabGrid.prototype.getDisplayRowNumber = function(rowIndex) {
    var treeRowNumber = typeof this.getTreeRowNumber === 'function' ? this.getTreeRowNumber(rowIndex) : null;
    return treeRowNumber == null ? rowIndex + 1 : treeRowNumber;
  };

  FabGrid.prototype.renderSelectionCheckboxes = function(rowRange, reuseExisting) {
    var fragment = document.createDocumentFragment();
    var descriptors;
    var stats;
    var self = this;
    var checkbox;
    var r;
    var cell;
    if (!this.getSelectionCheckboxWidth()) {
      this.selectionTop.innerHTML = '';
      this.selectionLayer.innerHTML = '';
      return;
    }

    if (reuseExisting === true && this.selectionLayer.children.length) {
      descriptors = [];
      for (r = rowRange.start; r < rowRange.end; r += 1) {
        descriptors.push({ key: 'r:' + r, row: r });
      }
      stats = this.reconcileRenderedLayer(this.selectionLayer, descriptors, function(descriptor) {
        return self.createSelectionCell(descriptor.row);
      }, function(existingCell, descriptor, scrollTop) {
        self.updateReusedSelectionCell(existingCell, descriptor.row, scrollTop);
      });
      this._accumulateScrollRenderStats(stats);
      return;
    }

    this.selectionTop.innerHTML = '';
    this.selectionLayer.innerHTML = '';

    checkbox = document.createElement('input');
    checkbox.className = 'fg-selection-checkbox fg-selection-check-all';
    checkbox.type = 'checkbox';
    checkbox.setAttribute('aria-label', this.getText('aria.selectAllRows'));
    checkbox.checked = this.view.length > 0 && this.getSelectedRowCount() === this.view.length;
    checkbox.indeterminate = this.getSelectedRowCount() > 0 && this.getSelectedRowCount() < this.view.length;
    this.selectionTop.appendChild(checkbox);

    for (r = rowRange.start; r < rowRange.end; r += 1) {
      cell = this.createSelectionCell(r);
      if (cell) {
        cell.setAttribute('data-render-key', 'r:' + r);
        fragment.appendChild(cell);
      }
    }
    this.selectionLayer.appendChild(fragment);
  };

  FabGrid.prototype.isAlternatingRow = function(rowIndex) {
    var step = normalizeAlternatingRowStep(this.options.alternatingRowStep);
    return step !== false && Math.floor(rowIndex / step) % 2 === 1;
  };

  FabGrid.prototype.createSelectionCell = function(rowIndex) {
    var row = this.view[rowIndex];
    var cell = document.createElement('div');
    var checkbox = document.createElement('input');
    var groupSelectionState = this.isRowGroup(row) ? this.getRowGroupSelectionState(row) : null;
    var top = (this.options.autoRowHeights === true ? this.getRowTop(rowIndex) :
      rowIndex * this.options.rowHeight) - this.bodyScroll.scrollTop;
    var height = this.getVisibleRowHeight(top, rowIndex);
    if (height <= 0) {
      return null;
    }
    cell.className = 'fg-selection-cell';
    if (this.isAlternatingRow(rowIndex)) {
      cell.className += ' fg-row-even fg-row-alt';
    }
    if (this.hoverRow === rowIndex) {
      cell.className += ' fg-row-hovered';
    }
    if (this.shouldHighlightRow(rowIndex)) {
      cell.className += ' fg-row-selected';
    }
    if (this.isRowGroupFooter(row)) {
      cell.className += ' fg-row-group-footer-cell';
    }
    cell.style.top = top + 'px';
    cell.style.width = this.getSelectionCheckboxWidth() + 'px';
    cell.style.height = height + 'px';
    cell.setAttribute('data-row', rowIndex);
    if (this.isRowGroupFooter(row)) {
      return cell;
    }
    checkbox.className = 'fg-selection-checkbox fg-selection-check';
    checkbox.type = 'checkbox';
    checkbox.checked = groupSelectionState ? groupSelectionState.checked : this.isRowSelected(rowIndex);
    checkbox.indeterminate = groupSelectionState ? groupSelectionState.indeterminate : false;
    checkbox.setAttribute('aria-label', this.getText('aria.selectRow', { rowNumber: this.getDisplayRowNumber(rowIndex) }));
    checkbox.setAttribute('data-row', rowIndex);
    cell.appendChild(checkbox);
    return cell;
  };

  FabGrid.prototype.createRowHeaderCell = function(rowIndex) {
    var row = this.view[rowIndex];
    var cell = document.createElement('div');
    var top = (this.options.autoRowHeights === true ? this.getRowTop(rowIndex) :
      rowIndex * this.options.rowHeight) - this.bodyScroll.scrollTop;
    var height = this.getVisibleRowHeight(top, rowIndex);
    if (height <= 0) {
      return null;
    }
    cell.className = 'fg-row-header-cell';
    if (this.isAlternatingRow(rowIndex)) {
      cell.className += ' fg-row-even fg-row-alt';
    }
    if (this.hoverRow === rowIndex) {
      cell.className += ' fg-row-hovered';
    }
    if (this.shouldHighlightRow(rowIndex)) {
      cell.className += ' fg-row-selected';
    }
    if (this._isRowHeaderCellSelected(rowIndex)) {
      cell.setAttribute('aria-selected', 'true');
    }
    if (this.isRowGroupFooter(row)) {
      cell.className += ' fg-row-group-footer-cell';
    }
    cell.style.top = top + 'px';
    cell.style.width = this.getRowHeaderWidth() + 'px';
    cell.style.height = height + 'px';
    cell.setAttribute('data-row', rowIndex);
    cell.setAttribute('role', 'rowheader');
    cell.textContent = this.isRowGroupFooter(row) ? '' : this.shouldShowRowHeaderText() ? String(this.getDisplayRowNumber(rowIndex)) : '';
    this.applyRowDraggable(cell, rowIndex);
    this.raiseFormatItem(this.createFormatItemEventArgs(this.rowHeaders, cell, rowIndex, 0, {
      item: row,
      value: this.getDisplayRowNumber(rowIndex)
    }));
    return cell;
  };

  FabGrid.prototype.createHeaderCell = function(column, left, frozen, textMeasureContext) {
    var cell = document.createElement('div');
    var title = document.createElement('span');
    var label = document.createElement('span');
    var sortWrap = document.createElement('span');
    var sortOrder = document.createElement('span');
    var sort = document.createElement('span');
    var filterIcon = document.createElement('span');
    var resize = document.createElement('span');
    var search;
    var input;
    var searchIcons;
    var searchEditorConfig;
    var sortDirection = this.getSortDirection(column);
    var sortIndex = this.getSortIndex(column);
    var sortCount = this.getSortStates().length;
    var searchOperator = this.getColumnSearchOperator(column);
    var excelFilterActive = this.isExcelFilterActive(column);
    var headerText = this.getHeaderCellText(column);
    var headerTextWidth;
    var headerBaseContentWidth;
    var headerInlineContentWidth;
    var headerAvailableWidth = Math.max(0, column._width - 1);
    var filterMode = getActiveFilterMode(this.options);
    var headerDepth = toNumber(column._headerDepth, 0);
    var titleHeight = this.getColumnHeaderTitleHeight(column);

    cell.className = 'fg-header-cell';
    this.decorateFrozenDividerCell(cell, column._viewIndex, frozen || 'scroll');
    if (column.align) {
      cell.className += ' fg-header-align-' + column.align;
    }
    cell.style.left = left + 'px';
    cell.style.top = headerDepth * this.getHeaderRowHeight() + 'px';
    cell.style.width = column._width + 'px';
    cell.style.height = titleHeight + this.getSearchRowHeight() + 'px';
    cell.setAttribute('data-col', column._viewIndex);
    cell.setAttribute('data-header-row', headerDepth);
    cell.setAttribute('data-header-title-height', titleHeight);
    cell.setAttribute('data-frozen', frozen ? '1' : '0');
    title.className = 'fg-header-title' +
      (filterMode ? ' fg-header-title-filterable' : '') +
      (sortDirection ? ' fg-header-title-sorted' : '');
    headerTextWidth = this.measureAutoSizeText(headerText, textMeasureContext);
    headerBaseContentWidth = headerTextWidth + (filterMode ? 30 : 20);
    headerInlineContentWidth = headerBaseContentWidth + (sortDirection ? 13 : 0);
    if (headerBaseContentWidth > headerAvailableWidth) {
      title.className += ' fg-header-title-compact';
    }
    if (filterMode && sortDirection && headerInlineContentWidth > headerAvailableWidth) {
      title.className += ' fg-header-title-filter-stacked';
    }
    title.style.height = titleHeight + 'px';
    label.className = 'fg-header-label';
    label.textContent = headerText;
    sortWrap.className = 'fg-sort-wrap' + (sortDirection ? '' : ' fg-sort-wrap-none');
    sortOrder.className = 'fg-sort-order';
    sortOrder.textContent = sortCount > 1 && sortIndex >= 0 ? String(sortIndex + 1) : '';
    sort.className = 'fg-sort' + (sortDirection === 1 ? ' fg-sort-asc' : sortDirection === -1 ? ' fg-sort-desc' : ' fg-sort-none');
    sort.setAttribute('aria-hidden', 'true');
    resize.className = 'fg-resize';
    resize.setAttribute('data-resize-col', column._viewIndex);
    title.appendChild(label);
    sortWrap.appendChild(sortOrder);
    sortWrap.appendChild(sort);
    title.appendChild(sortWrap);
    cell.appendChild(title);
    if (filterMode) {
      filterIcon.className = 'fg-filter-icon' +
        (filterMode === 'searchRow' && searchOperator ? ' fg-filter-icon-active' : '') +
        (filterMode === 'excel' && excelFilterActive ? ' fg-filter-icon-excel-active' : '');
      filterIcon.textContent = filterMode === 'searchRow' && searchOperator ? getColumnSearchOperatorSymbol(searchOperator) : '';
      filterIcon.setAttribute('data-col', column._viewIndex);
      filterIcon.setAttribute('role', 'button');
      filterIcon.setAttribute('aria-label', this.getText('filter.openMenu', { column: headerText }));
      filterIcon.setAttribute('aria-haspopup', 'menu');
      filterIcon.setAttribute('aria-expanded', this.filterMenuColumn === column && this.isFilterMenuOpen() ? 'true' : 'false');
      title.appendChild(filterIcon);
    }
    if (filterMode === 'searchRow') {
      searchEditorConfig = getColumnEditorConfig(column);
      searchIcons = getColumnSearchIconConfigs(column);
      search = document.createElement('span');
      input = document.createElement('input');
      search.className = 'fg-header-search';
      search.style.height = this.getSearchRowHeight() + 'px';
      input.className = 'fg-header-search-input';
      input.type = 'text';
      input.inputMode = column.dataType === 'number' ? 'decimal' :
        (isDateLikeEditorType(searchEditorConfig.type) || searchEditorConfig.type === 'time' ? 'numeric' : 'search');
      input.value = this.getColumnSearchValue(column);
      input.style.textAlign = normalizeTextAlign(column.align);
      input.style.paddingRight = searchIcons.length ? (getIconConfigWidth(searchIcons, 22) + 7) + 'px' : '';
      input.setAttribute('data-col', column._viewIndex);
      input.setAttribute('aria-label', this.getHeaderCellText(column));
      input.setAttribute('autocomplete', 'off');
      if (searchIcons.length) {
        search.className += ' fg-header-search-with-icons';
      }
      search.appendChild(input);
      this.renderHeaderSearchIcons(search, column, searchIcons);
      cell.appendChild(search);
    }
    if (this.options.allowResizing && this._isColumnResizable(column)) {
      cell.appendChild(resize);
    }
    this.raiseFormatItem(this.createFormatItemEventArgs(this.columnHeaders, cell, 0, column._index, {
      column: column,
      value: headerText
    }));
    applyHeaderCellStyle(
      cell.style,
      this.headerCellStyles ? this.headerCellStyles[column.binding] : null
    );
    return cell;
  };

  FabGrid.prototype.decorateFrozenDividerCell = function(cell, colIndex, pane) {
    if (!cell) {
      return;
    }
    if (pane === 'left' && colIndex === this.frozenColumns - 1) {
      cell.className += ' fg-frozen-divider-left';
      return;
    }
    if (pane === 'right' && colIndex === this.scrollableColumnEnd) {
      cell.className += ' fg-frozen-divider-right';
      return;
    }
    if (pane === 'scroll' && this.frozenRightWidth > 0 &&
      this.scrollableColumnEnd > this.frozenColumns && colIndex === this.scrollableColumnEnd - 1) {
      cell.className += ' fg-frozen-divider-right-neighbor';
    }
  };

  FabGrid.prototype.renderHeaderSearchIcons = function(search, column, iconConfigs) {
    var host;
    var button;
    var icon;
    var i;
    iconConfigs = iconConfigs || [];
    host = document.createElement('span');
    host.className = 'fg-header-search-icons';
    //2026.10.22 by codex, keep the built-in clear action independent of custom icon indexes.
    button = document.createElement('button');
    button.type = 'button';
    button.tabIndex = -1;
    button.className = 'fg-header-search-icon fg-header-search-clear icon-search-clear';
    button.setAttribute('data-col', column._viewIndex);
    button.setAttribute('aria-label', this.getText('filter.clearColumnSearch', { column: this.getHeaderCellText(column) }));
    button.title = button.getAttribute('aria-label');
    button.style.width = '22px';
    host.appendChild(button);
    for (i = 0; i < iconConfigs.length; i += 1) {
      icon = iconConfigs[i];
      button = document.createElement('button');
      button.type = 'button';
      button.className = trimText('fg-header-search-icon fg-editor-trigger-custom ' + normalizeClassName(icon.iconCls));
      button.setAttribute('data-col', column._viewIndex);
      button.setAttribute('data-icon-index', i);
      button.setAttribute('aria-label', icon.ariaLabel || this.getHeaderCellText(column));
      button.title = icon.title || '';
      button.textContent = icon.text || '';
      button.style.width = Math.max(18, toNumber(icon.width, 22)) + 'px';
      host.appendChild(button);
    }
    search.appendChild(host);
    this.updateHeaderSearchClearButton(search.querySelector('.fg-header-search-input'));
  };

  //2026.10.22 by codex, update clear visibility and padding without rebuilding the search input.
  FabGrid.prototype.updateHeaderSearchClearButton = function(input) {
    var search = input && input.parentElement;
    var button = search && search.querySelector('.fg-header-search-clear');
    var column;
    var icons;
    var visible;
    if (!button) {
      return;
    }
    column = this.visibleColumns[toNumber(input.getAttribute('data-col'), -1)];
    icons = getColumnSearchIconConfigs(column);
    visible = input.value !== '';
    button.hidden = !visible;
    input.style.paddingRight = icons.length || visible ?
      (getIconConfigWidth(icons, 22) + (visible ? 22 : 0) + 7) + 'px' : '';
  };

  FabGrid.prototype.getColumnSearchValue = function(column) {
    var value = this.columnSearchValues[getColumnSearchKey(column)];
    var mask = getEditorMask(column);
    if (value == null) {
      return '';
    }
    if (mask) {
      return formatMaskText(value, { mask: mask });
    }
    return String(value);
  };

  FabGrid.prototype.getColumnSearchOperator = function(column) {
    return normalizeColumnSearchOperator(this.columnSearchOperators[getColumnSearchKey(column)]);
  };

  FabGrid.prototype.isExcelFilterActive = function(column) {
    return !!(column && this.excelFilters && this.excelFilters[getColumnSearchKey(column)]);
  };

  FabGrid.prototype.getHeaderCellText = function(column) {
    if (!column) {
      return '';
    }
    if (this.headerDisplayMode === 'binding') {
      return column.binding == null ? '' : String(column.binding);
    }
    return column.header || column.binding || '';
  };

  FabGrid.prototype._accumulateScrollRenderStats = function(stats) {
    if (!stats) {
      return;
    }
    if (!this._lastScrollRenderStats) {
      this._lastScrollRenderStats = {
        rendered: 0,
        reused: 0,
        created: 0,
        removed: 0
      };
    }
    this._lastScrollRenderStats.rendered += stats.rendered || 0;
    this._lastScrollRenderStats.reused += stats.reused || 0;
    this._lastScrollRenderStats.created += stats.created || 0;
    this._lastScrollRenderStats.removed += stats.removed || 0;
  };

  FabGrid.prototype.createBodyRenderDescriptors = function(rowRange, colRange, pane) {
    var descriptors = [];
    var start;
    var end;
    var r;
    var c;
    if (pane === 'left') {
      start = 0;
      end = this.frozenColumns;
    } else if (pane === 'right') {
      start = this.scrollableColumnEnd;
      end = this.visibleColumns.length;
    } else {
      start = colRange.start;
      end = colRange.end;
    }
    for (r = rowRange.start; r < rowRange.end; r += 1) {
      if (this.isRowGroup(this.view[r])) {
        descriptors.push({
          key: 'g:' + r,
          row: r,
          pane: pane,
          group: true
        });
        continue;
      }
      for (c = start; c < end; c += 1) {
        descriptors.push({
          key: 'c:' + r + ':' + c,
          row: r,
          col: c,
          pane: pane,
          group: false
        });
      }
    }
    return descriptors;
  };

  FabGrid.prototype.updateReusedBodyCell = function(cell, descriptor, selectionRange, scrollTop = null) {
    var row = this.view[descriptor.row];
    var column = this.visibleColumns[descriptor.col];
    var inRange;
    var isFirstPane;
    var isLastPane;
    var isSelected;
    var rowTop = this.options.autoRowHeights === true ? this.getRowTop(descriptor.row) :
      descriptor.row * this.options.rowHeight;
    //2026.12.14 by codex, Avoid forcing layout between cell writes when the built-in height lookup only needs the row index.
    var useRowIndex = this.options.autoRowHeights === true && descriptor.pane === 'scroll' &&
      typeof descriptor.row === 'number' && this.getVisibleRowHeight === defaultVisibleRowHeight;
    var viewportTop = useRowIndex ? undefined :
      rowTop - (scrollTop == null ? this.bodyScroll.scrollTop : scrollTop);
    cell.style.top = descriptor.pane === 'scroll' ?
      rowTop + 'px' :
      viewportTop + 'px';
    cell.style.height = this.getVisibleRowHeight(viewportTop, descriptor.row) + 'px';
    if (descriptor.group) {
      isSelected = this.shouldHighlightRow(descriptor.row);
      isFirstPane = descriptor.pane === 'left' ||
        descriptor.pane === 'scroll' && !this.frozenWidth ||
        descriptor.pane === 'right' && !this.frozenWidth && !this.scrollableWidth;
      isLastPane = descriptor.pane === 'right' ||
        descriptor.pane === 'scroll' && !this.frozenRightWidth ||
        descriptor.pane === 'left' && !this.scrollableWidth && !this.frozenRightWidth;
      cell.classList.toggle('fg-row-group-selected', isSelected);
      cell.classList.toggle('fg-row-group-selected-start', isSelected && isFirstPane);
      cell.classList.toggle('fg-row-group-selected-end', isSelected && isLastPane);
      return;
    }
    inRange = !!selectionRange && !this.isRowGroupFooter(row) &&
      descriptor.row >= selectionRange.row && descriptor.row <= selectionRange.row2 &&
      descriptor.col >= selectionRange.col && descriptor.col <= selectionRange.col2;
    cell.classList.toggle('fg-row-hovered', this.hoverRow === descriptor.row);
    cell.classList.toggle('fg-row-selected', this.shouldHighlightRow(descriptor.row));
    cell.classList.toggle('fg-selected', this.selection.row === descriptor.row && this.selection.col === descriptor.col);
    cell.classList.toggle('fg-range-selected', inRange);
    cell.classList.toggle('fg-range-top', inRange && descriptor.row === selectionRange.row);
    cell.classList.toggle('fg-range-bottom', inRange && descriptor.row === selectionRange.row2);
    cell.classList.toggle('fg-range-left', inRange && descriptor.col === selectionRange.col);
    cell.classList.toggle('fg-range-right', inRange && descriptor.col === selectionRange.col2);
    if (this.getCellValidationError(row, column)) {
      cell.classList.add('fg-cell-invalid');
      cell.setAttribute('aria-invalid', 'true');
    } else {
      cell.classList.remove('fg-cell-invalid');
      cell.removeAttribute('aria-invalid');
    }
  };

  FabGrid.prototype.reconcileBodyLayer = function(layer, rowRange, colRange, pane, selectionRange) {
    var self = this;
    var descriptors = this.createBodyRenderDescriptors(rowRange, colRange, pane);
    return this.reconcileRenderedLayer(layer, descriptors, function(descriptor) {
      if (descriptor.group) {
        return self.createRowGroupCell(descriptor.row, descriptor.pane);
      }
      return self.createBodyCell(descriptor.row, descriptor.col, descriptor.pane, selectionRange);
    }, function(cell, descriptor, scrollTop) {
      self.updateReusedBodyCell(cell, descriptor, selectionRange, scrollTop);
    });
  };

  FabGrid.prototype.renderBody = function(rowRange, colRange, reuseExisting) {
    var frozenFragment = document.createDocumentFragment();
    var frozenRightFragment = document.createDocumentFragment();
    var scrollFragment = document.createDocumentFragment();
    var rendered = 0;
    var selectionRange = this._getVisualSelectionRange();
    var cell;
    var r;
    var c;

    if (reuseExisting === true &&
        (this.frozenLayer.children.length || this.frozenRightLayer.children.length || this.cellLayer.children.length)) {
      this._lastScrollRenderStats = {
        rendered: 0,
        reused: 0,
        created: 0,
        removed: 0
      };
      this._accumulateScrollRenderStats(
        this.reconcileBodyLayer(this.frozenLayer, rowRange, colRange, 'left', selectionRange)
      );
      this._accumulateScrollRenderStats(
        this.reconcileBodyLayer(this.cellLayer, rowRange, colRange, 'scroll', selectionRange)
      );
      this._accumulateScrollRenderStats(
        this.reconcileBodyLayer(this.frozenRightLayer, rowRange, colRange, 'right', selectionRange)
      );
      return this._lastScrollRenderStats.rendered;
    }

    this.frozenLayer.innerHTML = '';
    this.frozenRightLayer.innerHTML = '';
    this.cellLayer.innerHTML = '';

    for (r = rowRange.start; r < rowRange.end; r += 1) {
      if (this.isRowGroup(this.view[r])) {
        cell = this.createRowGroupCell(r, 'left');
        if (cell) {
          cell.setAttribute('data-render-key', 'g:' + r);
          frozenFragment.appendChild(cell);
          rendered += 1;
        }
        cell = this.createRowGroupCell(r, 'scroll');
        if (cell) {
          cell.setAttribute('data-render-key', 'g:' + r);
          scrollFragment.appendChild(cell);
          rendered += 1;
        }
        cell = this.createRowGroupCell(r, 'right');
        if (cell) {
          cell.setAttribute('data-render-key', 'g:' + r);
          frozenRightFragment.appendChild(cell);
          rendered += 1;
        }
        continue;
      }
      for (c = 0; c < this.frozenColumns; c += 1) {
        cell = this.createBodyCell(r, c, 'left', selectionRange);
        if (cell) {
          cell.setAttribute('data-render-key', 'c:' + r + ':' + c);
          frozenFragment.appendChild(cell);
          rendered += 1;
        }
      }
      for (c = colRange.start; c < colRange.end; c += 1) {
        cell = this.createBodyCell(r, c, 'scroll', selectionRange);
        if (cell) {
          cell.setAttribute('data-render-key', 'c:' + r + ':' + c);
          scrollFragment.appendChild(cell);
          rendered += 1;
        }
      }
      for (c = this.scrollableColumnEnd; c < this.visibleColumns.length; c += 1) {
        cell = this.createBodyCell(r, c, 'right', selectionRange);
        if (cell) {
          cell.setAttribute('data-render-key', 'c:' + r + ':' + c);
          frozenRightFragment.appendChild(cell);
          rendered += 1;
        }
      }
    }

    this.frozenLayer.appendChild(frozenFragment);
    this.frozenRightLayer.appendChild(frozenRightFragment);
    this.cellLayer.appendChild(scrollFragment);
    return rendered;
  };

  FabGrid.prototype.createRowGroupCell = function(rowIndex, pane) {
    var group = this.view[rowIndex];
    var cell = document.createElement('div');
    var expander = document.createElement('span');
    var label = document.createElement('span');
    var summaryInfos;
    var summary;
    var fixedLeftWidth = this.getFixedLeftWidth();
    var top = this.options.autoRowHeights === true ? this.getRowTop(rowIndex) :
      rowIndex * this.options.rowHeight;
    var viewportTop = top - this.bodyScroll.scrollTop;
    var height = this.getVisibleRowHeight(viewportTop, rowIndex);
    var paneStart = 0;
    var paneEnd = this.visibleColumns.length;
    var paneLeft = fixedLeftWidth;
    var paneWidth = Math.max(this.totalWidth, this.bodyScroll.clientWidth - fixedLeftWidth);
    var paneTop = top;
    var summaryLeftOffset = 0;
    var showLabel = true;
    var isSelected = this.shouldHighlightRow(rowIndex);
    var isFirstPane;
    var isLastPane;
    var i;
    if (!group || height <= 0) {
      return null;
    }

    if (pane === 'left') {
      if (!this.frozenWidth) {
        return null;
      }
      paneEnd = this.frozenColumns;
      paneLeft = 0;
      paneWidth = this.frozenWidth;
      paneTop = viewportTop;
    } else if (pane === 'scroll') {
      if (!this.scrollableWidth) {
        return null;
      }
      paneStart = this.frozenColumns;
      paneEnd = this.scrollableColumnEnd;
      paneLeft = fixedLeftWidth + this.frozenWidth;
      paneWidth = this.scrollableWidth;
      summaryLeftOffset = this.frozenWidth;
      showLabel = this.frozenColumns === 0;
    } else if (pane === 'right') {
      if (!this.frozenRightWidth) {
        return null;
      }
      paneStart = this.scrollableColumnEnd;
      paneLeft = 0;
      paneWidth = this.frozenRightWidth;
      paneTop = viewportTop;
      summaryLeftOffset = this.frozenRightStartLeft;
      showLabel = paneStart === 0;
    }

    isFirstPane = pane === 'left' ||
      (pane === 'scroll' && !this.frozenWidth) ||
      (pane === 'right' && !this.frozenWidth && !this.scrollableWidth);
    isLastPane = pane === 'right' ||
      (pane === 'scroll' && !this.frozenRightWidth) ||
      (pane === 'left' && !this.scrollableWidth && !this.frozenRightWidth);
    cell.className = 'fg-cell fg-row-group-cell fg-row-group-pane-' + pane;
    this.decorateFrozenDividerCell(cell,
      pane === 'left' ? this.frozenColumns - 1 :
        pane === 'right' ? this.scrollableColumnEnd : this.scrollableColumnEnd - 1,
      pane);
    if (isSelected) {
      cell.className += ' fg-row-group-selected';
      if (isFirstPane) {
        cell.className += ' fg-row-group-selected-start';
      }
      if (isLastPane) {
        cell.className += ' fg-row-group-selected-end';
      }
    }
    cell.style.left = paneLeft + 'px';
    cell.style.top = paneTop + 'px';
    cell.style.width = paneWidth + 'px';
    cell.style.height = height + 'px';
    cell.style.setProperty('--fg-row-group-indent', (group.level || 0) * 16 + 'px');
    cell.style.backgroundColor = '#e1e1e1';
    cell.style.backgroundImage = 'none';
    cell.setAttribute('data-row', rowIndex);
    cell.setAttribute('data-row-group', group.key);
    cell.setAttribute('role', showLabel ? 'rowheader' : 'gridcell');
    if (showLabel) {
      expander.className = 'fg-row-group-expander';
      expander.textContent = group.collapsed ? '▸' : '▾';
      label.className = 'fg-row-group-label';
      label.textContent = group.label;
      cell.appendChild(expander);
      cell.appendChild(label);
    }
    summaryInfos = this.getRowGroupSummaryInfos(group);
    for (i = 0; i < summaryInfos.length; i += 1) {
      if (summaryInfos[i].columnIndex < paneStart || summaryInfos[i].columnIndex >= paneEnd) {
        continue;
      }
      summary = document.createElement('span');
      summary.className = 'fg-row-group-summary';
      summary.setAttribute('data-col', summaryInfos[i].columnIndex);
      summary.textContent = summaryInfos[i].text;
      summary.style.left = (summaryInfos[i].left - summaryLeftOffset) + 'px';
      summary.style.width = summaryInfos[i].width + 'px';
      summary.style.textAlign = summaryInfos[i].textAlign;
      summary.style.justifyContent = summaryInfos[i].justifyContent;
      if (summaryInfos[i].color) {
        summary.style.color = summaryInfos[i].color;
      }
      cell.appendChild(summary);
    }
    return cell;
  };

  FabGrid.prototype.getRowGroupSummaryInfos = function(group) {
    var summaries = [];
    var i;
    var column;
    var value;
    if (!group || !group.aggregates) {
      return summaries;
    }
    for (i = 0; i < this.visibleColumns.length; i += 1) {
      column = this.visibleColumns[i];
      if (column && column.aggregate) {
        value = this.getRowGroupAggregateValue(group, column);
        value = this.formatAggregateValue(value, column, group.items);
        if (value) {
          summaries.push({
            columnIndex: i,
            text: value == null ? '' : String(value),
            left: column._left,
            width: column._width,
            textAlign: normalizeTextAlign(column.align),
            justifyContent: normalizeJustifyContent(column.align),
            color: column.color || ''
          });
        }
      }
    }
    return summaries;
  };

  FabGrid.prototype.createBodyCell = function(rowIndex, colIndex, pane, selectionRange) {
    var row = this.view[rowIndex];
    var column = this.visibleColumns[colIndex];
    var value = this.isRowGroupFooter(row) ? this.getRowGroupFooterValue(row, column) : getByBinding(row, column.binding);
    var cell = document.createElement('div');
    var isFrozen = pane === true || pane === 'left' || pane === 'right';
    var left = this.getFixedLeftWidth() + column._left;
    var rowTop = this.options.autoRowHeights === true ? this.getRowTop(rowIndex) :
      rowIndex * this.options.rowHeight;
    var top = isFrozen ? rowTop - this.bodyScroll.scrollTop : rowTop;
    //2026.12.14 by codex, New center cells use absolute offsets and the built-in auto height only needs the row index.
    var useRowIndex = this.options.autoRowHeights === true && pane === 'scroll' &&
      typeof rowIndex === 'number' && this.getVisibleRowHeight === defaultVisibleRowHeight;
    var viewportTop = useRowIndex ? undefined : rowTop - this.bodyScroll.scrollTop;
    var height = this.getVisibleRowHeight(viewportTop, rowIndex);

    if (height <= 0) {
      return null;
    }

    if (pane === true || pane === 'left') {
      left = column._left;
    } else if (pane === 'right') {
      left = column._left - this.frozenRightStartLeft;
    }

    cell.className = 'fg-cell';
    this.decorateFrozenDividerCell(cell, colIndex, pane === true ? 'left' : pane);
    if (this.isAlternatingRow(rowIndex)) {
      cell.className += ' fg-row-even fg-row-alt';
    }
    if (column.align) {
      cell.className += ' fg-align-' + column.align;
    }
    if (column.cssClass) {
      cell.className = trimText(cell.className + ' ' + trimText(column.cssClass));
    }
    if (column.color) {
      cell.style.color = column.color;
    }
    if (this.hoverRow === rowIndex) {
      cell.className += ' fg-row-hovered';
    }
    if (this.shouldHighlightRow(rowIndex)) {
      cell.className += ' fg-row-selected';
    }
    if (this.isRowGroupFooter(row)) {
      cell.className += ' fg-row-group-footer-cell';
    }
    if (this.selection.row === rowIndex && this.selection.col === colIndex) {
      cell.className += ' fg-selected';
    }
    if (selectionRange && this.isCellInSelectionRange(rowIndex, colIndex)) {
      cell.className += ' fg-range-selected';
      if (rowIndex === selectionRange.row) {
        cell.className += ' fg-range-top';
      }
      if (rowIndex === selectionRange.row2) {
        cell.className += ' fg-range-bottom';
      }
      if (colIndex === selectionRange.col) {
        cell.className += ' fg-range-left';
      }
      if (colIndex === selectionRange.col2) {
        cell.className += ' fg-range-right';
      }
    }
    if (this.getCellValidationError(row, column)) {
      cell.className += ' fg-cell-invalid';
      cell.setAttribute('aria-invalid', 'true');
    }
    cell.style.left = left + 'px';
    cell.style.top = top + 'px';
    cell.style.width = column._width + 'px';
    cell.style.height = height + 'px';
    cell.setAttribute('data-row', rowIndex);
    cell.setAttribute('data-col', colIndex);
    cell.setAttribute('role', 'gridcell');
    this.applyRowDraggable(cell, rowIndex);
    this.renderCellContent(cell, row, column, value, rowIndex, colIndex);
    this.decorateTreeCell(cell, row, column, rowIndex);
    if (this.options.autoRowHeights === true) {
      cell.style.whiteSpace = cell.style.whiteSpace || (column.wordWrap === false ? 'pre' : 'pre-wrap');
    }
    return cell;
  };

  FabGrid.prototype.getVisibleRowHeight = function(viewportTop, rowIndex) {
    if (this.options.autoRowHeights === true) {
      return this.getRowHeight(typeof rowIndex === 'number' ? rowIndex :
        this.getRowIndexAtOffset(viewportTop + this.bodyScroll.scrollTop));
    }
    return this.options.rowHeight;
  };

  var defaultRowTop = FabGrid.prototype.getRowTop;
  var defaultRowHeight = FabGrid.prototype.getRowHeight;
  var defaultVisibleRowHeight = FabGrid.prototype.getVisibleRowHeight;

  FabGrid.prototype.getCellDisplayText = function(item, column, value) {
    var text = value == null ? '' : String(value);
    var editorConfig = getColumnEditorConfig(column);
    var number;
    if (this.isRowGroupFooter(item)) {
      text = column.aggregate ? this.formatAggregateValue(value, column, item.items) : '';
      return text == null ? '' : String(text);
    }
    if (editorConfig.type === 'combo' || editorConfig.type === 'combogrid') {
      text = getComboboxTextByValue(value, editorConfig);
    }
    if (column.dataType === 'number') {
      number = normalizeNumberValue(value);
      if (number != null) {
        text = shouldUseThousandsSeparator(column) || getNumberPrecision(column) != null ?
          formatNumberDisplayText(number, column) : String(number);
      }
    }
    if (editorConfig.type === 'time' && getEditorMask(column)) {
      text = formatMaskText(value, getMaskOptions(column, getEditorMask(column)));
    } else if (getExplicitEditorMask(column)) {
      text = formatMaskText(value, getMaskOptions(column, getExplicitEditorMask(column)));
    }
    if (typeof column.formatter === 'function') {
      text = column.formatter(value, item, column);
    }
    return text == null ? '' : String(text);
  };

  FabGrid.prototype.getPanelCellData = function(panel, row, col, formatted) {
    var column = this.columns[col] || null;
    var item;
    var value;
    if (!panel) {
      return undefined;
    }
    if (panel.cellType === CellType.ColumnHeader) {
      return column ? this.getHeaderCellText(column) : undefined;
    }
    if (panel.cellType === CellType.ColumnFooter) {
      return column ? formatted ? this.getFooterCellText(row, column) : this.getFooterCellValue(row, column) : undefined;
    }
    if (panel.cellType === CellType.RowHeader) {
      return row >= 0 && row < this.view.length ? this.getDisplayRowNumber(row) : undefined;
    }
    if (panel.cellType === CellType.TopLeft) {
      return this.options.rowHeaderHeader;
    }
    if (panel.cellType === CellType.BottomLeft) {
      return this.getFooterRowLabel(row);
    }
    if (panel.cellType !== CellType.Cell || !column) {
      return undefined;
    }
    item = this.view[row];
    if (!item || this.isRowGroup(item)) {
      return undefined;
    }
    value = this.isRowGroupFooter(item) ? this.getRowGroupFooterValue(item, column) : getByBinding(item, column.binding);
    return formatted ? this.getCellDisplayText(item, column, value) : value;
  };

  FabGrid.prototype.createFormatItemEventArgs = function(panel, cell, row, col, detail) {
    var grid = this;
    var args;
    detail = detail || {};
    args = {
      grid: grid,
      panel: panel,
      range: {
        row: row,
        col: col,
        row2: row,
        col2: col
      },
      row: row,
      col: col,
      rowIndex: row,
      colIndex: col,
      viewCol: detail.viewCol == null ? col : detail.viewCol,
      data: detail.item == null ? null : detail.item,
      item: detail.item == null ? null : detail.item,
      column: detail.column || null,
      value: detail.value,
      cell: cell,
      updateContent: true,
      cancel: false,
      getColumn: function() {
        return args.column;
      },
      getRow: function() {
        return grid.rows[args.row] || null;
      }
    };
    return args;
  };

  FabGrid.prototype.raiseFormatItem = function(args) {
    this.emit('formatItem', args);
    return args;
  };

  FabGrid.prototype.renderCellContent = function(cell, item, column, value, rowIndex, colIndex) {
    var text = this.getCellDisplayText(item, column, value);
    var editorConfig = getColumnEditorConfig(column);
    var templateApplied = this.applyCellTemplate(cell, item, column, value, text, rowIndex);
    var args;
    if (!templateApplied) {
      if (!this.isRowGroupFooter(item) && editorConfig.type === 'color' && typeof column.formatter !== 'function') {
        this.renderColorCellContent(cell, text);
      } else {
        cell.textContent = this.options.autoRowHeights === true ? text : text.replace(/\r\n?|\n/g, ' ');
      }
    }
    args = this.createFormatItemEventArgs(this.cells, cell, rowIndex, column._index, {
      item: item,
      column: column,
      value: value,
      viewCol: colIndex
    });
    if (!this.isRowGroupFooter(item)) {
      if (typeof this.options.formatCell === 'function') {
        this.options.formatCell(args);
      }
      if (typeof this.options.itemFormatter === 'function') {
        this.options.itemFormatter(this.cells, rowIndex, colIndex, cell);
      }
    }
    this.raiseFormatItem(args);
    this.queueCellOverflowCheck(cell);
  };

  FabGrid.prototype.isCellContentOverflowing = function(cell) {
    var target;
    if (!cell || !cell.classList) {
      return false;
    }
    target = typeof cell.querySelector === 'function' ?
      cell.querySelector('.fg-cell-maker, .fg-tree-cell-content') : null;
    target = target || cell;
    return target.scrollWidth > target.clientWidth;
  };

  FabGrid.prototype.updateCellOverflowState = function(cell) {
    var overflowed;
    if (!cell || !cell.classList) {
      return false;
    }
    overflowed = this.isCellContentOverflowing(cell);
    cell.classList.toggle('fg-cell-content-overflow', overflowed);
    return overflowed;
  };

  FabGrid.prototype.flushCellOverflowChecks = function() {
    var cells = this._cellOverflowCheckQueue || [];
    var checks = [];
    var i;
    this._cellOverflowCheckQueue = [];
    this.cellOverflowRaf = 0;
    if (this.disposed) {
      return;
    }
    for (i = 0; i < cells.length; i += 1) {
      if (!this.root || typeof this.root.contains !== 'function' || this.root.contains(cells[i])) {
        checks.push({
          cell: cells[i],
          overflowed: this.isCellContentOverflowing(cells[i])
        });
      }
    }
    for (i = 0; i < checks.length; i += 1) {
      checks[i].cell.classList.toggle('fg-cell-content-overflow', checks[i].overflowed);
    }
  };

  FabGrid.prototype.queueCellOverflowCheck = function(cell) {
    var self = this;
    if (!cell || !cell.classList || this.disposed) {
      return;
    }
    cell.classList.remove('fg-cell-content-overflow');
    this._cellOverflowCheckQueue = this._cellOverflowCheckQueue || [];
    this._cellOverflowCheckQueue.push(cell);
    if (this.cellOverflowRaf || typeof requestAnimationFrame !== 'function') {
      return;
    }
    this.cellOverflowRaf = requestAnimationFrame(function() {
      self.flushCellOverflowChecks();
    });
  };

  FabGrid.prototype.getCellTemplateRenderer = function(column) {
    var template = column ? column.cellTemplate : null;
    if (typeof template === 'function') {
      return template;
    }
    if (typeof template !== 'string') {
      return null;
    }
    if (column._cellTemplateSource !== template || typeof column._cellTemplateRenderer !== 'function') {
      column._cellTemplateSource = template;
      column._cellTemplateRenderer = compileCellTemplateString(template);
    }
    return column._cellTemplateRenderer;
  };

  FabGrid.prototype.applyCellTemplate = function(cell, item, column, value, text, rowIndex) {
    var renderer = this.getCellTemplateRenderer(column);
    var originalStyle;
    var ctx;
    var result;
    if (!renderer) {
      return false;
    }
    ctx = {
      col: column,
      row: this.rows[rowIndex] || null,
      item: item,
      value: value,
      text: text
    };
    if (typeof column.cellTemplate === 'function' && cell.style && typeof cell.style.item === 'function') {
      originalStyle = captureCellInlineStyle(cell.style);
      try {
        result = renderer(ctx, cell);
      } finally {
        restoreCellTemplateStyle(cell, originalStyle);
      }
    } else {
      result = renderer(ctx, cell);
    }
    if (result != null) {
      result = String(result);
      // Preserve HTML and entity parsing while avoiding it for plain text cells.
      if (result.indexOf('<') < 0 && result.indexOf('&') < 0) {
        cell.textContent = result;
      } else {
        cell.innerHTML = result;
      }
    }
    return true;
  };

  FabGrid.prototype.renderColorCellContent = function(cell, value) {
    var color = normalizeColorValue(value);
    var swatch;
    var text;
    cell.className += ' fg-color-cell';
    cell.textContent = '';
    if (color) {
      swatch = document.createElement('span');
      swatch.className = 'fg-color-swatch';
      swatch.style.backgroundColor = color;
      cell.appendChild(swatch);
    }
    text = document.createElement('span');
    text.className = 'fg-color-text';
    text.textContent = value == null ? '' : String(value);
    cell.appendChild(text);
  };

  FabGrid.prototype.renderSelection = function() {
    if (this.editing) {
      this.positionEditor();
    }
  };
}
