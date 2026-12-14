var FABUI_CONFIG = {
  request: {
    credentials: 'same-origin'
  },
  input: {
    focusBackgroundColor: ''
  }
};

function normalizeGlobalRequestCredentials(value) {
  var credentials = String(value || '').toLowerCase();
  return credentials === 'include' || credentials === 'omit' ? credentials : 'same-origin';
}

export function getConfig() {
  return {
    request: {
      credentials: FABUI_CONFIG.request.credentials
    },
    input: {
      focusBackgroundColor: FABUI_CONFIG.input.focusBackgroundColor
    }
  };
}

export function setConfig(options) {
  var request = options && typeof options === 'object' ? options.request : null;
  var input = options && typeof options === 'object' ? options.input : null;
  var value;
  var style;
  if (request && typeof request === 'object' &&
      Object.prototype.hasOwnProperty.call(request, 'credentials')) {
    FABUI_CONFIG.request.credentials = normalizeGlobalRequestCredentials(request.credentials);
  }
  //2026.12.02 by codex, Update focused inputs through a fallback variable while preserving theme overrides.
  if (input && typeof input === 'object' &&
      Object.prototype.hasOwnProperty.call(input, 'focusBackgroundColor')) {
    value = input.focusBackgroundColor;
    value = value == null ? '' : String(value).trim();
    FABUI_CONFIG.input.focusBackgroundColor = value;
    style = typeof document !== 'undefined' && document.documentElement ? document.documentElement.style : null;
    if (style) {
      if (value) style.setProperty('--fui-config-input-focus-bg', value);
      else style.removeProperty('--fui-config-input-focus-bg');
    }
  }
  return getConfig();
}
