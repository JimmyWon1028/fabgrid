const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');
const { buildThemeOutput } = require('./theme-builder.cjs');

const root = path.resolve(__dirname, '..');
const srcDir = path.join(root, 'src');
const distDir = process.env.FABUI_DIST_DIR ?
  path.resolve(process.env.FABUI_DIST_DIR) :
  path.join(root, 'dist');
const buildDate = new Date();
const buildVersion = buildDate.getFullYear() + '.' + (buildDate.getMonth() + 1) + '.' + buildDate.getDate();
const javascriptSources = [
  'core/config.js',
  'core/locale.js',
  'core/clipboard.js',
  'core/control.js',
  'core/interactions.js',
  'collections/collection-view.js',
  'button/button.js',
  'accordion/accordion.js',
  'calendar/calendar.js',
  'checkbox/checkbox.js',
  'checkgroup/checkgroup.js',
  'switchbutton/switchbutton.js',
  'radiobutton/radiobutton.js',
  'radiogroup/radiogroup.js',
  'chart/chart.js',
  'grid/fabgrid-types.js',
  'grid/fabgrid-data.js',
  'grid/fabgrid-tree.js',
  'grid/fabgrid-drag.js',
  'grid/fabgrid-editor.js',
  'grid/fabgrid-export.js',
  'grid/fabgrid-view.js',
  'grid/fabgrid-filter-ui.js',
  'grid/fabgrid-selection.js',
  'grid/fabgrid-editor-runtime.js',
  'grid/fabgrid-combogrid-editor.js',
  'editbox/editbox-definitions.js',
  'editbox/editor-icons.js',
  'editbox/text-editbox.js',
  'editbox/number-editbox.js',
  'editbox/time-editbox.js',
  'editbox/date-popup-lunar.js',
  'editbox/date-popup.js',
  'editbox/date-editbox.js',
  'editbox/datetime-editbox.js',
  'editbox/combo-popup.js',
  'editbox/combo-editbox.js',
  'editbox/color-popup.js',
  'editbox/color-editbox.js',
  'editbox/combogrid-popup.js',
  'editbox/combogrid-editbox.js',
  'editbox/editbox-base.js',
  'editbox/editbox.js',
  'filebox/filebox.js',
  'form/form.js',
  'menu/menu.js',
  'menubutton/menubutton.js',
  'splitbutton/splitbutton.js',
  'panel/panel.js',
  'propertygrid/propertygrid.js',
  'tabs/tabs.js',
  'tree/tree.js',
  'tooltip/tooltip.js',
  'layout/layout.js',
  'window/window.js',
  'messager/messager.js',
  'parser/options.js',
  'parser/parser.js',
  'grid/fabgrid.js',
  'pivot/pivot-utils.js',
  'pivot/pivot-engine.js',
  'pivot/pivot-chart.js',
  'pivot/pivot-grid.js',
  'pivot/pivot-panel.js',
  'pivot/pivot-slicer.js',
  'pivot/pivot-workspace.js'
];
function banner(name) {
  return '/*! FabUI ' + name + ' | Pure JavaScript UI bundle */\n';
}

function stripExports(source) {
  return source
    .replace(/import\s*\{[\s\S]*?\}\s*from\s*['"][^'"]+['"];?/g, '')
    .replace(/export\s+(var|let|const)\s+/g, '$1 ')
    .replace(/export function ([A-Za-z_$][\w$]*)/g, 'function $1')
    .replace(/export\s+default\s+[A-Za-z_$][\w$]*\s*;?/g, '');
}

function minifyJs(source, format) {
  return esbuild.transformSync(source, {
    format: format,
    legalComments: 'none',
    minify: true,
    target: 'es2017'
  }).code.trim();
}

function minifyCss(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};,>])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function isStandaloneComponentStyle(request) {
  return /(?:^|\/)diagram\/diagram\.css$/i.test(request);
}

function stripStandaloneThemeSelectors(source) {
  return source;
}

function rewriteCssUrls(source, sourceFile) {
  const sourceDir = path.dirname(sourceFile);
  return source.replace(/url\((['"]?)([^)'"\s]+)\1\)/g, function(match, quote, url) {
    const asset = path.resolve(sourceDir, url);
    let relative = path.relative(srcDir, asset).split(path.sep).join('/');
    if (/^(?:data:|https?:|#)/i.test(url) || !fs.existsSync(asset) || !fs.statSync(asset).isFile()) return match;
    if (relative.indexOf('../') === 0) {
      throw new Error('CSS asset must be located inside src: ' + asset);
    }
    if (relative.indexOf('theme/mono/images/') === 0) {
      relative = relative.replace('theme/mono/images/', 'theme/mono/');
    }
    return 'url("' + relative + '")';
  });
}

function bundleCss(entryFile, seen) {
  const absolute = path.resolve(entryFile);
  let source;
  seen = seen || {};
  if (seen[absolute]) return '';
  seen[absolute] = true;
  source = fs.readFileSync(absolute, 'utf8');
  source = source.replace(/@import\s+(?:url\()?(['"])([^'"]+\.css)(?:[?#][^'"]*)?\1\)?\s*;/g, function(match, quote, request) {
    if (isStandaloneComponentStyle(request)) return '';
    return bundleCss(path.resolve(path.dirname(absolute), request), seen);
  });
  return rewriteCssUrls(stripStandaloneThemeSelectors(source), absolute);
}

function readSource(file) {
  return fs.readFileSync(path.join(srcDir, file), 'utf8');
}

function createJavascriptBundle() {
  const modules = javascriptSources.map(function(file) {
    return stripExports(readSource(file));
  }).join('\n');
  return banner('browser global') + '(function(global) {\n' + modules + '\n' +
    'global.fabui = global.fabui || {};\n' +
    'global.fabui.version = ' + JSON.stringify(buildVersion) + ';\n' +
    'global.fabui.setConfig = setConfig;\n' +
    'global.fabui.getConfig = getConfig;\n' +
    'global.fabui.Clipboard = Clipboard;\n' +
    //2026.10.06 modify by codex, Publish the shared multi-sheet Excel export API in core bundles.
    'global.fabui.Excel = createExcelNamespace();\n' +
    'global.fabui.editorDefinitions = createEditorDefinitions();\n' +
    'global.fabui.Control = Control;\n' +
    'global.fabui.collections = { CollectionView: CollectionView };\n' +
    'global.fabui.Button = createButtonFactory(global.fabui.Control, registerControl, unregisterControl);\n' +
    'global.fabui.Calendar = createCalendarFactory(global.fabui.Control, registerControl, unregisterControl);\n' +
    'global.fabui.CheckBox = createCheckBoxFactory(global.fabui.Control, registerControl, unregisterControl);\n' +
    'global.fabui.CheckGroup = createCheckGroupFactory(global.fabui.Control, registerControl, unregisterControl, global.fabui.CheckBox);\n' +
    'global.fabui.SwitchButton = createSwitchButtonFactory(global.fabui.Control, registerControl, unregisterControl);\n' +
    'global.fabui.RadioButton = createRadioButtonFactory(global.fabui.Control, registerControl, unregisterControl);\n' +
    'global.fabui.RadioGroup = createRadioGroupFactory(global.fabui.Control, registerControl, unregisterControl, global.fabui.RadioButton);\n' +
    'global.fabui.chart = createChartNamespace();\n' +
    'global.fabui.FabGrid = createFabGridFactory(global.fabui.editorDefinitions, getConfig);\n' +
    'global.fabui.EditBox = createEditBoxFactory(global.fabui.editorDefinitions, global.fabui.FabGrid);\n' +
  'global.fabui.Window = createWindowFactory(global.fabui.Control, registerControl, unregisterControl);\n' +
  'global.fabui.Menu = createMenuFactory(global.fabui.Control, registerControl, unregisterControl);\n' +
  'global.fabui.FileBox = createFileBoxFactory(global.fabui.Control, registerControl, unregisterControl, global.fabui.EditBox);\n' +
    'global.fabui.Form = createFormFactory(global.fabui.Control, registerControl, unregisterControl, global.fabui.EditBox);\n' +
    'global.fabui.MenuButton = createMenuButtonFactory(global.fabui.Control, registerControl, unregisterControl, global.fabui.Button, global.fabui.Menu);\n' +
    'global.fabui.SplitButton = createSplitButtonFactory(global.fabui.Control, registerControl, unregisterControl, global.fabui.MenuButton);\n' +
    'global.fabui.Panel = createPanelFactory(global.fabui.Control, registerControl, unregisterControl);\n' +
    'global.fabui.Accordion = createAccordionFactory(global.fabui.Control, registerControl, unregisterControl, global.fabui.Panel);\n' +
    'Object.assign(global.fabui, createInteractionControls(global.fabui.Control));\n' +
    'global.fabui.PropertyGrid = createPropertyGridFactory(global.fabui.Control, registerControl, unregisterControl, global.fabui.EditBox, global.fabui.Resizable);\n' +
    'global.fabui.Tabs = createTabsFactory(global.fabui.Control, registerControl, unregisterControl);\n' +
    'global.fabui.Tree = createTreeFactory(global.fabui.Control, registerControl, unregisterControl);\n' +
    'global.fabui.Tooltip = createTooltipFactory(global.fabui.Control, registerControl, unregisterControl);\n' +
    'global.fabui.Layout = createLayoutFactory(global.fabui.Control, registerControl, unregisterControl, global.fabui.Panel);\n' +
    'global.fabui.Messager = createMessagerFactory(global.fabui.Window, global.fabui.Button, global.fabui.EditBox);\n' +
    'global.fabui.CellType = CellType;\n' +
    'global.fabui.pivot = {};\n' +
    'global.fabui.pivot.PivotAggregate = PivotAggregate;\n' +
    'global.fabui.pivot.PivotChart = createPivotChartFactory(global.fabui.Control, registerControl, unregisterControl, PivotEngine, global.fabui.chart.Chart, global.fabui.FabGrid);\n' +
    'global.fabui.pivot.PivotEngine = PivotEngine;\n' +
    'global.fabui.pivot.PivotField = PivotField;\n' +
    'global.fabui.pivot.PivotGrid = createPivotGridFactory(global.fabui.FabGrid, PivotEngine, global.fabui.CellType);\n' +
    'global.fabui.pivot.PivotPanel = createPivotPanelFactory(Control, registerControl, unregisterControl, PivotEngine, global.fabui.FabGrid);\n' +
    'global.fabui.pivot.PivotSlicer = createPivotSlicerFactory(Control, registerControl, unregisterControl, PivotEngine, global.fabui.FabGrid);\n' +
    'global.fabui.pivot.PivotWorkspace = createPivotWorkspaceFactory(Control, registerControl, unregisterControl, PivotEngine, global.fabui.pivot.PivotPanel, global.fabui.pivot.PivotGrid, global.fabui.pivot.PivotChart, global.fabui.FabGrid);\n' +
    'global.fabui.pivot.PivotShowAs = PivotShowAs;\n' +
    'global.fabui.pivot.PivotShowTotals = PivotShowTotals;\n' +
    'var localeManager = createLocaleManager();\n' +
    'global.fabui.EditBox = localeManager.registerTarget("EditBox", global.fabui.EditBox);\n' +
    'global.fabui.Calendar = localeManager.registerTarget("Calendar", global.fabui.Calendar);\n' +
    'global.fabui.CheckBox = localeManager.registerTarget("CheckBox", global.fabui.CheckBox);\n' +
    'global.fabui.CheckGroup = localeManager.registerTarget("CheckGroup", global.fabui.CheckGroup);\n' +
    'global.fabui.SwitchButton = localeManager.registerTarget("SwitchButton", global.fabui.SwitchButton);\n' +
    'global.fabui.RadioButton = localeManager.registerTarget("RadioButton", global.fabui.RadioButton);\n' +
    'global.fabui.RadioGroup = localeManager.registerTarget("RadioGroup", global.fabui.RadioGroup);\n' +
    'global.fabui.chart.Chart = localeManager.registerTarget("Chart", global.fabui.chart.Chart);\n' +
    'global.fabui.chart.Pie = localeManager.registerTarget("Pie", global.fabui.chart.Pie, "Chart");\n' +
    'global.fabui.FileBox = localeManager.registerTarget("FileBox", global.fabui.FileBox);\n' +
    'global.fabui.Form = localeManager.registerTarget("Form", global.fabui.Form);\n' +
    'global.fabui.Window = localeManager.registerTarget("Window", global.fabui.Window);\n' +
    'global.fabui.Menu = localeManager.registerTarget("Menu", global.fabui.Menu);\n' +
    'global.fabui.Panel = localeManager.registerTarget("Panel", global.fabui.Panel);\n' +
    'global.fabui.Accordion = localeManager.registerTarget("Accordion", global.fabui.Accordion);\n' +
    'global.fabui.PropertyGrid = localeManager.registerTarget("PropertyGrid", global.fabui.PropertyGrid);\n' +
    'global.fabui.Tabs = localeManager.registerTarget("Tabs", global.fabui.Tabs);\n' +
    'global.fabui.Tree = localeManager.registerTarget("Tree", global.fabui.Tree);\n' +
    'global.fabui.Layout = localeManager.registerTarget("Layout", global.fabui.Layout);\n' +
    'global.fabui.Messager = localeManager.registerTarget("Messager", global.fabui.Messager);\n' +
    'global.fabui.FabGrid = localeManager.registerTarget("FabGrid", global.fabui.FabGrid);\n' +
    'global.fabui.pivot.PivotChart = localeManager.registerTarget("PivotChart", global.fabui.pivot.PivotChart, "FabGrid");\n' +
    'global.fabui.pivot.PivotGrid = localeManager.registerTarget("PivotGrid", global.fabui.pivot.PivotGrid, "FabGrid");\n' +
    'global.fabui.pivot.PivotPanel = localeManager.registerTarget("PivotPanel", global.fabui.pivot.PivotPanel, "FabGrid");\n' +
    'global.fabui.pivot.PivotSlicer = localeManager.registerTarget("PivotSlicer", global.fabui.pivot.PivotSlicer, "FabGrid");\n' +
    'global.fabui.pivot.PivotWorkspace = localeManager.registerTarget("PivotWorkspace", global.fabui.pivot.PivotWorkspace, "FabGrid");\n' +
    'global.fabui.Parser = createParser(global.fabui);\n' +
    'global.fabui.addLocale = function(locale, pack) { localeManager.addLocale(locale, pack); return global.fabui; };\n' +
    'global.fabui.getLocale = localeManager.getLocale;\n' +
    'global.fabui.getLocales = localeManager.getLocales;\n' +
    'global.fabui.setLocale = function(locale) { localeManager.setLocale(locale); return global.fabui; };\n' +
    'global.fabui.registerLocaleTarget = localeManager.registerTarget;\n' +
    'global.fabui.FabGridLocales = global.fabui.FabGrid.locales;\n' +
    '}(typeof window !== "undefined" ? window : this));\n';
}

function verifyCssAssets(file) {
  const source = fs.readFileSync(file, 'utf8');
  const sourceDir = path.dirname(file);
  const missing = [];
  source.replace(/url\((['"]?)([^)'"\s]+)\1\)/g, function(match, quote, url) {
    const assetUrl = url.replace(/[?#].*$/, '');
    const asset = path.resolve(sourceDir, assetUrl);
    if (/^(?:data:|https?:|#)/i.test(url)) return match;
    if (!fs.existsSync(asset) || !fs.statSync(asset).isFile()) missing.push(url);
    return match;
  });
  if (missing.length) {
    throw new Error('Missing built CSS assets in ' + path.basename(file) + ': ' + missing.join(', '));
  }
}

function verifyBuildOutput() {
  const cssFile = path.join(distDir, 'fabui.css');
  const css = fs.readFileSync(cssFile, 'utf8');
  const javascript = fs.readFileSync(path.join(distDir, 'fabui.js'), 'utf8');
  if (javascript.indexOf('global.fabui.Excel = createExcelNamespace()') < 0) {
    throw new Error('FabUI core is missing Excel.');
  }
  if (css.indexOf('theme/images/clear.png') < 0) {
    throw new Error('Filter clear icon is missing from the FabUI CSS bundle.');
  }
  if (/\.\.\/images\/clear\.png/.test(css)) {
    throw new Error('Filter clear icon uses an invalid parent-directory path.');
  }
  if (/global\.fabui\.(?:TextBox|NumberBox|DateBox|ComboBox)\s*=/.test(javascript)) {
    throw new Error('Legacy Box classes must not be published in the FabUI bundle.');
  }
  if (javascript.indexOf('global.fabui.version = ' + JSON.stringify(buildVersion)) < 0) {
    throw new Error('FabUI build version does not match the build date.');
  }
  if (javascript.indexOf('global.fabui.chart = createChartNamespace()') < 0 ||
      javascript.indexOf('global.fabui.Chart =') >= 0) {
    throw new Error('FabUI chart namespace is missing or Chart leaked to the top level.');
  }
  if (/createDiagramFactory|global\.fabui\.Diagram/.test(javascript)) {
    throw new Error('FabUI Diagram must remain outside the core JavaScript bundle.');
  }
  if (/\.fui-diagram(?:[\s,{.:#>])/.test(css)) {
    throw new Error('FabUI Diagram styles must remain outside the core CSS bundle.');
  }
  if (/\.fg-theme-[A-Za-z0-9-]+/.test(css)) {
    throw new Error('FabUI base CSS must use fixed selectors and contain only the Default theme.');
  }
  if (javascript.indexOf('global.fabui.EditBox = createEditBoxFactory(global.fabui.editorDefinitions, global.fabui.FabGrid)') < 0) {
    throw new Error('fabui.EditBox is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.FileBox = createFileBoxFactory') < 0) {
    throw new Error('FabUI FileBox is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.Form = createFormFactory') < 0) {
    throw new Error('FabUI Form is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.Menu = createMenuFactory') < 0) {
    throw new Error('FabUI Menu is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.MenuButton = createMenuButtonFactory') < 0) {
    throw new Error('FabUI MenuButton is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.SplitButton = createSplitButtonFactory') < 0) {
    throw new Error('FabUI SplitButton is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.Messager = createMessagerFactory') < 0) {
    throw new Error('FabUI Messager is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.pivot.PivotChart = createPivotChartFactory') < 0) {
    throw new Error('FabUI PivotChart is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.pivot.PivotGrid = createPivotGridFactory') < 0) {
    throw new Error('FabUI PivotGrid is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.pivot.PivotPanel = createPivotPanelFactory') < 0) {
    throw new Error('FabUI PivotPanel is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.pivot.PivotSlicer = createPivotSlicerFactory') < 0) {
    throw new Error('FabUI PivotSlicer is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.pivot.PivotWorkspace = createPivotWorkspaceFactory') < 0) {
    throw new Error('FabUI PivotWorkspace is missing from the JavaScript bundle.');
  }
  if (/global\.fabui\.(?:PivotAggregate|PivotChart|PivotEngine|PivotField|PivotGrid|PivotPanel|PivotShowAs|PivotShowTotals|PivotSlicer|PivotWorkspace)\s*=/.test(javascript)) {
    throw new Error('Pivot APIs must only be published through fabui.pivot.');
  }
  if (javascript.indexOf('global.fabui.Control = Control') < 0) {
    throw new Error('FabUI Control is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.Clipboard = Clipboard') < 0) {
    throw new Error('FabUI Clipboard is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.Button = createButtonFactory') < 0) {
    throw new Error('FabUI Button is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.Calendar = createCalendarFactory') < 0) {
    throw new Error('FabUI Calendar is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.CheckBox = createCheckBoxFactory') < 0) {
    throw new Error('FabUI CheckBox is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.CheckGroup = createCheckGroupFactory') < 0) {
    throw new Error('FabUI CheckGroup is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.SwitchButton = createSwitchButtonFactory') < 0) {
    throw new Error('FabUI SwitchButton is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.RadioButton = createRadioButtonFactory') < 0) {
    throw new Error('FabUI RadioButton is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.RadioGroup = createRadioGroupFactory') < 0) {
    throw new Error('FabUI RadioGroup is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('function downloadBlob(') < 0) {
    throw new Error('FabGrid export download helper is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('function installFabGridTree(') < 0) {
    throw new Error('FabGrid TreeGrid module is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('function installFabGridDrag(') < 0) {
    throw new Error('FabGrid row drag module is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('function installFabGridView(') < 0 || javascript.indexOf('function createGridPanel(') < 0) {
    throw new Error('FabGrid view or compatibility type module is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.CellType = CellType') < 0 ||
      javascript.indexOf('FabGrid.CellType = CellType') >= 0) {
    throw new Error('FabUI CellType must only be published at the top level.');
  }
  if (javascript.indexOf('global.fabui.Window = createWindowFactory') < 0) {
    throw new Error('FabUI Window is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.Panel = createPanelFactory') < 0) {
    throw new Error('FabUI Panel is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.Accordion = createAccordionFactory') < 0) {
    throw new Error('FabUI Accordion is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.PropertyGrid = createPropertyGridFactory') < 0) {
    throw new Error('FabUI PropertyGrid is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.Tabs = createTabsFactory') < 0) {
    throw new Error('FabUI Tabs is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.Tree = createTreeFactory') < 0) {
    throw new Error('FabUI Tree is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.Tooltip = createTooltipFactory') < 0) {
    throw new Error('FabUI Tooltip is missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.Layout = createLayoutFactory') < 0) {
    throw new Error('FabUI Layout is missing from the JavaScript bundle.');
  }
  if (/createGanttFactory|global\.fabui\.Gantt/.test(javascript)) {
    throw new Error('FabUI Gantt must remain outside the core JavaScript bundle.');
  }
  if (/\.fui-gantt(?:[\s,{.:#>])/.test(css)) {
    throw new Error('FabUI Gantt styles must remain outside the core CSS bundle.');
  }
  if (javascript.indexOf('FabGrid.Row = Row') < 0 || javascript.indexOf('FabGrid.GroupRow = GroupRow') < 0) {
    throw new Error('FabGrid Row types are missing from the JavaScript bundle.');
  }
  if (javascript.indexOf('global.fabui.grid =') >= 0) {
    throw new Error('FabUI grid namespace must not be published.');
  }
  verifyCssAssets(cssFile);
  verifyCssAssets(path.join(distDir, 'fabui.min.css'));
}

fs.mkdirSync(distDir, { recursive: true });
[
  'fabui.js',
  'fabui.min.js',
  'fabui.css',
  'fabui.min.css',
  'fabui.esm.js',
  'fabui.esm.min.js'
].forEach(function(file) {
  fs.rmSync(path.join(distDir, file), { force: true });
});
fs.rmSync(path.join(distDir, 'theme'), { recursive: true, force: true });
fs.rmSync(path.join(distDir, 'images-mono'), { recursive: true, force: true });

const javascript = createJavascriptBundle();
const css = (banner('styles') + bundleCss(path.join(srcDir, 'fabui.css'))).trimEnd() + '\n';

fs.writeFileSync(path.join(distDir, 'fabui.js'), javascript, 'utf8');
fs.writeFileSync(path.join(distDir, 'fabui.min.js'), banner('browser global min') + minifyJs(javascript, 'iife'), 'utf8');
fs.writeFileSync(path.join(distDir, 'fabui.css'), css, 'utf8');
fs.writeFileSync(path.join(distDir, 'fabui.min.css'), minifyCss(css), 'utf8');
buildThemeOutput({
  srcDir: srcDir,
  distDir: distDir,
  clean: false,
  minOnly: false
});
verifyBuildOutput();

console.log('Built FabUI bundles with theme and image dependencies.');
