//2026.12.16 by codex, Run with node test/designer-chrome.cjs --editbox [--min].
module.exports = async function({assert, js, send, click, min}) {
  const set = expression => js(expression + ';true');
  const insert = text => send('Input.insertText', {text});
  const press = async key => {
    for (const type of ['keyDown', 'keyUp']) {
      await send('Input.dispatchKeyEvent', {type, key, code: key, windowsVirtualKeyCode: {Backspace: 8, Delete: 46, Enter: 13, Escape: 27, ArrowRight: 39}[key]});
    }
    //2026.12.18 by codex, Include deferred blur validation in the event count before starting another edit.
    if (key === 'Enter') await js('new Promise(resolve => setTimeout(resolve, 0))');
  };
  const check = async (expression, expected) => assert.deepEqual(await js(expression), expected, expression);
  await set(`
    fixture.showWork();
    window.ui = fixture.ui;
    window.host = document.createElement('form');
    document.body.prepend(host);
    window.makeBox = options => {
      const input = document.createElement('input');
      input.name = 'value';
      host.appendChild(input);
      new ui.EditBox(input, options);
      return ui.EditBox.getControl(input);
    };
    window.changes = [];
    window.events = [];
    window.inputs = 0;
    window.box = makeBox({clearButton:true, required:true, icons:[{iconCls:'icon-refwin'}],
      onChange:(v,old)=>changes.push([v,old])});
    window.form = new ui.Form(host);
    window.editor = box.textbox();
    window.custom = box.getIcon(0);
    window.clearIcon = host.querySelector('.fui-textbox-clear-icon');
    window.state = () => [box.getText(),box.getValue(),editor.selectionStart,editor.selectionEnd];
    box.on('change', e=>events.push([e.value,e.oldValue]));
    editor.addEventListener('input', ()=>inputs++);
    box.focus();
    for (let i=0; i<50; i++) {
      box.setMask('9999/99/99',true).setMask('99:99').setMask(null).setCharCase('upper').setCharCase('');
    }
    box.setMask('9999/99/99',true)
  `);
  await check('[box.getEditorType(),box.panel(),custom===box.getIcon(0),changes.length,events.length,inputs,form.validate()]',
    ['text',null,true,0,0,0,false]);
  await insert('2026');
  await check('[...state(),form.validate()]',['2026/','2026',5,5,false]);
  await insert('1216');
  await check('[...state(),form.validate(),inputs,changes.length,events.length]',['2026/12/16','20261216',10,10,true,2,2,2]);
  await set(`
    window.copyData = () => {
      const clipboardData = new DataTransfer();
      editor.dispatchEvent(new ClipboardEvent('copy',{clipboardData,cancelable:true}));
      return clipboardData.getData('text/plain');
    };
    editor.setSelectionRange(2,9,'backward')
  `);
  await check('copyData()','26121');
  await set("box.setMask('9999-99-99',false)");
  await check('[...state(),editor.selectionDirection,document.activeElement===editor,events.length]',
    ['2026-12-16','2026-12-16',2,9,'backward',true,2]);
  await set("box.setMask('9999/99/99',true); editor.setSelectionRange(5,5)");
  await press('Backspace');
  await check('state()',['2021/21/6','2021216',3,3]);
  await set("box.setText('20261216');editor.setSelectionRange(4,4)");
  await press('Delete');
  await check('box.getValue()','2026216');
  await set("box.setValue('20261216');editor.setSelectionRange(5,7)");
  await insert('09');
  await check('box.getValue()','20260916');
  await set("box.setValue('20260230')");
  await check('form.validate()',false);
  await set("form.load({value:'20240229'});box.readonly(true)");
  await check('[box.getText(),editor.readOnly,getComputedStyle(clearIcon).visibility]',['2024/02/29',true,"hidden"]);
  await set("box.readonly(false).disable().setMask('9999-99-99')");
  await check('[box.getText(),editor.disabled,getComputedStyle(clearIcon).visibility]',['2024-02-29',true,"hidden"]);
  await set("box.enable(); changes.length=events.length=0");
  await click('clearIcon');
  await check('[box.getText(),changes.length,events.length,document.activeElement===editor]', ['',1,1,true]);
  await set("box.setMask(null).setValue('aBc 中é-12');editor.setSelectionRange(1,6,'backward');box.setCharCase('upper')");
  await check('[...state(),editor.selectionDirection,events.length,changes.length]',['ABC 中é-12','ABC 中é-12',1,6,'backward',2,2]);
  await set("box.setCharCase('lower');editor.select(); changes.length=events.length=0");
  await send('Input.imeSetComposition',{text:'A中',selectionStart:2,selectionEnd:2});
  await check('[editor.value,changes.length]',['A中',0]);
  await insert('A中文');
  await check('[box.getValue(),editor.value,changes.length,events.length]',['a中文','a中文',1,1]);
  await set("box.setCharCase('');editor.select()");
  await insert('AbCd');
  await check('box.getValue()','AbCd');
  await check('JSON.stringify(changes)===JSON.stringify(events)',true);
  await set("box.clear().setMask('9999/99',true);editor.focus()");
  await insert('202612');
  await check('[box.getText(),box.getValue(),form.validate()]',['2026/12','202612',true]);
  await set("box.clear().setMask('99:99',false)");
  await insert('1530');
  await check('[box.getText(),box.getValue(),form.validate()]',['15:30','15:30',true]);
  await set("box.setMask('99:99:99',true)");
  await insert('58');
  await check('[box.getText(),box.getValue(),form.validate()]',['15:30:58','153058',true]);
  await check("(()=>{try {box.setMask('99:99',false);}catch(error){return error instanceof RangeError;}})()",true);
  await check('[box.options().autoUnmask,box.getValue(),box.options().mask]',[true,'153058','99:99:99']);
  await set(`
    editor.select();
    window.pasted = copyData();
    box.clear().setMask('99:99:99',false);
    editor.focus();
  `);
  await insert(await js('pasted'));
  await check('[pasted,box.getText(),box.getValue()]',['153058','15:30:58','15:30:58']);
  await set("box.clear().setMask(null).setCharCase('upper');editor.focus()");
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'a',code:'KeyA',text:'a',windowsVirtualKeyCode:65});
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'a',code:'KeyA',windowsVirtualKeyCode:65});
  await check('[editor.value,box.getValue()]',['A','A']);
  await set('editor.select()');
  await insert('abc123中文-xyz');
  await check('box.getValue()','ABC123中文-XYZ');
  await set("box.setCharCase('lower')");
  await check('box.getValue()','abc123中文-xyz');
  await set(`
    form.dispose();
    box.destroy();
    window.date = makeBox({editor:'date',maskValueIncludesLiterals:false});
    date.setMask('9999/99').showPanel();
  `);
  await check("[date.options().autoUnmask,date.options().calendarMode,!!date.panel().querySelector('.fui-calendar-month-mode')]",[true,'months',true]);
  await set("date.hidePanel().setValue('202612')");
  await check("(()=>{try {date.setMask(null);}catch(error){return error instanceof RangeError;}})()",true);
  await check('[date.getText(),date.getValue()]',['2026/12','202612']);
  await set("date.clear().setMask(null,false).showPanel()");
  await check("[date.options().calendarMode,!!date.panel().querySelector('.fui-calendar-month-mode')]",['days',false]);
  await set("date.hidePanel().setValue('20261216').setMask('9999-99-99',true)");
  await check('[date.getText(),date.getValue()]',['2026-12-16','20261216']);
  //2026.12.17 by codex, Exercise native form submission and both date entry paths before and after commit.
  await set(`
    const dateForm = document.createElement('form');
    dateForm.innerHTML = '<input name="day" value="20261217"><input name="note">';
    document.body.prepend(dateForm);
    window.dayInput = dateForm.elements.day;
    window.dayChanges = [];
    window.dayEvents = [];
    window.day = new ui.EditBox(dayInput, {
      editor: 'date', autoUnmask: true, clearButton: true,
      onChange: (value, old) => dayChanges.push([value, old])
    });
    day.on('change', e => dayEvents.push([e.value, e.oldValue]));
    window.days = new ui.Form(dateForm);
    window.dayState = () => [day.getText(), day.getValue(), dayInput.value, day.options().value,
      days.getData().day, new FormData(dayInput.form).get('day')];
  `);
  const dateState = (text, value) => check('dayState()', [text, value, value, value, value, value]);
  await dateState('2026/12/17', '20261217');
  await set(`
    days.load({day: '20261217', note: 'first'});
    day.readonly(true);
    dayInput.form.elements.note.value = 'second';
    days.load(days.getData());
  `);
  await dateState('2026/12/17', '20261217');
  await check('[day.textbox().readOnly, days.getData().note, dayChanges.length]', [true, 'second', 0]);
  await set("day.readonly(false).setMask(null, false)");
  await dateState('2026/12/17', '2026-12-17');
  await set("day.setMask(null, true).setValue(new Date(2024, 1, 29, 23, 50), true)");
  await dateState('2024/02/29', '20240229');
  await set("day.setValue('2024-03-01').setValue('2024/03/01').fix()");
  await dateState('2024/03/01', '20240301');
  await click("dayInput.form.querySelector('.fui-textbox-clear-icon')");
  await dateState('', '');
  await set('day.focus()');
  for (const digit of '20261231') await insert(digit);
  await dateState('2026/12/31', '20261231');
  await set('day.fix().fix(); day.textbox().select()');
  await press('Backspace');
  await dateState('', '');
  await set('day.fix().clear().setValue(null)');
  const expectedChanges = [['20240301', '20240229'], ['', '20240301'], ['20261231', ''], ['', '20261231']];
  await check('[dayChanges, dayEvents]', [expectedChanges, expectedChanges]);
  await set("days.load({day: '20270101'}); day.setValue(null, true)");
  await dateState('', '');
  await set("days.load({day: '20261217'}); day.showPanel()");
  await click("day.panel().querySelector('[data-date=\"2026-12-18\"]')");
  await dateState('2026/12/18', '20261218');
  await check('[dayChanges.length, dayChanges.at(-1)]', [5, ['20261218', '20261217']]);
  await set(`
    days.dispose();
    day.destroy();
    dayInput.form.remove();
  `);
  //2026.12.18 by codex, Check DateBox Enter through the public aliases with real form key events.
  for (const options of [{}, {selectOnEnter: true}, {selectOnEnter: false}]) {
    const select = options.selectOnEnter !== false;
    for (const editor of ['date', 'datebox']) {
      const unmask = editor === 'datebox';
      const value = day => unmask ? '202612' + day : '2026-12-' + day;
      const text = day => unmask ? '2026-12-' + day : '2026/12/' + day;
      await set(`
        window.enterForm = document.createElement('form');
        enterForm.innerHTML = '<input name="day"><input name="next"><button type="submit">Submit</button>';
        document.body.prepend(enterForm);
        window.logDate = [];
        window.submits = 0;
        window.enterDay = new ui.EditBox(enterForm.elements.day, {
          ...${JSON.stringify({editor, ...options, autoUnmask: unmask, mask: unmask ? '9999-99-99' : '9999/99/99'})},
          onHidePanel: () => logDate.push('onHidePanel'),
          onSelect: () => logDate.push('onSelect'),
          onChange: () => logDate.push('onChange')
        });
        for (const event of ['select', 'change', 'hidePanel']) enterDay.on(event, () => logDate.push(event));
        enterForm.onsubmit = e => { e.preventDefault(); submits++; };
        enterForm.onkeydown = e => {
          if (e.key !== 'Enter') return;
          logDate.push(e.defaultPrevented ? 'prevented' : 'unhandled');
          if (enterDay.panel().hidden) enterForm.elements.next.focus();
        };
        window.enterState = () => [enterDay.getText(), enterDay.getValue(), new FormData(enterForm).get('day'),
          enterDay.panel().hidden, document.activeElement === enterForm.elements.next, submits, logDate];
      `);
      const hide = ['onHidePanel', 'hidePanel'];
      const change = ['onChange', 'change'];
      const picked = [...change, 'onSelect', 'select', ...hide];
      const enter = [...(select ? picked : hide), 'prevented'];
      await check('enterDay.options().selectOnEnter', select);
      for (const setup of ['', "enterDay.setValue('20261217', true)", 'enterDay.clear()']) {
        await set(setup + '; logDate.length = 0; enterDay.focus().showPanel()');
        const existing = setup.includes('setValue');
        if (existing || setup.includes('clear')) await press('ArrowRight');
        await press('Enter');
        if (existing) {
          const day = select ? 18 : 17;
          await check('enterState()', [text(day), value(day), value(day), true, true, 0, enter]);
        } else {
          await check('enterState().slice(0,3).map(Boolean)', [select, select, select]);
          await check('enterState().slice(3)', [true, true, 0, enter]);
        }
      }
      await set("logDate.length = 0; enterDay.setValue('20261217', true).focus().showPanel()");
      await press('ArrowRight');
      await press('Escape');
      await check('enterState()', [text(17), value(17), value(17), true, false, 0, hide]);
      await set('logDate.length = 0; enterDay.showPanel()');
      await click('enterDay.panel().querySelector(\'[data-date="2026-12-18"]\')');
      await check('enterState()', [text(18), value(18), value(18), true, false, 0, picked]);
      await set("logDate.length = 0; enterDay.focus().setText('20261219')");
      await press('Enter');
      await check('enterState()', [text(19), value(19), value(19), true, true, 0, [...change, 'prevented']]);
      await set('logDate.length = 0; enterDay.readonly(true).showPanel()');
      await check('enterDay.panel().hidden', true);
      await set('enterDay.readonly(false).disable().showPanel()');
      await check('enterState()', [text(19), value(19), null, true, true, 0, []]);
      if (!select) {
        await set(`
          enterForm.onkeydown = null;
          enterDay.enable().focus().showPanel().setText('2026');
        `);
        const draft = await js('enterState().slice(0, 3)');
        assert.equal(draft[0], '2026');
        await press('Enter');
        await check('enterState()', [...draft, true, false, 0, hide]);
      }
      await set('enterDay.destroy(); enterForm.remove()');
    }
  }
  await set(`
    window.enterTime = makeBox({editor: 'datetime', value: '20261217123059', selectOnEnter: false});
    enterTime.focus().showPanel();
  `);
  await press('ArrowRight');
  await press('Enter');
  await check('[enterTime.getText(), enterTime.panel().hidden]', ['2026/12/18 12:30:59', true]);
  await set('enterTime.destroy()');
  console.log('PASS DateBox Enter defaults, aliases, events, focus and submission', min ? 'min' : 'source');
  //2026.12.17 by codex, Check storage before blur as well as the committed value after clearing.
  for (const options of [{}, {autoUnmask: false}, {autoUnmask: true}]) {
    const previous = options.autoUnmask ? '20261217' : '2026-12-17';
    await set(`
      window.deleted = [];
      window.currentDay = makeBox({editor: 'date', value: '20261217', ...${JSON.stringify(options)},
        onChange: (v, old) => deleted.push([v, old])});
      currentDay.textbox().focus();
      currentDay.textbox().select();
    `);
    await press('Delete');
    await check('[currentDay.options().value, currentDay.getValue(), deleted]', ['', '', []]);
    await set("currentDay.textbox().blur(); currentDay.fix()");
    await check('deleted', [['', previous]]);
    await set("currentDay.setValue('20261217', true).setText('')");
    await check('[currentDay.options().value, currentDay.getValue()]', ['', '']);
    await set('currentDay.destroy()');
  }
  await check(`(() => {
    const failures = [];
    const list = {data: [{id: 'A', label: 'Alpha'}, {id: 'B', label: 'Beta'}],
      valueField: 'id', textField: 'label', columns: [{binding: 'id', width: 100}]};
    for (const [editor, value, config] of [
      ['date', '20240229', {}], ['date', '202402', {mask: '9999/99'}],
      ['datetime', '20240229123059', {}], ['number', '1234', {}],
      ['text', '123456', {mask: '999-999'}], ['time', '1230', {}],
      ['combo', 'B', list], ['combogrid', 'B', list], ['color', '#123456', {}]
    ]) {
      const input = document.createElement('input');
      input.name = 'field';
      host.appendChild(input);
      const control = new ui.EditBox(input, {editor, autoUnmask: true, ...config});
      const verify = (expected, step) => {
        const values = [control.getValue(), input.value, control.options().value, new FormData(host).get('field')];
        if (values.some(v => v !== expected)) failures.push([editor, step, values]);
      };
      control.setValue(value, true);
      verify(value, 'set');
      control.clear();
      verify('', 'clear');
      if (!['combo', 'combogrid', 'color'].includes(editor)) {
        control.setValue(value, true);
        const field = control.textbox();
        field.value = '';
        field.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'deleteContentBackward'}));
        verify('', 'input');
        control.fix();
        verify('', 'commit');
        control.setValue(value, true);
        control.setText('');
        verify('', 'setText');
      }
      control.destroy();
      input.remove();
    }
    return failures;
  })()`, []);
  await set(`
    date.destroy();
    window.time = makeBox({editor:'time',value:'1530'});
    time.setMask('99:99:99',true);
  `);
  await check('[time.getText(),time.getValue()]',['15:30:00','153000']);
  await set("time.setMask(null,false)");
  await check('[time.getText(),time.getValue()]',['15:30','15:30']);
  await set("time.setMask('99:99:99').setValue('153005')");
  await check("(()=>{try {time.setMask(null);}catch(error){return error instanceof RangeError;}})()",true);
  await check('time.getValue()','15:30:05');
  await set("time.clear().setMask(null,false).setValue('1530')");
  await check('[time.getText(),time.getValue()]',['15:30','15:30']);
  await set(`
    time.destroy();
    changes.length=0;
    window.combo = makeBox({editor:'combo', valueField:'key',textField:'label',data:[{key:'aB',label:'Hello 中文'}],
      value:'aB',onChange:v=>changes.push(v),onSelect:()=>changes.push('select')});
    changes.length=0;
    combo.setCharCase('upper').fix();
  `);
  await check('[combo.getValue(),combo.getText(),combo.getData()[0].label,changes.length]', ['aB','HELLO 中文','Hello 中文',0]);
  await set(`
    combo.setCharCase('lower').setValue('aB');
    window.color = makeBox({editor:'color',value:'#ab12cd'});
    color.setCharCase('upper')
  `);
  await check('[combo.getValue(),combo.getText(),color.getValue(),color.getText()]',['aB','hello 中文','#AB12CD','#AB12CD']);
  await set("combo.setCharCase('upper').setText('Hello 中文')");
  await check('[combo.getValue(),combo.getText()]',['aB','HELLO 中文']);
  await set("combo.setValue('Free')");
  await check('[combo.getValue(),combo.getText()]',['FREE','FREE']);
  await set("combo.setCharCase('lower')");
  await check('[combo.getValue(),combo.getText()]',['free','free']);
  await set(`
    combo.destroy();
    color.destroy();
    for (let i=0; i<25; i++) {
      const field = makeBox({mask:'9999/99',value:'202612',autoUnmask:true});
      if (field.getText()!=='2026/12') throw new Error('initial mask');
      field.dispose();
    }
  `);
  await check("host.querySelectorAll('.fui-textbox').length",0);
  //2026.12.19 by codex, Drag the native scrollbar past the clear and edit buttons while the memo has focus.
  await set(`
    window.memo = makeBox({multiline:true, width:622, height:64, clearButton:true, icons:['icon-editor-f']});
    window.area = memo.textbox();
    memo.focus()
  `);
  await insert('1\n2\n3\n4\n5\n6\n7');
  await js('new Promise(resolve => requestAnimationFrame(() => { area.scrollTop = 0; requestAnimationFrame(resolve); }))');
  await check('area.scrollHeight > area.clientHeight && document.activeElement === area',true);
  const track = await js(`(() => {
    const r = area.getBoundingClientRect();
    return {x:r.right - (area.offsetWidth - area.clientWidth) / 2, y:r.top + 8};
  })()`);
  await check(`document.elementFromPoint(${track.x},${track.y}) === area && area.scrollTop === 0`,true);
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',...track});
  await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,...track});
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'left',buttons:1,x:track.x,y:track.y+42});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',buttons:0,x:track.x,y:track.y+42});
  await js('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
  await check('[area.scrollTop > 0,memo.getValue()]',[true,'1\n2\n3\n4\n5\n6\n7']);
  await set('memo.dispose()');
  const path = min ? 'editbox.html' : 'dev-editbox.html';
  await send('Page.navigate',{url:'http://127.0.0.1:4173/demo/'+path});
  for (let i=0; i<100 && !await js('!!window.editBoxDemo'); i++) {
    await new Promise(resolve=>setTimeout(resolve,50));
  }
  await check('editBoxDemo.mask.options().mask','9999/99/99');
  //2026.12.17 by codex, Type through two grouping boundaries and replace a digit inside the number.
  await set('window.amountEditor=editBoxDemo.amount.textbox();amountEditor.focus();amountEditor.select()');
  for (const [digit, expected] of [
    ['1', '1'], ['2', '12'], ['3', '123'], ['4', '1,234'],
    ['5', '12,345'], ['6', '123,456'], ['7', '1,234,567']
  ]) {
    await insert(digit);
    await check('[amountEditor.value,amountEditor.selectionStart,amountEditor.selectionEnd,editBoxDemo.amount.getValue()]',
      [expected, expected.length, expected.length, expected.replace(/,/g, '')]);
  }
  await set('amountEditor.setSelectionRange(3,4)');
  await insert('9');
  await check('[amountEditor.value,amountEditor.selectionStart]', ['1,294,567', 4]);
  await click(`document.querySelector('[data-case="upper"]')`);
  await check('editBoxDemo.letterCase.getValue()','FABUI 中文-123');
  await click(`document.querySelector('[data-mask="99:99"]')`);
  await click('editBoxDemo.mask.textbox()');
  await insert('1530');
  await check('[editBoxDemo.mask.getText(),editBoxDemo.mask.getValue()]',['15:30','1530']);
  console.log('PASS dynamic EditBox',min?'min':'source');
};
