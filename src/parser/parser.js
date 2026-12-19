import { readParserOptions } from './options.js?v=20261216-parser-v1';

export function createParser(ui) {
  const factories = new Map();
  const instances = new WeakMap();
  const owners = new WeakMap();
  const editors = {
    textbox: 'text', numberbox: 'number', combobox: 'combo', datebox: 'date',
    datetimebox: 'datetime', timebox: 'time', combogrid: 'combogrid'
  };
  const aliases = { linkbutton: 'button', dialog: 'window' };
  const booleans = new Set(('fit plain selected disabled readonly editable checked multiple required ' +
    'closed collapsed collapsible closable draggable resizable modal minimizable maximizable ' +
    'hidden pinned split includeSplitSize multiline clearButton showSeconds restoreFocus noheader ' +
    'toggle outline justified narrow pill showHeader cache').split(' '));
  const attributes = ('id name title label value prompt placeholder region iconCls editor tabPosition ' +
    'toolPosition theme locale menu border width height splitSize minWidth minHeight maxWidth maxHeight ' +
    'panelWidth panelHeight precision min max textField valueField format align labelPosition ' +
    'tabWidth tabHeight onText offText bodyPadding dragGroup tooltip').split(' ').concat(Array.from(booleans));
  const numbers = /^(width|height|splitSize|minWidth|minHeight|maxWidth|maxHeight|panelWidth|panelHeight|precision|min|max|tabWidth|tabHeight|bodyPadding)$/;
  let sequence = 0;

  function resolve(container) {
    const root = typeof container === 'string' ? document.querySelector(container) : container;
    if (!root || !root.querySelectorAll) throw new TypeError('Expected a Parser container.');
    return root;
  }

  function parseOptions(element, settings = {}) {
    const options = {};
    if (typeof element === 'string') element = resolve(element);
    for (const name of attributes) {
      const data = 'data-' + name.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
      let value = element.getAttribute(data);
      if (value == null) value = element.getAttribute(name);
      if (value == null) continue;
      if (booleans.has(name) || (name === 'border' && value !== 'thin')) {
        value = !/^(false|0|no)$/i.test(value);
      } else if (numbers.test(name) && value && Number.isFinite(Number(value))) {
        value = Number(value);
      }
      options[name] = value;
    }
    for (const name of ['width', 'height']) {
      const value = element.style && element.style[name];
      if (value) options[name] = /^\d+(\.\d+)?px$/.test(value) ? parseFloat(value) : value;
    }
    Object.assign(options, readParserOptions(element.getAttribute('data-options'), settings.safe));
    if (settings.safe) restrictOptions(options);
    return options;
  }

  function restrictOptions(options) {
    for (const [key, value] of Object.entries(options)) {
      if (/^(href|url|action|tools|footer|toolbar|element|target|loader|handler)$/i.test(key)) {
        delete options[key];
      } else if (value && typeof value === 'object') {
        restrictOptions(value);
      } else if (typeof value === 'string' && value.includes('<')) {
        options[key] = value.replace(/</g, '&lt;');
      }
    }
  }

  //2026.12.16 by codex, Strip source handlers before a component can move or clone preview markup.
  function preparePreview(root) {
    for (const node of [root, ...root.querySelectorAll('*')]) {
      if (!node.attributes || instances.has(node)) continue;
      if (node.matches('script,iframe,object,embed,base,meta,link,svg,math,style,template,[is]') ||
          node.localName.includes('-')) {
        node.remove();
        continue;
      }
      for (const attr of Array.from(node.attributes)) {
        if (/^(on|srcdoc$|(?:data-)?(?:href|url|tools|action)$|formaction$|autofocus$)/i.test(attr.name)) {
          node.removeAttribute(attr.name);
        } else if (/^(data-)?(title|content)$/.test(attr.name) && attr.value.includes('<')) {
          node.setAttribute(attr.name, attr.value.replace(/</g, '&lt;'));
        }
      }
      //2026.12.16 by codex, Menu items also read their own legacy attribute during rendering.
      if (node.hasAttribute('data-options') && node.closest('.easyui-menu,.fabui-menu,[data-fabui~="menu" i]')) {
        const data = readParserOptions(node.getAttribute('data-options'), true);
        const allowed = ['name', 'id', 'iconCls', 'disabled', 'hidden', 'separator', 'width', 'height', 'inline'];
        const pairs = [];
        for (const key of allowed) {
          if (data[key] != null && /^[\w .-]+$/.test(String(data[key]))) pairs.push(key + ':' + JSON.stringify(data[key]));
        }
        node.setAttribute('data-options', pairs.join(','));
      }
    }
  }

  function register(name, factory) {
    name = String(name).toLowerCase();
    if (!/^[a-z][\w-]*$/.test(name) || typeof factory !== 'function') throw new TypeError('Invalid Parser plugin.');
    factories.set(name, { factory });
    return api;
  }

  function declarations(node, settings) {
    const names = new Set((node.getAttribute('data-fabui') || '').toLowerCase().split(/[\s,]+/).filter(Boolean));
    for (const cls of node.classList) {
      const match = /^(fabui|easyui)-([\w-]+)$/i.exec(cls);
      if (!match || (match[1].toLowerCase() === 'easyui' && !settings.easyui)) continue;
      let name = match[2].toLowerCase();
      if (Object.prototype.hasOwnProperty.call(aliases, name)) name = aliases[name];
      if (factories.has(name)) names.add(name);
    }
    return names;
  }

  function configureLayout(element, options, settings, cleanup) {
    const regions = Object.assign({}, options.regions);
    for (const child of element.children) {
      const config = parseOptions(child, settings);
      const region = config.region;
      if (!['north', 'south', 'east', 'west', 'center'].includes(region)) continue;
      if (!child.hasAttribute('data-region')) cleanup.push(() => child.removeAttribute('data-region'));
      regions[region] = Object.assign(config, regions[region], { element: child });
    }
    options.regions = regions;
    if (settings.easyui && element.classList.contains('easyui-layout') && options.includeSplitSize == null) {
      options.includeSplitSize = true;
    }
  }

  //2026.12.16 by codex, Transfer logical ownership too, including child controls mounted outside the tab.
  function transferPanel(panel, tabs) {
    const group = owners.get(panel);
    if (!group) return;
    const entries = instances.get(tabs.hostElement);
    const target = entries && entries.get('tabs');
    for (const record of group) {
      const index = record.groups.indexOf(group);
      for (const old of record.groups.splice(index + 1)) old.delete(record);
      for (const parent of target ? target.groups : []) {
        parent.add(record);
        record.groups.push(parent);
      }
    }
  }

  function createBuiltin(Type, name, node, options, context) {
    const { settings, cleanup, root } = context;
    if (name === 'layout') configureLayout(node, options, settings, cleanup);
    if (name === 'tabs') {
      const panels = Array.from(node.children, child => parseOptions(child, settings));
      return new Type(node, options, panels, transferPanel);
    }
    if (name === 'switchbutton' && node.tagName === 'INPUT' && node.type !== 'checkbox') {
      const type = node.getAttribute('type');
      cleanup.push(() => type == null ? node.removeAttribute('type') : node.setAttribute('type', type));
      node.type = 'checkbox';
    }
    if (name === 'menubutton' || name === 'splitbutton') {
      let menu = typeof options.menu === 'string' && root.querySelector(options.menu);
      if (!menu && options.menu) {
        for (const item of owners.get(root) || []) {
          if (item.name === 'menu' && item.element.matches(options.menu)) {
            menu = item.element;
            break;
          }
        }
      }
      if (!menu) throw new Error('Missing menu inside the Parser container.');
      options.menu = ui.Menu.getControl(menu) || menu;
    }
    if (Type === ui.EditBox) {
      if (editors[name]) options.editor = editors[name];
      if (options.iconCls && !options.icons) options.icons = [{ iconCls: options.iconCls }];
    }
    return new Type(node, options);
  }

  function remember(record, parents) {
    const { element, name } = record;
    if (!instances.has(element)) instances.set(element, new Map());
    instances.get(element).set(name, record);
    record.groups = [];
    for (const parent of parents) {
      if (!owners.has(parent)) owners.set(parent, new Set());
      const group = owners.get(parent);
      group.add(record);
      record.groups.push(group);
    }
  }

  function parse(container, settings = {}) {
    const root = resolve(container);
    const report = { container: root, created: [], skipped: [], errors: [] };
    if (settings.safe) {
      try {
        preparePreview(root);
        if (settings.html != null) {
          const template = document.createElement('template');
          template.innerHTML = String(settings.html);
          preparePreview(template.content);
          root.appendChild(template.content);
        }
      } catch (error) {
        const detail = { element: root, name: 'preview', error };
        report.errors.push(detail);
        if (settings.onError) settings.onError(detail);
        if (settings.onComplete) settings.onComplete(report);
        return report;
      }
    }
    const jobs = [];
    const nodes = root.nodeType === 1 ? [root] : [];
    for (const node of root.querySelectorAll('[data-fabui],[class*="fabui-" i],[class*="easyui-" i]')) {
      nodes.push(node);
    }
    //2026.12.16 by codex, Capture logical ownership before Window and Menu relocate their hosts.
    for (const element of nodes) {
      const parents = [];
      for (let parent = element; parent; parent = parent.parentNode) {
        parents.push(parent);
        if (parent === root) break;
      }
      for (const name of declarations(element, settings)) {
        const priority = name === 'menu' ? 1 : name === 'form' ? 3 :
          ['layout', 'panel', 'tabs', 'window'].includes(name) ? 0 : 2;
        jobs.push({ element, name, parents, priority });
      }
    }
    jobs.sort((a, b) => a.priority - b.priority);
    for (const { element, name, parents } of jobs) {
      const cleanup = [];
      try {
        const plugin = factories.get(name);
        if (!plugin) throw new Error('Unknown FabUI plugin: ' + name);
        const previous = instances.get(element);
        const existing = plugin.Type ? plugin.Type.getControl(element) : previous && previous.get(name);
        if (existing) {
          report.skipped.push({ element, name, control: plugin.Type ? existing : existing.control });
          continue;
        }
        if (previous && previous.has(name)) forget(previous.get(name));
        const options = parseOptions(element, settings);
        const control = plugin.factory(element, options, { root, settings, cleanup });
        if (!control) throw new Error('Parser factory returned no control: ' + name);
        const record = { element, name, control, cleanup, order: ++sequence };
        remember(record, parents);
        report.created.push({ element, name, control });
      } catch (error) {
        cleanup.reverse().forEach(fn => fn());
        const detail = { element, name, error };
        report.errors.push(detail);
        if (settings.onError) settings.onError(detail);
      }
    }
    if (settings.onComplete) settings.onComplete(report);
    return report;
  }

  function forget(record) {
    record.groups.forEach(group => group.delete(record));
    const entries = instances.get(record.element);
    entries.delete(record.name);
    if (!entries.size) instances.delete(record.element);
  }

  function dispose(container) {
    const root = resolve(container);
    const records = new Set(owners.get(root));
    for (const node of root.querySelectorAll('*')) {
      const children = owners.get(node);
      if (children) children.forEach(record => records.add(record));
    }
    for (const record of Array.from(records).sort((a, b) => b.order - a.order)) {
      const { control, cleanup } = record;
      forget(record);
      const release = control.dispose || control.destroy;
      try {
        if (typeof release === 'function') release.call(control, true);
      } finally {
        cleanup.reverse().forEach(fn => fn());
      }
    }
    return records.size;
  }

  const api = { parse, parseOptions, register, getPlugins: () => Array.from(factories.keys()), dispose };
  for (const type of ['Layout', 'Panel', 'Tabs', 'Window', 'Button', 'MenuButton', 'SplitButton',
    'EditBox', 'SwitchButton', 'Form', 'Tooltip', 'Menu', ...Object.keys(editors)]) {
    const name = type.toLowerCase();
    const Type = editors[name] ? ui.EditBox : ui[type];
    factories.set(name, {
      Type,
      factory: (node, options, context) => createBuiltin(Type, name, node, options, context)
    });
  }
  return api;
}
