//2026.12.18 by codex, Run node test/designer-chrome.cjs --focusable [--min | --lite].
module.exports = async function({ assert, js, send, click, key, mode }) {
  const check = async expression => assert.equal(await js(expression), true, expression);
  const run = expression => js(expression + ';true');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await js(`(async () => {
    const ui = window.fabui || (await import('../src/fabui.js')).default;
    ui.setConfig({ input: { focusBackgroundColor: '#befcff' } });
    const host = document.createElement('form');
    host.innerHTML = '<input id="start"><input name="item"><input id="end">';
    document.body.prepend(host);
    const source = host.elements.namedItem('item');
    const before = new ui.EditBox(host.elements.start, { value: 'selection' });
    const after = new ui.EditBox(host.elements.end);
    window.firstInput = before.textbox();
    window.lastInput = after.textbox();
    window.changes = [];
    window.data = [{value:'a',text:'Alpha'},{value:'b',text:'Beta'}];
    window.make = options => {
      if (window.box) box.dispose();
      changes.length = 0;
      window.box = new ui.EditBox(source, {
        focusable: false, width: 200,
        onChange: (v, old) => changes.push([v,old]),
        ...options
      });
      window.input = box.textbox();
      window.shell = input.closest('.fui-textbox');
      window.panel = box.panel();
      window.submitted = () => new FormData(host).get('item');
      firstInput.focus();
      firstInput.setSelectionRange(2,5);
      window.blurs = 0;
      window.styleOfBox = () => [getComputedStyle(input).backgroundColor, getComputedStyle(shell).borderColor,
        getComputedStyle(shell).boxShadow, getComputedStyle(input).outlineStyle].join('|');
      window.idle = styleOfBox();
    };
    firstInput.addEventListener('blur', () => blurs++);
    window.retained = () => document.activeElement === firstInput && blurs === 0 &&
      firstInput.selectionStart === 2 && firstInput.selectionEnd === 5 &&
      !shell.classList.contains('fui-textbox-focused') && styleOfBox() === idle;
    window.noTab = root => [...root.querySelectorAll('input,textarea,button,[tabindex]')]
      .every(e => !e.getClientRects().length || e.disabled || e.tabIndex < 0);
    window.combo = { editor:'combo', editable:false, selectOnNavigation:true, data, value:'a',
      clearButton:true, onSelect:row => window.selected = row.value };
    window.defaultFocus = ui.EditBox.defaults.focusable && before.options().focusable;
    make(combo);
  })()`);
  const hit = async expr => {
    await click(expr);
    await check('retained() /* ' + expr + ' */');
  };
  const skip = async () => {
    await key('Tab');
    await check('document.activeElement === lastInput');
    await key('Tab', true);
    await check('document.activeElement === firstInput');
  };
  await check('defaultFocus && !box.options().focusable && noTab(shell)');
  await check('box.focus() === box && retained()');
  await hit('input');
  await check('!panel.hidden && noTab(panel)');
  await hit('box.getIcon(0)');
  await check('panel.hidden');
  await hit('box.getIcon(0)');
  await hit('panel.querySelectorAll(".fui-combobox-item")[1]');
  await check('panel.hidden && selected === "b" && submitted() === "b" && box.getText() === "Beta"');
  assert.deepEqual(await js('changes'), [['b','a']]);
  await hit('shell.querySelector(".fui-textbox-clear-icon")');
  await check('submitted() === "" && panel.hidden');
  await run('box.setValue("a").readonly(true);idle=styleOfBox()');
  await hit('input');
  await check('panel.hidden && box.getValue() === "a"');
  await run('box.readonly(false).disable().enable();idle=styleOfBox()');
  await hit('input');
  await key('Escape');
  await check('panel.hidden && retained()');
  await skip();
  await run('box.showPanel()');
  await check('!panel.hidden && noTab(panel)');
  await skip();
  await run('make({...combo,focusable:true});box.focus()');
  await check('document.activeElement === input && shell.classList.contains("fui-textbox-focused")');
  await run(`window.calls=0;make({label:'Label',buttonText:'Go',onClickButton:()=>calls++,
    icons:[true,false].map(keepFocus=>({text:'x',keepFocus,onClick:()=>{calls++}}))})`);
  await check('!input.disabled && !input.readOnly && noTab(shell)');
  for (const expr of ['input', 'shell.parentElement.querySelector("label")','box.getIcon(0)','box.getIcon(1)','box.button()']) await hit(expr);
  await check('calls === 3');
  await skip();
  await run('make({multiline:true, value:"test"})');
  await hit('input');
  await skip();
  await run('make({editor:"combogrid",data,columns:[{binding:"text",header:"Title",width:160}],value:"a"})');
  await hit('box.getIcon(0)');
  await check('!panel.hidden && noTab(panel)');
  await hit('panel.querySelector(\'.fg-cell[data-row="1"]\')');
  await check('panel.hidden && submitted() === "b"');
  if (mode !== 'lite') {
    for (const [editor,value] of [['number','3'],['time','12:10'],['date','2026/12/16']]) {
      await run('make('+JSON.stringify({editor,value,spinner:true})+');window.old=box.getValue()');
      await check('noTab(shell) && box.focus() === box && retained()');
      await hit('input');
      await hit('shell.querySelector(".fui-numberbox-spinner-up")');
      await check('box.getValue() !== old && changes.length === 1');
      await skip();
    }
    await run('make({editor:"date",value:"2026/12/16"})');
    await hit('box.getIcon(0)');
    await hit('panel.querySelector(".fui-calendar-title")');
    await check('noTab(panel)');
    await hit('panel.querySelector(".fui-calendar-menu-year")');
    await hit('panel.querySelector(".fui-calendar-menu-month-selected")');
    await hit('panel.querySelector(\'[data-date="2026-12-17"]\')');
    await check('panel.hidden && box.getDate().getDate() === 17');
    await run('window.shared = document.createElement("div");make({editor:"date",sharedCalendar:shared})');
    await hit('box.getIcon(0)');
    await check('!panel.hidden && noTab(panel)');
    await run('box.hidePanel()');
    await check('shared.querySelector(".fui-calendar-title").tabIndex === 0 && retained()');
    await run('make({editor:"date",sharedCalendar:shared,focusable:true});box.showPanel()');
    await check('panel.querySelector(".fui-calendar-title").tabIndex === 0 && input.tabIndex === 0');
    await run('make({editor:"datetime",value:"2026/12/16 11:25:17"})');
    await hit('box.getIcon(0)');
    await check('noTab(panel)');
    await hit('panel.querySelector(".fui-datetimebox-time .fui-textbox-text")');
    await hit('panel.querySelector(".fui-numberbox-spinner-up")');
    await hit('panel.querySelector(\'[data-date="2026-12-17"]\')');
    await hit('panel.querySelector(\'[data-button-index="1"]\')');
    await check('panel.hidden && box.getDate().getDate() === 17 && changes.length === 1');
    await run('make({editor:"color"})');
    await hit('box.getIcon(0)');
    await check('noTab(panel)');
    await hit('panel.querySelector(".fui-colorbox-swatch:not(.fui-colorbox-clear)")');
    await check('panel.hidden && submitted() !== "" && changes.length === 1');
  }
  await run('make(combo);box.showPanel();box.dispose()');
  await check('!panel.isConnected && !input.isConnected && document.activeElement === firstInput && blurs === 0');
  console.log('PASS focusable',mode);
};
