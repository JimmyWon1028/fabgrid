import test from 'node:test';
import assert from 'node:assert/strict';
import { getConfig, setConfig } from '../src/core/config.js';
import { resolveFabGridRequestCredentials } from '../src/grid/fabgrid.js';

test('FabUI global config stores request credentials without exposing mutable state', function() {
  var result;
  try {
    result = setConfig({
      request: {
        credentials: 'include'
      }
    });
    assert.equal(result.request.credentials, 'include');
    result.request.credentials = 'omit';
    assert.equal(getConfig().request.credentials, 'include');

    setConfig({
      request: {
        credentials: 'invalid'
      }
    });
    assert.equal(getConfig().request.credentials, 'same-origin');
  } finally {
    setConfig({
      request: {
        credentials: 'same-origin'
      }
    });
  }
});

test('FabGrid credentials prefer the instance option over global config', function() {
  var getGlobalConfig = function() {
    return {
      request: {
        credentials: 'include'
      }
    };
  };

  assert.equal(resolveFabGridRequestCredentials(undefined, getGlobalConfig), 'include');
  assert.equal(resolveFabGridRequestCredentials('omit', getGlobalConfig), 'omit');
  assert.equal(resolveFabGridRequestCredentials('same-origin', getGlobalConfig), 'same-origin');
  assert.equal(resolveFabGridRequestCredentials(undefined, null), 'same-origin');
});

test('FabUI input focus config preserves partial updates and returns independent copies', function() {
  var previous = getConfig();
  try {
    var result = setConfig({ input: { focusBackgroundColor: '#BEFCFF' } });
    assert.equal(result.input.focusBackgroundColor, '#BEFCFF');
    result.input.focusBackgroundColor = '#000000';
    assert.equal(getConfig().input.focusBackgroundColor, '#BEFCFF');
    setConfig({ request: { credentials: 'include' } });
    assert.equal(getConfig().input.focusBackgroundColor, '#BEFCFF');
    setConfig({ input: {} });
    assert.equal(getConfig().input.focusBackgroundColor, '#BEFCFF');
    setConfig({ input: { focusBackgroundColor: '' } });
    assert.equal(getConfig().input.focusBackgroundColor, '');
    assert.equal(getConfig().request.credentials, 'include');
  } finally {
    setConfig(previous);
  }
});

test('FabUI focus config updates its CSS variable without replacing the theme override', function() {
  var previous = getConfig();
  var previousDocument = globalThis.document;
  var properties = new Map([['--fui-control-focus-bg', '#DDEEFF']]);
  globalThis.document = {
    documentElement: {
      style: {
        setProperty: function(name, value) { properties.set(name, value); },
        removeProperty: function(name) { properties.delete(name); }
      }
    }
  };
  try {
    setConfig({ input: { focusBackgroundColor: '#BEFCFF' } });
    assert.equal(properties.get('--fui-config-input-focus-bg'), '#BEFCFF');
    assert.equal(properties.get('--fui-control-focus-bg'), '#DDEEFF');
    setConfig({ input: { focusBackgroundColor: '#112233' } });
    assert.equal(properties.get('--fui-config-input-focus-bg'), '#112233');
    setConfig({ input: { focusBackgroundColor: null } });
    assert.equal(properties.has('--fui-config-input-focus-bg'), false);
    assert.equal(properties.get('--fui-control-focus-bg'), '#DDEEFF');
  } finally {
    setConfig(previous);
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
