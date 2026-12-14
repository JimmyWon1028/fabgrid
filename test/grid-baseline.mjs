//2026.12.14 by codex, Run identical Grid scenarios in isolated source, full and Lite pages.
function check(condition, label) {
  if (!condition) throw new Error(label);
}

function load(tag, url) {
  return new Promise((resolve, reject) => {
    const el = document.createElement(tag);
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Cannot load ' + url));
    if (tag === 'link') {
      el.rel = 'stylesheet';
      el.href = url;
    } else {
      el.src = url;
    }
    document.head.append(el);
  });
}

const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
const host = document.createElement('div');
host.style.cssText = 'width:900px;height:500px';
document.body.append(host);
let Grid;
let source;

export async function init(mode) {
  source = mode === 'source';
  const bundle = mode === 'lite' ? '/dist/fabui.lite.min' : '/dist/fabui.min';
  await load('link', source ? '/src/fabui.css' : bundle + '.css');
  if (source) {
    Grid = (await import('/src/fabui.js')).default.FabGrid;
  } else {
    await load('script', bundle + '.js');
    Grid = window.fabui.FabGrid;
  }
  await document.fonts.ready;
}

function dispose(grid) {
  grid.dispose();
  check(!host.childElementCount, 'Grid DOM left after dispose');
}

function smallGrid(hidden = false) {
  return new Grid(host, {
    columns: [
      { binding: 'id', width: 90, visible: !hidden },
      { binding: 'name', width: 200 },
      { binding: 'status', width: 170, editor: { type: 'combo', data: ['Open', 'Closed'] } },
      { binding: 'amount', dataType: 'number', width: 160 }
    ],
    itemsSource: [
      { id: 1, name: 'Beta', status: 'Open', amount: '1,200' },
      { id: 2, name: 'Alpha', status: 'Closed', amount: '99' }
    ],
    allowEditing: true,
    filterMode: ['searchRow']
  });
}

export async function beginBehavior() {
  let grid = smallGrid(true);
  await frame();
  await frame();
  const events = [];
  const ids = () => grid.view.map(item => item.id).join(',');
  for (const name of ['sortingColumn', 'sortedColumn']) {
    grid[name].addHandler((sender, e) => events.push([e.type, e.column.binding, e.direction]));
  }
  check(grid.select(0, 0) === false, 'Hidden column selected');
  check(grid.getCellData(0, 0) === 1, 'Hidden value not readable');
  grid.toggleSort(3);
  const sorted = ids();
  const state = grid.getSortState();
  check(sorted === '2,1' && state.active, 'Numeric sort');
  check(events.map(e => e[0]).join() === 'sortingColumn,sortedColumn', 'Sort event order');
  check(grid.clearSort() && ids() === '1,2', 'Clear sort');
  grid.sortingColumn.addHandler((sender, e) => { e.cancel = true; });
  check(grid.toggleSort(1) === false && ids() === '1,2' && events.at(-1)[0] === 'sortingColumn', 'Cancel sort');
  grid.setColumnSearch(1, 'Beta');
  check(ids() === '1' && grid.getFilterState().active, 'Column search');
  grid.header.querySelector('.fg-header-search-clear[data-col="0"]').click();
  check(ids() === '1,2' && !grid.getFilterState().active, 'Clear search');
  check(document.activeElement.classList.contains('fg-header-search-input'), 'Search focus restored');
  //2026.12.14 by codex, Distinguish a header replacement from leaving the Grid during an edit.
  const focusEvents = [];
  for (const name of ['cellEditEnding', 'cellEditEnded', 'lostFocus', 'gotFocus']) {
    grid[name].addHandler(() => focusEvents.push(name));
  }
  const started = grid.startEditing(0, 2);
  const searchFocus = { started, editing: !!grid.editing };
  if (source) {
    await frame();
    check(started && grid.editing && document.activeElement === grid.editor, 'Search to editor focus');
    check(focusEvents.length === 0, 'Premature edit or focus event: ' + focusEvents.join());
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();
    outside.remove();
    check(!grid.editing && focusEvents.join() === 'cellEditEnding,cellEditEnded,lostFocus', 'External blur');
    grid.focusHeaderSearchInput(0, 0, 0);
    focusEvents.length = 0;
    check(grid.startEditing(true, 0, 2, false) && grid.editing, 'Start without taking focus');
    check(grid.getActiveHeaderSearchInput()?.dataset.col === '0' && !focusEvents.length, 'Preserve search focus');
    grid.finishEditing(false);
    grid.focusHeaderSearchInput(0);
    const input = document.activeElement;
    grid.beginningEdit.addHandler((sender, e) => { e.cancel = true; });
    check(!grid.startEditing(0, 2) && !grid.editing && document.activeElement === input, 'Canceled start');
  }
  dispose(grid);
  grid = smallGrid();
  await frame();
  await frame();
  grid.root.focus();
  check(grid.startEditing(0, 2) && grid.editor.value === 'Open', 'Combo start');
  await frame();
  const clear = grid.editorIconHost.querySelector('.fg-editor-trigger-combo-clear');
  const rect = clear.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const target = document.elementFromPoint(x, y);
  check(target === clear, 'Combo clear hit target ' + JSON.stringify({
    rect, target: target?.className, button: clear.outerHTML,
    host: grid.editorIconHost.style.cssText, editing: !!grid.editing
  }));
  pending = { grid, events, sorted, state };
  return { x, y, searchFocus };
}

let pending;

function finishBehavior() {
  const { grid, events, sorted, state } = pending;
  pending = null;
  check(grid.editor.value === '' && grid.getCellData(0, 2) === 'Open',
    'Combo draft ' + JSON.stringify([grid.editor.value, grid.getCellData(0, 2)]));
  grid.finishEditing(false);
  check(grid.getCellData(0, 2) === 'Open', 'Cancel combo clear');
  grid.root.focus();
  check(grid.startEditing(0, 1), 'Text start');
  grid.editor.value = 'Edited';
  grid.editor.dispatchEvent(new Event('input', { bubbles: true }));
  grid.finishEditing(true);
  const edited = grid.getCellData(0, 1);
  check(edited === 'Edited', 'Edit commit');
  dispose(grid);
  return { sorted, events, edited, sort: state.sortStates };
}

function icon(el, width) {
  const css = getComputedStyle(el);
  check(css.backgroundImage !== 'none' && css.backgroundSize === '8px 8px' &&
    css.backgroundPosition === '50% 50%' && css.visibility === 'visible' &&
    el.offsetWidth === width && el.offsetHeight > 0, el.className + ' size or visibility');
  return [el.offsetWidth, el.offsetHeight];
}

//2026.12.14 by codex, Compare native control layout with and without host page styles.
function checkHostStyles(elements) {
  const fields = ['width', 'height', 'color', 'backgroundColor', 'borderTopWidth', 'paddingLeft', 'fontSize', 'boxSizing'];
  function snapshot(el) {
    const style = getComputedStyle(el);
    return fields.map(field => style[field]).join('|');
  }
  const before = elements.map(snapshot);
  const style = document.createElement('style');
  style.textContent = 'button, input, input:focus, button:enabled { color: #151617; background-color: #4d5863;' +
    ' border: 9px solid red; padding: 14px; font-size: 38px; width: 41px; height: 51px; box-sizing: content-box }';
  document.head.append(style);
  try {
    elements.forEach((el, i) => check(before[i] === snapshot(el), 'Host style changed ' + el.className));
  } finally {
    style.remove();
  }
}

export async function stability(themes) {
  const api = finishBehavior();
  const styles = {};
  for (const theme of themes) {
    const url = source ? '/src/theme/fabgrid.' + theme + '.css' : '/dist/theme/fabui.' + theme + '.min.css';
    const sheet = await load('link', url);
    try {
      const grid = smallGrid();
      grid.setColumnSearch(1, 'Beta');
      grid.root.focus();
      check(grid.startEditing(0, 2) && grid.editing, 'Theme editor start');
      await frame();
      const search = grid.header.querySelector('.fg-header-search-clear[data-col="1"]');
      const combo = grid.editorIconHost.querySelector('.fg-editor-trigger-combo-clear');
      const cell = grid.root.querySelector('.fg-cell[data-row="0"][data-col="0"]');
      const css = getComputedStyle(cell);
      const header = getComputedStyle(grid.header);
      styles[theme] = [css.color, css.backgroundColor, css.borderRightColor, header.backgroundColor,
        cell.offsetWidth, cell.offsetHeight, ...icon(search, 22), ...icon(combo, 18)];
      checkHostStyles([grid.header.querySelector('.fg-header-search-input[data-col="1"]'), search, grid.editor, combo]);
      const override = document.createElement('style');
      override.textContent = '.icon-clear-combo,.icon-search-clear { background-size: 9px 9px }';
      document.head.append(override);
      check([combo, search].every(el => getComputedStyle(el).backgroundSize === '9px 9px'), 'Icon override');
      override.remove();
      dispose(grid);
    } catch (error) {
      throw new Error(theme + ': ' + error.stack);
    } finally {
      sheet.remove();
    }
  }
  return { api, styles };
}

export async function cycles(count) {
  for (let i = 0; i < count; i++) {
    const grid = smallGrid();
    grid.root.focus();
    check(grid.startEditing(0, 2) && grid.editing, 'Lifecycle editor start');
    dispose(grid);
  }
  await frame();
  await frame();
}

export async function measure() {
  const columns = Array.from({ length: 50 }, (_, i) => ({ binding: 'c' + i, width: 120 }));
  const itemsSource = Array.from({ length: 20000 }, (_, row) => {
    const item = {};
    for (let i = 0; i < columns.length; i++) item['c' + i] = row * 50 + i;
    return item;
  });
  itemsSource[19999].c49 = 'needle';
  await frame();
  const start = performance.now();
  const grid = new Grid(host, { columns, itemsSource, frozenColumns: 1, frozenRightColumns: 1 });
  const initial = performance.now() - start;
  const scroll = grid.bodyScroll;
  const samples = [];
  let peak = 0;
  for (let i = 1; i <= 24; i++) {
    await frame();
    const before = performance.now();
    scroll.scrollTop = i * 13 * grid.options.rowHeight;
    scroll.scrollLeft = i * 120;
    scroll.dispatchEvent(new Event('scroll'));
    await frame();
    const cell = grid.cellLayer.querySelector('[data-row="' + i * 13 + '"]');
    check(cell && cell.offsetHeight > 0 && scroll.scrollLeft === i * 120, 'Scroll coverage ' + i);
    samples.push(performance.now() - before);
    peak = Math.max(peak, grid.root.querySelectorAll('.fg-cell').length);
  }
  samples.sort((a, b) => a - b);
  const search = performance.now();
  grid.setSearch('needle');
  const cold = performance.now() - search;
  check(grid.view.length === 1 && grid.view[0] === itemsSource.at(-1), 'Cold search result');
  const cachedStart = performance.now();
  grid.setSearch('needle');
  const cached = performance.now() - cachedStart;
  dispose(grid);
  return { constructorMs: initial, scrollP95Ms: samples[Math.ceil(samples.length * 0.95) - 1],
    searchMs: cold, cachedMs: cached, peakCells: peak };
}

//2026.12.14 by codex, Complete remote requests in a controlled order without contacting a server.
async function remoteCase(kind, scenario) {
  const requests = [];
  const events = [];
  const originalFetch = window.fetch;
  const outside = document.createElement('input');
  document.body.append(outside);
  function enqueue(signal) {
    return new Promise((resolve, reject) => {
      requests.push({
        signal,
        respond(name) {
          const data = { total: 1, rows: [{ name }] };
          resolve(kind === 'fetch' ? { ok: true, json: () => data } : data);
        },
        reject
      });
    });
  }
  if (kind === 'fetch') window.fetch = (url, options) => enqueue(options.signal);
  let grid;
  try {
    grid = new Grid(host, {
      columns: [{ binding: 'name', width: 180 }],
      remote: true, filterMode: ['searchRow'],
      ...(kind === 'fetch' ? { url: '/test/rows' } : { loader: () => enqueue() })
    });
    for (const name of ['itemsSourceChanged', 'selectedRowChanged', 'loadSuccess', 'loadError']) {
      grid[name].addHandler(() => events.push(name));
    }
    const first = requests[0];
    if (scenario === 'current') {
      first.respond('current');
      await frame();
      check(grid.getActiveHeaderSearchInput(), kind + ' initial focus missing');
      check(grid.view[0].name === 'current', kind + ' initial data');
      check(events.join() === 'itemsSourceChanged,selectedRowChanged,loadSuccess', kind + ' event order');
      return true;
    }
    if (scenario === 'dispose') {
      grid.dispose();
    } else {
      const latest = grid.load();
      requests[1].respond('new');
      check(await latest, kind + ' latest load failed');
      check(grid.view[0].name === 'new', kind + ' latest row');
    }
    if (kind === 'fetch') check(first.signal.aborted, scenario + ' stale fetch not aborted');
    const validEvents = events.slice();
    outside.focus();
    if (scenario === 'reject') first.reject(new Error('superseded'));
    else first.respond('old');
    await frame();
    await frame();
    check(events.length === validEvents.length, kind + ' stale remote events');
    if (scenario !== 'dispose') check(grid.view[0].name === 'new', kind + ' stale data');
    check(validEvents.join() === (scenario === 'dispose' ? '' : 'itemsSourceChanged,selectedRowChanged,loadSuccess'),
      kind + ' ' + scenario + ' event order');
    return document.activeElement === outside;
  } finally {
    window.fetch = originalFetch;
    if (grid && !grid.disposed) dispose(grid);
    outside.remove();
  }
}

//2026.12.14 by codex, Exercise document listeners with both open and closed popups.
async function popupCycles(count) {
  for (let index = 0; index < count; index++) {
    const grid = smallGrid();
    grid.showTopLeftMenu(80, 80);
    check(grid.isTopLeftMenuOpen() && grid.popupDocumentEventsBound, 'Open top-left menu');
    grid.hideTopLeftMenu();
    check(!grid.popupDocumentEventsBound && !grid.filterMenuViewportEventsBound, 'Close top-left menu');
    grid.root.focus();
    grid.startEditing(0, 2);
    grid.showComboboxPanel(true);
    check(grid.isComboboxPanelOpen(), 'Open combo panel');
    if (index % 2) grid.hideComboboxPanel();
    dispose(grid);
    const excel = new Grid(host, {
      columns: [{ binding: 'name', width: 180 }],
      itemsSource: [{ name: 'Alpha' }, { name: 'Beta' }],
      filterMode: ['excel']
    });
    excel.showFilterMenu(0, excel.header.querySelector('.fg-header-cell'));
    check(excel.isFilterMenuOpen() && excel.filterMenuViewportEventsBound, 'Open Excel menu');
    if (index % 2) {
      excel.hideFilterMenu();
      check(!excel.popupDocumentEventsBound && !excel.filterMenuViewportEventsBound, 'Close Excel menu');
    }
    dispose(excel);
    check(!excel.popupDocumentEventsBound && !excel.filterMenuViewportEventsBound, 'Dispose Excel menu');
  }
  await frame();
  await frame();
}

//2026.12.14 by codex, Check actual source requests and shared Grid behavior independently of timing samples.
export async function audit() {
  if (source) {
    const urls = new Map();
    for (const entry of performance.getEntriesByType('resource')) {
      const { pathname, search } = new URL(entry.name);
      if (!pathname.startsWith('/src/') || !pathname.endsWith('.js')) continue;
      check(!urls.has(pathname) || urls.get(pathname) === search, 'Conflicting module versions: ' + pathname);
      urls.set(pathname, search);
    }
    check(urls.has('/src/grid/fabgrid.js'), 'No source Grid module recorded');
  }
  const staleFocus = [];
  for (const kind of ['loader', 'fetch']) {
    for (const scenario of ['current', 'resolve', 'reject', 'dispose']) {
      if (!await remoteCase(kind, scenario)) staleFocus.push(kind + '/' + scenario);
    }
  }
  await popupCycles(10);
  return { staleFocus, members: Object.getOwnPropertyNames(Grid.prototype).sort() };
}
