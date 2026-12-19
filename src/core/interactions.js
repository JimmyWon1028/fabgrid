//2026.12.16 by codex, Interaction roles coexist with each other and with the host's primary control.
export function createInteractionControls(Control) {
  const drags = new WeakMap();
  const drops = new WeakMap();
  const sizes = new WeakMap();
  let active = null;

  function resolve(host) {
    if (typeof host !== 'string') return host;
    if (typeof document === 'undefined') return null;
    try {
      return document.querySelector(host);
    } catch {
      return null;
    }
  }

  function role(registry, defaults) {
    function Interaction(host, options) {
      if (!(this instanceof Interaction)) return new Interaction(host, options);
      host = resolve(host);
      if (!host || host.nodeType !== 1) throw new TypeError('Expected an interaction host element.');
      const existing = registry.get(host);
      if (existing) return existing.setOptions(options);
      Control.call(this);
      this.hostElement = host;
      this._options = Object.assign({}, defaults, options);
      registry.set(host, this);
      if (registry !== drops) this.addEventListener(host, 'pointerdown', e => press(e));
      if (registry === sizes) {
        this.addEventListener(host, 'pointermove', e => {
          if (active) return;
          const dir = direction(this, e);
          if (!dir) return this._resetCursor();
          if (this._cursor == null) this._cursor = host.style.cursor;
          host.style.cursor = dir + '-resize';
        });
        this.addEventListener(host, 'pointerleave', () => this._resetCursor());
      }
    }
    Interaction.prototype = Object.create(Control.prototype);
    Interaction.prototype.constructor = Interaction;
    Interaction.getControl = host => registry.get(resolve(host)) || null;
    Interaction.defaults = defaults;
    Interaction.prototype._resetCursor = function() {
      if (this._cursor == null) return;
      this.hostElement.style.cursor = this._cursor;
      this._cursor = null;
    };
    Interaction.prototype.options = function() { return Object.assign({}, this._options); };
    Interaction.prototype.setOptions = function(options) {
      if (this._disposed) return this;
      if (options && Object.keys(options).some(key => this._options[key] !== options[key])) {
        this.cancel();
        this._resetCursor();
        Object.assign(this._options, options);
      }
      return this;
    };
    Interaction.prototype.disable = function() { return this.setOptions({ disabled:true }); };
    Interaction.prototype.enable = function() { return this.setOptions({ disabled:false }); };
    Interaction.prototype.cancel = function() {
      if (active && active.control === this) finish(active, active.event, true);
      if (active && active.target === this) {
        const s = active;
        s.target = null;
        emit(this,'DragLeave',s,s.event);
      }
      return this;
    };
    Interaction.prototype.dispose = function() {
      if (this._disposed) return;
      this._disposed = true;
      registry.delete(this.hostElement);
      this.removeEventListener();
      this._resetCursor();
      this.cancel();
    };
    return Interaction;
  }

  function edges(rect, e, edge) {
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return '';
    return (y < edge ? 'n' : y >= rect.height - edge ? 's' : '') +
      (x < edge ? 'w' : x >= rect.width - edge ? 'e' : '');
  }

  function direction(control, e) {
    if (!control || control._options.disabled) return '';
    const o = control._options;
    const hit = edges(control.hostElement.getBoundingClientRect(), e, o.edge);
    const handles = String(o.handles).toLowerCase().split(/[\s,]+/);
    return [hit, ...hit].find(key => handles.includes(key) || handles.includes('all')) || '';
  }

  function emit(control, name, s, e) {
    const fn = control._options['on' + name];
    if (typeof fn !== 'function') return true;
    const detail = {
      control, source:s.host, proxy:s.proxy, target:name === 'DragLeave' ? control.hostElement :
        s.target ? s.target.hostElement : null,
      startX:s.start.clientX, startY:s.start.clientY, startPageX:s.start.pageX, startPageY:s.start.pageY,
      clientX:e.clientX, clientY:e.clientY, pageX:e.pageX, pageY:e.pageY,
      deltaX:e.clientX - s.start.clientX, deltaY:e.clientY - s.start.clientY,
      startWidth:s.rect.width, startHeight:s.rect.height, width:s.width, height:s.height,
      handle:s.dir, originalEvent:s.cancelEvent || e, cancel:false
    };
    return fn.call(control.hostElement, detail, s.host) !== false && !detail.cancel;
  }

  function press(e) {
    if (active || e.button !== 0 || !e.isPrimary || e.defaultPrevented) return;
    const host = e.currentTarget;
    const dir = direction(sizes.get(host), e);
    const control = dir ? sizes.get(host) : drags.get(host);
    if (!control || control._options.disabled) return;
    const o = control._options;
    const rect = host.getBoundingClientRect();
    if (!dir) {
      const handle = typeof o.handle === 'string' ? e.target.closest(o.handle) : o.handle || host;
      if (!handle || !host.contains(handle) || !handle.contains(e.target) || edges(rect,e,o.edge)) return;
      for (let parent = host.parentElement; parent; parent = parent.parentElement) {
        if (direction(sizes.get(parent), e)) return;
      }
    } else {
      e.preventDefault();
      control._resetCursor();
    }
    const doc = host.ownerDocument;
    const view = doc.defaultView;
    const s = active = {
      host, doc, view, control, dir, rect, width:rect.width, height:rect.height,
      kind:dir ? 'Resize' : 'Drag', start:e, event:e, listeners:new Control(),
      target:null, proxy:null, saved:new Map(), started:false
    };
    const listen = (node, type, fn) => s.listeners.addEventListener(node, type, fn, true);
    const same = event => event.pointerId === e.pointerId;
    listen(doc, 'pointermove', event => { if (same(event)) move(s,event); });
    listen(doc, 'pointerup', event => {
      if (!same(event)) return;
      if (s.started && (event.clientX !== s.event.clientX || event.clientY !== s.event.clientY)) move(s,event);
      finish(s,event,false);
    });
    listen(doc, 'pointercancel', event => { if (same(event)) finish(s,event,true); });
    listen(view, 'blur', event => {
      if (event.target !== view) return;
      s.cancelEvent = event;
      finish(s,s.event,true);
    });
    listen(doc, 'keydown', event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      s.cancelEvent = event;
      finish(s,s.event,true);
    });
    listen(doc, 'dragstart', event => { if (host.contains(event.target)) event.preventDefault(); });
    listen(doc, 'selectstart', event => {
      if (!dir && !s.started && o.distance > 0) return;
      if (host.contains(event.target)) event.preventDefault();
    });
    s.observer = new MutationObserver(() => {
      if (!host.isConnected || (s.target && !s.target.hostElement.isConnected)) finish(s,s.event,true);
    });
    s.observer.observe(doc, { childList:true, subtree:true });
    if (o.delay > 0) {
      s.timer = view.setTimeout(() => {
        s.timer = null;
        if (active === s && s.event !== e) move(s,s.event);
      },o.delay);
    }
  }

  //2026.12.16 by codex, Save only styles owned by this gesture so unrelated application changes survive.
  function apply(s, key, value) {
    if (!s.saved.has(key)) s.saved.set(key,s.host.style[key]);
    s.host.style[key] = value;
  }

  function shift(s, el, x, y) {
    const css = s.view.getComputedStyle(el);
    if (css.position === 'static') apply(s,'position','relative');
    const rect = el.getBoundingClientRect();
    if (x != null) apply(s,'left',((parseFloat(css.left) || 0) + x - rect.left) + 'px');
    if (y != null) apply(s,'top',((parseFloat(css.top) || 0) + y - rect.top) + 'px');
  }

  function start(s, e) {
    const { control, host, rect, doc } = s;
    const o = control._options;
    if (!emit(control,'Before' + s.kind,s,s.start) || active !== s) {
      finish(s,e,true);
      return;
    }
    const css = s.view.getComputedStyle(host);
    const px = key => parseFloat(css[key]) || 0;
    s.extraX = px('borderLeftWidth') + px('borderRightWidth') + px('paddingLeft') + px('paddingRight');
    s.extraY = px('borderTopWidth') + px('borderBottomWidth') + px('paddingTop') + px('paddingBottom');
    s.contentBox = css.boxSizing !== 'border-box';
    if (!s.dir && o.proxy) {
      const clone = o.proxy === 'clone' || o.proxy === true;
      const proxy = clone ? host.cloneNode(true) : o.proxy.call(host,host);
      if (!proxy || proxy === host || proxy.nodeType !== 1 || proxy.contains(host)) {
        throw new TypeError('Drag proxy must be a separate element.');
      }
      s.proxy = proxy;
      if (active !== s) {
        proxy.remove();
        return;
      }
      if (clone) {
        proxy.removeAttribute('id');
        proxy.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
        Object.assign(proxy.style,{ width:rect.width+'px',height:rect.height+'px',boxSizing:'border-box' });
      }
      proxy.inert = true;
      proxy.setAttribute('aria-hidden','true');
      Object.assign(proxy.style,{ position:'fixed',pointerEvents:'none',margin:'0',transition:'none' });
      if (!proxy.style.zIndex) {
        let level = 0;
        for (let el = host; el; el = el.parentElement) {
          level = Math.max(level,parseInt(s.view.getComputedStyle(el).zIndex,10) || 0);
        }
        proxy.style.zIndex = String(level + 1);
      }
      doc.body.appendChild(proxy);
    }
    s.started = true;
    s.cursor = doc.body.style.cursor;
    s.select = doc.body.style.userSelect;
    doc.body.style.cursor = s.dir ? s.dir + '-resize' : o.cursor;
    doc.body.style.userSelect = 'none';
    emit(control,'Start' + s.kind,s,s.start);
  }

  function resize(s,dx,dy) {
    const { dir,rect } = s;
    const o = s.control._options;
    const west = dir.includes('w');
    const north = dir.includes('n');
    if (west || dir.includes('e')) {
      s.width = Math.max(s.extraX,o.minWidth,Math.min(o.maxWidth,rect.width + (west ? -dx : dx)));
      if (o.autoSize !== false) apply(s,'width',(s.width - (s.contentBox ? s.extraX : 0)) + 'px');
    }
    if (north || dir.includes('s')) {
      s.height = Math.max(s.extraY,o.minHeight,Math.min(o.maxHeight,rect.height + (north ? -dy : dy)));
      if (o.autoSize !== false) apply(s,'height',(s.height - (s.contentBox ? s.extraY : 0)) + 'px');
    }
    if (o.autoSize !== false && (west || north)) {
      shift(s,s.host,west ? rect.right - s.width : null,north ? rect.bottom - s.height : null);
    }
  }

  function hit(s,e) {
    //2026.12.16 by codex, Browser hit testing accounts for clipping, scrolling and stacking contexts.
    const top = s.doc.elementsFromPoint(e.clientX,e.clientY).find(el =>
      !s.host.contains(el) && !(s.proxy && s.proxy.contains(el)));
    for (let node = top; node; node = node.parentElement) {
      const target = drops.get(node);
      if (!target || target._options.disabled || !node.getClientRects().length) continue;
      const style = s.view.getComputedStyle(node);
      if (style.visibility !== 'visible' || style.pointerEvents === 'none' ||
          (node.checkVisibility && !node.checkVisibility({opacityProperty:true,visibilityProperty:true}))) continue;
      const accept = target._options.accept;
      if (!accept || (typeof accept === 'function' ? accept.call(node,s.host,e) : s.host.matches(accept))) {
        return target;
      }
    }
    return null;
  }

  function hover(s,e) {
    const next = hit(s,e);
    if (active !== s) return;
    if (next !== s.target) {
      const old = s.target;
      s.target = null;
      if (old) emit(old,'DragLeave',s,e);
      if (active !== s || !next || next._disposed || next._options.disabled) return;
      s.target = next;
      emit(next,'DragEnter',s,e);
    }
    if (s.target && active === s) emit(s.target,'DragOver',s,e);
  }

  function move(s,e) {
    if (active !== s) return;
    s.event = e;
    if (s.timer != null) return;
    const dx = e.clientX - s.start.clientX;
    const dy = e.clientY - s.start.clientY;
    if (!s.started) {
      if (!dx && !dy) return;
      const distance = s.control._options.distance;
      if (!s.dir && distance > 0 && Math.hypot(dx,dy) < distance) return;
    }
    try {
      if (!s.started) start(s,e);
      if (active !== s) return;
      if (s.dir) {
        resize(s,dx,dy);
      } else {
        const o = s.control._options;
        const x = o.deltaX == null ? s.rect.left + dx : e.clientX + o.deltaX;
        const y = o.deltaY == null ? s.rect.top + dy : e.clientY + o.deltaY;
        if (s.proxy) {
          s.proxy.style.left = x + 'px';
          s.proxy.style.top = y + 'px';
        } else shift(s,s.host,x,y);
      }
      emit(s.control,s.kind,s,e);
      if (!s.dir && active === s) hover(s,e);
    } catch (error) {
      finish(s,e,true);
      throw error;
    }
  }

  function finish(s,e,cancel) {
    if (active !== s) return;
    active = null;
    s.listeners.removeEventListener();
    s.observer.disconnect();
    s.view.clearTimeout(s.timer);
    if (!s.started) {
      if (s.proxy) s.proxy.remove();
      return;
    }
    const o = s.control._options;
    s.doc.body.style.cursor = s.cursor;
    s.doc.body.style.userSelect = s.select;
    const restore = () => s.saved.forEach((value,key) => { s.host.style[key] = value; });
    try {
      if (cancel || (!s.dir && o.revert)) restore();
      if (cancel) {
        if (s.target) emit(s.target,'DragLeave',s,e);
        emit(s.control,'Cancel' + s.kind,s,e);
      } else {
        if (!s.dir) {
          if (s.proxy && !o.revert) {
            const rect = s.proxy.getBoundingClientRect();
            shift(s,s.host,rect.left,rect.top);
          }
          if (s.target && hit(s,e) === s.target) emit(s.target,'Drop',s,e);
          else if (s.target) emit(s.target,'DragLeave',s,e);
        }
        if (!s.control._disposed && !emit(s.control,'Stop' + s.kind,s,e)) restore();
      }
    } finally {
      if (s.proxy) s.proxy.remove();
    }
  }

  const Draggable = role(drags,{
    disabled:false, handle:null, delay:0, distance:0, edge:0, cursor:'move',
    proxy:null, revert:false, deltaX:null, deltaY:null
  });
  const Droppable = role(drops,{ disabled:false, accept:null });
  const Resizable = role(sizes,{
    disabled:false, handles:'all', edge:5, minWidth:1, minHeight:1,
    maxWidth:Infinity, maxHeight:Infinity, autoSize:true
  });
  return { Draggable, Droppable, Resizable };
}
