module.exports = async function checkButtonSizes({ assert, js, send, min }) {
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  const summary = await js(`(async () => {
    const ui = window.fabui || (await import('../src/fabui.js')).default;
    document.body.replaceChildren();
    const make = (options, kind = 'Button') => {
      const host = document.body.appendChild(document.createElement('a'));
      if (kind !== 'Button') options.menu = document.body.appendChild(document.createElement('div'));
      return new ui[kind](host, options);
    };
    const rect = el => el.getBoundingClientRect();
    const check = (ok, message) => { if (!ok) throw Error(message); };
    const max = { dx: 0, dy: 0 };
    function centered(host, parts, label, verticalOnly = false) {
      const r = rect(host);
      const boxes = parts.map(rect);
      const low = side => Math.min(...boxes.map(b => b[side]));
      const high = side => Math.max(...boxes.map(b => b[side]));
      const dx = Math.abs(low('left') + high('right') - r.left - r.right) / 2;
      const dy = Math.abs(low('top') + high('bottom') - r.top - r.bottom) / 2;
      check((verticalOnly || dx <= 0.5) && dy <= 0.5, label + ' offset ' + [dx, dy]);
      if (!verticalOnly && parts.length === 1 && parts[0].classList.contains('fui-button-icon')) {
        max.dx = Math.max(max.dx, dx);
        max.dy = Math.max(max.dy, dy);
      }
    }
    const dims = [[26, 24], [24, 24], [30, 30], [32, 32], [40, 40]];
    const iconCls = 'icon-copy';
    const state = make({ width: 26, height: 24, iconCls, toggle: true, plain: true });
    window.stateButton = state;
    const cases = [];
    for (const size of ['small', 'large']) {
      const natural = make({ size, iconCls });
      cases.push(theme => {
        const r = rect(natural.hostElement);
        const [w, h] = size === 'large' ? [50, 46] : [30, 30];
        check(r.width === w && r.height === h, theme + ' natural ' + size);
        centered(natural.hostElement, [natural.iconElement], theme + size);
      });
      for (const iconAlign of ['left', 'right', 'top', 'bottom']) {
        for (const [width, height] of [...dims, [120, 24], [120, 46], [120, 64], [120, 76]]) {
          for (const content of [{ iconCls }, { text: 'A' }, { iconCls, text: 'A' }]) {
            const b = make({ size, iconAlign, width, height, ...content });
            const parts = [content.iconCls && b.iconElement, content.text && b.textElement].filter(Boolean);
            cases.push(theme => {
              const label = [theme, size, iconAlign, width, height, ...Object.keys(content)].join(' ');
              const r = rect(b.hostElement);
              check(r.width === width && r.height === height, label + ' size');
              check(rect(b.innerElement).height === height - 2, label + ' available height');
              if (content.iconCls) {
                const side = size === 'large' ? 32 : 16;
                check(rect(b.iconElement).width === side && rect(b.iconElement).height === side, label + ' icon');
              }
              centered(b.hostElement, parts, label);
              if (content.text && rect(b.textElement).height && rect(b.textElement).width >= 10) {
                const range = document.createRange();
                range.selectNodeContents(b.textElement);
                centered(b.textElement, [range], label + ' text line', true);
              }
            });
          }
        }
      }
      for (const kind of ['MenuButton', 'SplitButton']) {
        const b = make({ iconCls, text: 'A', size, width: 120, height: 24 }, kind);
        b.resize({ height: 'auto' });
        check(rect(b.hostElement).height === (size === 'large' ? 46 : 30), kind + ' default');
        b.resize({ height: 24 });
        cases.push(theme => {
          centered(b.hostElement, [b.button.iconElement], theme + kind, true);
          centered(b.hostElement, [b.arrowElement], theme + kind + ' arrow', true);
        });
      }
    }
    const cell = document.body.appendChild(document.createElement('div'));
    cell.style.cssText = 'width:26px;height:24px';
    const fit = new ui.Button(cell.appendChild(document.createElement('a')), { iconCls, fit: true });
    check(rect(fit.hostElement).width === 26 && rect(fit.hostElement).height === 24, 'fit dimensions');
    centered(fit.hostElement, [fit.iconElement], 'fit');
    for (const options of [{}, { plain: true }, { outline: true }, { customStyle: true }]) {
      const b = make({ iconCls: 'icon-paste', ...options });
      const host = b.hostElement;
      const original = rect(host);
      if (!options.customStyle) check(original.width === 30 && original.height === 30, 'default size');
      for (const [width, height] of dims) {
        b.resize({ width, height });
        check(rect(host).width === width && rect(host).height === height, 'resize dimensions');
        centered(host, [b.iconElement], 'resize ' + [width, height]);
      }
      b.resize({ width: 26 });
      check(rect(host).height === 40, 'width only');
      b.resize({ width: null, height: 'auto' });
      check(rect(host).width === original.width && rect(host).height === original.height, 'restore');
    }
    for (const theme of ui.Button.themes) {
      const sheet = document.createElement('link');
      sheet.rel = 'stylesheet';
      sheet.href = ${min} ? '../dist/theme/fabui.' + theme + '.min.css' : '../src/theme/fabgrid.' + theme + '.css';
      await new Promise((resolve, reject) => {
        sheet.onload = resolve;
        sheet.onerror = () => reject(Error(sheet.href));
        document.head.append(sheet);
      });
      cases.forEach(test => test(theme));
      sheet.remove();
    }
    return { themes: ui.Button.themes.length, casesPerTheme: cases.length, max };
  })()`);
  console.log(summary);
  assert.equal(summary.themes, 17);
  const position = () => js(`(() => {
    const r = stateButton.iconElement.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })()`);
  const start = await position();
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...start });
  assert.ok(await js('stateButton.hostElement.matches(":hover")'));
  assert.deepEqual(await position(), start);
  await js('stateButton.hostElement.focus()');
  assert.ok(await js('document.activeElement === stateButton.hostElement'));
  assert.deepEqual(await position(), start);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });
  for (const action of ['select', 'unselect', 'disable', 'enable']) {
    await js('stateButton.' + action + '(); true');
    assert.deepEqual(await position(), start, action);
    assert.equal(await js('stateButton.hostElement.classList.contains("fui-button-selected")'), action === 'select');
    assert.equal(await js('stateButton.hostElement.classList.contains("fui-button-disabled")'), action === 'disable');
  }
  console.log('PASS Button sizing, hover, focus, selection and disabled states');
};
