/* A colour belongs to an item within its parent row. Map palette positions,
   not RGB values, so paper and accent switches always work without a repaint. */
(() => {
  'use strict';
  const main = [1,2,3,4,5,6,7,8,9,10];
  const views = [8,6,7,2,5,4,10,3,1,9];
  const sections = [3,4,6,2,5,8,1,9,10,7];
  const lectures = [2,5,4,6,1,7,3,8,9,10];
  const item = (order, index=0) => ({order, tone:order[index % order.length]});

  // Alternate even and odd slots, so no item stays in its old position.
  // Skip starts that match the selected parent or copy an earlier menu.
  const walk = [1,4,9,6,3,0,7,2,5,8];
  const parents = new WeakMap([[views,main],[sections,views],[lectures,sections]]);
  function repeats(order, next) {
    for (let row = order; row; row = parents.get(row)) {
      if (row[0]===next[0] && row[1]===next[1] && row[2]===next[2]) return true;
    }
    return false;
  }
  function branch({order,tone}, variant=0) {
    let next;
    for (let i=0; i<5; i++) {
      const offset = 2*(variant+i);
      if (order[(1+offset)%10] === tone) continue;
      next = walk.map(index => order[(index+offset)%10]);
      if (!repeats(order,next)) break;
    }
    parents.set(next,order);
    return next;
  }
  const root = item(main);
  const extras = branch(root,3);
  const lecture = index => item(lectures,index).tone;
  window.HydroTones = {lecture, branch, main, views, sections, lectures};
  if (typeof document === 'undefined') return;

  const one = selector => document.querySelector(selector);
  const all = selector => document.querySelectorAll(selector);
  const assigned = new WeakMap();
  const active = '[aria-current=step],[aria-current=page],[aria-pressed=true],.active,.current,:checked';
  function assign(el, info) {
    if (!el || !info) return;
    assigned.set(el, info);
    const value = 'var(--cycle-' + info.tone + ')';
    if (el.style.getPropertyValue('--seq') !== value) el.style.setProperty('--seq',value);
  }
  function owner(el, fallback=root) {
    for (let p=el; p; p=p.parentElement) if (assigned.has(p)) return assigned.get(p);
    return fallback;
  }
  const of = (selector,fallback) => owner(one(selector),fallback);
  function paint(nodes, order, fallback=root) {
    let selected;
    nodes.forEach((el,i) => {
      const info = item(order,i);
      assign(el,info);
      if (!selected && el.matches(active)) selected = info;
    });
    return selected || (nodes.length ? item(order) : fallback);
  }
  function row(container, match, parent, variant=0, fixed) {
    const el = typeof container === 'string' ? one(container) : container;
    if (!el) return parent;
    const nodes = [...el.children].filter(child => child.matches(match));
    if (!nodes.length) return parent;
    return paint(nodes, fixed || branch(parent,variant), parent);
  }
  function groups(containers, match, fallback, variant=0) {
    for (const el of all(containers)) row(el,match,owner(el,fallback),variant);
  }

  function course() {
    const view = row('#course-views nav','button',of('#study-mode'),0,views);
    assign(one('.g-meta > span:not(.g-lecture)'),view);
    assign(one('#syllabus-toggle'),item(views,5));
    // References keep their identity across the two views, filters and widths.
    row('#syllabus','.g-group',item(views),0,sections);
    paint(all('#g-select optgroup'),sections);
    paint(all('#g-select option'),lectures);
    const current = row('#syllabus','[data-unit]',item(sections),0,lectures);
    assign(one('#capstone'),assigned.get(one('#syllabus [data-unit]:last-child')));
    row('#g-steps','.g-step',current,0);
    groups('.g-text','details',current,2);
    groups('.g-actions','a,button',current,1);
    assign(one('.g-topics'),item(branch(current,3)));
    groups('.g-topics > div','button',current,2);
    groups('.g-choices','button',current,4);
    const stage = row('#steps','button',item(views,2),1);
    const object = row('.objects','button',stage,2);
    row('.calculus','.row',object,3);
  }

  function editor(parent) {
    row('.bench-head','button',parent,2);
    const pane = row('#bench-nav','button',parent,3);
    const source = row('#collection','option',pane,1);
    const task = row('#choices','button',source,2);
    row('#prompt','details',task,3);
    groups('#prompt .math-lines','code',task,2);
    groups('#prompt > details:last-of-type','p:not(:last-of-type)',task,4);
    const lab = one('#lab-mode[aria-pressed=true],#board-mode[aria-pressed=true]') ? parent : pane;
    row('.fb-left','button',lab,1);
    row('.fb-zoom','button',lab,4);
    const integral = row('#integrals','button',lab,4);
    for (const [i,links] of all('#workbench .topic-links').entries()) {
      row(links,'button',owner(links,links.closest('#prompt') ? task : lab),i);
    }
    row('#tools .tool-line','button',lab,2);
    row('#methods-action','button',lab,1);
    row('#methods-grid','section',integral,4);
    row('#sliders','label',lab,3);
    assign(one('#example-list'),lab);
    assign(one('#compact-system'),lab);
    paint(all('#origin-bounds,#practice-limits,#companion > details,#examples,#ranges'),branch(lab,0));
    groups('#companion > details','.rule-name',lab,3);
    groups('#guide','p',lab,0);
    groups('#guide','button',lab,2);
    groups('#presets','button',lab,1);
    groups('#ranges','label',lab,4);
    const system = row('#systems','button',lab,3);
    row('#orders','button',system,4);
    row('#xyz-order','option',system,4);
    row('#cut-zoom','button',system,1);
    const mode = row('#graph-modes','button',lab,1);
    row('#graph-zoom','button',mode,0);
  }

  function atlas() {
    const selected = row('.bar .modes','button',root,0,main);
    paint(all('#extras-list > :is(a,details)'),extras);
    row('#lecture-menu','div',of('#lecture-pick'),2);
    row('#results','.result',selected,2);
    const region = row('#shortcuts','button',of('#sheet-mode'),2);
    row('#zooms','button',region,3);
    row('#route-bar nav','button',region,4);
    course();
    editor(selected);
    const source = row('#bk-sources','button',of('#bank-mode'),3);
    row('#bk-list','.bk-entry',source,1);
    row('#bk-symbols','button',source,2);
    row('#bk-examples','button',source,4);
    row('#bk-order','option',source,0);
    const view = row('#bk-views','button',source,3);
    row('#bk-steps','.bk-step',view,2);
    row('#bk-steps','.bk-entry',view,0);
    row('#bk-similar','.bk-entry',view,1);
    return selected;
  }

  function notebook() {
    const top = row('.top-actions','button',item(extras,7),2);
    const actions = row('.page-head .actions','button',top,3);
    const level = row('.levels','button',actions,1);
    const domain = row('#domain-filters','button',level,0);
    const filter = row('#filters','button',domain,4);
    row('#examples','button',filter,1);
    groups('.relation-list,.zoom','button',level,3);
    const graph = row('.study-graph-modes','button',of('#study-graph-btn'),2);
    row('.study-graph-filters','label',graph,4);
    row('#study-results','p',graph,1);

    row('#library-items','.library-row',of('#library-btn'),2);
    const search = row('.search-filters','label',of('#search-btn'),0);
    row('#search-results','.practice-option',search,1);
    const sources = of('#sources-btn');
    row('#course-list','details',sources,1);
    row('#material-groups','details',sources,3);
    groups('.material-group,.course-toc','button,details',sources,4);
    groups('.source-entry','button,details',sources,0);
    groups('.lesson-note','button',sources,4);
    groups('.source-entry > .author-actions,.source-actions','a,button',sources,2);
    groups('.lesson-note ol,.material-group :is(ol,ul)','li',sources,1);

    const practice = row('.practice-filters','label',of('#practice-btn'),3);
    const catalog = row('#practice-list','section',practice,0);
    groups('.practice-catalog-items','li',catalog,2);
    groups('.practice-work','details',catalog,4);
    groups('.practice-paths,.solver-actions','button',catalog,1);
    groups('.test-questions,.collection-list','*',catalog,3);
    groups('.numbered-task-list,#article-numbered-list','.practice-option',catalog,0);
    const method = row('#methods-results','.practice-option',of('#methods-btn'),3);
    groups('.method-sections','*',method,2);
    groups('.method-block :is(ol,ul)','li',method,1);
    groups('.method-examples','article',method,4);
    groups('.reading-flow,.reading-sources ul,.inspector-proof ol,.practice-relation-proof','li',filter,2);
    groups('.direct-relations ul,#properties-list,#proof-steps','li',filter,4);
    groups('.line-tools,.bundle-fragments','button',actions,0);
    groups('.hierarchy,#author-inputs,.editor-exercise,#edge-form','label,details',of('#new-concept'),2);
    return filter;
  }

  function control() {
    const mode = row('.control-switch','a',item(extras,6),0);
    const variant = row('#control-variant','option',mode,1);
    assign(one('#control-heading'),variant);
    row('.control-docs','li,a',mode,3);
    row('.control-form','.control-card',variant,2);
    return mode;
  }

  function update() {
    const page = one('.bar .modes') ? atlas() : one('.control-switch') ? control() : notebook();
    groups('.reading-tags','li',page,3);
    const tab = row('.hb-nav','button',of('[data-handbook]'),4);
    row('.hb-scroll','.hb-section',tab,1);
    groups('.hb-section tbody','tr',tab,3);
    // Include dynamically populated menus not handled by a dedicated row.
    for (const select of all('select:not(#g-select,#collection,#bk-order,#xyz-order,#control-variant)')) {
      const parent = owner(select,page);
      row(select,'option,optgroup',parent,2);
      for (const group of select.querySelectorAll('optgroup')) row(group,'option',owner(group),1);
    }
  }
  // Renderers replace groups on navigation, search and filtering. Ignore
  // drawings, maths and text-only updates. Never observe our own styles.
  function relevant(change) {
    const {target,attributeName,oldValue} = change;
    if (attributeName) return target.getAttribute(attributeName) !== oldValue;
    const hasItems = [...change.addedNodes,...change.removedNodes].some(
      n => n.nodeType === 1 && !(n instanceof SVGElement)
    );
    return hasItems && !target.closest('svg,.katex,#fb-world,#fb-dialog,#g-art,#drawing,.bk-figure,.lily-art,#readout,#now-band');
  }
  function start() {
    update();
    let pending = false;
    function schedule() {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; update(); });
    }
    new MutationObserver(changes => {
      if (!pending && changes.some(relevant)) schedule();
    }).observe(document.body,{subtree:true,childList:true,attributeOldValue:true,
      attributeFilter:['aria-pressed','aria-current','aria-selected','open']});
    document.addEventListener('change',schedule);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();
