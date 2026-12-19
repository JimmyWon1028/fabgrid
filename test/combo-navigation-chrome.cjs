//2026.12.17 by codex, Run with node test/designer-chrome.cjs --combo [--min | --lite].
module.exports = async function({ assert, js, send, click, sleep, mode }) {
  const check = async (expression, expected) => assert.deepEqual(await js(expression), expected, expression);
  //2026.12.17 by codex, Compare rendered colors with each theme's own mouse and selection states.
  const colors = () => js(`items().map(item => {
    const style = getComputedStyle(item);
    return [style.backgroundColor,style.color];
  })`);
  const set = expression => js(expression + ';true');
  const move = async target => {
    const point = await js('(()=>{const r=(' + target + ').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
    await send('Input.dispatchMouseEvent', {type: 'mouseMoved', ...point});
  };
  const key = async (key, modifiers = 0) => {
    const codes = {ArrowDown: 40, ArrowUp: 38, F4: 115, Escape: 27, Enter: 13, Tab: 9, Home: 36, End: 35};
    for (const type of ['keyDown', 'keyUp']) {
      await send('Input.dispatchKeyEvent', {type, key, code: key, windowsVirtualKeyCode: codes[key], modifiers});
    }
    await sleep(45);
  };
  await send('Emulation.setFocusEmulationEnabled', {enabled: true});
  await js(`(async () => {
    window.lib = window.fabui || (await import('../src/fabui.js')).default;
    window.host = document.createElement('section');
    host.style.margin = '40px';
    host.innerHTML = '<input><button>Outside</button>';
    document.body.prepend(host);
    window.input = host.firstChild;
    window.rows = ['進銷存','帳款','報表中心','公用系統','系統管理','設計中心'].map((text,i) => ({id:'k'+i,text}));
    window.make = (extra = {}) => {
      if (window.combo) combo.destroy();
      window.log = [];
      window.combo = new lib.EditBox(input, {
        editor:'combo', editable:false, selectOnNavigation:true, width:120,
        panelHeight:'auto', data:rows, valueField:'id', textField:'text',
        onShowPanel:()=>log.push('open'), onHidePanel:()=>log.push('close'),
        onSelect:r=>log.push('select '+r.id), onUnselect:r=>log.push('unselect '+r.id),
        onChange:v=>log.push('change '+v), onClick:r=>log.push('click '+r.id), ...extra
      });
      window.ed = combo.textbox();
      window.arrow = combo.getIcon(0);
      window.panel = combo.panel();
      window.shell = ed.closest('.fui-textbox');
      window.items = () => [...panel.querySelectorAll('.fui-combobox-item')];
      window.state = () => [combo.getValue(), !panel.hidden, items().findIndex(n=>n.classList.contains('fui-combobox-item-active')),
        items().filter(n=>n.getAttribute('aria-selected')==='true').map(n=>n.dataset.index)];
      combo.setValue('帳款',{silentSelection:true});
      ed.focus();
      log.length = 0;
    };
    make();
  })()`);
  await click('ed');
  await check('state()', ['帳款', true, -1, []]);
  await click('ed');
  await click('arrow');
  await click('arrow');
  await check('log', ['open', 'close', 'open', 'close']);
  await key('ArrowDown');
  await key('ArrowUp');
  await check('state().slice(0,2)', ['帳款', false]);
  await move('host.lastChild');
  await set(`
    shell.addEventListener('mouseenter', () => combo.showPanel());
    combo.on('hidePanel', () => combo.setValue(combo.getText(), {silentSelection:true}));
    log.length=0;
  `);
  await move('ed');
  await check('state()', ['帳款', true, -1, []]);
  await key('ArrowDown');
  await check('state()', ['k0', true, 0, ['0']]);
  await key('Escape');
  await check('[combo.getValue(),log]', ['進銷存',['open','select k0','change k0','close']]);
  await move('host.lastChild');
  await move('ed');
  await check('state()', ['進銷存',true,0,[]]);
  await key('ArrowDown');
  await check('state()', ['k1',true,1,['1']]);
  await move('host.lastChild');
  await set('make()');
  const themes = await js('lib.EditBox.themes');
  assert.equal(themes.length, 17);
  const loadTheme = async theme => {
    await js(`new Promise((resolve,reject) => {
      document.getElementById('combo-theme')?.remove();
      const link = document.createElement('link');
      link.id='combo-theme'; link.rel='stylesheet';
      link.href='${mode === 'source' ? '../src/theme/fabgrid.' + theme + '.css' : '../dist/theme/fabui.' + theme + '.min.css'}';
      link.onload=()=>resolve(true); link.onerror=()=>reject(Error(link.href)); document.head.append(link);
    })`);
  };
  for (const theme of themes) {
    await loadTheme(theme);
    await move('ed');
    await set("combo.hidePanel().setValue('帳款',{silentSelection:true});log.length=0;combo.showPanel()");
    await check('state()', ['帳款', true, -1, []]);
    const layout = await js(`[shell.offsetWidth,shell.offsetHeight,panel.offsetWidth,panel.offsetHeight,
      arrow.offsetWidth,arrow.offsetHeight,getComputedStyle(ed).fontSize,getComputedStyle(items()[0]).fontSize,
      ...items().map(item=>item.offsetHeight)]`);
    console.log(theme, layout.join(' '));
    assert.deepEqual(layout, [120,30,120,194,26,28,'14px','14px',32,32,32,32,32,32], theme);
    const plain = await colors();
    await set("combo.hidePanel().setValue('k1',{silentSelection:true}).showPanel()");
    const selected = (await colors())[1];
    await set("combo.hidePanel().setValue('帳款',{silentSelection:true}).showPanel();log.length=0");
    await move('items()[1]');
    const hover = (await colors())[1];
    const checkHighlight = async index => {
      const expected = plain.slice();
      expected[index] = hover;
      assert.deepEqual(await colors(), expected, theme + ' single active row');
    };
    const checkKeyboard = async index => {
      await checkHighlight(index);
      await check('items()[' + index + '].getAttribute("aria-selected")', 'true');
    };
    await move('ed');
    await key('ArrowDown');
    await checkKeyboard(0);
    await set("combo.hidePanel().setValue('帳款',{silentSelection:true});log.length=0;combo.showPanel()");
    await move('items()[1]');
    await check('state()', ['帳款', true, 1, []]);
    await key('ArrowDown');
    await check('state()', ['k2', true, 2, ['2']]);
    await checkKeyboard(2);
    await key('ArrowDown');
    await check('state()', ['k3', true, 3, ['3']]);
    await check('items()[1].matches(":hover")', true);
    await checkKeyboard(3);
    await check('log', ['open','select k2','change k2','unselect k2','select k3','change k3']);
    await move('items()[4]');
    await checkHighlight(4);
    await check('state()', ['k3',true,4,['3']]);
    await key('ArrowDown');
    await check('state()', ['k5', true, 5, ['5']]);
    await checkKeyboard(5);
    await key('ArrowDown');
    await check('state()', ['k0', true, 0, ['0']]);
    await key('ArrowUp');
    await check('state()', ['k5', true, 5, ['5']]);
    await checkKeyboard(5);
    await key('Enter');
    await check("[panel.hidden,log.filter(e=>e.startsWith('select ')).length,log.filter(e=>e.startsWith('change ')).length]", [true,5,5]);
    await move('ed');
    await key('F4');
    assert.deepEqual((await colors())[5], selected, theme + ' reopen');
    await key('ArrowDown');
    await checkKeyboard(0);
    await set('combo.loadData(rows)');
    await check("panel.classList.contains('fui-combobox-panel-keyboard')", false);
    assert.deepEqual((await colors())[0], selected, theme + ' reload');
    await key('Escape');
    //2026.12.18 by codex, A pointer changes only the active row, including when a valid key opened the list.
    await set("combo.setValue('k2',{silentSelection:true}).showPanel();log.length=0");
    await move('items()[4]');
    await checkHighlight(4);
    await check('state()', ['k2',true,4,['2']]);
    await move('ed');
    await check('state()', ['k2',true,-1,['2']]);
    assert.deepEqual((await colors())[2], selected, theme + ' pointer left');
    await check('log', []);
    //2026.12.18 by codex, Repainting with a display label must not select by text or lose the Escape cursor.
    await set(`make({onHidePanel:()=>{
      log.push('close');
      combo.setValue(combo.getText(),{silentSelection:true});
    }});combo.showPanel()`);
    await move('items()[1]');
    await key('ArrowDown');
    await move('items()[4]');
    await checkHighlight(4);
    await check('state()', ['k2',true,4,['2']]);
    await check('log', ['open','select k2','change k2']);
    await key('ArrowUp');
    await checkKeyboard(3);
    await key('Escape');
    await move('ed');
    await key('F4');
    await check('state()', ['公用系統',true,3,[]]);
    await checkHighlight(3);
    await check('log', ['open','select k2','change k2','unselect k2','select k3','change k3','close','open']);
    await key('ArrowDown');
    await checkKeyboard(4);
    await key('Enter');
    await key('F4');
    await check('state()', ['系統管理',true,-1,[]]);
    assert.deepEqual(await colors(), plain, theme + ' Enter consumes navigation');
    await move('items()[3]');
    await click('items()[3]');
    await move('ed');
    await key('F4');
    await check('state()', ['公用系統',true,-1,[]]);
    assert.deepEqual(await colors(), plain, theme + ' click consumes navigation');
    await check("log.filter(e=>e.startsWith('select '))", ['select k2','select k3','select k4','select k3']);
    await set('make()');
  }
  await move('ed');
  await set("document.getElementById('combo-theme').remove();make();combo.setValue('k2',true).showPanel();log.length=0");
  //2026.12.18 by codex, Escape remembers a pointer preview even when another row owns aria-selected.
  await move('items()[4]');
  await key('Escape');
  await move('ed');
  await key('F4');
  await check('state()', ['k2',true,4,['2']]);
  await check('log', ['close','open']);
  await key('ArrowDown');
  await check('state()', ['k5',true,5,['5']]);
  //2026.12.18 by codex, The document Escape path is used when a hover-opened popup lacks editor focus.
  await set('combo.hidePanel();host.lastChild.focus()');
  await sleep(90);
  await set('combo.showPanel()');
  await move('items()[2]');
  await key('Escape');
  await check('panel.hidden', true);
  await move('ed');
  await set('ed.focus();combo.showPanel()');
  await check('state()', ['k5',true,2,['5']]);
  for (const action of ["combo.setValue('k1',{silentSelection:true})", "combo.clear()", "combo.loadData(rows)",
    "combo.readonly(true).readonly(false)", "combo.disable().enable()", "combo.setEditable(true).setEditable(false)"]) {
    await set("make({onHidePanel:()=>combo.setValue(combo.getText(),{silentSelection:true})});combo.showPanel()");
    await key('End');
    await key('Escape');
    await set(action + ';combo.showPanel()');
    await check('state()[2]', -1);
  }
  await set('make()');
  await key('F4');
  await key('ArrowUp');
  await check('state()', ['k5',true,5,['5']]);
  await key('Escape');
  await key('ArrowDown', 1);
  await check('state()', ['k5',true,5,['5']]);
  await key('Home');
  await key('End');
  await key('Tab');
  await check('[panel.hidden,combo.getValue()]', [true,'k5']);
  await set('make();combo.showPanel()');
  await move('items()[1]');
  await move('ed');
  await check('state()', ['帳款',true,-1,[]]);
  await move('items()[2]');
  await click('items()[2]');
  await check('log', ['open','click k2','select k2','change k2','close']);
  await set("combo.showPanel();combo.loadData([rows[2],{...rows[3],disabled:true},rows[4]])");
  await key('ArrowDown');
  await check('state()', ['k4',true,2,['2']]);
  await set("combo.loadData([])");
  await key('ArrowDown');
  await check('state()', ['k4',true,-1,[]]);
  await set("make({readonly:true})");
  for (const mode of ['readonly','disabled']) {
    if (mode === 'disabled') await set('combo.readonly(false).disable()');
    await click('ed');
    await click('arrow');
    await key('F4');
    await check('[panel.hidden,log]', [true,[]]);
  }
  await set("combo.enable();combo.setEditable(true)");
  await click('ed');
  await check('panel.hidden', true);
  await set("ed.focus();ed.select();combo.options().delay=5");
  await send('Input.insertText', {text:'報表'});
  await sleep(80);
  await check('[combo.getText(),items().length,items()[0].textContent]', ['報表',1,'報表中心']);
  await set("make({selectOnNavigation:false});combo.setValue('k1',{silentSelection:true})");
  await key('ArrowDown');
  await check('state()', ['k1',true,2,['1']]);
  await key('Escape');
  await check('combo.getValue()', 'k1');
  await key('F4');
  await key('End');
  await key('ArrowDown');
  await key('Enter');
  await check('[combo.getValue(),panel.hidden]', ['k5',true]);
  await set("make({multiple:true,selectOnNavigation:false});combo.clear().showPanel()");
  await click('items()[0]');
  await click('items()[1]');
  await check('[combo.getValues(),panel.hidden]', [['k0','k1'],false]);
  await click('host.lastChild');
  await check('panel.hidden', true);
  await set(`make({mode:'remote',loader:(params,ok)=>{window.finishLoad=ok}});
    combo.showPanel();combo.reload();finishLoad([rows[3],rows[1]])`);
  await key('ArrowDown');
  await check('state()', ['k3',true,0,['0']]);
  await set('window.oldInput=ed;window.oldPanel=panel;make();oldInput.click()');
  await check('[oldPanel.isConnected,panel.hidden,log]', [false,true,[]]);
  await click('ed');
  await check('log', ['open']);
  await set(`
    combo.destroy();host.remove();
    window.gridHost = document.createElement('div');
    gridHost.style.cssText = 'height:180px;width:400px';
    document.body.prepend(gridHost);
    window.grid = new lib.FabGrid(gridHost, {
      allowEditing:true, editOnSelect:false, filterMode:['searchRow'],
      itemsSource:[{code:'A'}],
      columns:[{binding:'code',width:150,editor:{type:'combo',editable:false,data:['A','B','C']}}]
    });
    grid.header.querySelector('.fg-header-search-input').focus();
  `);
  for (const target of ['search', 'cell']) {
    if (target === 'cell') await set('grid.select(0,0);grid.startEditing(0,0);grid.editor.focus()');
    await key('F4');
    await key('End');
    await key('ArrowDown');
    await check('[grid.comboPopup.visible,grid.comboPopup.activeIndex,grid.getCellData(0,0)]', [true,2,'A']);
    await key('Escape');
    await check('[grid.comboPopup.visible,grid.getCellData(0,0)]', [false,'A']);
  }
  await set('grid.dispose();gridHost.remove()');
  //2026.12.18 by codex, Exercise real hit testing while the delayed tooltip still overlaps the first option.
  if (await js("typeof lib.Tooltip === 'function'")) {
    await set(`
      window.fixture = document.body.insertBefore(document.createElement('section'),document.body.firstChild);
      fixture.style.margin='60px';
      fixture.innerHTML='<span data-fabui="tooltip" title="Choose an option"><span>List</span>&nbsp;<input></span>';
      lib.Parser.parse(fixture);
      window.hint = lib.Tooltip.getControl(fixture.firstChild);
      window.combo = new lib.EditBox(fixture.querySelector('input'), {
        editor:'combo',editable:false,selectOnNavigation:true,width:120,panelHeight:'auto',
        valueField:'id',textField:'text',data:rows,
        onSelect:r=>log.push('select '+r.id),onChange:v=>log.push('change '+v)
      });
      window.ed=combo.textbox();window.panel=combo.panel();window.shell=ed.closest('.fui-textbox');
      let timer;
      const cancel=()=>clearTimeout(timer);
      const leave=()=>{cancel();timer=setTimeout(()=>combo.hidePanel(),200)};
      shell.addEventListener('mouseenter',()=>{cancel();combo.showPanel()});
      shell.addEventListener('mouseleave',leave);
      panel.addEventListener('mouseenter',cancel);
      panel.addEventListener('mouseleave',leave);
      window.firstIsClickable=()=>{
        const first=items()[0],r=first.getBoundingClientRect(),t=hint.tip().getBoundingClientRect();
        const y=r.top+r.height/2,x=r.left+r.width/2;
        return !hint.tip().hidden && t.top<y && t.bottom>y && t.left<x && t.right>x &&
          [r.left+2,x,r.right-2].every(px=>first.contains(document.elementFromPoint(px,y)));
      };
    `);
    for (const theme of themes) {
      await loadTheme(theme);
      await send('Input.dispatchMouseEvent', { type:'mouseMoved', x:1, y:1 });
      await set("combo.hidePanel().setValue('',{silentSelection:true});log.length=0");
      await move('ed');
      await sleep(await js('hint.options().showDelay + 55'));
      assert.equal(await js('firstIsClickable()'), true, theme + ' tooltip hit test');
      await move('items()[0]');
      await click('items()[0]');
      await check('[panel.hidden,combo.getValue(),log]', [true,'k0',['select k0','change k0']]);
      await check('hint.tip().style.zIndex', await js('String(hint.options().zIndex)'));
    }
    await set("combo.destroy();hint.destroy();fixture.remove();document.getElementById('combo-theme').remove()");
    console.log('PASS ComboBox tooltip',mode,themes.length);
  }
  console.log('PASS ComboBox navigation', mode);
};
