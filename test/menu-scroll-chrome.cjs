//2026.12.18 by codex, Run node test/designer-chrome.cjs --menu-scroll [--min].
module.exports = async function({ assert, js, send, click, sleep, min }) {
  const check = async expr => assert.equal(await js(expr), true, expr);
  const run = expr => js(expr+';true');
  const size = (width,height) => send('Emulation.setDeviceMetricsOverride', {
    width,height,deviceScaleFactor:1,mobile:false
  });
  const point = expr => js(`(()=>{const r=(${expr}).getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
  const hover = async expr => {
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',...await point(expr)});
    await sleep(100);
  };
  const wheel = async (expr,deltaY) => {
    await send('Input.dispatchMouseEvent',{type:'mouseWheel',...await point(expr),deltaX:0,deltaY});
    await sleep(140);
  };
  const key = async key => {
    const codes = {Home:36,End:35,ArrowDown:40,ArrowUp:38,ArrowRight:39,ArrowLeft:37,Enter:13,Escape:27};
    for (const type of ['keyDown','keyUp']) {
      await send('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:codes[key]});
    }
    await sleep(50);
  };
  await send('Emulation.setFocusEmulationEnabled',{enabled:true});
  await size(1349,693);
  await run(`
    document.body.style.cssText='margin:0';
    document.body.innerHTML='<a id="trigger" style="position:absolute;left:166px;top:0">基本資料</a>'+
      '<div id="menu" style="width:180px"></div><div id="edge" style="position:absolute;right:0;top:50px;width:180px;height:100px"></div>';
    window.trigger = document.querySelector('#trigger');
    window.host = document.querySelector('#menu');
    window.metrics = () => {
      const d=document.documentElement;
      return [d.clientWidth,d.clientHeight,d.scrollWidth,d.scrollHeight,scrollX,scrollY,
        document.querySelector('#edge').getBoundingClientRect().left];
    };
    window.inside = el => {
      const r=el.getBoundingClientRect();
      return r.width>0 && r.top>=0 && r.left>=0 && r.bottom<=document.documentElement.clientHeight &&
        r.right<=document.documentElement.clientWidth;
    };
    window.hits = el => {
      const r=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    };
    window.selected = [];
    window.rows = n => Array.from({length:n},(_,i)=>({text:'Item '+i}));
    const items=rows(24);
    items.splice(3,0,{separator:true},{separator:true},{separator:true});
    items[26].children=rows(36);
    items[26].children[35].children=rows(42);
    window.button = new fabui.MenuButton(trigger,{menu:host,duration:40,menuOptions:{items},
      onMenuClick:(sender,e)=>selected.push(e.item.text)});
    window.menu = button.menu;
    window.list = menu.listElement;
    window.parentRow = menu.items[26];
    window.childRow = parentRow.children[35];
    window.leaf = childRow.children[41];
    window.sub = parentRow.submenuElement;
    window.deep = childRow.submenuElement;
  `);
  await sleep(100);
  const before = await js('metrics()');
  const stable = async () => assert.deepEqual(await js('metrics()'),before);
  await hover('trigger');
  await stable();
  await check('inside(host) && host.getBoundingClientRect().top >= trigger.getBoundingClientRect().bottom-1');
  await check('list.scrollHeight === 792 && list.scrollHeight > list.clientHeight');
  await wheel('list',1600);
  await stable();
  await check('!host.hidden && list.scrollTop>0 && hits(parentRow.target)');
  await hover('parentRow.target');
  await check('inside(sub) && hits(sub) && sub.getBoundingClientRect().right > host.getBoundingClientRect().right');
  await wheel('sub',1600);
  await check('!host.hidden && hits(childRow.target)');
  await hover('childRow.target');
  await check('inside(deep) && hits(deep)');
  await wheel('deep',1600);
  await wheel('deep',160);
  await check('hits(leaf.target) && hits(childRow.target) && hits(parentRow.target)');
  await stable();
  await click('leaf.target');
  await check('host.hidden && selected.join() === "Item 41"');
  await stable();
  await hover('document.querySelector("#edge")');
  await key('ArrowDown');
  await check('!host.hidden && list.scrollTop === 0 && document.activeElement===menu.items[0].target');
  for (const target of ['parentRow','childRow','leaf']) {
    await key('End');
    await check('document.activeElement === '+target+'.target && hits('+target+'.target)');
    if (target !== 'leaf') await key('ArrowRight');
  }
  await key('ArrowLeft');
  await check('deep.hidden && document.activeElement===childRow.target');
  await key('ArrowLeft');
  await check('sub.hidden && document.activeElement===parentRow.target');
  await key('Home');
  await check('list.scrollTop===0 && hits(menu.items[0].target)');
  await hover('menu.items[1].target');
  await key('End');
  await check('document.activeElement===parentRow.target && menu._activeItem===parentRow');
  await key('Escape');
  await check('host.hidden && document.activeElement===trigger');
  await stable();
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:700,y:50});
  await run('trigger.style.left="1150px";button.show()');
  await key('End');
  await key('ArrowRight');
  await check('inside(sub) && sub.getBoundingClientRect().left < host.getBoundingClientRect().left');
  await run('list.scrollTop=0');
  await sleep(80);
  await check('!host.hidden && sub.hidden && parentRow.target.getAttribute("aria-expanded")==="false"');
  await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,x:700,y:50});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x:700,y:50});
  await check('host.hidden');
  await stable();
  await run(`
    trigger.style.left="166px";
    trigger.style.top="645px";
    button.show();
  `);
  await check('inside(host) && host.getBoundingClientRect().bottom <= trigger.getBoundingClientRect().top+1');
  await stable();
  await size(960,450);
  await sleep(100);
  await check('host.hidden && !menu._openEventsBound');
  await run(`
    trigger.style.top="0";
    window.context = new fabui.Menu(document.body.appendChild(document.createElement('div')),{
      items:[{text:'Nested',children:rows(32)}, {text:'Content',content:'<div style="height:850px">Custom</div>'},...rows(40)]
    });
    window.frame = context.hostElement;
    window.pop = context.items[0].submenuElement;
    window.custom = context.items[1].submenuElement;
    window.themeLink = document.head.appendChild(document.createElement('link'));
    themeLink.rel='stylesheet';
  `);
  const themes = await js('fabui.Menu.themes');
  assert.equal(themes.length,17);
  for (const theme of themes) {
    const file = min ? '../dist/theme/fabui.'+theme+'.min.css' : '../src/theme/fabgrid.'+theme+'.css';
    await js(`new Promise((res,rej)=>{themeLink.onload=()=>res(true);themeLink.onerror=rej;themeLink.href='${file}'})`);
    const start = await js('metrics()');
    await run('context.show({left:innerWidth,top:innerHeight});frame.dispatchEvent(new KeyboardEvent("keydown",{key:"Home"}));frame.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight"}))');
    await check('inside(frame) && inside(pop) && hits(context.items[0].children[0].target)');
    assert.deepEqual(await js('metrics()'),start,theme);
    await run('context.hide()');
  }
  await run('themeLink.remove();context.show({left:30,top:20})');
  await hover('context.items[1].target');
  await check('inside(custom) && custom.scrollHeight > custom.clientHeight');
  await wheel('custom',150);
  await check('custom.scrollTop>0 && !frame.hidden && context.listElement.scrollTop===0');
  await run('context.hide();document.body.style.height="1800px";document.scrollingElement.scrollTop=320');
  await sleep(80);
  const scrolled = await js('metrics()');
  await run('context.show({left:40,top:scrollY+20})');
  await key('End');
  await check('hits(context.items.at(-1).target)');
  await wheel('frame',240);
  assert.deepEqual(await js('metrics()'),scrolled);
  await check('!frame.hidden');
  await run('document.scrollingElement.scrollTop+=50');
  await sleep(80);
  await check('frame.hidden && !context._openEventsBound');
  await run('button.dispose();context.dispose()');
  await run(`
    document.body.style.height='';
    document.body.replaceChildren();
    window.fixedMenu = new fabui.Menu(document.body.appendChild(document.createElement('div')),{
      width:180,items:rows(12)
    });
    fixedMenu.show({left:100,top:400});
    const extraRows = [1,2,3].map(i=>fixedMenu.appendItem({text:'Extra '+i}));
  `);
  await check('inside(fixedMenu.hostElement) && fixedMenu.listElement.scrollHeight > fixedMenu.listElement.clientHeight');
  await run('extraRows.forEach(row=>fixedMenu.hideItem(row));');
  await check('fixedMenu.hostElement.offsetHeight===390 && fixedMenu.listElement.scrollTop===0');
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:700,y:50});
  await run(`fixedMenu.dispose();
    window.inlineMenu = new fabui.Menu(document.body.appendChild(document.createElement('div')),{
      inline:true,items:[{text:'More',children:rows(2)},...rows(16)]
    });
    inlineMenu.items[0].target.click()`);
  assert.deepEqual(await js('[inlineMenu.hostElement.offsetHeight,inlineMenu.items[0].submenuElement.hidden]'),[550,false]);
  await key('Escape');
  await check('!inlineMenu.hostElement.hidden && inlineMenu.items[0].submenuElement.hidden');
  await run('inlineMenu.dispose()');
  console.log('PASS Menu nested scroll, keyboard, external scroll and 17 themes',min);
};
