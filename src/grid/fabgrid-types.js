export var CellType = Object.freeze({
  None: 0,
  Cell: 1,
  ColumnHeader: 2,
  RowHeader: 3,
  TopLeft: 4,
  ColumnFooter: 5,
  BottomLeft: 6
});

export function Row(grid, index, dataItem) {
  this.grid = grid || null;
  this.index = index == null ? -1 : index;
  this.dataItem = dataItem;
  this.visible = true;
  this.isReadOnly = false;
}

Object.defineProperties(Row.prototype, {
  dataIndex: {
    get: function() {
      return this.index;
    }
  },
  collectionView: {
    get: function() {
      return this.grid ? this.grid.collectionView : null;
    }
  }
});

export function GroupRow(grid, index, dataItem) {
  Row.call(this, grid, index, dataItem);
}

GroupRow.prototype = Object.create(Row.prototype);
GroupRow.prototype.constructor = GroupRow;

Object.defineProperties(GroupRow.prototype, {
  level: {
    get: function() {
      return this.dataItem && this.dataItem.level != null ? this.dataItem.level : 0;
    }
  },
  hasChildren: {
    get: function() {
      return !!(this.dataItem && this.dataItem.__fgRowType === 'group' &&
        this.dataItem.items && this.dataItem.items.length);
    }
  },
  isCollapsed: {
    get: function() {
      return !!(this.dataItem && this.dataItem.__fgRowType === 'group' && this.dataItem.collapsed);
    }
  },
  isGroupFooter: {
    get: function() {
      return !!(this.dataItem && this.dataItem.__fgRowType === 'groupFooter');
    }
  }
});

export function createGridPanel(grid, cellType) {
  //2026.12.14 by codex, Avoid retaining a Grid through V8's object literal allocation site and panel getters.
  var panel = Object.create(Object.prototype, {
    grid: { value: grid, writable: true, enumerable: true, configurable: true },
    cellType: { value: cellType, writable: true, enumerable: true, configurable: true },
    getCellData: {
      writable: true, enumerable: true, configurable: true,
      value: function getCellData(row, col, formatted) {
        return grid.getPanelCellData(panel, row, col, formatted === true);
      }
    },
    setCellData: {
      writable: true, enumerable: true, configurable: true,
      value: function setCellData(row, col, value, refresh) {
        if (cellType === CellType.ColumnFooter && typeof grid.setFooterCellData === 'function') {
          return grid.setFooterCellData(row, col, value, refresh);
        }
        if (cellType === CellType.BottomLeft && typeof grid.setFooterRowLabel === 'function') {
          return grid.setFooterRowLabel(row, value, refresh);
        }
        return false;
      }
    },
    rows: {
      get: function() {
        if ((cellType === CellType.ColumnFooter || cellType === CellType.BottomLeft) &&
            typeof grid.getFooterRows === 'function') {
          return grid.getFooterRows();
        }
        return grid.rows;
      }
    },
    columns: {
      get: function() {
        return grid.columns;
      }
    }
  });

  return panel;
}
