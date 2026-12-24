// Fixes what the stylesheets do not name. Gmail renames its classes often, so instead of
// listing every one, this looks at what an element actually paints: light surfaces and
// lines, dark text, and black icons are marked with data-g24-fix, and theme.css recolors the marks.
(() => {
  'use strict';
  const root = document.documentElement;
  const BUDGET = 5; // ms of work per frame
  // Messages and the compose editor are handled as a whole by mail.css. Labels keep the
  // colors people gave them.
  const SKIP = '.a3s, .editable, iframe, script, style, link, [data-g24-backdrop], [data-g24-trail], .at, .av, .hN';
  const ICON = /gstatic\.com\/((ui\/v1|images)\/icons|s\/i)\//;
  const PICTURE = /yellow|red\d|blue\d|green\d|logo|lockup|density|profile_|spinner|loading/i;

  function parse(color) {
    const channels = (color.match(/[\d.]+/g) || []).map(Number);
    if (!/^rgba?\(/.test(color) || channels.length < 3) return null;
    const [r, g, b, a = 1] = channels;
    return { a, light: (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255, chroma: Math.max(r, g, b) - Math.min(r, g, b) };
  }
  const isIcon = url => ICON.test(url) && !PICTURE.test(url);

  // Icons can be judged again at any time: their mark does not change the image.
  function iconMarks(node, style) {
    const marks = [];
    // Larger images are illustrations, not icons.
    const bare = !node.textContent.trim() && !node.querySelector('img, svg, iframe') && !(node.offsetWidth > 56);
    if (bare && (isIcon(style.backgroundImage) || (node.localName === 'img' && isIcon(node.src)))) marks.push('icon');
    if (node.localName !== 'img') for (const side of ['before', 'after']) {
      const part = getComputedStyle(node, '::' + side);
      if (isIcon(part.backgroundImage)) marks.push(side);
    }
    return marks;
  }
  // A color that is already marked shows the corrected value, so only unmarked ones are
  // judged. Elements are looked at again when Gmail restyles them, as a bar that turns
  // white once the list scrolls has nothing to correct before that.
  function colorMarks(node, style, marks) {
    const has = (...names) => names.some(name => marks.includes(name));
    if (node instanceof SVGElement) {
      const fill = parse(style.fill);
      if (!has('fill') && fill && fill.a > 0.3 && fill.light < 0.42 && fill.chroma < 50) marks.push('fill');
      return marks;
    }
    const background = parse(style.backgroundColor);
    if (!has('surface', 'tint', 'mask') && background && background.a > 0.4 && (!node.style.backgroundColor || background.light > 0.95)) {
      if (style.maskImage && style.maskImage !== 'none') { if (background.light < 0.42) marks.push('mask'); }
      else if (background.light > 0.6) marks.push(background.chroma > 48 ? 'tint' : 'surface');
    }
    for (const side of ['before', 'after']) {
      if (has('over-' + side)) continue;
      const part = getComputedStyle(node, '::' + side), paint = parse(part.backgroundColor);
      if (part.content !== 'none' && paint && paint.a > 0.4 && paint.light > 0.6 && paint.chroma < 48) marks.push('over-' + side);
    }
    if (!has('line')) for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
      const line = parse(style[`border${side}Color`]);
      if (parseFloat(style[`border${side}Width`]) && line && line.a > 0.3 && line.light > 0.35 && line.chroma < 48) { marks.push('line'); break; }
    }
    const text = parse(style.color);
    if (!has('text', 'dim', 'link') && text && text.a > 0.3 && text.light < 0.45 && !node.style.color) marks.push(text.chroma > 60 ? 'link' : text.light < 0.3 ? 'text' : 'dim');
    return marks;
  }
  // Pictures that load late change what covers a message, and a folder row that narrows
  // means the sidebar collapsed: a new size is a new look.
  const resized = new ResizeObserver(entries => {
    for (const { target } of entries) single.add(target.matches('.a3s') ? target : target.querySelector('.bsU') ?? target);
    schedule();
  });
  // The collapsed sidebar has room for about four characters: 3,680 becomes 3.6k.
  function shorten(text) {
    const digits = text.replace(/[^\p{Nd}]/gu, '');
    if (digits.length < 4 || !/^[\p{Nd}\s.,٬'’]+$/u.test(text)) return text;
    return digits.slice(0, -3) + (digits.length === 4 ? '.' + digits[1] : '') + 'k';
  }
  function inspect(node, writes) {
    if (node.matches('.bsU')) {
      const row = node.closest('.TO');
      if (row) resized.observe(row);
      writes.push([node, 'data-g24-count', shorten(node.textContent.trim()) || null],
        [node, 'data-g24-rail', row && row.offsetWidth < 60 ? '' : null]);
    }
    const style = getComputedStyle(node);
    const old = node.getAttribute('data-g24-fix');
    const icons = node instanceof SVGElement ? [] : iconMarks(node, style);
    const colors = colorMarks(node, style, (old ?? '').split(' ').filter(mark => !['', 'icon', 'before', 'after', 'sticky'].includes(mark)));
    const sticky = style.position === 'sticky' ? ['sticky'] : [];
    const next = [...colors, ...icons, ...sticky].join(' ');
    if (next !== (old ?? '')) writes.push([node, 'data-g24-fix', next]);
  }

  // Newsletters paint their empty space white. Clear it from the outside in, and stop at the
  // first real color or picture, so a white button on a blue banner keeps its white.
  function clearBlank(body, writes) {
    const pending = [...body.children];
    for (let seen = 0; pending.length && seen < 800; seen++) {
      const node = pending.pop();
      if (!node.hasAttribute('data-g24-clear')) {
        const style = getComputedStyle(node), background = parse(style.backgroundColor);
        if (style.backgroundImage !== 'none') continue;
        if (background && background.a > 0.05) {
          if (background.light < 0.9 || background.chroma > 16) continue;
          writes.push([node, 'data-g24-clear', '']);
        }
      }
      pending.push(...node.children);
    }
  }
  // Copied mail must not carry the marks or the pointer along: take them off until the copy is made.
  addEventListener('copy', () => {
    const cleared = document.querySelectorAll('[data-g24-clear]');
    for (const node of cleared) node.removeAttribute('data-g24-clear');
    root.setAttribute('data-g24-copying', '');
    setTimeout(() => {
      for (const node of cleared) node.setAttribute('data-g24-clear', '');
      root.removeAttribute('data-g24-copying');
    });
  }, true);
  // Dragged text is already written out when this runs, so clean the result instead.
  addEventListener('dragstart', event => {
    const html = event.dataTransfer?.getData('text/html');
    if (html?.includes('g24') || html?.includes('cursor: url(')) {
      event.dataTransfer.setData('text/html', html.replace(/ data-g24-[\w-]+="[^"]*"/g, '').replace(/cursor: url\([^)]*\)[^;"]*;? ?/g, ''));
    }
  }, true);

  // Inverting an email that is already dark would turn it light, so those are left alone.
  function inspectMail(body, writes) {
    resized.observe(body);
    const total = body.offsetWidth * body.offsetHeight;
    if (!total) return;
    let dark = false;
    for (const part of [...body.querySelectorAll('table, td, div')].slice(0, 80)) {
      if (part.offsetWidth * part.offsetHeight < total * 0.5) continue;
      const background = parse(getComputedStyle(part).backgroundColor);
      if (background && background.a > 0.6) dark = background.light < 0.3;
    }
    clearBlank(body, writes);
    if (body.hasAttribute('data-g24-dark') !== dark) writes.push([body, 'data-g24-dark', dark ? '' : null]);
  }

  const queue = [];
  let single = new Set(), frame = 0;
  // A class can also restyle what is inside the element, at once or through a transition.
  // Look at the nearest parts now, and at everything once transitions are over. List rows
  // change class on every hover and have fixed rules in theme.css, so they skip this.
  const restyled = new Set();
  let settle = 0;
  function near(node, limit = 40) {
    const parts = [node];
    for (let i = 0; i < parts.length && parts.length < limit; i++) for (const child of parts[i].children) if (!child.matches(SKIP)) parts.push(child);
    for (const part of parts) single.add(part);
  }
  function again(node) {
    if (node.closest('tr')) return void single.add(node);
    near(node);
    restyled.add(node);
    clearTimeout(settle);
    settle = setTimeout(() => {
      for (const root of restyled) if (root.isConnected && ![...restyled].some(other => other !== root && other.contains(root))) queue.push(root);
      restyled.clear();
      schedule();
    }, 350);
  }
  function add(node) {
    if (node.nodeType !== 1 || !root.hasAttribute('data-g24')) return;
    // A message can be filled in after it is added, so check it again from inside.
    const mail = node.closest('.a3s');
    if (mail) single.add(mail);
    else if (!node.closest(SKIP) || node.matches(SKIP)) queue.push(node);
    schedule();
  }
  function schedule() { if (!frame && (queue.length || single.size)) frame = requestAnimationFrame(work); }
  function visit(node, writes) {
    if (node.matches('.a3s')) inspectMail(node, writes);
    else if (!node.matches(SKIP)) inspect(node, writes);
  }
  let walker = null;
  function work() {
    frame = 0;
    const end = performance.now() + BUDGET, writes = [];
    // All reading comes before all writing, so styles are resolved once per frame.
    for (const node of single) {
      single.delete(node);
      if (node.isConnected) visit(node, writes);
      if (performance.now() > end) break;
    }
    while (performance.now() < end && (walker || queue.length)) {
      if (!walker) {
        const start = queue.shift();
        if (!start.isConnected) continue;
        visit(start, writes);
        if (start.matches(SKIP)) continue;
        walker = document.createTreeWalker(start, NodeFilter.SHOW_ELEMENT, node => {
          if (!node.matches(SKIP)) return NodeFilter.FILTER_ACCEPT;
          if (node.matches('.a3s')) single.add(node);
          return NodeFilter.FILTER_REJECT;
        });
      }
      // Gmail removed the part being walked: start over, or the rest would be skipped.
      if (!walker.currentNode.isConnected) {
        if (walker.root.isConnected) queue.push(walker.root);
        walker = null;
        continue;
      }
      const node = walker.nextNode();
      if (node) inspect(node, writes);
      else walker = null;
    }
    for (const [node, name, value] of writes) value === null ? node.removeAttribute(name) : node.setAttribute(name, value);
    if (walker || queue.length || single.size) frame = requestAnimationFrame(work);
  }

  function start() {
    new MutationObserver(records => {
      if (!root.hasAttribute('data-g24')) return;
      for (const record of records) {
        const parent = record.target.nodeType === 1 ? record.target : record.target.parentElement;
        if (record.type !== 'attributes' && parent?.matches('.bsU')) single.add(parent);
        if (record.type === 'attributes') { if (!record.target.closest(SKIP)) again(record.target); }
        else for (const node of record.addedNodes) add(node);
      }
      schedule();
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
    // Bars that stick can be restyled by scrolling alone, without any change to the page.
    let scrolled = 0;
    addEventListener('scroll', () => {
      scrolled ||= setTimeout(() => {
        scrolled = 0;
        if (!root.hasAttribute('data-g24')) return;
        for (const bar of document.querySelectorAll('[data-g24-fix~="sticky"]')) near(bar);
        schedule();
      }, 100);
    }, { passive: true, capture: true });
    add(document.body);
    // Turning the theme on later: check the whole page once its colors have settled.
    new MutationObserver(() => { if (root.hasAttribute('data-g24')) setTimeout(() => add(document.body), 400); })
      .observe(root, { attributes: true, attributeFilter: ['data-g24'] });
  }
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
