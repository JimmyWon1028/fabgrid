//2026.12.16 by codex, Run node test/designer-chrome.cjs --month [--min] with the demo server.
module.exports = async function({assert, js, send, click, min, sleep}) {
  const set = expr => js(expr+';true');
  const check = async (expr,expected) => assert.deepEqual(await js(expr),expected,expr);
  const key = async (key,shift=false) => {
    const code = {ArrowUp:38,ArrowDown:40,ArrowLeft:37,ArrowRight:39,Enter:13,Tab:9,Backspace:8}[key];
    for (const type of ['keyDown','keyUp']) {
      await send('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:code,modifiers:shift?8:0});
    }
  };
  const mouse = (type,p) => send('Input.dispatchMouseEvent',{
    type,...p,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1
  });
  const press = async expr => {
    const p = await js(`(()=>{const r=(${expr}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
    await mouse('mouseMoved',p);
    await mouse('mousePressed',p);
    return () => mouse('mouseReleased',p);
  };
  const insert = text => send('Input.insertText',{text});
  await set(`
    fixture.showWork();
    window.ui=fixture.ui;
    document.body.innerHTML='<form id="f"><input id="prev"><input name="month" id="month" required><input id="next"></form>';
    window.form=new ui.Form('#f');
    window.calls=[];
    window.emitted=[];
    window.make=(spinner=true,extra={})=>{
      window.box=new ui.EditBox('#month',{editor:'date',mask:'9999/99',autoUnmask:true,
        spinner,clearButton:true,onChange:(v,old)=>calls.push([v,old]),...extra});
      box.on('change',e=>emitted.push([e.value,e.oldValue]));
      window.ed=box.textbox();
      window.shell=ed.closest('.fui-textbox');
      window.up=shell.querySelector('.fui-numberbox-spinner-up');
      window.down=shell.querySelector('.fui-numberbox-spinner-down');
      window.clearButton=shell.querySelector('.fui-textbox-clear-icon');
    };
    window.state=()=>[box.getValue(),box.getText(),ed.selectionStart,ed.selectionEnd,ed===document.activeElement];
    make()
  `);
  await check('[box.options().spinner,!!up,!!shell.querySelector(".fui-datebox-trigger"),form.validate()]',['right',true,false,false]);
  await click('up');
  await check('box.getValue()===ui.EditBox.getEditorDefinition("date").getDataValue(new Date(),box.options())',true);
  await set("box.setValue('202612',true);calls.length=emitted.length=0");
  const segment = async x => {
    const p = await js(`(()=>{const r=ed.getBoundingClientRect(); const ctx=document.createElement('canvas').getContext('2d');
      const style=getComputedStyle(ed);ctx.font=style.font;return {x:r.left+parseFloat(style.paddingLeft)+ctx.measureText(ed.value.slice(0,${x})).width,y:r.y+r.height/2}})()`);
    await mouse('mouseMoved',p);
    await mouse('mousePressed',p);
    await mouse('mouseReleased',p);
  };
  await segment(6);
  await check('state()',['202612','2026/12',5,7,true]);
  await click('up');
  await check('state()',['202701','2027/01',5,7,true]);
  await click('down');
  await check('state()',['202612','2026/12',5,7,true]);
  await segment(2);
  await check('state()',['202612','2026/12',0,4,true]);
  await key('ArrowUp');
  await check('state()',['202712','2027/12',0,4,true]);
  await key('ArrowDown');
  await key('ArrowRight');
  await check('ed.selectionStart',4);
  await key('ArrowLeft');
  await check('ed.selectionStart',3);
  await key('Enter');
  await key('Tab');
  await check('document.activeElement===clearButton',true);
  await key('Tab');
  await check('document.activeElement.id','next');
  await key('Tab',true);
  await key('Tab',true);
  await check('[ed===document.activeElement,calls.length,emitted.length]',[true,4,4]);
  await set("box.setValue('2026/01',true);ed.setSelectionRange(5,7)");
  await key('ArrowDown');
  await check('state()',['202512','2025/12',5,7,true]);
  await click('clearButton');
  await check('[box.getText(),box.getValue(),form.validate(),calls.length]', ['','',false,6]);
  for (const text of ['2026/00','2026/13','2026/1','202']) {
    await set('ed.focus();ed.select()');
    await insert(text);
    await key('Tab');
    await check('[ed.value,form.validate(),calls.length]',[text,false,6]);
  }
  await set('ed.focus();ed.select()');
  for (const digit of '202612') await insert(digit);
  await key('Enter');
  await check('[box.getValue(),box.getText(),form.validate(),calls.length]', ['202612','2026/12',true,7]);
  await segment(6);
  await insert('0');
  await insert('9');
  await key('Tab');
  await key('Tab');
  await check('[box.getValue(),calls.length]', ['202609',8]);
  await set("box.focus();ed.select()");
  await insert('2026/12');
  await key('Enter');
  await check('[box.getValue(),calls.length]', ['202612',9]);
  await segment(6);
  await set("window.blurs=0;ed.addEventListener('blur',()=>blurs++)");
  const release = await press('up');
  await sleep(860);
  const held = await js('calls.length');
  assert.ok(held>=12);
  await release();
  await sleep(250);
  await check('calls.length',held);
  await check('[blurs,document.activeElement===ed,ed.selectionStart,ed.selectionEnd]',[0,true,5,7]);
  const leave = await press('up');
  await mouse('mouseMoved',{x:65,y:200});
  await sleep(470);
  await leave();
  await check('calls.length',held);
  await check('JSON.stringify(calls)===JSON.stringify(emitted)',true);
  await set("box.setValue('202612',true).readonly(true)");
  await click('up');
  await key('ArrowDown');
  await check('[up.disabled,down.disabled,box.getValue(),calls.length]',[true,true,'202612',held]);
  await set('box.readonly(false).disable()');
  await click('down');
  await check('[up.disabled,ed.disabled,box.getValue()]',[true,true,'202612']);
  await set("box.enable().resize(240,36);form.load({month:'202601'})");
  await check('[shell.offsetWidth,shell.offsetHeight,up.parentNode.offsetWidth,box.getText(),calls.length]',[240,36,28,'2026/01',held]);
  const stop = await press('down');
  await sleep(540);
  await set('box.disable()');
  const disabledCount = await js('calls.length');
  await sleep(300);
  await stop();
  await check('calls.length',disabledCount);
  await set("box.enable().clear().setMask('9999/99/99').setValue('2024/02/29',true).focus();ed.setSelectionRange(0,4)");
  await key('ArrowUp');
  await check('[box.getText(),box.getValue(),box.options().value]', ['2025/02/28','20250228','20250228']);
  await set("box.setMask('9999/99/99',false)");
  await check('box.getValue()','2025-02-28');
  await set("box.setMask('9999/99/99',true)");
  await set("box.clear().setMask('9999/99').setValue('202612',true)");
  const disposeRelease = await press('up');
  await sleep(490);
  await set('box.destroy()');
  const disposedCount = await js('calls.length');
  await sleep(250);
  await disposeRelease();
  await check('[calls.length,document.querySelectorAll(".fui-datebox-spinner").length,ui.EditBox.getControl("#month")]',[disposedCount,0,null]);
  await set(`
    make('left',{icons:[{iconCls:'icon-refwin'}],clearButton:{keepFocus:false}});
    box.setValue('202612',true);
  `);
  await check('[up.closest(".fui-textbox-addon-left")!==null,clearButton.getBoundingClientRect().right<=box.getIcon(0).getBoundingClientRect().left]',[true,true]);
  await click('document.querySelector("#next")');
  await click('clearButton');
  await check('[document.activeElement.id,box.getValue()]',['next','']);
  await set("box.dispose();make(false);box.showPanel()");
  await check('[!!up,!!shell.querySelector(".fui-datebox-trigger"),!!box.panel().querySelector(".fui-calendar-month-mode")]',[false,true,true]);
  await set("box.hidePanel().dispose();make('right');box.setValue('202612',true)");
  await set("box.setValue('2026/1',true)");
  await check('[ed.value,form.validate()]',['2026/1',false]);
  await set("box.setValue('202612',true);box.focus();ed.setSelectionRange(0,4)");
  for (const digit of '2027') await insert(digit);
  await key('Enter');
  await check('[box.getText(),box.getValue(),form.validate()]',['2027/12','202712',true]);
  await set("ed.select();window.clip=new DataTransfer();ed.dispatchEvent(new ClipboardEvent('copy',{clipboardData:clip,cancelable:true}))");
  await check("clip.getData('text/plain')",'202712');
  await set("box.showPanel()");
  await check('[box.panel().hidden,!!box.panel().querySelector(".fui-calendar-month-mode")]',[false,true]);
  await set("box.hidePanel();box.setValue('202612',true);ed.focus();ed.setSelectionRange(5,7)");
  const lock = await press('up');
  await sleep(80);
  await set('box.readonly(true)');
  await sleep(480);
  await lock();
  await check('box.getValue()','202612');
  await set('box.readonly(false);ed.focus()');
  const themes = await js('ui.EditBox.themes');
  for (const theme of themes) {
    await js(`new Promise((resolve,reject)=>{
      document.getElementById('theme')?.remove();
      const el=document.createElement('link');
      el.id='theme';el.rel='stylesheet';el.onload=()=>resolve(true);el.onerror=reject;
      el.href='../dist/theme/fabui.${theme}.min.css';document.head.appendChild(el);
    })`);
    const hover = await js('(()=>{const r=up.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
    await mouse('mouseMoved',hover);
    await check('getComputedStyle(up).opacity','1');
    await mouse('mouseMoved',{x:65,y:200});
    await check('[up.parentElement.offsetWidth,up.offsetHeight+down.offsetHeight,shell.offsetHeight,getComputedStyle(up).opacity]',[28,28,30,'0.6']);
  }
  await set('box.dispose();form.dispose()');
  await send('Page.navigate',{url:'http://127.0.0.1:4173/demo/'+(min?'':'dev-')+'editbox.html'});
  for (let i=0; i<100 && !await js('!!window.editBoxDemo'); i++) await sleep(60);
  await check('[editBoxDemo.monthSpin.getText(),editBoxDemo.monthReadonly.textbox().readOnly,editBoxDemo.monthDisabled.textbox().disabled,!!editBoxDemo.date.getIcon(0)]',['2026/12',true,true,true]);
  console.log('PASS month spinner',min?'min':'source',themes.length,'themes',held-9,'hold changes');
};
