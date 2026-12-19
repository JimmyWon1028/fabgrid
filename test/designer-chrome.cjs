const {spawn} = require('node:child_process');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const dir = fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'fabui-chrome-'));
const chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new','--no-first-run','--disable-background-networking','--remote-debugging-pipe','--disable-gpu','--window-size=1200,850','--user-data-dir='+dir], {stdio:['ignore','ignore','ignore','pipe','pipe']});
const pending = new Map();
let n=0, buffer='', sessionId;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
chrome.stdio[4].setEncoding('utf8');
chrome.stdio[4].on('data',data=>{
  const parts=(buffer+data).split('\0');
  buffer=parts.pop();
  for(const part of parts) {
    const msg=JSON.parse(part);
    if(pending.has(msg.id)) {
      const resolve=pending.get(msg.id);
      pending.delete(msg.id);
      resolve(msg);
    }
  }
});
async function send(method,params={}) {
  const id=++n;
  const answer=await new Promise(resolve=>{
    pending.set(id,resolve);
    chrome.stdio[3].write(JSON.stringify({method,params,id,sessionId})+'\0');
  });
  if(answer.error) throw Error(JSON.stringify(answer.error));
  return answer.result;
}
async function js(expression) {
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}
async function key(key,shift=false) {
  for(const type of ['keyDown','keyUp']) await send('Input.dispatchKeyEvent',{key,type,code:key===' '?'Space':key,windowsVirtualKeyCode:{Enter:13,Escape:27,Tab:9,' ':32}[key],modifiers:shift?8:0});
}
async function click(expr) {
  const point=await js('(()=>{const r=('+expr+').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
  for(const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type,button:'left',clickCount:1,...point});
}
async function page(file) {
  await send('Page.navigate',{url:'http://127.0.0.1:4173/test/'+file});
  let status;
  for(let i=0;i<200;i++) {
    await sleep(60);
    status=await js("document.getElementById('result')?.textContent");
    if(status && /PASS|FAIL/.test(status)) break;
  }
  console.log(file,status);
  assert.match(status,/PASS/);
}
async function run() {
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await send('Page.enable');
  const main = targetId;
  async function blur() {
    const other = await send('Target.createTarget',{url:'about:blank'});
    await sleep(120);
    const lost = await js('!document.hasFocus()');
    await send('Target.activateTarget',{targetId:main});
    await send('Target.closeTarget',{targetId:other.targetId});
    assert.ok(lost);
  }
  const min = process.argv.includes('--min');
  if (process.argv.includes('--theme-images')) {
    const mode = min ? 'min' : process.argv.includes('--regular') ? 'regular' : 'source';
    return page('theme-images.html?mode=' + mode);
  }
  if (process.argv.includes('--button-size')) {
    await page('window-button.html?mode=' + (min ? 'min' : 'source'));
    return require('./button-size-chrome.cjs')({ assert, js, send, min });
  }
  if (process.argv.includes('--menu-scroll')) {
    if (!min) await page('menu-actions.html');
    await page('editbox-layout-menu.html' + (min ? '?min' : ''));
    return require('./menu-scroll-chrome.cjs')({ assert, js, send, click, sleep, min });
  }
  if (process.argv.includes('--combo') || process.argv.includes('--focusable') || process.argv.includes('--combo-scroll')) {
    const mode = process.argv.includes('--lite') ? 'lite' : min ? 'full' : 'source';
    await page('combo-interaction.html?mode=' + mode);
    if (process.argv.includes('--combo-scroll')) {
      return require('./combo-scroll-chrome.cjs')({ assert, js, send, click, sleep, mode });
    }
    if (process.argv.includes('--focusable')) {
      return require('./editbox-focusable-chrome.cjs')({ assert, js, send, click, key, mode });
    }
    return require('./combo-navigation-chrome.cjs')({ assert, js, send, click, sleep, mode });
  }
  await page('designer-interactions.html' + (min ? '?min' : ''));
  if (process.argv.includes('--month')) {
    return require('./month-spinner-chrome.cjs')({assert, js, send, click, min, sleep});
  }
  if (process.argv.includes('--editbox')) {
    return require('./editbox-chrome.cjs')({assert, js, send, click, min});
  }
  const point = (selector,ratio=0.5) => js(`(() => {
    const r = document.querySelector('${selector}').getBoundingClientRect();
    return {x:r.left + r.width * ${ratio},y:r.top + r.height / 2};
  })()`);
  const mouse = (type,p,buttons=1,clickCount=1) =>
    send('Input.dispatchMouseEvent',{type,...p,button:'left',buttons,clickCount});
  const down = async p => {
    await mouse('mouseMoved',p,0);
    await mouse('mousePressed',p);
  };
  async function move(start,end,steps=12) {
    for (let i=1; i<=steps; i++) {
      await mouse('mouseMoved',{x:start.x+(end.x-start.x)*i/steps,y:start.y+(end.y-start.y)*i/steps});
      if (steps > 4) await sleep(12);
    }
    await mouse('mouseMoved',end);
    await sleep(40);
  }
  const up = p => mouse('mouseReleased',p,0);
  const handle = (id,i) => '#' + id + ' .fui-tabs-tab:nth-child(' + (i+1) + ') .fui-tabs-title';
  const hints = '.fui-tabs-drop-before,.fui-tabs-drop-after,.fui-tabs-drop-empty';
  async function drag(from,to,ratio,steps,action) {
    const start = await point(from);
    const end = typeof to === 'string' ? await point(to,ratio) : to;
    await js('fixture.log.length=0; fixture.drop=null');
    await down(start);
    await move(start,end,steps);
    const hint = await js(`document.querySelector('${hints}')?.className`);
    if (action) await action();
    await up(end);
    await sleep(40);
    const data = await js(`(() => {
      const { log, drop:e, groups } = fixture;
      return {
        events:log,
        clear:!document.querySelector('${hints},.fui-tabs-drag-image,.fui-tabs-dragging'),
        fields:e && [groups.indexOf(e.sourceTabs),e.sourceIndex,groups.indexOf(e.targetTabs),
          e.targetIndex,e.insertIndex,e.toIndex,e.position,e.move,e.moved,e.cancel,e.originalEvent.type],
        pages:groups.map(t=>t.getTabs().map(p=>t.getTabOptions(p).title))
      };
    })()`);
    if (action) console.log('Cancel',data.events.join(','));
    assert.ok(data.clear);
    return {...data,hint};
  }
  async function listeners() {
    const results = [];
    for (const expression of ['document','window']) {
      const { result } = await send('Runtime.evaluate',{ expression });
      const { listeners } = await send('DOMDebugger.getEventListeners',{objectId:result.objectId,depth:0});
      results.push(listeners.map(x=>x.type).sort());
      await send('Runtime.releaseObject',{objectId:result.objectId});
    }
    return results;
  }
  const tick = () => js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
  async function viewport(width,height) {
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await tick();
  }
  await viewport(1349,749);
  const tabListeners = await listeners();
  const origin = {x:55,y:610};
  const titleEnd = {x:461,y:138};
  const blankEnd = {x:914,y:125};
  assert.deepEqual(await js(`fixture.groups.map(t=>t.list.firstElementChild.offsetHeight)`),[32,32]);
  async function release(end,steps,inside=false,via=null,from=origin) {
    await js('fixture.log.length=0;fixture.drop=null');
    await down(from);
    if (via) {
      await move(from,via,12);
    } else {
      for (let i=1;i<steps;i++) {
        await mouse('mouseMoved',{x:from.x+(end.x-from.x)*i/steps,y:from.y+(end.y-from.y)*i/steps});
      }
    }
    await mouse('mouseMoved',end);
    if (inside) await mouse('mouseMoved',{...end,x:end.x+1});
    await up(end);
    await tick();
    const result = await js(`(()=>{
      const {drop:d,native,log,overs,groups}=fixture;
      return {
        native:native.filter(e=>e.key.endsWith('/a-header')).map(e=>e.key.split('/')[0]),
        trusted:native.every(e=>e.trusted),
        events:log.filter(x=>!x.startsWith('native-')),overs,
        fields:d && [d.position,d.insertIndex,d.targetIndex,d.move,d.moved,
          d.sourceTabs===groups[1],d.sourcePanel===groups[1].getTab(0),d.targetTabs===groups[0],
          d.targetPanel===(d.targetIndex<0?null:groups[0].getTab(d.targetIndex)),d.originalEvent.type],
        clean:!document.querySelector('${hints},.fui-tabs-dragging,.fui-tabs-drag-image')
      };
    })()`);
    assert.ok(result.trusted && result.clean);
    assert.deepEqual(await listeners(),tabListeners);
    return result;
  }
  for (const [end,position,slot,index] of [[titleEnd,'before',3,3],[{x:540,y:138},'after',4,3],[blankEnd,'append',4,-1]]) {
    for (const [steps,inside] of [[1,false],[8,false],[8,true],[32,true]]) {
      const {events,native,fields,overs}=await release(end,steps,inside);
      console.log('Chrome',position,steps,inside,native.join(' '),events.join(' '));
      assert.deepEqual(fields,[position,slot,index,false,false,true,true,true,true,'drop']);
      assert.equal(native.filter(t=>t==='drop').length,1);
      assert.deepEqual(events,['start',...overs.map(()=>'over'),'before','drop','end']);
      const overCount=native.filter(t=>t==='dragover').length;
      assert.equal(overs.length,overCount || 1);
      assert.deepEqual(overs.at(-1),[0,index,position,overCount?'dragover':'drop']);
      if (steps===8 && !inside) assert.deepEqual(native,['dragenter','drop']);
    }
  }
  for (const [x,side] of [[55,'before'],[109,'after']]) {
    const quickMaster=await release({x,y:138},8);
    assert.deepEqual(quickMaster.fields.slice(0,3),[side,side==='before'?0:1,0]);
  }
  const redirected=await release(titleEnd,8,false,{x:345,y:138});
  assert.deepEqual(redirected.overs[0].slice(0,2),[0,2]);
  assert.deepEqual(redirected.overs.at(-1),[0,3,'before','drop']);
  assert.deepEqual(redirected.fields.slice(0,3),['before',3,3]);
  assert.deepEqual(redirected.events.slice(-3),['before','drop','end']);
  for (const reject of ['over','before']) {
    await js(`fixture.reject='${reject}'`);
    const veto=await release(titleEnd,8);
    assert.deepEqual(veto.native,['dragenter','drop']);
    assert.deepEqual(veto.events,reject==='over'?['start','over','cancel','end']:['start','over','before','cancel','end']);
    assert.equal(veto.fields,null);
  }
  await js('fixture.reject=null;fixture.groups[0].setOptions({dragGroup:"other"});true');
  assert.deepEqual((await release(titleEnd,8)).events,['start','cancel','end']);
  await js('fixture.groups[0].setOptions({dragGroup:"designer"});true');
  assert.deepEqual((await release({x:461,y:210},8)).events,['start','cancel','end']);
  for (let i=0;i<10;i++) {
    const repeat=await release(i%2?blankEnd:titleEnd,8);
    assert.deepEqual(repeat.events,['start','over','before','drop','end']);
  }
  for (const [ratio,side] of [[0.2,'before'],[0.8,'after']]) {
    const master=await drag(handle('b',0),handle('a',0),ratio,32);
    assert.equal(master.fields[6],side);
    assert.equal(master.events.filter(x=>x==='drop').length,1);
  }
  const jump = await drag(handle('b',0),handle('a',1),0.25,1);
  assert.equal(jump.fields[5],1);
  const cross = await drag(handle('b',0),handle('a',1),0.25,32);
  assert.deepEqual(cross.fields,[1,0,0,1,1,1,'before',false,false,false,'drop']);
  assert.ok(cross.hint.includes('drop-before'));
  assert.equal(cross.events.filter(name=>name==='before').length,1);
  assert.equal(cross.events.filter(name=>name==='drop').length,1);
  assert.deepEqual(cross.pages[1],['出貨明細','Grid 2']);
  assert.ok(await js('fixture.drop.sourcePanel===fixture.groups[1].getTab(0) && fixture.drop.targetPanel===fixture.groups[0].getTab(1)'));
  const fast = await drag(handle('b',1),handle('a',1),0.75,4);
  assert.deepEqual(fast.fields,[1,1,0,1,2,2,'after',false,false,false,'drop']);
  assert.ok(fast.hint.includes('drop-after'));
  const cancelled = await drag(handle('b',1),handle('a',2),0.5,8,async()=>{
    await key('Escape');
    await sleep(60);
    if (!(await js('fixture.log.includes("native-keydown") || fixture.log.includes("cancel")'))) {
      console.log('Chrome consumed Escape outside the page, cancelling the native drag');
      await send('Input.cancelDragging');
    }
  });
  assert.ok(!cancelled.fields && cancelled.events.includes('cancel'));
  await js('fixture.custom=false');
  assert.deepEqual((await drag(handle('b',0),handle('b',1),0.9)).pages[1],['Grid 2','出貨明細']);
  assert.deepEqual((await drag(handle('b',1),handle('b',0),0.1)).pages[1],['出貨明細','Grid 2']);
  assert.equal((await drag(handle('b',0),handle('a',1),0.9)).pages[0][2],'出貨明細');
  assert.equal((await drag(handle('b',0),'#a .fui-tabs-header',0.8)).pages[0].at(-1),'Grid 2');
  const back=await release(await point('#b .fui-tabs-header',0.6),8,false,null,await point(handle('a',2)));
  assert.deepEqual(back.fields.slice(0,5),['append',0,-1,true,true]);
  assert.deepEqual(back.events,['start','over','before','drop','end']);
  assert.equal(await js('fixture.groups[1].getTabOptions(0).title'),'出貨明細');
  const forward=await release(await point(handle('a',1),0.8),8);
  assert.deepEqual(forward.fields.slice(0,5),['after',2,1,true,true]);
  assert.equal(await js('fixture.groups[1].getTabs().length'),0);
  assert.equal((await drag(handle('a',2),'#b .fui-tabs-panels')).pages[1][0],'出貨明細');
  assert.equal((await drag(handle('a',4),'#b .fui-tabs-header',0.75)).pages[1][1],'Grid 2');
  const blocked = await drag(handle('a',0),handle('b',0),0.1,5);
  assert.ok(!blocked.fields && !blocked.events.includes('start'));
  assert.deepEqual(await listeners(),tabListeners);
  const outside = await drag(handle('b',1),{x:-12,y:200},0.5,10);
  assert.ok(!outside.fields && outside.events.includes('cancel'));
  const abandoned = await drag(handle('b',1),handle('a',2),0.4,6,blur);
  assert.ok(!abandoned.fields && abandoned.events.includes('cancel'));
  const gone = await drag(handle('b',1),handle('a',2),0.6,8,async()=>{
    await js('fixture.groups[1].dispose();true');
  });
  assert.ok(!gone.fields && gone.events.includes('cancel'));
  await js(`
    fixture.groups[1] = new fixture.ui.Tabs('#b',{
      fit:true,draggable:true,dragGroup:'designer',tabPosition:'bottom'
    });
    fixture.custom = true;
    fixture.groups[0].on('drop',e=>{
      const model = fixture.groups.map(t=>t.getTabs().map(p=>t.getTabOptions(p).title));
      const [title] = model[1].splice(e.sourceIndex,1);
      model[0].splice(e.toIndex,0,title);
      fixture.updates = (fixture.updates||0)+1;
      queueMicrotask(()=>{
        fixture.groups.forEach((t,i)=>{
          const host = t.hostElement;
          t.dispose();
          host.replaceChildren();
          fixture.groups[i] = new fixture.ui.Tabs(host,{fit:true,tabs:model[i].map(title=>({title}))});
        });
      });
    });
    true`);
  const rebuilt = await drag(handle('b',0),handle('a',1),0.25,15);
  assert.equal(rebuilt.pages[0][1],'出貨明細');
  assert.equal(await js('fixture.updates'),1);
  assert.ok(await js('fixture.groups[0].close(1)'));
  console.log('PASS native tabs');
  await js('fixture.groups.forEach(t=>t.dispose());fixture.showWork()');
  const set = expression => js(expression + ';true');
  const input = text => send('Input.insertText',{text});
  await set('window.ui=fixture.ui;window.log=fixture.log;window.byId=id=>document.getElementById(id)');
  for (const [value,select,accept] of [['BILL/SHIP',true,true],['欄位名稱',true,false],['123',true,true],['',true,true],['old',false,false]]) {
    await set(`fixture.value=${JSON.stringify(value)};fixture.select=${select};log.length=0`);
    await click('byId("open")');
    await sleep(230);
    const range = await js('[document.activeElement.value,document.activeElement.selectionStart,document.activeElement.selectionEnd]');
    assert.deepEqual(range,[value,select?0:value.length,value.length]);
    if (accept) await input('更新2');
    await key(accept?'Enter':'Escape');
    await sleep(230);
    assert.deepEqual(await js('log.filter(x=>x!=="native-keydown")'),[accept?'更新2':null]);
    assert.equal(await js('document.activeElement.id'),'open');
  }
  await set('fixture.select=true;fixture.value="Close";log.length=0');
  await click('byId("open")');
  await sleep(230);
  await click('document.querySelector(".fui-messager-dialog [data-window-tool=close]")');
  await sleep(230);
  assert.deepEqual(await js('log'),[null]);
  console.log('PASS prompt');
  const idleListeners = await listeners();
  await set(`
    window.messages=ui.Messager;
    window.actions=[];
    window.openConfirm=(disabled=[],opts={})=>{
      const dialog=messages.confirm({
        title:'Test',msg:'Choose',closable:false,
        buttons:['A','B','Cancel'].map((text,i)=>({
          text,width:70,disabled:disabled.includes(i),iconCls:i===0?'icon-ok':'',
          onClick(button,e) {
            actions.push([i,button===e.button && this===button.hostElement]);
            if(i===2) messages.close(dialog);
          }
        })),
        fn:value=>actions.push(value),onClose:handle=>actions.push(handle===dialog?'closed':'wrong'),
        ...opts
      });
      window.dlg=dialog;
      window.buttons=Array.from(dialog.window().querySelectorAll('.fui-messager-buttons a'));
    };
    byId('open').focus();
  `);
  const focusIndex=()=>js('buttons.indexOf(document.activeElement)');
  async function closed(expected) {
    assert.deepEqual(await js('actions.splice(0)'),expected);
    assert.equal(await js('document.activeElement.id'),'open');
    assert.ok(await js(`!messages.activeDialogs().length && !document.querySelector('.fui-messager-dialog') &&
      buttons.every(b=>!b.isConnected && !ui.Button.getControl(b))`));
    assert.deepEqual(await listeners(),idleListeners);
  }
  for (const disabled of [[0],[1],[0,1],[],[0,1,2]]) {
    await set(`openConfirm(${JSON.stringify(disabled)})`);
    const enabled=[0,1,2].filter(i=>!disabled.includes(i));
    assert.deepEqual(await js('buttons.map(b=>[b.innerText,b.offsetWidth,b.getAttribute("aria-disabled")])'),
      ['A','B','Cancel'].map((text,i)=>[text,70,String(disabled.includes(i))]));
    assert.ok(await js(`dlg instanceof ui.Window && buttons[0].querySelector('.icon-ok') &&
      buttons.every(b=>ui.Button.getControl(b) instanceof ui.Button)`));
    assert.equal(await focusIndex(),enabled[0]??-1);
    await key('Tab');
    assert.equal(await focusIndex(),enabled[1]??enabled[0]??-1);
    await key('Tab',true);
    assert.equal(await focusIndex(),enabled[0]??-1);
    await key('Tab',true);
    assert.equal(await focusIndex(),enabled.at(-1)??-1);
    for(const i of disabled) {
      await click(`buttons[${i}]`);
      await set(`buttons[${i}].focus()`);
      await key('Enter');
      await key(' ');
    }
    assert.deepEqual(await js('actions'),[]);
    await key('Escape');
    await closed([false,'closed']);
  }
  await set('openConfirm([1],{closeOnEscape:false})');
  await key('Escape');
  await click('buttons[0]');
  await key('Enter');
  await key(' ');
  assert.deepEqual(await js('actions.splice(0)'),[[0,true],[0,true],[0,true]]);
  assert.ok(await js('dlg.isOpen()'));
  await key('Tab');
  await key('Enter');
  await set('messages.close(dlg,true)');
  await closed([[2,true],false,'closed']);
  await set('openConfirm([0],{closable:true})');
  await click('dlg.window().querySelector("[data-window-tool=close]")');
  await closed([false,'closed']);
  await set('openConfirm([0]);messages.close(dlg,true)');
  await closed([true,'closed']);
  await set('openConfirm();dlg.dispose()');
  await closed([]);
  await set('openConfirm();openConfirm([0,1]);messages.closeAll();messages.closeAll()');
  await closed([false,'closed',false,'closed']);
  for (let i=0;i<12;i++) {
    await set('openConfirm([0,1],{height:"auto",border:"thin"})');
    await click('buttons[2]');
    await closed([[2,true],false,'closed']);
  }
  await set(`window.dlg=messages.confirm('Title','Text',value=>actions.push(value));
    window.buttons=Array.from(dlg.window().querySelectorAll('.fui-messager-buttons a'))`);
  assert.deepEqual(await js('buttons.map(b=>b.innerText)'),['Ok','Cancel']);
  await key('Enter');
  await closed([true]);
  await set(`
    messages.show({msg:'Notice',timeout:0});
    messages.progress({msg:'Working',interval:0});
    openConfirm();
    messages.closeAll();
  `);
  assert.deepEqual(await js('actions.splice(0)'),[false,'closed']);
  assert.ok(await js('!messages.activeToasts().length && !messages.progress("bar") && !messages.activeDialogs().length'));
  assert.deepEqual(await listeners(),idleListeners);
  const themes=await js(`(async()=>{
    const checked=[];
    for (const name of messages.themes) {
      const sheet=document.createElement('link');
      sheet.rel='stylesheet';
      sheet.href=${min}?'../dist/theme/fabui.'+name+'.min.css':'../src/theme/fabgrid.'+name+'.css';
      await new Promise((resolve,reject)=>{
        sheet.onload=resolve;
        sheet.onerror=reject;
        document.head.append(sheet);
      });
      openConfirm([1],{border:'thin',height:'auto'});
      if(buttons.every(b=>b.offsetWidth===70) && buttons[0]===document.activeElement) checked.push(name);
      dlg.dispose();
      sheet.remove();
    }
    return checked;
  })()`);
  assert.equal(themes.length,17);
  await set('window.fabui=ui');
  for (const locale of ['zh-TW','zh-CN','en']) {
    const path=min?'../dist/locales/fabui-locale.'+locale+'.min.js':'../src/locales/fabui-locale.'+locale+'.js';
    await js(`import('${path}').then(()=>true)`);
    await set(`openConfirm([1]);messages.setTheme("default")`);
    assert.deepEqual(await js('buttons.map(b=>b.innerText)'),['A','B','Cancel']);
    await set(`dlg.dispose();window.dlg=messages.confirm({msg:'Test'})`);
    assert.deepEqual(await js('dlg.messager.buttons.map(b=>b.hostElement.innerText)'),
      locale==='en'?['Ok','Cancel']:[locale==='zh-TW'?'確定':'确定','取消']);
    await set('dlg.close()');
  }
  await set('messages.setTheme("inherit");byId("open").focus()');
  assert.deepEqual(await listeners(),idleListeners);
  console.log('PASS confirm');
  await set(`
    window.counts = {};
    window.note = name => e => { counts[name]=(counts[name]||0)+1; };
    window.dd = new ui.Draggable('#item',{
      handle:'span',proxy:'clone',revert:true,deltaX:12,deltaY:12,
      onBeforeDrag:()=>!fixture.busy,
      onStartDrag(e) { e.proxy.classList.add('clone'); note('start')(); },
      onDrag(e) { fixture.pos=[e.proxy.offsetLeft-e.clientX,e.proxy.offsetTop-e.clientY]; },
      onStopDrag:note('stop'),onCancelDrag:note('cancel')
    });
    window.target = new ui.Droppable('#dest',{
      accept:'#item',onDragEnter:note('enter'),onDragOver:note('over'),
      onDragLeave:note('leave'),onDrop(e,source) {
        note('row')();
        this.after(source);
      }
    });
    new ui.Droppable('#clipped',{onDrop:note('wrong')});
    window.bin = new ui.Droppable('#bin',{
      accept:source => source.id==='item',onDrop:note('remove')
    });
    window.sz = new ui.Resizable('#width',{
      handles:'e',edge:5,minWidth:100,maxWidth:240,
      onStartResize:note('sizing'),onCancelResize:note('undo'),onStopResize:note('sized'),
      onResize(e) { fixture.dim=[e.startWidth,e.width,e.deltaX]; }
    });
    window.badge=new ui.Draggable('#width',{
      distance:6,edge:0,proxy:()=>{const p=document.createElement('div');p.id='badge';p.textContent='Label';return p;},
      revert:true,onStartDrag:note('badge'),onCancelDrag:note('badgeCancel')
    })
  `);
  async function gesture(start,end,action) {
    await down(start);
    await move(start,end,6);
    if (action) await action();
    await up(end);
    await sleep(30);
    assert.ok(await js('!document.querySelector("#badge,.clone") && !document.body.style.cursor && !document.body.style.userSelect'));
  }
  const listMove = async (from,to,action) => gesture(await point(from),await point(to),action);
  await listMove('#item','#dest');
  await set('fixture.busy=true');
  await listMove('#item span','#dest');
  assert.deepEqual(await js('counts'),{});
  await set('fixture.busy=false');
  await listMove('#item span','#dest');
  assert.deepEqual(await js('[counts.row,counts.enter,counts.stop,byId("items").children[1].id]'),[1,1,1,'item']);
  assert.ok(await js('counts.over>0 && fixture.pos.every(x=>Math.abs(x-12)<1)'));
  await listMove('#item span','#bin');
  assert.deepEqual(await js('[counts.remove,!!counts.wrong]'),[1,false]);
  await set('byId("bin").style.visibility="hidden"');
  await listMove('#item span','#bin');
  assert.equal(await js('counts.remove'),1);
  await set('byId("bin").style.visibility="";byId("items").scrollTop=48');
  await listMove('#item span','#bin');
  assert.ok(await js('counts.remove===2 && !counts.wrong'));
  await set('byId("items").scrollTop=0');
  await set('bin.disable()');
  await listMove('#item span','#bin');
  assert.equal(await js('counts.remove'),2);
  await set('bin.enable()');
  await listMove('#item span','#dest',()=>key('Escape'));
  assert.deepEqual(await js('[counts.row,counts.cancel,counts.leave]'),[1,1,1]);
  await set('dd.setOptions({delay:500})');
  await listMove('#item span','#dest');
  assert.equal(await js('counts.row'),1);
  await set('dd.setOptions({delay:0})');
  await listMove('#item span','#dest',()=>set('dd.dispose()'));
  assert.equal(await js('counts.cancel'),2);
  await set('window.fresh=new ui.Draggable("#item",{proxy:"clone",revert:true,onCancelDrag:note("rebuilt")})');
  await listMove('#item span','#bin',()=>set('byId("items").replaceChildren()'));
  assert.equal(await js('counts.rebuilt'),1);
  await set('fresh.dispose()');
  console.log('PASS drag/drop');
  async function resize(selector,dx,action) {
    const p=await point(selector,0.99);
    await gesture(p,{...p,x:p.x+dx},action);
  }
  await set('sz.setOptions({onBeforeResize:()=>false})');
  await resize('#width',30);
  assert.ok(await js('!counts.sizing && byId("width").offsetWidth===182'));
  await set('sz.setOptions({onBeforeResize:null})');
  await resize('#width',30);
  assert.deepEqual(await js('[byId("width").offsetWidth,...fixture.dim,counts.sized,!!counts.badge]'),[212,182,212,30,1,false]);
  await resize('#width',-30);
  await resize('#width',-120,()=>key('Escape'));
  assert.deepEqual(await js('[byId("width").offsetWidth,counts.undo,fixture.dim[1]]'),[182,1,100]);
  await resize('#width',3);
  assert.deepEqual(await js('[byId("width").offsetWidth,!!counts.badge]'),[185,false]);
  await resize('#width',140);
  assert.equal(await js('byId("width").offsetWidth'),240);
  await listMove('#width','#bin',()=>key('Escape'));
  assert.deepEqual(await js('[counts.badge,counts.badgeCancel]'),[1,1]);
  await set('byId("width").style.boxSizing="border-box";byId("width").style.width="150px"');
  await resize('#width',20);
  await resize('#width',-20);
  assert.equal(await js('byId("width").offsetWidth'),150);
  await resize('#width',30,blur);
  assert.deepEqual(await js('[byId("width").offsetWidth,counts.undo]'),[150,2]);
  await resize('#width',20,()=>set('sz.cancel()'));
  assert.deepEqual(await js('[byId("width").offsetWidth,counts.undo]'),[150,3]);
  await resize('#width',24,()=>set('byId("width").remove()'));
  assert.equal(await js('counts.undo'),4);
  await set('sz.dispose();badge.dispose();bin.dispose();target.dispose()');
  await set(`
    window.area = byId('bin');
    area.style.cssText='box-sizing:border-box;width:180px;height:70px;padding:6px;border:3px solid';
    window.edgeSize = new ui.Resizable(area,{handles:'w,s,se',edge:6,minHeight:50,maxHeight:100})
  `);
  const west = await point('#bin',0.01);
  await gesture(west,{x:west.x-25,y:west.y});
  assert.deepEqual(await js('[area.offsetWidth,area.style.left]'),[205,'-25px']);
  const south = await js('(()=>{const r=area.getBoundingClientRect();return {x:r.x+30,y:r.bottom-2}})()');
  await gesture(south,{x:south.x,y:south.y+45});
  assert.equal(await js('area.offsetHeight'),100);
  const se = await js('(()=>{const r=area.getBoundingClientRect();return {x:r.right-2,y:r.bottom-2}})()');
  await gesture(se,{x:se.x+8,y:se.y-20});
  assert.deepEqual(await js('[area.offsetWidth,area.offsetHeight]'),[213,80]);
  await set('edgeSize.dispose()');
  assert.deepEqual(await listeners(),idleListeners);
  await set(`
    window.relocate=new ui.Draggable(area,{revert:false});
    window.at=area.getBoundingClientRect();
  `);
  const center = await point('#bin');
  await gesture(center,{x:center.x+14,y:center.y+12});
  assert.ok(await js('area.getBoundingClientRect().left===at.left+14 && area.getBoundingClientRect().top===at.top+12'));
  await set('relocate.dispose()');
  console.log('PASS resize');
  await set(`
    window.calls=[];
    window.rows=[
      {name:'Width',value:100,editor:{type:'numberbox',options:{min:5,max:400,precision:2}}},
      {name:'Label',value:'item',editor:{type:'textbox',options:{required:true}}},
      {name:'Flag',value:false,editor:'boolean'},
      {name:'Code',value:'yes',editor:{type:'combobox',options:{
        valueField:'key',textField:'text',onSelect:note('choice'),onUnselect:note('unchoice'),data:[{key:'yes',text:'Yes'},{key:'no',text:'No'}]
      }}},
      {name:'Notes',value:'first',editor:'multiline'},
      {name:'Locked',value:'lock',editor:{type:'textbox',options:{readonly:true}}},
      {name:'Disabled',value:'off',editor:{type:'textbox',options:{disabled:true}}},
      {name:'Choice',value:'true',editor:{type:'combobox',options:{
        data:[{value:'true',text:'Yes'},{value:'false',text:'No'}],editable:false
      }}}
    ].map(row=>({...row,group:'A'})).concat(Array.from({length:22},(_,i)=>({name:'Other'+i,group:'B'})));
    window.pg=new ui.PropertyGrid('#properties',{
      fit:true,fitColumns:true,showGroup:true,showHeader:true,toggleBooleanOnDblClick:true,
      columns:[[{field:'name',width:100,resizable:true,formatter:v=>'<b>'+v+'</b>'},
        {field:'value',width:180,styler:()=> 'color:rgb(0, 0, 128)'}]],
      data:rows, rowStyler:i=>i===0?'font-weight:bold':'',
      onBeforeEdit(i) { calls.push('before'+i); return !fixture.block; },
      onClickRow(i) { calls.push('row'+i); },onClickCell(i) { calls.push('cell'+i); },
      onDblClickRow(i) { calls.push('dblrow'+i); },onDblClickCell(i) { calls.push('dblcell'+i); },
      onBeginEdit(i) { calls.push('begin'+i); },onEndEdit(i) { calls.push('end'+i); },
      onAfterEdit(i) { calls.push('after'+i); },onChange(i) { calls.push('change'+i); },
      onCancelEdit(i) { calls.push('cancel'+i); },
      onExpandGroup(i) { calls.push('expand'+i); }, onCollapseGroup(i) { calls.push('collapse'+i); },
      onResizeColumn(field) { calls.push('size'+field); }
    });
    window.header=()=>document.querySelector('#properties th');
    window.cell=(i,field='value')=>document.querySelector('#properties [data-row-index="'+i+'"] [data-field="'+field+'"]')
  `);
  const width = await js('header().offsetWidth');
  await resize('#properties th',36);
  assert.ok(Math.abs(await js('header().offsetWidth')-width-36)<=1);
  await set('byId("holder").style.width="440px"');
  assert.ok(await js('header().offsetWidth > 185 && byId("properties").scrollWidth===byId("properties").clientWidth'));
  await resize('#properties th',-25,()=>key('Escape'));
  assert.deepEqual(await js('calls'),['sizename']);
  await set('fixture.block=true;calls.length=0;pg.beginEdit(0)');
  assert.equal(await js('pg.getEditingIndex()'),-1);
  await set('fixture.block=false;calls.length=0');
  await click('cell(1)');
  assert.deepEqual(await js('calls'),['row1','cell1','before1','begin1']);
  await set('window.ed=pg.getEditor({index:1,field:"value"});ed.clear()');
  assert.ok(await js('!pg.validateRow(1) && ed.control instanceof ui.EditBox'));
  await input('草稿');
  await set(`
    pg.hostElement.scrollTop=35;
    pg.updateRow({index:0,row:{value:144},silent:true}).refreshRow(0).refreshRow(1).resize();
    window.live=()=>[pg.getEditingIndex(),pg.getSelected()===pg.getRows()[1],document.activeElement===ed.target,
      pg.getEditor().getText(),pg.getEditor().getValue(),pg.getRows()[1].value,pg.hostElement.scrollTop]
  `);
  assert.deepEqual(await js('live()'),[1,true,true,'草稿','草稿','item',35]);
  await set('pg.render();pg.collapseGroup(1).expandGroup(1)');
  assert.deepEqual(await js('live().slice(0,6)'),[1,true,true,'草稿','草稿','item']);
  await key('Enter');
  assert.deepEqual(await js('calls.slice(-5)'),['collapse1','expand1','change1','end1','after1']);
  await set('pg.beginEdit(0);pg.getEditor().select()');
  await input('432.12');
  assert.deepEqual(await js('[pg.getEditor().getValue(),pg.validateRow()]'),[432.12,false]);
  await key('Escape');
  assert.equal(await js('pg.getRows()[0].value'),144);
  await set('pg.beginEdit(3);window.combo=pg.getEditor();combo.control.showPanel()');
  assert.ok(await js('combo.options().textField==="text" && combo.getData().length===2 && combo.getValue()==="yes"'));
  await set('counts.choice=counts.unchoice=0;pg.updateRow({index:3,row:{value:"no"},silent:true})');
  assert.deepEqual(await js('[counts.choice,counts.unchoice,combo.getValue()]'),[0,0,'no']);
  await set('combo.control.setValue("yes",true)');
  assert.deepEqual(await js('[counts.choice,counts.unchoice]'),[1,1]);
  await set('combo.hidePanel().select()');
  await input('new');
  assert.deepEqual(await js('[combo.getText(),combo.getValue()]'),['new','new']);
  await set('pg.loading();pg.beginEdit(0)');
  assert.ok(await js('pg.getEditingIndex()===3 && pg.hostElement.getAttribute("aria-busy")==="true"'));
  await set('pg.loaded().cancelEdit().beginEdit(4)');
  await key('Enter');
  assert.ok(await js('pg.getEditingIndex()===4 && pg.getEditor().target.tagName==="TEXTAREA"'));
  await set('pg.cancelEdit().beginEdit(5)');
  assert.ok(await js('pg.getEditor().target.readOnly'));
  await set('pg.cancelEdit().beginEdit(6)');
  assert.ok(await js('pg.getEditor().target.disabled'));
  await set('pg.cancelEdit().collapseGroup(1).loadData(rows);calls.length=0;pg.hostElement.scrollTop=0');
  assert.ok(await js('pg.groups()[1].collapsed'));
  async function double(selector) {
    const pt=await point(selector);
    for (const i of [1,2]) {
      await mouse('mousePressed',pt,1,i);
      await mouse('mouseReleased',pt,0,i);
    }
    await sleep(30);
  }
  for (const [index,field,value] of [[2,'value',true],[7,'name','false']]) {
    await set(`cell(${index}).scrollIntoView({block:'nearest'});calls.length=0`);
    await double(`#properties [data-row-index="${index}"] .fui-propertygrid-${field}`);
    console.log('Boolean',await js('calls'));
    assert.deepEqual(await js(`[pg.getRows()[${index}].value,pg.getEditingIndex(),calls.filter(x=>x.startsWith('change')).length]`),[value,-1,1]);
  }
  await set('pg.beginEdit(2);pg.getEditor().target.value="false";pg.endEdit()');
  assert.equal(await js('pg.getRows()[2].value'),false);
  await set('pg.setOptions({singleSelect:false});pg.selectRow(1).selectRow(3)');
  assert.equal(await js('pg.getSelections().length'),3);
  await set('pg.unselectRow(1).setOptions({singleSelect:true})');
  assert.equal(await js('pg.getSelections().length'),1);
  await set('pg.setOptions({fitColumns:false,columns:[{field:"name",width:120},{field:"value",width:185}]})');
  await resize('#properties th:last-child',20);
  assert.deepEqual(await js('Array.from(header().parentElement.cells, c=>c.offsetWidth)'),[120,205]);
  await set('pg.beginEdit(3);pg.getEditor().control.showPanel();window.popup=pg.getEditor().control.panel();pg.dispose()');
  assert.ok(await js('!popup.isConnected && !ui.PropertyGrid.getControl("#properties")'));
  assert.deepEqual(await listeners(),idleListeners);
  console.log('PASS PropertyGrid');
  await set(`
    window.field=document.body.appendChild(document.createElement('input'));
    field.style.cssText='position:fixed;left:400px;top:260px;width:180px;height:36px';
    field.id='drag-test';
    window.taps=[];
    for (const type of ['click','dblclick','focus']) field.addEventListener(type,()=>taps.push(type));
    window.actions=[];
    window.createField=()=>new ui.Draggable(field,{
      proxy:'clone',revert:true,
      onBeforeDrag:()=>actions.push('before'),
      onStartDrag:e=>{ actions.push('start'); e.proxy.classList.add('clone'); },
      onDrag:e=>{
        actions.push('drag');
        const r=e.proxy.getBoundingClientRect(), base=field.getBoundingClientRect();
        fixture.delta=[e.deltaX,e.deltaY,r.left-base.left,r.top-base.top];
      },
      onStopDrag:()=>actions.push('stop'),onCancelDrag:()=>actions.push('cancel')
    });
    window.role=createField();
    window.receiver=new ui.Droppable(document.body,{onDrop:()=>actions.push('drop')});
  `);
  const startPoint=await point('#drag-test');
  const offset=(dx,dy=0)=>({x:startPoint.x+dx,y:startPoint.y+dy});
  const travel=(dx,dy)=>mouse('mouseMoved',offset(dx,dy));
  const waiting=async()=>{
    assert.deepEqual(await js('[actions,!!document.querySelector(".clone")]'),[[],false]);
  };
  assert.equal(await js('role.options().distance'),0);
  await down(startPoint);
  await travel(1);
  assert.ok(await js('actions.includes("start")'));
  await up(offset(1));
  await set('role.setOptions({distance:6});field.blur();actions.length=taps.length=0');
  for (const count of [1,1,2]) {
    await mouse('mousePressed',startPoint,1,count);
    await mouse('mouseReleased',startPoint,0,count);
  }
  assert.deepEqual(await js('taps'),['focus','click','click','click','dblclick']);
  await waiting();
  for (const [dx,dy] of [[1,0],[3,0],[5,0],[3,4],[-5,0]]) {
    await down(startPoint);
    await travel(dx,dy);
    await waiting();
    await up(offset(dx,dy));
    await waiting();
  }
  for (const [dx,dy] of [[6,0],[0,-7],[5,4]]) {
    await down(startPoint);
    await travel(3);
    await waiting();
    await travel(dx,dy);
    assert.deepEqual(await js('fixture.delta'),[dx,dy,dx,dy]);
    await up(offset(dx,dy));
    assert.deepEqual(await js('actions.splice(0)'),['before','start','drag','drop','stop']);
    await waiting();
  }
  for (const first of [true,false]) {
    await set('role.setOptions({delay:180})');
    await down(startPoint);
    await travel(first?7:3);
    await waiting();
    await sleep(220);
    if (!first) {
      await waiting();
      await travel(7);
    }
    await key('Escape');
    await up(offset(7));
    assert.deepEqual(await js('actions.splice(0)'),['before','start','drag','cancel']);
  }
  await set('role.setOptions({delay:0})');
  for (const cancel of [()=>key('Escape'),blur,()=>set('role.disable().enable()'),()=>set('role.cancel()'),
    ...Array(5).fill(()=>set('role.dispose();role=createField().setOptions({distance:6})'))]) {
    await down(startPoint);
    await travel(3);
    await cancel();
    await travel(9);
    await up(offset(9));
    await waiting();
    assert.deepEqual(await listeners(),idleListeners);
  }
  await send('Emulation.setTouchEmulationEnabled',{enabled:true});
  await set('field.onpointercancel=()=>fixture.cancelled=true');
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[startPoint]});
  await send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
  await send('Emulation.setTouchEmulationEnabled',{enabled:false});
  assert.equal(await js('fixture.cancelled'),true);
  await waiting();
  await set('role.dispose();receiver.dispose();field.remove()');
  assert.deepEqual(await listeners(),idleListeners);
  console.log('PASS distance');
  await set(`
    byId('work').style.display='none';
    window.errors=[];
    window.addEventListener('error',event=>errors.push(event.message));
    window.holderBox=document.body.appendChild(document.createElement('div'));
    holderBox.style.cssText='position:relative;width:800px;height:500px;border:3px solid';
    window.makeFrame = options=>{
      window.changes=[];
      window.w=new ui.Window(holderBox.appendChild(document.createElement('div')),{
        width:1050,height:780,left:31,top:23,fixed:true,modal:true,closed:true,
        maximizable:true,resizable:true,collapsible:true,animate:false,
        footer:document.createElement('button'),
        onResize:(sender,e)=>changes.push([e.width,e.height]),...options
      });
      w.open();
    };
    window.frameSize=()=>{
      const f=w.window();
      return [f.offsetLeft,f.offsetTop,f.offsetWidth,f.offsetHeight];
    };
    makeFrame({});
    w.maximize().maximize();
  `);
  const fits = async (width,height) => {
    assert.deepEqual(await js('frameSize()'),[0,0,width,height]);
    assert.ok(await js(`(()=>{
      const [f,h,b,t]=[w.window(),w.headerElement,w.hostElement,w.footerElement].map(n=>n.getBoundingClientRect());
      return h.width===b.width && b.width===t.width && h.bottom===b.top && b.bottom===t.top &&
        t.height>0 && t.bottom<=f.bottom && b.height>0;
    })()`));
  };
  await fits(1349,749);
  const sizes=[[1349,693],[1170,680],[1420,810],[1349,749],[1349,693]];
  for (const [width,height] of sizes) {
    await viewport(width,height);
    await fits(width,height);
  }
  await viewport(1349,693);
  assert.deepEqual(await js('changes'),sizes);
  console.log('Window',await js('[frameSize(),w.footerElement.getBoundingClientRect().bottom,changes.length]'));
  await set('w.collapse()');
  await viewport(1270,710);
  assert.ok(await js('w.hostElement.hidden && w.footerElement.hidden && w.window().offsetWidth===1270'));
  await set('w.expand()');
  await fits(1270,710);
  await set('w.minimize()');
  await viewport(1240,750);
  await set('w.restore()');
  await fits(1240,750);
  await set('w.close()');
  await viewport(1210,725);
  assert.equal(await js('changes.length'),6);
  await set('w.open()');
  await fits(1210,725);
  await set('w.restore()');
  await viewport(1300,800);
  assert.deepEqual(await js('frameSize()'),[31,23,1050,780]);
  for(let i=0;i<3;i++) {
    await set('w.maximize()');
    await viewport(1300+i,790+i);
    await fits(1300+i,790+i);
    await set('w.restore()');
    assert.deepEqual(await js('frameSize()'),[31,23,1050,780]);
  }
  await set('w.maximize().dispose()');
  await viewport(1200,800);
  assert.equal(await js('changes.length'),9);
  assert.deepEqual(await listeners(),[idleListeners[0],[...idleListeners[1],'error'].sort()]);
  await set('makeFrame({width:"50%",height:"60%",left:null,top:null,animate:true});w.maximize()');
  await viewport(1100,700);
  await sleep(300);
  await fits(1100,700);
  await set('w.restore()');
  await sleep(300);
  assert.deepEqual(await js('frameSize()'),[275,140,550,420]);
  await viewport(1200,800);
  assert.deepEqual(await js('frameSize()'),[300,160,600,480]);
  await set('w.dispose();makeFrame({inline:true,width:420,height:320});w.maximize()');
  await tick();
  await fits(800,500);
  assert.ok(await js('w.window().offsetParent===holderBox'));
  await set('holderBox.style.width="750px";holderBox.style.height="470px"');
  await tick();
  await fits(750,470);
  assert.deepEqual(await js('changes'),[[750,470]]);
  await set('w.restore();holderBox.style.width="600px"');
  await tick();
  assert.deepEqual(await js('frameSize()'),[31,23,420,320]);
  await set('w.maximize()');
  await fits(600,470);
  await set('w.dispose();holderBox.style.width="510px"');
  await tick();
  assert.deepEqual(await js('[changes.length,errors]'),[1,[]]);
  await set('makeFrame({animate:true});w.maximize()');
  await sleep(300);
  await set('w.restore().maximize()');
  await sleep(300);
  await fits(1200,800);
  await set('w.restore()');
  await sleep(300);
  assert.deepEqual(await js('frameSize()'),[31,23,1050,780]);
  await set('w.dispose()');
  console.log('PASS Window bounds');
  await page('window-sizing.html?live' + (min ? '&mode=min' : ''));
}
const timer = setTimeout(() => { chrome.kill(); process.exitCode=2; }, 60000);
chrome.once('exit', () => fs.rmSync(dir,{recursive:true,force:true,maxRetries:3}));
run().catch(error => { console.error(error); process.exitCode=1; }).finally(async () => {
  clearTimeout(timer);
  await send('Browser.close');
});
