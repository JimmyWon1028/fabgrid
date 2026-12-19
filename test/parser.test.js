import test from 'node:test';
import assert from 'node:assert/strict';
import fabui from '../src/fabui.js';

function parse(text, settings) {
  return fabui.Parser.parseOptions({
    getAttribute: name => name === 'data-options' ? text : null
  }, settings);
}

test('Parser accepts nested option literals, quotes, arrays and numbers', () => {
  assert.deepEqual(parse(String.raw`{title:'A, B\'s', data:[true,false,null,-2.5e2,{id:"\u0041"}],}`), {
    title: "A, B's", data: [true, false, null, -250, { id: 'A' }]
  });
  assert.deepEqual(parse('width:42,hidden:false'), { width: 42, hidden: false });
  const plugins = fabui.Parser.getPlugins();
  plugins.length = 0;
  assert.ok(fabui.Parser.getPlugins().includes('datetimebox'));
});

test('Parser rejects code, prototype keys and incomplete input', () => {
  for (const text of ["v:alert('x')", 'v:window.name', 'v:[{constructor:1}]', 'v:{__proto__:{a:1}}',
    '{"prototype":1}', 'k:2+3', 'a:[1', 'a:1}', 'a:1e500', 'k:"broken', 'v:' + '['.repeat(100)]) {
    assert.throws(() => parse(text), SyntaxError);
  }
});

test('Preview ignores unquoted event bodies and remote resources', () => {
  assert.deepEqual(parse("width:123,onClick:function(a,b){foo(a,b)},data:[{handler:fn,id:2}],url:'test'", { safe: true }),
    { width: 123, data: [{ id: 2 }] });
});

test('Parser handles numeric and CSS body padding and tab drag metadata', () => {
  const attributes = {
    'data-body-padding':'0', 'data-drag-group':'editor', 'data-draggable':'false',
    'data-tooltip':'Description'
  };
  const node = { getAttribute: name => attributes[name] ?? null };
  assert.deepEqual(fabui.Parser.parseOptions(node), {
    bodyPadding:0, dragGroup:'editor', draggable:false, tooltip:'Description'
  });
  attributes['data-options'] = "bodyPadding:'15px 0'";
  assert.equal(fabui.Parser.parseOptions(node).bodyPadding, '15px 0');
});
