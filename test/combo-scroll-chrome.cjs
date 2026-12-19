//2026.12.18 by codex, Run node test/designer-chrome.cjs --combo-scroll [--min | --lite].
module.exports = async function({ assert, js, send, click, sleep, mode }) {
  const resize = height => send('Emulation.setDeviceMetricsOverride', {
    width: 900, height, deviceScaleFactor: 1, mobile: false
  });
  const key = async key => {
    for (const type of ['keyDown', 'keyUp']) {
      await send('Input.dispatchKeyEvent', { type, key, code: key,
        windowsVirtualKeyCode: { ArrowUp: 38, ArrowDown: 40, Home: 36, End: 35, Escape: 27 }[key] });
    }
  };
  await resize(600);
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await js(`(async () => {
    const ui = window.fabui || (await import('../src/fabui.js')).default;
    //2026.12.18 by codex, Keep the interaction fixture's growing event log out of document layout.
    document.getElementById('trace').hidden = true;
    const outer = document.createElement('div');
    outer.style.cssText = 'position:absolute;left:180px;top:350px;width:600px;height:600px;overflow:auto';
    outer.innerHTML = '<div style="position:relative;width:1200px;height:1800px"><div style="position:absolute;left:230px"><input></div></div>';
    const holder = outer.firstChild.firstChild;
    const field = holder.firstChild;
    document.body.appendChild(outer);
    document.body.style.cssText = 'width:1600px;height:2600px';
    window.scrollTo(80,350);
    outer.scrollTo(70,240);
    window.positions = () => [scrollX,scrollY,outer.scrollLeft,outer.scrollTop];
    window.moves = [];
    window.addEventListener('scroll', event => {
      if (event.target === document || event.target === outer) moves.push(positions());
    }, true);
    window.make = (y, options, count) => {
      if (window.box) box.dispose();
      holder.style.top = (240+y)+'px';
      const data = Array.from({length:count}, (_,i) => ({value:String(i),text:'Term '+i}));
      window.box = new ui.EditBox(field, { editor:'combo', editable:false, width:210,
        data, value:String(count-1), panelHeight:'auto', panelMaxHeight:500, ...options });
      window.panel = box.panel();
      window.anchor = box.textbox().closest('.fui-textbox');
      window.row = i => panel.querySelector('[data-index="'+i+'"]');
      window.visible = i => {
        const r = row(i).getBoundingClientRect();
        const top = panel.getBoundingClientRect().top + panel.clientTop;
        return r.top >= top-0.5 && r.bottom <= top+panel.clientHeight+0.5;
      };
    };
  })()`);
  await sleep(60);
  const origin = [80,350,70,240];
  assert.deepEqual(await js('positions()'), origin);
  await js('moves.length = 0');
  const stable = async label => {
    await sleep(60);
    const state = await js('[positions(),moves.slice(0,3)]');
    assert.deepEqual(state, [origin,[]], label+' '+JSON.stringify(state));
  };
  const check = async expression => assert.equal(await js(expression), true, expression);
  const open = async (y, options = {}, count = 80) => {
    await js('make('+y+','+JSON.stringify(options)+','+count+')');
    await click('box.getIcon(0)');
    await stable('open '+y+' '+JSON.stringify(options));
    await check('!panel.hidden && visible('+(count-1)+')');
  };
  const bounds = async (above, height) => {
    const [top,bottom,h,a,b,v] = await js(`(() => {
      const p=panel.getBoundingClientRect(), r=anchor.getBoundingClientRect();
      return [p.top,p.bottom,p.height,r.top,r.bottom,document.documentElement.clientHeight];
    })()`);
    assert.ok(top >= 6 && bottom <= v-6, JSON.stringify({top,bottom,h,v}));
    assert.ok(Math.abs(above ? bottom-a : top-b) <= 1);
    assert.equal(h, Math.min(height, Math.floor(above ? a-6 : v-b-6)));
  };
  for (const panelHeight of ['auto', 460]) {
    for (const y of [275, 25, 330, 535]) {
      await open(y, { panelHeight });
      await bounds(y >= 330, panelHeight === 'auto' ? 500 : panelHeight);
      await check('panel.scrollTop > 0');
      await key('Home');
      await check('visible(0) && panel.scrollTop === 0');
      await key('ArrowDown');
      await check('visible(1) && row(1).classList.contains("fui-combobox-item-active")');
      await key('End');
      await key('ArrowUp');
      await check('visible(78) && row(78).classList.contains("fui-combobox-item-active")');
      await stable('keyboard');
      await click('row(78)');
      await check('panel.hidden && box.getValue() === "78"');
      await stable('click');
    }
  }
  await open(275, { panelMinHeight: 410, selectOnNavigation:true });
  await resize(460);
  await stable('resize');
  await bounds(true, 500);
  await check('visible(79)');
  await js('box.scrollTo("0");true');
  await check('visible(0)');
  await js('box.scrollTo("79");true');
  await check('visible(79)');
  await key('ArrowUp');
  await check('box.getValue() === "78" && visible(78)');
  await key('ArrowDown');
  await check('box.getValue() === "79" && visible(79)');
  await key('Escape');
  await check('panel.hidden');
  await stable('escape');
  await resize(600);
  await open(275, { focusable:false, panelHeight:600, panelMaxHeight:220, panelMinHeight:260 });
  await bounds(false, 220);
  const wheel = async (deltaY, offset = 60) => {
    const point = await js(`(() => {
      const r=panel.getBoundingClientRect();
      return {x:r.left+30,y:r.top+${offset}};
    })()`);
    await send('Input.dispatchMouseEvent', {type:'mouseWheel', ...point, deltaX:0, deltaY});
    await sleep(150);
    await stable('wheel '+deltaY);
  };
  await wheel(140);
  await wheel(-140);
  await check('panel.scrollTop > 0 && !visible(79) && document.activeElement !== box.textbox()');
  await click('box.getIcon(0)');
  await check('panel.hidden');
  await stable('arrow close');
  await open(330, { panelHeight:140 });
  await bounds(false, 140);
  await open(330, { panelValign:'top', panelHeight:140 });
  await bounds(true, 140);
  await open(330, { panelMinHeight:120 }, 2);
  await bounds(false, 120);
  await open(330, {}, 2);
  await check('panel.clientHeight === panel.scrollHeight && panel.offsetHeight < 120 && panel.scrollTop === 0');
  await click('row(0)');
  await stable('short list');
  await js(`(async () => {
    const ui = window.fabui || (await import('../src/fabui.js')).default;
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;top:560px;left:200px;width:400px;height:220px';
    document.body.appendChild(host);
    const data = Array.from({length:80}, (_,i) => 'Term '+i);
    window.gridHost = host;
    window.grid = new ui.FabGrid(host, {
      columns:[{binding:'term',width:200,editor:{type:'combo',data}}],
      itemsSource:[{term:data[79]}],allowEditing:true,filterMode:['searchRow']
    });
    window.panel = grid.comboboxPanel;
    grid.select(0,0);
    grid.startEditing(0,0);
    grid.showComboboxPanel(true);
  })()`);
  await check('visible(79) && panel.offsetHeight === 180');
  await key('Home');
  await check('visible(0)');
  await key('Escape');
  await stable('Grid editor');
  await js(`grid.finishEditing(false);
    const search = grid.header.querySelector('.fg-header-search-input');
    search.value = 'Term 79';
    grid.showHeaderSearchComboboxPanel(search,grid.columns[0],true);true`);
  await check('visible(79)');
  await key('Home');
  await check('visible(0)');
  await key('Escape');
  await check('panel.hidden');
  await stable('Grid Search Row');
  //2026.12.18 by codex, ComboGrid virtualizes rows inside a separate scrollable Grid.
  const columns = [{binding:'value',visible:false},{binding:'text',width:240}];
  const comboGrid = { editor:'combogrid', columns, panelWidth:330 };
  await js(`grid.dispose();
    gridHost.remove();
    window.cell = i => panel.querySelector('.fg-cell[data-row="'+i+'"]');
    window.visibleCell = i => {
      const body = panel.querySelector('.fg-body-scroll').getBoundingClientRect();
      const r = cell(i)?.getBoundingClientRect();
      return !!r && r.top >= body.top && r.bottom <= body.bottom;
    };true`);
  const openGrid = async (y, options, count=80) => {
    await js('make('+y+','+JSON.stringify({...comboGrid,...options})+','+count+')');
    await click('box.getIcon(0)');
    await stable('ComboGrid open '+y);
    await check('!panel.hidden && visibleCell('+(count-1)+')');
  };
  await openGrid(330, {panelMaxHeight:160, focusable:false});
  await bounds(false,160);
  await wheel(120);
  await wheel(-120);
  await check('!visibleCell(79) && document.activeElement !== box.textbox()');
  await wheel(-5000);
  await wheel(-120);
  await wheel(120,10);
  await check('visibleCell(0)');
  await click('cell(1)');
  await check('panel.hidden && box.getValue() === "1"');
  await stable('ComboGrid click');
  await openGrid(25, {panelHeight:460});
  await bounds(false,460);
  await key('Home');
  await check('visibleCell(0)');
  await js('box.scrollTo("79");true');
  await check('visibleCell(79) && box.getValue() === "79"');
  await key('ArrowDown');
  await check('visibleCell(1) && box.getValue() === "79"');
  await key('End');
  await resize(350);
  await stable('ComboGrid resize');
  await bounds(false,460);
  await check('visibleCell(79)');
  await key('ArrowUp');
  await key('Escape');
  await check('panel.hidden && box.getValue() === "79"');
  await resize(600);
  await openGrid(535, {});
  await bounds(true,500);
  await openGrid(330, {}, 2);
  await bounds(false,93);
  await js(`(async () => {
    const ui = window.fabui || (await import('../src/fabui.js')).default;
    box.hidePanel();
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;top:550px;left:200px;width:400px;height:180px';
    document.body.appendChild(host);
    const data = Array.from({length:80}, (_,i) => ({value:String(i),text:'Term '+i}));
    const editor = {type:'combogrid',columns:${JSON.stringify(columns)},data,
      valueField:'value',textField:'text',panelWidth:330,panelHeight:'auto',panelMaxHeight:500};
    window.grid = new ui.FabGrid(host, {columns:[{binding:'term',width:200,editor}],
      itemsSource:[{term:'79'}],allowEditing:true,filterMode:false});
    grid.select(0,0);
    grid.startEditing(0,0);
    grid.showComboGridPanel();
    window.panel = grid.comboGridPanel;
  })()`);
  await stable('ComboGrid cell editor open');
  await check('visibleCell(79)');
  await wheel(120);
  await key('Home');
  await check('visibleCell(0)');
  await wheel(-120);
  await click('cell(1)');
  await check('panel.hidden && grid.editor.value === "Term 1" && grid.getCellData(0,0) === "79"');
  await stable('ComboGrid cell editor click');
  //2026.12.18 by codex, Opening the list must not add blank space to a page that initially fits.
  await js(`(async () => {
    const ui = window.fabui || (await import('../src/fabui.js')).default;
    grid.dispose();
    box.dispose();
    const field = document.createElement('input');
    document.body.replaceChildren(field);
    document.body.style.cssText = 'margin:0;padding-top:275px';
    window.box = new ui.EditBox(field, { editor:'combo', width:210, panelHeight:'auto',
      panelMaxHeight:500, value:'79',
      data:Array.from({length:80}, (_,i) => ({value:String(i), text:'Term '+i})) });
    window.panel = box.panel();
  })()`);
  const fits = 'scrollY === 0 && document.scrollingElement.scrollHeight === document.documentElement.clientHeight';
  await check(fits);
  await click('box.getIcon(0)');
  await sleep(80);
  await check(fits+' && visible(79)');
  await click('row(79)');
  await check(fits+' && panel.hidden');
  console.log('PASS ComboBox and ComboGrid contained scrolling', mode);
};
