import { isCollectionView } from '../collections/collection-view.js?v=20260727-collection-view-sort-v1';

export function createDictionary() {
  return Object.create(null);
}

var bindingPathCache = createDictionary();
var bindingPathCacheSize = 0;
var BINDING_PATH_CACHE_LIMIT = 1024;

function getBindingPath(binding) {
  var key;
  var parts;
  var i;
  if (binding == null || binding === '') {
    return null;
  }
  //2026.12.14 by codex, A missing key in this null-prototype cache is undefined. Invalid paths cache null.
  key = typeof binding === 'string' ? binding : String(binding);
  parts = bindingPathCache[key];
  if (parts !== undefined) {
    return parts;
  }
  parts = key.split('.');
  for (i = 0; i < parts.length; i += 1) {
    if (!parts[i] || parts[i] === '__proto__' || parts[i] === 'prototype' || parts[i] === 'constructor') {
      parts = null;
      break;
    }
  }
  if (bindingPathCacheSize >= BINDING_PATH_CACHE_LIMIT) {
    bindingPathCache = createDictionary();
    bindingPathCacheSize = 0;
  }
  bindingPathCache[key] = parts;
  bindingPathCacheSize += 1;
  return parts;
}

export function isSafeBinding(binding) {
  return getBindingPath(binding) !== null;
}

export function getByBinding(item, binding) {
  var parts;
  var i;
  var value = item;
  if (!item) {
    return undefined;
  }
  parts = getBindingPath(binding);
  if (!parts) {
    return undefined;
  }
  for (i = 0; i < parts.length; i += 1) {
    if (value == null) {
      return undefined;
    }
    value = value[parts[i]];
  }
  return value;
}

export function setByBinding(item, binding, value) {
  var parts = getBindingPath(binding);
  var target = item;
  var i;
  if (!item || !parts) {
    return false;
  }
  for (i = 0; i < parts.length - 1; i += 1) {
    if (!Object.prototype.hasOwnProperty.call(target, parts[i]) || target[parts[i]] == null) {
      target[parts[i]] = {};
    }
    if (typeof target[parts[i]] !== 'object' && typeof target[parts[i]] !== 'function') {
      return false;
    }
    target = target[parts[i]];
  }
  target[parts[parts.length - 1]] = value;
  return true;
}

export function prepareSortValue(value, type) {
  if (value == null) {
    return null;
  }
  if (type === 'number') {
    return normalizeNumberValue(value);
  }
  if (type === 'date') {
    return new Date(value).getTime();
  }
  if (type === 'boolean') {
    return value ? 1 : 0;
  }
  return String(value).toLowerCase();
}

export function normalizeNumberValue(value) {
  var number;
  if (value == null || value === '') {
    return null;
  }
  if (typeof value === 'string') {
    value = value.replace(/,/g, '').replace(/\s/g, '');
    if (!value) {
      return null;
    }
  }
  number = Number(value);
  return isFinite(number) ? number : null;
}

function getNumberDecimalPlaces(value) {
  var text = String(value).toLowerCase();
  var exponentIndex = text.indexOf('e');
  var exponent = 0;
  var decimalIndex;
  if (exponentIndex >= 0) {
    exponent = Number(text.slice(exponentIndex + 1)) || 0;
    text = text.slice(0, exponentIndex);
  }
  decimalIndex = text.indexOf('.');
  return Math.max(0, (decimalIndex < 0 ? 0 : text.length - decimalIndex - 1) - exponent);
}

export function comparePreparedValues(a, b) {
  if (a == null && b == null) {
    return 0;
  }
  if (a == null) {
    return -1;
  }
  if (b == null) {
    return 1;
  }
  if (a < b) {
    return -1;
  }
  if (a > b) {
    return 1;
  }
  return 0;
}

export function compareValues(a, b, type) {
  return comparePreparedValues(
    prepareSortValue(a, type),
    prepareSortValue(b, type)
  );
}

function createPreparedSortValues(item, sortStates) {
  var values = new Array(sortStates.length);
  var sortState;
  var i;
  for (i = 0; i < sortStates.length; i += 1) {
    sortState = sortStates[i];
    values[i] = prepareSortValue(
      getByBinding(item, sortState.column.binding),
      sortState.column.dataType
    );
  }
  return values;
}

export function normalizePagination(pageNumber, pageSize, total, defaultPageSize) {
  var normalizedSize = Math.max(1, Math.floor(toFiniteNumber(pageSize, defaultPageSize || 10)));
  var pageCount = Math.max(1, Math.ceil(Math.max(0, toFiniteNumber(total, 0)) / normalizedSize));
  return {
    pageNumber: clampNumber(Math.floor(toFiniteNumber(pageNumber, 1)), 1, pageCount),
    pageSize: normalizedSize,
    pageCount: pageCount
  };
}

export function createRemoteSortParams(sortStates) {
  var fields = [];
  var orders = [];
  (sortStates || []).forEach(function(sortState) {
    if (sortState && sortState.column && typeof sortState.column.binding === 'string' && sortState.column.binding) {
      fields.push(sortState.column.binding);
      orders.push(sortState.direction === -1 ? 'desc' : 'asc');
    }
  });
  return fields.length ? { sort: fields.join(','), order: orders.join(',') } : {};
}

export function normalizeRemoteData(data) {
  var rows = data && Array.isArray(data.rows) ? data.rows : [];
  return { rows: rows, total: Math.max(0, toFiniteNumber(data && data.total, rows.length)) };
}

export function normalizeRemoteCredentials(value) {
  var credentials = String(value || '').toLowerCase();
  return credentials === 'include' || credentials === 'omit' ? credentials : 'same-origin';
}

export function createRemoteRequest(url, method, params, credentials) {
  var normalizedMethod = String(method || 'get').toUpperCase();
  var requestUrl = String(url || '');
  var headers = { Accept: 'application/json' };
  var body = new URLSearchParams();
  Object.keys(params || {}).forEach(function(key) {
    if (params[key] != null) body.append(key, params[key]);
  });
  if (normalizedMethod === 'GET') {
    requestUrl += (requestUrl.indexOf('?') >= 0 ? '&' : '?') + body.toString();
  } else if (normalizedMethod === 'POST') {
    headers['Content-Type'] = 'application/x-www-form-urlencoded;charset=UTF-8';
  } else {
    throw new Error('Remote method must be GET or POST.');
  }
  return {
    url: requestUrl,
    options: {
      method: normalizedMethod,
      credentials: normalizeRemoteCredentials(credentials),
      headers: headers,
      body: normalizedMethod === 'POST' ? body.toString() : undefined
    }
  };
}

export function normalizeGroupConfigs(groups, maxLevels) {
  var source = Array.isArray(groups) ? groups : [];
  var configs = [];
  var limit = Math.max(0, maxLevels == null ? 3 : maxLevels);
  var i;
  for (i = 0; i < source.length && configs.length < limit; i += 1) {
    if (source[i]) configs.push(source[i]);
  }
  return configs;
}

export function getGroupStateKey(parentStateKey, key, level) {
  return !parentStateKey && level === 0 ? key : parentStateKey + '\u001f' + level + ':' + key;
}

export function getGroupKey(item, config, index, grid) {
  var getter = config.key || config.getKey;
  var bindings = config.bindings || config.binding || config.fields || config.field;
  var values = [];
  var i;
  if (typeof getter === 'function') return String(getter({ grid: grid, item: item, row: index }));
  if (!Array.isArray(bindings)) bindings = bindings == null ? [] : [bindings];
  for (i = 0; i < bindings.length; i += 1) values.push(getByBinding(item, bindings[i]));
  return values.join('_');
}

export function createGroupBuckets(rows, config, grid) {
  var buckets = [];
  var lookup = createDictionary();
  var item;
  var key;
  var bucket;
  var i;
  for (i = 0; i < rows.length; i += 1) {
    item = rows[i];
    key = getGroupKey(item, config, i, grid);
    if (!Object.prototype.hasOwnProperty.call(lookup, key)) {
      bucket = { key: key, items: [], firstItem: item };
      lookup[key] = bucket;
      buckets.push(bucket);
    }
    lookup[key].items.push(item);
  }
  return buckets;
}

export function calculateAggregate(aggregate, column, rows, grid) {
  var count = 0;
  var sum = 0;
  var compensation = 0;
  var scaledSum = 0;
  var scale = 1;
  var scalePrecision = 0;
  var canUseScaledSum = true;
  var min = null;
  var max = null;
  var i;
  var value;
  var number;
  var name;
  var precision;
  var multiplier;
  var scaledNumber;
  var corrected;
  var nextSum;
  if (typeof aggregate === 'function') {
    return aggregate({ grid: grid, column: column, rows: rows, getValue: function(item) { return getByBinding(item, column.binding); } });
  }
  name = String(aggregate).toLowerCase();
  if (name === 'count') return rows.length;
  for (i = 0; i < rows.length; i += 1) {
    value = getByBinding(rows[i], column.binding);
    if (value == null || value === '') continue;
    number = normalizeNumberValue(value);
    if (number == null) continue;
    corrected = number - compensation;
    nextSum = sum + corrected;
    compensation = (nextSum - sum) - corrected;
    sum = nextSum;
    if (canUseScaledSum) {
      precision = getNumberDecimalPlaces(number);
      if (precision > scalePrecision) {
        multiplier = Math.pow(10, precision - scalePrecision);
        if (!Number.isSafeInteger(scaledSum * multiplier)) {
          canUseScaledSum = false;
        } else {
          scaledSum *= multiplier;
          scale *= multiplier;
          scalePrecision = precision;
        }
      }
      if (canUseScaledSum) {
        scaledNumber = Math.round(number * scale);
        if (!Number.isSafeInteger(scaledNumber) ||
            !Number.isSafeInteger(scaledSum + scaledNumber)) {
          canUseScaledSum = false;
        } else {
          scaledSum += scaledNumber;
        }
      }
    }
    count += 1;
    if (min == null || number < min) min = number;
    if (max == null || number > max) max = number;
  }
  if (canUseScaledSum && count) {
    sum = scaledSum / scale;
  }
  if (name === 'avg' || name === 'average') return count ? sum / count : null;
  if (name === 'min') return min;
  if (name === 'max') return max;
  return count ? sum : null;
}

function toFiniteNumber(value, fallback) {
  var number = Number(value);
  return isFinite(number) ? number : fallback;
}

function clampNumber(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function normalizeExcelFilter(filter, normalizeOperator) {
  var type;
  var values;
  if (!filter || typeof filter !== 'object') {
    return null;
  }
  type = String(filter.type || filter.mode || '').toLowerCase();
  if (type === 'values') {
    values = Array.isArray(filter.values) ? filter.values.slice() : [];
    return { type: 'values', values: values };
  }
  return null;
}

function cloneExcelFilter(filter) {
  if (!filter) {
    return null;
  }
  return filter.type === 'values' ? {
    type: 'values',
    values: Array.isArray(filter.values) ? filter.values.slice() : []
  } : null;
}

function cloneExcelFilters(filters) {
  var result = {};
  var key;
  var filter;
  for (key in filters) {
    if (Object.prototype.hasOwnProperty.call(filters, key)) {
      filter = cloneExcelFilter(filters[key]);
      if (filter) {
        result[key] = filter;
      }
    }
  }
  return result;
}

function hasExcelFilters(filters) {
  var key;
  for (key in filters || {}) {
    if (Object.prototype.hasOwnProperty.call(filters, key) && filters[key]) {
      return true;
    }
  }
  return false;
}


export function installFabGridData(FabGrid, context) {
  var DEFAULT_OPTIONS = context.DEFAULT_OPTIONS;
  var formatNumberDisplayText = context.formatNumberDisplayText;
  var getActiveFilterMode = context.getActiveFilterMode;
  var getColumnSearchKey = context.getColumnSearchKey;
  var hasFilterMode = context.hasFilterMode;
  var mergeOptions = context.mergeOptions;
  var normalizeColumnSearchOperator = context.normalizeColumnSearchOperator;
  var rowMatchesExcelFilters = context.rowMatchesExcelFilters;
  var rowMatchesColumnSearch = context.rowMatchesColumnSearch;
  var rowMatchesSearch = context.rowMatchesSearch;

  function getSearchColumnSignature(columns) {
    return columns.map(function(column, index) {
      return column.visible === false ? '' : index + ':' + String(column.binding || '');
    }).join('|');
  }

  function matchesSearch(grid, item, columns, searchText) {
    return typeof grid.rowMatchesCachedSearch === 'function' ?
      grid.rowMatchesCachedSearch(item, columns, searchText) :
      rowMatchesSearch(item, columns, searchText);
  }

  function createCollectionViewFilter(grid) {
    var filterPredicate = grid.filterPredicate;
    var searchText = grid.searchText;
    var columnSearchValues = getActiveFilterMode(grid.options) === 'searchRow' && grid.hasColumnSearch ?
      grid.columnSearchValues : null;
    var columnSearchOperators = getActiveFilterMode(grid.options) === 'searchRow' && grid.hasColumnSearch ?
      grid.columnSearchOperators : null;
    var excelFilters = getActiveFilterMode(grid.options) === 'excel' && hasExcelFilters(grid.excelFilters) ?
      grid.excelFilters : null;
    var columns = grid.columns;
    var tree = typeof grid.isTreeGrid === 'function' && grid.isTreeGrid();
    if (searchText && typeof grid.prepareSearchCache === 'function') {
      grid.prepareSearchCache(columns);
    }
    if (grid.options.remote === true ||
        !filterPredicate && !searchText && !columnSearchValues && !excelFilters) {
      return null;
    }
    if (tree) {
      return function(item, index) {
        var visited = [];
        return matchesTreeItem(item, index, visited);
      };
    }
    return matchesItem;

    function matchesTreeItem(item, index, visited) {
      var children;
      var i;
      if (matchesItem(item, index)) {
        return true;
      }
      if (item && typeof item === 'object') {
        if (visited.indexOf(item) >= 0) {
          return false;
        }
        visited.push(item);
      }
      children = grid.getTreeChildren(item);
      for (i = 0; i < children.length; i += 1) {
        if (matchesTreeItem(children[i], i, visited)) {
          return true;
        }
      }
      return false;
    }

    function matchesItem(item, index) {
      if (filterPredicate && !filterPredicate(item, index)) {
        return false;
      }
      if (!searchText) {
        return (!columnSearchValues || rowMatchesColumnSearch(
          item,
          columns,
          columnSearchValues,
          columnSearchOperators
        )) && (!excelFilters || rowMatchesExcelFilters(item, columns, excelFilters));
      }
      return matchesSearch(grid, item, columns, searchText) &&
        (!columnSearchValues || rowMatchesColumnSearch(
          item,
          columns,
          columnSearchValues,
          columnSearchOperators
        )) && (!excelFilters || rowMatchesExcelFilters(item, columns, excelFilters));
    }
  }

  FabGrid.prototype.invalidateSearchCache = function() {
    this._searchResultCache = typeof WeakMap === 'function' ? new WeakMap() : null;
    this._searchColumnSignature = '';
    this._progressiveSearchText = '';
    this._progressiveSearchRows = null;
  };

  FabGrid.prototype.prepareSearchCache = function(columns) {
    var signature = getSearchColumnSignature(columns);
    if (signature !== this._searchColumnSignature) {
      this.invalidateSearchCache();
      this._searchColumnSignature = signature;
    }
  };

  FabGrid.prototype.rowMatchesCachedSearch = function(item, columns, searchText) {
    var canCache = item !== null && (typeof item === 'object' || typeof item === 'function');
    var cached;
    var matched;
    if (canCache && this._searchResultCache) {
      cached = this._searchResultCache.get(item);
      if (cached && cached.text === searchText) {
        return cached.matched;
      }
      matched = rowMatchesSearch(item, columns, searchText);
      this._searchResultCache.set(item, {
        text: searchText,
        matched: matched
      });
      return matched;
    }
    return rowMatchesSearch(item, columns, searchText);
  };

  function createCollectionViewSorter(grid) {
    var sortStates;
    if (grid.options.remote === true ||
        typeof grid.isTreeGrid === 'function' && grid.isTreeGrid()) {
      return null;
    }
    sortStates = grid.getSortStates().map(function(sortState) {
      return {
        column: sortState.column,
        direction: sortState.direction
      };
    });
    if (!sortStates.length) {
      return null;
    }
    return function(items) {
      return items.map(function(item, index) {
        return {
          item: item,
          index: index,
          sortValues: createPreparedSortValues(item, sortStates)
        };
      }).sort(function(a, b) {
        var comparison;
        var i;
        for (i = 0; i < sortStates.length; i += 1) {
          comparison = comparePreparedValues(
            a.sortValues[i],
            b.sortValues[i]
          ) * sortStates[i].direction;
          if (comparison) {
            return comparison;
          }
        }
        return a.index - b.index;
      }).map(function(entry) {
        return entry.item;
      });
    };
  }

  function normalizePatternOperator(operator) {
    operator = String(operator || '').trim();
    if (operator === '%..%') {
      return 'contains';
    }
    if (operator === '..%') {
      return 'starts';
    }
    if (operator === '%..') {
      return 'ends';
    }
    if (operator === '!%..%') {
      return 'not-contains';
    }
    if (operator === '!..%') {
      return 'not-starts';
    }
    if (operator === '!%..') {
      return 'not-ends';
    }
    if (operator === '>=') {
      return 'gte';
    }
    if (operator === '>') {
      return 'gt';
    }
    if (operator === '<=') {
      return 'lte';
    }
    if (operator === '<') {
      return 'lt';
    }
    if (operator === '<>') {
      return 'ne';
    }
    if (operator === '=') {
      return 'eq';
    }
    if (operator.toLowerCase() === 'in') {
      return 'in';
    }
    return normalizeColumnSearchOperator(operator);
  }

  function serializeRemoteFilterOperator(operator) {
    var source = String(operator || '').trim();
    var normalized = normalizePatternOperator(source);
    if (normalized === 'starts') {
      return '..%';
    }
    if (normalized === 'contains') {
      return '%..%';
    }
    if (normalized === 'ends') {
      return '%..';
    }
    if (normalized === 'not-starts') {
      return '!..%';
    }
    if (normalized === 'not-contains') {
      return '!%..%';
    }
    if (normalized === 'not-ends') {
      return '!%..';
    }
    if (normalized === 'gte') {
      return '>=';
    }
    if (normalized === 'gt') {
      return '>';
    }
    if (normalized === 'lte') {
      return '<=';
    }
    if (normalized === 'lt') {
      return '<';
    }
    if (normalized === 'ne') {
      return '<>';
    }
    if (normalized === 'eq') {
      return '=';
    }
    return source;
  }

  function serializeRemoteInValue(value) {
    return (Array.isArray(value) ? value : [value]).map(function(item) {
      return String(item == null ? '' : item).trim();
    }).filter(function(item) {
      return item !== '';
    }).join(',');
  }

  FabGrid.prototype.setRowGroups = function(groups, silent) {
    this.options.rowGroups = Array.isArray(groups) ? groups.slice() : [];
    this.applyView();
    this.resetVerticalScroll();
    if (!silent) {
      this.refresh();
    }
  };

  FabGrid.prototype.createGroupedView = function(rows) {
    var configs = normalizeGroupConfigs(this.options.rowGroups, 3);
    var output = [];
    if (!configs.length) {
      return rows;
    }

    this.appendGroupedRows(output, rows, configs, 0, '');
    return output;
  };

  FabGrid.prototype.appendGroupedRows = function(output, rows, configs, level, parentStateKey) {
    var config = configs[level];
    var buckets;
    var item;
    var bucket;
    var stateKey;
    var i;
    if (!config) {
      return;
    }
    buckets = createGroupBuckets(rows, config, this);
    for (i = 0; i < buckets.length; i += 1) {
      bucket = buckets[i];
      stateKey = this.getRowGroupStateKey(parentStateKey, bucket.key, level);
      item = this.createRowGroupItem(bucket, config, level, stateKey);
      output.push(item);
      if (!item.collapsed) {
        if (level + 1 < configs.length) {
          this.appendGroupedRows(output, bucket.items, configs, level + 1, stateKey);
        } else {
          Array.prototype.push.apply(output, bucket.items);
        }
      }
    }
  };

  FabGrid.prototype.getRowGroupStateKey = function(parentStateKey, key, level) {
    return getGroupStateKey(parentStateKey, key, level);
  };

  FabGrid.prototype.getRowGroupKey = function(item, config, index) {
    return getGroupKey(item, config, index, this);
  };

  FabGrid.prototype.createRowGroupItem = function(bucket, config, level, stateKey) {
    var formatter = config.header || config.formatter || config.label;
    var headerText = this.getRowGroupHeaderText(config);
    var label;
    var item = {
      __fgRowType: 'group',
      key: bucket.key,
      stateKey: stateKey,
      level: level,
      items: bucket.items,
      count: bucket.items.length,
      collapsed: this.rowGroupState[stateKey] === true,
      aggregates: this.calculateRowGroupAggregates(bucket.items)
    };
    if (typeof formatter === 'function') {
      label = formatter({
        grid: this,
        key: bucket.key,
        item: bucket.firstItem,
        items: bucket.items,
        count: bucket.items.length,
        level: level,
        config: config,
        header: headerText
      });
    } else {
      label = headerText ? headerText + ': ' + bucket.key : bucket.key;
    }
    item.label = label == null ? '' : String(label);
    return item;
  };

  FabGrid.prototype.getRowGroupHeaderText = function(config) {
    var bindings = config && (config.bindings || config.binding || config.fields || config.field);
    var labels = [];
    var column;
    var i;
    if (!Array.isArray(bindings)) {
      bindings = bindings == null ? [] : [bindings];
    }
    for (i = 0; i < bindings.length; i += 1) {
      column = this.getColumn(bindings[i]);
      labels.push(column && column.header ? column.header : String(bindings[i]));
    }
    return labels.join(' + ');
  };

  FabGrid.prototype.createRowGroupFooterItem = function(group) {
    return {
      __fgRowType: 'groupFooter',
      key: group.key,
      stateKey: group.stateKey,
      level: group.level,
      group: group,
      items: group.items,
      count: group.count,
      aggregates: group.aggregates
    };
  };

  FabGrid.prototype.calculateRowGroupAggregates = function(rows) {
    var values = {};
    var i;
    var column;
    for (i = 0; i < this.columns.length; i += 1) {
      column = this.columns[i];
      if (column.aggregate && column.binding) {
        values[column.binding] = this.calculateAggregateForRows(column.aggregate, column, rows);
      }
    }
    return values;
  };

  FabGrid.prototype.calculateAggregate = function(aggregate, column) {
    return this.calculateAggregateForRows(aggregate, column, this.dataView || this.view);
  };

  FabGrid.prototype.calculateAggregateForRows = function(aggregate, column, rows) {
    return calculateAggregate(aggregate, column, rows, this);
  };

  FabGrid.prototype.formatAggregateValue = function(value, column, rows) {
    var formatted;
    var numberColumn;
    if (value == null) {
      return '';
    }
    if (typeof column.footerFormatter === 'function') {
      formatted = column.footerFormatter(value, column, rows || this.dataView || this.view);
      return formatted == null ? '' : String(formatted);
    }
    if (typeof column.formatter === 'function') {
      formatted = column.formatter(value, null, column);
      return formatted == null ? '' : String(formatted);
    }
    if (column && column.dataType === 'number') {
      numberColumn = Object.create(column);
      numberColumn.thousandsSeparator = true;
      return formatNumberDisplayText(value, numberColumn);
    }
    return String(value);
  };

  FabGrid.prototype.isRowGroup = function(item) {
    return !!(item && item.__fgRowType === 'group');
  };

  FabGrid.prototype.isRowGroupFooter = function(item) {
    return !!(item && item.__fgRowType === 'groupFooter');
  };

  FabGrid.prototype.getRowGroupAggregateValue = function(group, column) {
    if (column.binding && Object.prototype.hasOwnProperty.call(group.aggregates, column.binding)) {
      return group.aggregates[column.binding];
    }
    return this.calculateAggregateForRows(column.aggregate, column, group.items || []);
  };

  FabGrid.prototype.getRowGroupFooterValue = function(footer, column) {
    if (!footer || !column || !column.aggregate) {
      return '';
    }
    return this.getRowGroupAggregateValue(footer, column);
  };

  FabGrid.prototype.toggleRowGroup = function(rowIndex) {
    var group = this.view[rowIndex];
    if (!this.isRowGroup(group)) {
      return;
    }
    if (this.emit('groupCollapsedChanging', { group: group, collapsed: !group.collapsed }) === false) {
      return;
    }
    this.rowGroupState[group.stateKey || group.key] = !group.collapsed;
    this.applyView();
    this.clampSelection();
    this.render();
    this.emit('groupCollapsedChanged', {
      group: group,
      collapsed: this.rowGroupState[group.stateKey || group.key] === true
    });
  };

  FabGrid.prototype.toggleAllRowGroups = function() {
    var groups = [];
    var shouldCollapse = false;
    var i;
    var group;
    for (i = 0; i < this.view.length; i += 1) {
      group = this.view[i];
      if (this.isRowGroup(group)) {
        groups.push(group);
        if (!group.collapsed) {
          shouldCollapse = true;
        }
      }
    }
    if (!groups.length) {
      return;
    }
    if (shouldCollapse) {
      for (i = 0; i < groups.length; i += 1) {
        this.rowGroupState[groups[i].stateKey || groups[i].key] = true;
      }
    } else {
      this.rowGroupState = createDictionary();
    }
    this.applyView();
    this.clampSelection();
    this.render();
  };

  FabGrid.prototype.setItemsSource = function(rows, silent) {
    var previousSelectedRow = this.captureSelectedRowChangeState();
    var collectionView = isCollectionView(rows) ? rows : null;
    if (!silent && this.emit('itemsSourceChanging', { rows: rows || [] }) === false) {
      return;
    }
    if (!silent && this.emit('loadingRows', { rows: rows || [] }) === false) {
      return;
    }
    if (typeof this.resetTreeState === 'function') {
      this.resetTreeState();
    }
    this.unbindCollectionView();
    this._itemsSource = collectionView || (Array.isArray(rows) ? rows : []);
    if (collectionView) {
      this._collectionView = collectionView;
      this.source = collectionView.sourceCollection;
      this.bindCollectionView();
      this.syncCollectionViewFilter();
    } else {
      this.source = this.createObservedItemsSource(this._itemsSource);
    }
    this.applyView();
    this.syncSelectionFromCollectionView();
    if (!silent) {
      this.emit('itemsSourceChanged', { rows: this.source });
      this.raiseSelectedRowChanged('itemsSource', previousSelectedRow, true);
      this.emit('loadedRows', { rows: this.view });
      this.refresh();
    }
  };

  FabGrid.prototype.bindCollectionView = function() {
    var grid = this;
    if (!this._collectionView) {
      return;
    }
    this._collectionViewChangedHandler = function() {
      var previousSelectedRow;
      if (grid.disposed || grid._suppressCollectionViewChange) {
        return;
      }
      previousSelectedRow = grid.captureSelectedRowChangeState();
      grid.source = grid._collectionView.sourceCollection;
      grid.applyView();
      grid.raiseSelectedRowChanged('itemsSource', previousSelectedRow, true);
      grid.refresh();
      grid.syncSelectionFromCollectionView();
    };
    this._collectionViewCurrentHandler = function() {
      if (!grid.disposed && !grid._suppressCollectionViewCurrentChange) {
        grid.syncSelectionFromCollectionView();
      }
    };
    this._collectionView.collectionChanged.addHandler(this._collectionViewChangedHandler, this);
    this._collectionView.currentChanged.addHandler(this._collectionViewCurrentHandler, this);
  };

  FabGrid.prototype.unbindCollectionView = function() {
    var collectionView = this._collectionView;
    if (!collectionView) {
      return;
    }
    if (this._collectionViewChangedHandler) {
      collectionView.collectionChanged.removeHandler(this._collectionViewChangedHandler, this);
    }
    if (this._collectionViewCurrentHandler) {
      collectionView.currentChanged.removeHandler(this._collectionViewCurrentHandler, this);
    }
    this._suppressCollectionViewChange = true;
    try {
      collectionView.beginUpdate();
      try {
        collectionView._setConsumerFilter(this, null);
        collectionView._setConsumerSort(this, null);
      } finally {
        collectionView.endUpdate();
      }
    } finally {
      this._suppressCollectionViewChange = false;
    }
    this._collectionView = null;
    this._collectionViewChangedHandler = null;
    this._collectionViewCurrentHandler = null;
  };

  FabGrid.prototype.syncCollectionViewFilter = function() {
    var previousSuppressChange;
    var previousSuppressCurrent;
    if (!this._collectionView) {
      return false;
    }
    previousSuppressChange = this._suppressCollectionViewChange;
    previousSuppressCurrent = this._suppressCollectionViewCurrentChange;
    this._suppressCollectionViewChange = true;
    this._suppressCollectionViewCurrentChange = true;
    try {
      this._collectionView.beginUpdate();
      try {
        this._collectionView._setConsumerFilter(this, createCollectionViewFilter(this));
        this._collectionView._setConsumerSort(this, createCollectionViewSorter(this));
      } finally {
        this._collectionView.endUpdate();
      }
      this.source = this._collectionView.sourceCollection;
    } finally {
      this._suppressCollectionViewChange = previousSuppressChange;
      this._suppressCollectionViewCurrentChange = previousSuppressCurrent;
    }
    return true;
  };

  FabGrid.prototype.syncCollectionViewSort = function() {
    return this.syncCollectionViewFilter();
  };

  FabGrid.prototype.syncCollectionViewCurrentFromSelection = function() {
    var item;
    if (!this._collectionView || this._suppressCollectionViewCurrentChange) {
      return false;
    }
    item = this.selection && this.selection.row >= 0 ? this.view[this.selection.row] : null;
    if (!item || this.isRowGroup(item) || this.isRowGroupFooter(item)) {
      return false;
    }
    this._suppressCollectionViewCurrentChange = true;
    try {
      return this._collectionView.moveCurrentTo(item);
    } finally {
      this._suppressCollectionViewCurrentChange = false;
    }
  };

  FabGrid.prototype.syncSelectionFromCollectionView = function() {
    var row;
    var col;
    if (!this.root || !this._collectionView || !this._collectionView.currentItem || !this.view ||
        !this.visibleColumns || !this.visibleColumns.length) {
      return false;
    }
    row = this.view.indexOf(this._collectionView.currentItem);
    if (row < 0 || this.selection && this.selection.row === row) {
      return row >= 0;
    }
    col = this.selection && this.selection.col >= 0 ? this.selection.col : 0;
    this._suppressCollectionViewCurrentChange = true;
    try {
      return this._selectVisibleCell(row, Math.min(col, this.visibleColumns.length - 1));
    } finally {
      this._suppressCollectionViewCurrentChange = false;
    }
  };

  FabGrid.prototype.refreshCollectionView = function() {
    if (!this._collectionView) {
      return false;
    }
    this._collectionView.refresh();
    return true;
  };

  FabGrid.prototype.load = function(params, loadOptions) {
    var self = this;
    var loader = this.options.loader;
    var background = loadOptions && loadOptions.background === true;
    var controller = null;
    var request;
    var seq;
    var result;
    if (this.options.remote !== true || this.disposed) {
      return Promise.resolve(false);
    }
    if (typeof loader !== 'function' && !this.options.url) {
      return Promise.resolve(false);
    }
    request = mergeOptions(params || {}, {
      page: this.options.pageNumber,
      rows: this.options.pageSize
    });
    request = mergeOptions(request, this.getRemoteSortParams());
    request = mergeOptions(request, this.getRemoteFilterParams());
    if (this.emit('beforeLoad', { params: request }) === false) {
      return Promise.resolve(false);
    }
    this._remoteLoadSeq += 1;
    seq = this._remoteLoadSeq;
    this.cancelRemoteLoad();
    this.setRemoteLoading(true, background);
    try {
      if (typeof loader === 'function') {
        result = loader.call(this, request);
      } else {
        controller = typeof AbortController === 'function' ? new AbortController() : null;
        this._remoteLoadController = controller;
        result = this.requestRemoteData(request, controller ? controller.signal : null);
      }
    } catch (error) {
      result = Promise.reject(error);
    }
    return Promise.resolve(result).then(function(data) {
      if (self.disposed || seq !== self._remoteLoadSeq) {
        return false;
      }
      self.loadRemoteData(data, loadOptions);
      self.emit('loadSuccess', { data: data, params: request });
      return true;
    }).catch(function(error) {
      if (!self.disposed && seq === self._remoteLoadSeq) {
        self.emit('loadError', { error: error, params: request });
      }
      return false;
    }).then(function(success) {
      if (!self.disposed && seq === self._remoteLoadSeq) {
        self.setRemoteLoading(false);
      }
      if (self._remoteLoadController === controller) {
        self._remoteLoadController = null;
      }
      return success;
    });
  };

  FabGrid.prototype.cancelRemoteLoad = function() {
    if (!this._remoteLoadController) {
      return false;
    }
    this._remoteLoadController.abort();
    this._remoteLoadController = null;
    return true;
  };

  FabGrid.prototype.requestRemoteData = function(params, signal) {
    var request;
    try {
      request = createRemoteRequest(this.options.url, this.options.method, params, this.options.credentials);
    } catch (error) {
      return Promise.reject(new Error('Remote method must be GET or POST.'));
    }
    if (signal) {
      request.options.signal = signal;
    }
    return fetch(request.url, request.options).then(function(response) {
      if (!response.ok) {
        throw new Error('Remote request failed with HTTP ' + response.status + '.');
      }
      return response.json();
    });
  };

  FabGrid.prototype.getRemoteSortParams = function() {
    return createRemoteSortParams(this.getSortStates());
  };

  FabGrid.prototype.getRemoteFilterParams = function() {
    var rules = [];
    var configuredRules = Array.isArray(this.options.filterRules) ? this.options.filterRules : [];
    var columnBindings = createDictionary();
    var configuredFields = createDictionary();
    var self = this;
    this.columns.forEach(function(column) {
      if (column && typeof column.binding === 'string' && column.binding) {
        columnBindings[column.binding] = column;
      }
    });
    configuredRules.forEach(function(rule) {
      var field;
      var column;
      var key;
      var value;
      var operator;
      var currentOperator;
      var configuredUiOperator;
      if (!rule || rule.field == null || rule.value == null) {
        return;
      }
      field = String(rule.field).trim();
      operator = rule.op == null ? '' : String(rule.op).trim();
      if (Array.isArray(rule.value)) {
        if (operator.toLowerCase() !== 'in') {
          return;
        }
        value = serializeRemoteInValue(rule.value);
      } else {
        value = String(rule.value).trim();
      }
      if (!field) {
        return;
      }
      column = columnBindings[field];
      if (column && getActiveFilterMode(self.options) === 'searchRow') {
        key = getColumnSearchKey(column);
        value = String(self.columnSearchValues[key] == null ? '' : self.columnSearchValues[key]).trim();
        if (!value) {
          configuredFields[field] = true;
          return;
        }
        currentOperator = normalizeColumnSearchOperator(self.columnSearchOperators[key]);
        configuredUiOperator = self.options.remote === true ?
          normalizePatternOperator(operator) : normalizeColumnSearchOperator(operator);
        if (currentOperator && currentOperator !== configuredUiOperator) {
          operator = currentOperator;
        }
      } else if (!value) {
        return;
      }
      rules.push({
        field: field,
        op: self.options.remote === true ?
          serializeRemoteFilterOperator(operator || 'starts') : operator || 'starts',
        value: value
      });
      configuredFields[field] = true;
    });
    if (getActiveFilterMode(this.options) === 'searchRow') {
      this.columns.forEach(function(column) {
        var key = getColumnSearchKey(column);
        var value = self.columnSearchValues[key];
        var operator;
        if (
          typeof column.binding === 'string' &&
          column.binding &&
          !configuredFields[column.binding] &&
          value != null &&
          String(value).trim()
        ) {
          operator = normalizeColumnSearchOperator(self.columnSearchOperators[key]) || 'starts';
          rules.push({
            field: column.binding,
            op: self.options.remote === true ? serializeRemoteFilterOperator(operator) : operator,
            value: String(value).trim()
          });
        }
      });
    } else if (getActiveFilterMode(this.options) === 'excel') {
      this.columns.forEach(function(column) {
        var key = getColumnSearchKey(column);
        var filter = (self.excelFilters || {})[key];
        if (!filter || typeof column.binding !== 'string' || !column.binding) {
          return;
        }
        if (filter.type === 'values' && Array.isArray(filter.values)) {
          rules.push({
            field: column.binding,
            op: 'in',
            value: serializeRemoteInValue(filter.values)
          });
        }
      });
    }
    return {
      q: this.searchText || undefined,
      filterRules: rules.length ? JSON.stringify(rules) : undefined
    };
  };

  FabGrid.prototype.getFilterRules = function() {
    var serialized = this.getRemoteFilterParams().filterRules;
    return serialized ? JSON.parse(serialized) : [];
  };

  FabGrid.prototype.getFilterState = function() {
    var columnSearchValues = mergeOptions({}, this.columnSearchValues || {});
    var columnSearchOperators = mergeOptions({}, this.columnSearchOperators || {});
    var excelFilters = cloneExcelFilters(this.excelFilters || {});
    var activeMode = getActiveFilterMode(this.options);
    var columnSearchActive = activeMode === 'searchRow' && Object.keys(columnSearchValues).some(function(key) {
      return String(columnSearchValues[key] == null ? '' : columnSearchValues[key]).trim() !== '';
    });
    var excelFilterActive = activeMode === 'excel' && hasExcelFilters(excelFilters);
    var filterPredicateActive = typeof this.filterPredicate === 'function';
    var searchText = this.searchText || '';
    return {
      active: Boolean(filterPredicateActive || searchText || columnSearchActive || excelFilterActive),
      filterMode: activeMode || null,
      filterPredicateActive: filterPredicateActive,
      searchText: searchText,
      filterRules: this.getFilterRules(),
      columnSearchValues: columnSearchValues,
      columnSearchOperators: columnSearchOperators,
      excelFilters: excelFilters
    };
  };

  FabGrid.prototype.reload = function() {
    //2026.11.27 by codex, Keep the current viewport when refreshing the same remote page.
    return this.load(undefined, { preserveScroll: true });
  };

  FabGrid.prototype.setRemoteLoading = function(value, background) {
    var wasBlocking = this._remoteLoadingBlocking === true;
    this.remoteLoading = value === true;
    this.remoteLoadingBackground = this.remoteLoading && background === true;
    this._remoteLoadingBlocking = this.remoteLoading && !this.remoteLoadingBackground;
    if (this._remoteLoadingBlocking) {
      this.busy = true;
    } else if (wasBlocking) {
      this.busy = false;
    }
    this.root.setAttribute('aria-busy', this.remoteLoading || this.busy ? 'true' : 'false');
    if (this.remoteLoadText) {
      this.remoteLoadText.textContent = this.options.loadMsg || this.getText('loadMsg');
    }
    if (this.remoteLoadMask) {
      this.remoteLoadMask.classList.toggle('fg-remote-load-background', this.remoteLoadingBackground);
      this.remoteLoadMask.style.display = this.remoteLoading ? 'flex' : 'none';
    }
  };

  FabGrid.prototype.loadRemoteData = function(data, loadOptions) {
    var normalized = normalizeRemoteData(data);
    var previousSelectedRow = this.captureSelectedRowChangeState();
    var previousSuppressChange;
    var previousSuppressCurrent;
    if (typeof this.resetTreeState === 'function') {
      this.resetTreeState();
    }
    if (this._collectionView) {
      previousSuppressChange = this._suppressCollectionViewChange;
      previousSuppressCurrent = this._suppressCollectionViewCurrentChange;
      this._suppressCollectionViewChange = true;
      this._suppressCollectionViewCurrentChange = true;
      try {
        this._collectionView.sourceCollection = normalized.rows;
      } finally {
        this._suppressCollectionViewChange = previousSuppressChange;
        this._suppressCollectionViewCurrentChange = previousSuppressCurrent;
      }
      this.source = this._collectionView.sourceCollection;
    } else {
      this._itemsSource = normalized.rows;
      this.source = this.createObservedItemsSource(this._itemsSource);
    }
    this.paginationTotal = normalized.total;
    this.applyView();
    this.emit('itemsSourceChanged', { rows: this.source, remote: true });
    this.raiseSelectedRowChanged('itemsSource', previousSelectedRow, true);
    if (!loadOptions || loadOptions.preserveScroll !== true) {
      this.resetVerticalScroll();
    }
    this.refresh();
  };

  FabGrid.prototype.applyPagerOptions = function() {
    var pager = this.options.pager;
    if (!pager || typeof pager !== 'object') {
      return;
    }
    if (pager.pageNumber != null) {
      this.options.pageNumber = pager.pageNumber;
    }
    if (pager.pageSize != null) {
      this.options.pageSize = pager.pageSize;
    }
    if (Array.isArray(pager.pageList)) {
      this.options.pageList = pager.pageList.slice();
    }
    if (pager.showPageList != null) {
      this.options.showPageList = pager.showPageList === true;
    }
    if (pager.showPageInfo != null) {
      this.options.showPageInfo = pager.showPageInfo !== false;
    }
    if (pager.showRefresh != null) {
      this.options.showRefresh = pager.showRefresh !== false;
    }
  };

  FabGrid.prototype.createObservedItemsSource = function(rows) {
    var grid = this;
    var proxyCache;
    var proxySet;

    if (this.options.observeItemsSource !== true || typeof Proxy !== 'function' || !Array.isArray(rows)) {
      return rows;
    }

    proxyCache = typeof WeakMap === 'function' ? new WeakMap() : null;
    proxySet = typeof WeakSet === 'function' ? new WeakSet() : null;

    function canObserve(value) {
      return value && typeof value === 'object' &&
        (Array.isArray(value) || Object.prototype.toString.call(value) === '[object Object]');
    }

    function isInternalProperty(property) {
      return typeof property === 'string' && property.indexOf('__fg') === 0;
    }

    function observe(value) {
      var proxy;
      if (!canObserve(value)) {
        return value;
      }
      if (proxySet && proxySet.has(value)) {
        return value;
      }
      if (proxyCache && proxyCache.has(value)) {
        return proxyCache.get(value);
      }
      proxy = new Proxy(value, {
        get: function(target, property) {
          return observe(target[property]);
        },
        set: function(target, property, nextValue) {
          var previousValue = target[property];
          var observedValue = observe(nextValue);
          target[property] = observedValue;
          if (previousValue !== observedValue && !isInternalProperty(property)) {
            grid.handleObservedItemsSourceChange();
          }
          return true;
        },
        deleteProperty: function(target, property) {
          var changed = Object.prototype.hasOwnProperty.call(target, property);
          delete target[property];
          if (changed && !isInternalProperty(property)) {
            grid.handleObservedItemsSourceChange();
          }
          return true;
        }
      });
      if (proxyCache) {
        proxyCache.set(value, proxy);
      }
      if (proxySet) {
        proxySet.add(proxy);
      }
      return proxy;
    }

    return observe(rows);
  };

  FabGrid.prototype.handleObservedItemsSourceChange = function() {
    var grid = this;
    var enqueue;
    if (this.disposed || this._suppressObservedItemChange || this._handlingObservedItemChange || this._observedItemsChangeQueued) {
      return;
    }
    this._observedItemsChangeQueued = true;
    enqueue = typeof queueMicrotask === 'function' ? queueMicrotask : function(callback) {
      Promise.resolve().then(callback);
    };
    enqueue(function() {
      var previousSelectedRow = grid._selectedRowSnapshot || grid.captureSelectedRowChangeState();
      grid._observedItemsChangeQueued = false;
      if (grid.disposed || grid._suppressObservedItemChange || grid._handlingObservedItemChange) {
        return;
      }
      grid._handlingObservedItemChange = true;
      try {
        grid.applyView();
        grid.raiseSelectedRowChanged('itemsSource', previousSelectedRow, true);
        grid.refresh();
      } finally {
        grid._handlingObservedItemChange = false;
      }
    });
  };

  FabGrid.prototype.setFilter = function(predicate) {
    if (this.options.remote === true && typeof predicate === 'function') {
      throw new Error('setFilter(predicate) is only available when remote is false. Use remote search rules or a custom loader instead.');
    }
    this.filterPredicate = typeof predicate === 'function' ? predicate : null;
    this.applyFilterChange(true, 'setFilter');
  };

  FabGrid.prototype.applyInitialFilterRules = function(rules) {
    var parsedRules = rules;
    var appliedRules = [];
    var normalizedRules = [];
    var rule;
    var column;
    var field;
    var value;
    var rawOperator;
    var operator;
    var uiOperator;
    var storedOperator;
    var key;
    var i;
    var hasConfiguredColumnRule = false;
    var hasColumnSearchValue = false;
    this.options.filterRules = [];
    if (!hasFilterMode(this.options, 'searchRow')) {
      return appliedRules;
    }
    if (typeof parsedRules === 'string') {
      try {
        parsedRules = JSON.parse(parsedRules);
      } catch (error) {
        parsedRules = [];
      }
    }
    if (!Array.isArray(parsedRules)) {
      this.options.filterRules = [];
      return appliedRules;
    }
    for (i = 0; i < parsedRules.length; i += 1) {
      rule = parsedRules[i];
      if (!rule || rule.field == null || rule.value == null) {
        continue;
      }
      field = String(rule.field).trim();
      rawOperator = rule.op == null ? '' : String(rule.op).trim();
      if (Array.isArray(rule.value)) {
        if (rawOperator.toLowerCase() !== 'in') {
          continue;
        }
        value = serializeRemoteInValue(rule.value);
      } else {
        value = String(rule.value).trim();
      }
      operator = normalizePatternOperator(rawOperator);
      uiOperator = operator;
      column = field ? this.getColumn(field) : null;
      if (
        !field ||
        (this.options.remote !== true && (!value || (rawOperator && !operator))) ||
        (this.options.remote === true && !value && (!column || !uiOperator))
      ) {
        continue;
      }
      storedOperator = this.options.remote === true ? rawOperator || 'starts' : operator || 'starts';
      normalizedRules.push({
        field: field,
        op: storedOperator,
        value: value
      });
      if (!column || typeof column.binding !== 'string' || !column.binding) {
        continue;
      }
      key = getColumnSearchKey(column);
      hasConfiguredColumnRule = true;
      if (value) {
        this.columnSearchValues[key] = value;
        hasColumnSearchValue = true;
      }
      if (uiOperator) {
        this.columnSearchOperators[key] = uiOperator;
      }
      if (value) {
        appliedRules.push({
          field: column.binding,
          op: storedOperator,
          value: value
        });
      }
    }
    if (hasConfiguredColumnRule) {
      this.options.filterMode = ['searchRow'].concat(this.options.filterMode.filter(function(mode) {
        return mode !== 'searchRow';
      }));
    }
    this.hasColumnSearch = hasColumnSearchValue;
    this.options.filterRules = normalizedRules.map(function(ruleItem) {
      return {
        field: ruleItem.field,
        op: ruleItem.op,
        value: ruleItem.value
      };
    });
    return appliedRules;
  };

  FabGrid.prototype.setFilterRules = function(rules) {
    this.options.filterRules = [];
    this.columnSearchValues = {};
    this.columnSearchOperators = {};
    this.cancelHeaderSearchTimer();
    this.hideFilterMenu();
    this.applyInitialFilterRules(rules);
    this.updateColumnSearchState();
    this.applyFilterChange(true, 'setFilterRules');
  };

  FabGrid.prototype.clearFilter = function() {
    this.filterPredicate = null;
    this.searchText = '';
    this.options.filterRules = [];
    this.columnSearchValues = {};
    this.columnSearchOperators = {};
    this.excelFilters = {};
    this.cancelHeaderSearchTimer();
    this.hideFilterMenu();
    this.updateColumnSearchState();
    this.applyFilterChange(false, 'clearFilter');
  };

  FabGrid.prototype.setSearch = function(text) {
    this.searchText = String(text || '').toLowerCase();
    this.applyFilterChange(true, 'setSearch');
  };

  FabGrid.prototype.setColumnSearch = function(column, value) {
    var col = typeof column === 'object' ? column : this.getColumn(column);
    var key;
    if (!col || getActiveFilterMode(this.options) !== 'searchRow') {
      return false;
    }
    this.cancelHeaderSearchTimer();
    key = getColumnSearchKey(col);
    value = String(value == null ? '' : value).trim();
    if (value) {
      this.columnSearchValues[key] = value;
    } else {
      delete this.columnSearchValues[key];
    }
    this.updateColumnSearchState();
    this.applyFilterChange(false, 'setColumnSearch');
    return true;
  };

  FabGrid.prototype.setColumnSearchOperator = function(column, operator) {
    var col = typeof column === 'object' ? column : this.getColumn(column);
    var key;
    if (!col || getActiveFilterMode(this.options) !== 'searchRow') {
      return false;
    }
    key = getColumnSearchKey(col);
    operator = normalizeColumnSearchOperator(operator);
    if (operator) {
      this.columnSearchOperators[key] = operator;
    } else {
      delete this.columnSearchOperators[key];
    }
    this.hideFilterMenu();
    this.applyFilterChange(false, 'setColumnSearchOperator');
    return true;
  };

  FabGrid.prototype.applyHeaderSearch = function(colIndex, selectionStart, selectionEnd) {
    this.applyFilterChange(false, 'headerSearch');
    this.focusHeaderSearchInput(colIndex, selectionStart, selectionEnd);
  };

  FabGrid.prototype.clearColumnSearch = function() {
    this.options.filterRules = [];
    this.columnSearchValues = {};
    this.columnSearchOperators = {};
    this.cancelHeaderSearchTimer();
    this.updateColumnSearchState();
    this.applyFilterChange(true, 'clearColumnSearch');
  };

  FabGrid.prototype.setExcelFilter = function(column, filter) {
    var col = typeof column === 'object' ? column : this.getColumn(column);
    var key;
    var normalized;
    if (!col || getActiveFilterMode(this.options) !== 'excel') {
      return false;
    }
    this.excelFilters = this.excelFilters || {};
    key = getColumnSearchKey(col);
    normalized = normalizeExcelFilter(filter, normalizeColumnSearchOperator);
    if (normalized) {
      this.excelFilters[key] = normalized;
    } else {
      delete this.excelFilters[key];
    }
    this.hideFilterMenu();
    this.applyFilterChange(false, 'setExcelFilter');
    return true;
  };

  FabGrid.prototype.getExcelFilter = function(column) {
    var col = typeof column === 'object' ? column : this.getColumn(column);
    var filter;
    if (!col) {
      return null;
    }
    filter = (this.excelFilters || {})[getColumnSearchKey(col)];
    return filter ? cloneExcelFilter(filter) : null;
  };

  FabGrid.prototype.clearExcelFilter = function(column) {
    var col = typeof column === 'object' ? column : this.getColumn(column);
    var key;
    if (!col) {
      return false;
    }
    this.excelFilters = this.excelFilters || {};
    key = getColumnSearchKey(col);
    if (!Object.prototype.hasOwnProperty.call(this.excelFilters, key)) {
      this.hideFilterMenu();
      return false;
    }
    delete this.excelFilters[key];
    this.hideFilterMenu();
    this.applyFilterChange(false, 'clearExcelFilter');
    return true;
  };

  FabGrid.prototype.clearExcelFilters = function(source) {
    this.excelFilters = {};
    this.hideFilterMenu();
    this.applyFilterChange(false, source || 'clearExcelFilters');
  };

  FabGrid.prototype.clearSearchConditions = function(source) {
    this.searchText = '';
    this.options.filterRules = [];
    this.columnSearchValues = {};
    this.columnSearchOperators = {};
    this.cancelHeaderSearchTimer();
    this.hideFilterMenu();
    this.updateColumnSearchState();
    this.applyFilterChange(false, source || 'clearSearchConditions');
    this.emit('searchCleared', { source: source || 'api' });
  };

  FabGrid.prototype.applyFilterChange = function(resetHorizontalScroll, source) {
    var columnSearchValues;
    var columnSearchOperators;
    var columnSearchActive;
    var excelFilterActive;
    var excelFilters;
    var active;
    if (this.options.remote === true) {
      this.options.pageNumber = 1;
      if (this.options.pager) {
        this.options.pager.pageNumber = 1;
      }
    }
    this.syncCollectionViewFilter();
    this.applyView({ searchOnly: source === 'setSearch' });
    this.syncSelectionFromCollectionView();
    if (resetHorizontalScroll === true) {
      this.resetScroll();
    } else {
      this.resetVerticalScroll();
    }
    this.refresh();
    columnSearchValues = mergeOptions({}, this.columnSearchValues || {});
    columnSearchOperators = mergeOptions({}, this.columnSearchOperators || {});
    columnSearchActive = getActiveFilterMode(this.options) === 'searchRow' && Object.keys(columnSearchValues).some(function(key) {
      return String(columnSearchValues[key] == null ? '' : columnSearchValues[key]).trim() !== '';
    });
    excelFilters = cloneExcelFilters(this.excelFilters || {});
    excelFilterActive = getActiveFilterMode(this.options) === 'excel' && hasExcelFilters(excelFilters);
    active = typeof this.filterPredicate === 'function' || Boolean(this.searchText) || columnSearchActive || excelFilterActive;
    if (source) {
      this.emit('filterChanged', {
        source: source,
        active: active,
        cleared: !active,
        remote: this.options.remote === true,
        filterPredicate: this.filterPredicate,
        searchText: this.searchText || '',
        columnSearchValues: columnSearchValues,
        columnSearchOperators: columnSearchOperators,
        excelFilters: excelFilters,
        view: this.view,
        viewRowCount: this.view.length
      });
    }
    if (this.options.remote === true) {
      this.load(undefined, {
        background: source === 'headerSearch' ||
          source === 'setColumnSearch' ||
          source === 'setColumnSearchOperator' ||
          source === 'clearColumnSearch'
      });
    }
  };

  FabGrid.prototype.applyView = function(options) {
    options = options || {};
    var baseRows = this._collectionView ? this._collectionView.items.slice() : this.source.slice();
    var rows = baseRows.slice();
    var filterPredicate = this.filterPredicate;
    var searchText = this.searchText;
    var columnSearchValues = getActiveFilterMode(this.options) === 'searchRow' && this.hasColumnSearch ? this.columnSearchValues : null;
    var columnSearchOperators = getActiveFilterMode(this.options) === 'searchRow' && this.hasColumnSearch ? this.columnSearchOperators : null;
    var excelFilters = getActiveFilterMode(this.options) === 'excel' && hasExcelFilters(this.excelFilters) ? this.excelFilters : null;
    var columns = this.columns;
    var sortStates = this.getSortStates();
    var selectionState = this.captureSelectionState();
    var indexedRows;
    var treeSortValueCache;
    var treeOptions;
    var filtering;
    var globalSearchOnly = Boolean(searchText) && !filterPredicate && !columnSearchValues && !excelFilters;
    var progressiveSearch = false;

    if (options.searchOnly !== true) {
      if (typeof this.invalidateSearchCache === 'function') {
        this.invalidateSearchCache();
      }
    }
    if (searchText && typeof this.prepareSearchCache === 'function') {
      this.prepareSearchCache(columns);
    }
    progressiveSearch = options.searchOnly === true && globalSearchOnly &&
      Boolean(this._progressiveSearchText) &&
      searchText.indexOf(this._progressiveSearchText) === 0 &&
      Array.isArray(this._progressiveSearchRows);

    if (typeof this.isTreeGrid === 'function' && this.isTreeGrid()) {
      treeSortValueCache = sortStates.length && typeof WeakMap === 'function' ? new WeakMap() : null;
      filtering = this.options.remote !== true &&
        Boolean(filterPredicate || searchText || columnSearchValues || excelFilters);
      treeOptions = {
        filtering: filtering,
        searching: Boolean(searchText),
        includeSearchDescendants: Boolean(searchText) &&
          String(this.options.treeSearchVisibility || '').toLowerCase() === 'children',
        pagination: false,
        pageNumber: this.options.pageNumber,
        pageSize: this.options.pageSize,
        matches: function(item) {
          if (filterPredicate && !filterPredicate(item)) {
            return false;
          }
          return (!columnSearchValues || rowMatchesColumnSearch(item, columns, columnSearchValues, columnSearchOperators)) &&
            (!excelFilters || rowMatchesExcelFilters(item, columns, excelFilters));
        }.bind(this),
        matchesSearch: function(item) {
          return !searchText || matchesSearch(this, item, columns, searchText);
        }.bind(this),
        compare: sortStates.length && this.options.remote !== true ? function(a, b) {
          var aValues;
          var bValues;
          var comparison;
          var sortState;
          var i;
          if (treeSortValueCache && a && (typeof a === 'object' || typeof a === 'function')) {
            aValues = treeSortValueCache.get(a);
            if (!aValues) {
              aValues = createPreparedSortValues(a, sortStates);
              treeSortValueCache.set(a, aValues);
            }
          } else {
            aValues = createPreparedSortValues(a, sortStates);
          }
          if (treeSortValueCache && b && (typeof b === 'object' || typeof b === 'function')) {
            bValues = treeSortValueCache.get(b);
            if (!bValues) {
              bValues = createPreparedSortValues(b, sortStates);
              treeSortValueCache.set(b, bValues);
            }
          } else {
            bValues = createPreparedSortValues(b, sortStates);
          }
          for (i = 0; i < sortStates.length; i += 1) {
            sortState = sortStates[i];
            comparison = comparePreparedValues(aValues[i], bValues[i]) * sortState.direction;
            if (comparison) {
              return comparison;
            }
          }
          return 0;
        } : null
      };
      rows = this.createTreeView(rows, treeOptions);
      if (this.options.remote !== true) {
        this.paginationTotal = this._treeRootCount;
      }
      if (this.options.pagination === true && this.options.remote !== true) {
        this.normalizePaginationOptions();
        treeOptions.pagination = true;
        treeOptions.pageNumber = this.options.pageNumber;
        treeOptions.pageSize = this.options.pageSize;
        rows = this.createTreeView(baseRows.slice(), treeOptions);
      }
      this.dataView = rows;
      this.view = rows;
    } else {
      if (!this._collectionView && this.options.remote !== true &&
          (filterPredicate || searchText || columnSearchValues || excelFilters)) {
        if (progressiveSearch) {
          rows = this._progressiveSearchRows.slice();
        }
        rows = rows.filter(function(item, index) {
          if (filterPredicate && !filterPredicate(item, index)) {
            return false;
          }
          if (!searchText) {
            return (!columnSearchValues || rowMatchesColumnSearch(item, columns, columnSearchValues, columnSearchOperators)) &&
              (!excelFilters || rowMatchesExcelFilters(item, columns, excelFilters));
          }
          return matchesSearch(this, item, columns, searchText) &&
            (!columnSearchValues || rowMatchesColumnSearch(item, columns, columnSearchValues, columnSearchOperators)) &&
            (!excelFilters || rowMatchesExcelFilters(item, columns, excelFilters));
        }, this);
        if (globalSearchOnly) {
          this._progressiveSearchText = searchText;
          this._progressiveSearchRows = rows.slice();
        } else {
          this._progressiveSearchText = '';
          this._progressiveSearchRows = null;
        }
      } else if (!searchText) {
        this._progressiveSearchText = '';
        this._progressiveSearchRows = null;
      }

      if (sortStates.length && this.options.remote !== true && !this._collectionView) {
        indexedRows = rows.map(function(item, index) {
          return {
            item: item,
            index: index,
            sortValues: createPreparedSortValues(item, sortStates)
          };
        });
        indexedRows.sort(function(a, b) {
          var comparison;
          var sortState;
          var i;
          for (i = 0; i < sortStates.length; i += 1) {
            sortState = sortStates[i];
            comparison = comparePreparedValues(a.sortValues[i], b.sortValues[i]) * sortState.direction;
            if (comparison) {
              return comparison;
            }
          }
          return a.index - b.index;
        });
        rows = indexedRows.map(function(entry) {
          return entry.item;
        });
      }

      if (this.options.remote !== true) {
        this.paginationTotal = rows.length;
      }
      if (this.options.pagination === true && this.options.remote !== true) {
        this.normalizePaginationOptions();
        rows = rows.slice(
          (this.options.pageNumber - 1) * this.options.pageSize,
          this.options.pageNumber * this.options.pageSize
        );
      }
      this.dataView = rows;
      this.view = this.createGroupedView(rows);
    }
    this._rowCollection = null;
    if (typeof this._invalidateFooterAggregateCache === 'function') {
      this._invalidateFooterAggregateCache();
    }
    this.refreshInvalidItemRows();
    this.restoreSelectionState(selectionState);
    this.clampSelection();
    this.syncEditingWithView();
    if (typeof this.captureSelectedRowChangeState === 'function') {
      this._selectedRowSnapshot = this.captureSelectedRowChangeState();
    }
  };

  FabGrid.prototype.normalizePaginationOptions = function() {
    var pagination = normalizePagination(this.options.pageNumber, this.options.pageSize, this.paginationTotal, DEFAULT_OPTIONS.pageSize);
    this.options.pageSize = pagination.pageSize;
    this.options.pageNumber = pagination.pageNumber;
    if (this.options.pager && typeof this.options.pager === 'object') {
      this.options.pager.pageNumber = this.options.pageNumber;
      this.options.pager.pageSize = this.options.pageSize;
    }
  };

  FabGrid.prototype.toggleSort = function(colIndex, multiSort) {
    var column;
    var viewCol;
    colIndex = FabGrid.prototype._getColumnIndex.call(this, colIndex);
    if (colIndex < 0) {
      return false;
    }
    column = this.columns[colIndex];
    viewCol = this.visibleColumns.indexOf(column);
    if (viewCol < 0) {
      return false;
    }
    return FabGrid.prototype._toggleVisibleSort.call(this, viewCol, multiSort);
  };

  FabGrid.prototype._toggleVisibleSort = function(colIndex, multiSort) {
    var column = this.visibleColumns[colIndex];
    var sortStates;
    var sortIndex;
    var currentState;
    var nextSortStates;
    var sortingArgs;
    var direction = 1;
    if (!column || column.allowSorting === false) {
      return false;
    }
    multiSort = multiSort === true && this.options.allowMultiSorting !== false;
    sortStates = this.getSortStates();
    sortIndex = this.getSortIndex(column);
    currentState = sortIndex >= 0 ? sortStates[sortIndex] : null;
    if (currentState) {
      if (currentState.direction === 1) {
        direction = -1;
      } else if (currentState.direction === -1) {
        direction = 0;
      }
    }
    sortingArgs = {
      column: column,
      direction: direction,
      multiSort: multiSort === true,
      sortIndex: sortIndex
    };
    if (this.emit('sortingColumn', sortingArgs) === false) {
      return false;
    }
    nextSortStates = multiSort === true ? sortStates.slice() : [];
    if (direction) {
      if (multiSort === true && sortIndex >= 0) {
        nextSortStates[sortIndex] = { column: column, direction: direction };
      } else if (multiSort === true) {
        nextSortStates.push({ column: column, direction: direction });
      } else {
        nextSortStates = [{ column: column, direction: direction }];
      }
    } else if (multiSort === true && sortIndex >= 0) {
      nextSortStates.splice(sortIndex, 1);
    }
    this.sortStates = nextSortStates;
    this.sortState = nextSortStates.length ? nextSortStates[0] : null;
    if (this.options.remote === true) {
      this.options.pageNumber = 1;
      if (this.options.pager) {
        this.options.pager.pageNumber = 1;
      }
    }
    if (typeof this.syncCollectionViewSort === 'function') {
      this.syncCollectionViewSort();
    }
    this.applyView();
    this.resetVerticalScroll();
    this.render();
    this.emit('sortedColumn', {
      column: column,
      direction: direction,
      multiSort: multiSort === true,
      sortIndex: this.getSortIndex(column),
      sortStates: this.getSortStates().slice()
    });
    if (this.options.remote === true) {
      this.load();
    }
  };

  FabGrid.prototype.clearSort = function() {
    if (!this.getSortStates().length) {
      return false;
    }
    this.sortStates = [];
    this.sortState = null;
    if (this.options.remote === true) {
      this.options.pageNumber = 1;
      if (this.options.pager) {
        this.options.pager.pageNumber = 1;
      }
    }
    if (typeof this.syncCollectionViewSort === 'function') {
      this.syncCollectionViewSort();
    }
    this.applyView();
    this.resetVerticalScroll();
    this.render();
    if (this.options.remote === true) {
      this.load();
    }
    return true;
  };

  FabGrid.prototype.getSortGlyph = function(column) {
    var direction = this.getSortDirection(column);
    if (!direction) {
      return '';
    }
    return direction === 1 ? '▲' : '▼';
  };

  FabGrid.prototype.getSortDirection = function(column) {
    var index = this.getSortIndex(column);
    var sortStates = this.getSortStates();
    return index >= 0 ? sortStates[index].direction : 0;
  };

  FabGrid.prototype.getSortIndex = function(column) {
    var sortStates = this.getSortStates();
    var i;
    for (i = 0; i < sortStates.length; i += 1) {
      if (sortStates[i].column === column) {
        return i;
      }
    }
    return -1;
  };

  FabGrid.prototype.getSortStates = function() {
    if (Array.isArray(this.sortStates) && this.sortStates.length) {
      return this.sortStates;
    }
    return this.sortState && this.sortState.direction ? [this.sortState] : [];
  };

  FabGrid.prototype.getSortState = function() {
    var columns = this.columns || [];
    var visibleColumns = this.visibleColumns || [];
    var sortStates = this.getSortStates().map(function(state, index) {
      var column = state.column || null;
      var direction = state.direction === -1 ? -1 : 1;
      return {
        columnIndex: columns.indexOf(column),
        visibleColumnIndex: visibleColumns.indexOf(column),
        binding: column && typeof column.binding === 'string' ? column.binding : null,
        direction: direction,
        order: direction === -1 ? 'desc' : 'asc',
        sortIndex: index
      };
    });
    return {
      active: sortStates.length > 0,
      sortStates: sortStates
    };
  };
}
