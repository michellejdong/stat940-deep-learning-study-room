/* Joins the borrowed demos to the chapters of this course. Runs after every demo file and before the pages. */
(() => {
  'use strict';
  const A = window.App, D = window.Demos, owner = {};
  A.units.forEach((u) => (u.demos || []).forEach((id) => { if (!owner[id]) owner[id] = u.id; }));
  D.keep(owner);
})();
