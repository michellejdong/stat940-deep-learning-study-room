/* The class wiki of Winter 2025: about 416 exercises with solutions, and notes by topic, written by the students of
   that term. This site does not carry their text. It reads a copy that you bring in (the wiki's own source text),
   finds each exercise in it, and shows it here with its formulas drawn. */
(() => {
  'use strict';
  const A = window.App, h = A.h, T = A.files;
  const W = A.wiki = { data: null, loading: null };
  const TAGS = [['perceptron', /perceptron/], ['activation functions', /relu|sigmoid|tanh|leaky|gelu|softplus|activation function/], ['XOR', /\bxor\b/], ['linear separability', /separab/], ['backpropagation', /backprop|chain rule/], ['gradient descent', /gradient descent/], ['stochastic gradients', /stochastic gradient|\bsgd\b|mini-?batch/], ['momentum', /momentum/], ['Adam and adaptive steps', /\badam\b|rmsprop|adagrad/], ['learning rate', /learning rate|step size/], ['curvature and Hessian', /hessian|newton|second-order|condition number/], ['saddle points', /saddle/], ['Stein risk estimate', /stein|\bsure\b/], ['bias and variance', /bias.{0,14}variance/], ['weight decay', /weight decay|ridge|l2 regular|\\ell_2|tikhonov/], ['L1 and sparsity', /lasso|l1 regular|sparsity|sparse/], ['early stopping', /early stopping/], ['data augmentation', /augmentation/], ['label smoothing', /label smoothing/], ['dropout', /dropout/], ['batch normalization', /batch ?norm/], ['layer and group norm', /layer ?norm|group ?norm|instance ?norm/], ['initialization', /initializ|xavier|glorot/], ['vanishing or exploding gradients', /vanish|explod/], ['gradient clipping', /clipping/], ['convolution', /convolution|conv layer|kernel size|\bfilters?\b/], ['pooling', /pooling/], ['receptive field', /receptive field/], ['shapes and parameter counts', /output (size|shape|dimension)|number of parameters|parameter count|how many parameters/], ['residual networks', /resnet|residual|skip connection/], ['recurrent networks', /recurrent|\brnns?\b/], ['backpropagation through time', /through time|bptt/], ['LSTM', /lstm/], ['GRU', /\bgru\b/], ['echo state networks', /echo state|reservoir/], ['sequence to sequence', /seq2seq|sequence-to-sequence|encoder.decoder/], ['attention', /attention/], ['positional encoding', /positional/], ['Transformer', /transformer/], ['BERT', /\bbert\b|masked language/], ['GPT', /\bgpt\b|autoregressive|next.token|causal mask/], ['softmax and cross-entropy', /softmax|cross.entropy/], ['KL divergence', /kl.divergence|kullback/], ['variational autoencoder', /variational autoencoder|\bvaes?\b|elbo|evidence lower/], ['reparameterization', /reparam/], ['GAN', /\bgans?\b|generative adversarial|discriminator/], ['mode collapse', /mode collapse/], ['diffusion models', /diffusion|ddpm|denois/], ['policy gradient', /policy gradient|reinforce algorithm/], ['RLHF and alignment', /rlhf|human feedback|reward model|\bppo\b|\bdpo\b|preference/], ['graph Laplacian', /laplacian/], ['spectral methods', /spectral|chebyshev|graph fourier/], ['graph convolutional network', /\bgcns?\b|graph convolution/], ['graph attention', /graph attention|\bgat\b/], ['message passing', /message passing|aggregat/], ['VC dimension', /vc.dimension|vc dim|shatter/], ['PAC learning', /\bpac\b|sample complexity/], ['generalization bounds', /generalization (bound|error|gap)|rademacher|uniform convergence|hoeffding/], ['universal approximation', /universal approx/], ['Performer and kernels', /performer|random feature|\bkernel trick|kernel function/]];
  const KINDS = [['proof', /\bprove\b|show that|\bderive\b|derivation/], ['calculation', /compute|calculate|evaluate|find the value|numerical/], ['coding', /implement|python|numpy|pytorch|\bcode\b|program/], ['concept', /explain|why |discuss|compare|describe|what is|intuition/]];
  W.KINDS = KINDS.map((k) => k[0]);

  // A saved web page instead of the source text: take the text out of it and turn the page's own marks back into wiki marks.
  const fromHtml = (html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html'), root = doc.querySelector('#mw-content-text .mw-parser-output') || doc.querySelector('#mw-content-text') || doc.body; let out = '';
    const walk = (n) => { n.childNodes.forEach((c) => {
      if (c.nodeType === 3) { out += c.nodeValue.replace(/\[math\]\s*(?:\\displaystyle\s*\{)?/g, '<math>').replace(/\}?\s*\[\/math\]/g, '</math>'); return; }
      if (c.nodeType !== 1) return; const t = c.tagName;
      if (t === 'SCRIPT' || t === 'STYLE' || c.classList.contains('mw-editsection') || c.id === 'toc') return;
      if (/^H[2-5]$/.test(t)) { const eq = '='.repeat(+t[1]); out += '\n' + eq + ' ' + c.textContent.replace(/\[edit\]/g, '').trim() + ' ' + eq + '\n'; return; }
      if (t === 'P' || t === 'DIV') { out += '\n'; walk(c); out += '\n'; return; }
      if (t === 'LI') { out += '\n' + (c.parentElement.tagName === 'OL' ? '# ' : '* '); walk(c); return; }
      if (t === 'B' || t === 'STRONG') { out += "'''"; walk(c); out += "'''"; return; }
      if (t === 'I' || t === 'EM') { out += "''"; walk(c); out += "''"; return; }
      if (t === 'PRE') { out += '\n<pre>' + c.textContent + '</pre>\n'; return; }
      if (t === 'BR') { out += '\n'; return; }
      if (t === 'IMG') { out += '[[File:figure]]'; return; }
      walk(c);
    }); };
    walk(root); return out;
  };
  W.parse = (raw) => {
    if (/<html|<!doctype/i.test(raw.slice(0, 2000))) raw = fromHtml(raw);
    const lines = raw.split('\n'), heads = [];
    lines.forEach((l, i) => { const m = l.match(/^==([^=].*?)==\s*$/); if (m) heads.push([i, m[1].trim()]); });
    const ex = {}, notes = [], seen = {};
    heads.forEach(([li, title], k) => {
      const end = k + 1 < heads.length ? heads[k + 1][0] : lines.length, body = lines.slice(li + 1, end), m = title.replace(/\*/g, '').trim().match(/^Exercise\s+(\d+)\.(\d+)$/i);
      if (!m) { if (!/^Notes on Exercises$/i.test(title)) notes.push({ title, body: body.join('\n').trim() }); return; }
      const id = m[1] + '.' + m[2]; seen[id] = (seen[id] || 0) + 1; const key = seen[id] > 1 ? id + '_' + seen[id] : id;
      const qi = body.findIndex((l) => /^={3,4}\s*Questions?\s*:?\s*={3,4}/i.test(l)), si = body.findIndex((l, j) => j > qi && /^={3,4}\s*(Solution|Answer|Proof)[^=]{0,24}={3,4}/i.test(l));
      const headEnd = qi >= 0 ? qi : si >= 0 ? si : 0, head = body.slice(0, headEnd).join('\n');
      let q = qi >= 0 ? body.slice(qi + 1, si > qi ? si : body.length) : si >= 0 ? body.slice(0, si) : body, s = si >= 0 ? body.slice(si + 1) : [];
      const strip = (arr) => arr.join('\n').replace(/<\/?div[^>]*>/gi, '').replace(/^\s*(?:<b>|''')?\s*(Level|Exercise Types?|References?)\s*:?(?:<\/b>|''')?:?.*$/gim, (all, w) => (/^ref/i.test(w) ? all : '')).replace(/Each exercise you contribute should fall into one of the following categories:[\s\S]*?Copied:[^\n]*\n/, '').trim();
      const qt = strip(q), stt = strip(s), text = (qt + ' ' + stt.slice(0, 400)).toLowerCase();
      ex[key] = { id, q: qt, s: stt, lv: ((head + '\n' + q.slice(0, 6).join('\n')).match(/Level:?\s*(?:<\/b>|<\/strong>|''')?\s*:?\s*(\*+)/i) || [])[1] || '', tags: TAGS.filter((t) => t[1].test(text)).map((t) => t[0]).slice(0, 5), kinds: KINDS.filter((t) => t[1].test(qt.toLowerCase())).map((t) => t[0]) };
    });
    return { ex, notes, n: Object.keys(ex).length };
  };
  W.load = () => W.loading || (W.loading = (async () => {
    const blob = await T.blob('wiki'); let text = blob ? await blob.text() : null;
    if (text) { const d = W.parse(text); if (d.n >= 20) W.data = d; }
    if (!W.data) W.loading = null; // nothing yet: look again next time (the pointer to your copy can arrive later, with your saved progress)
    return W.data;
  })());
  W.bring = async (file) => {
    const text = await file.text(), d = W.parse(text);
    if (d.n < 20) return { ok: false, n: d.n };
    await T.add('wiki', new File([text], 'wiki.txt', { type: 'text/plain' })); W.data = d; W.loading = Promise.resolve(d);
    return { ok: true, n: d.n, notes: d.notes.length };
  };
  W.forget = async () => { await T.remove('wiki'); W.data = null; W.loading = null; };

  /* ---------- drawing wiki text: formulas with KaTeX, lists, bold, code. Everything else is shown as plain text. ---------- */
  const ENT = { '&nbsp;': ' ', '&lt;': '<', '&gt;': '>', '&amp;': '&', '&quot;': '"', '&ndash;': '–', '&mdash;': '—', '&times;': '×', '&rarr;': '→', '&le;': '≤', '&ge;': '≥' };
  const INL = /<math[^>]*>([\s\S]*?)<\/math>|'''''(.+?)'''''|'''(.+?)'''|''(.+?)''|<(b|strong|i|em|code|sub|sup|u)>([\s\S]*?)<\/\5>|\[\[(?:File|Image):[^\]]*\]\]|\[(https?:\/\/[^\s\]]+)\s*([^\]]*)\]|<br\s*\/?>|<\/?(?:span|center|p|font|big|small|nowiki|blockquote)[^>]*>|&[a-z]+;/gi;
  const inline = (str) => {
    const f = document.createDocumentFragment(), re = new RegExp(INL.source, 'gi'); let last = 0, m;
    while ((m = re.exec(str))) {
      if (m.index > last) f.append(str.slice(last, m.index));
      const t = m[0];
      if (m[1] != null) f.append(A.tex(m[1].trim().replace(/^\\displaystyle\s*/, ''), /\\begin\{(align|aligned|gather|cases|bmatrix|pmatrix|array|matrix|equation)/.test(m[1])));
      else if (m[2] != null) f.append(h('strong', null, h('em', null, inline(m[2]))));
      else if (m[3] != null) f.append(h('strong', null, inline(m[3])));
      else if (m[4] != null) f.append(h('em', null, inline(m[4])));
      else if (m[5]) f.append(h(/^(b|strong)$/i.test(m[5]) ? 'strong' : /^(i|em)$/i.test(m[5]) ? 'em' : m[5].toLowerCase(), null, inline(m[6])));
      else if (/^\[\[/.test(t)) f.append(h('span', { class: 'wk-fig' }, '(a figure: see it on the wiki)'));
      else if (m[7]) f.append(h('a', { href: m[7], target: '_blank', rel: 'noopener noreferrer' }, m[8] || 'link'));
      else if (/^<br/i.test(t)) f.append(h('br'));
      else if (t[0] === '&') f.append(ENT[t.toLowerCase()] || t);
      last = m.index + t.length;
    }
    if (last < str.length) f.append(str.slice(last));
    return f;
  };
  W.render = (text) => {
    const box = h('div', { class: 'wk' }), lines = String(text || '').replace(/<\/?div[^>]*>/gi, '').split('\n'); let i = 0, para = [];
    const flush = () => { const s = para.join(' ').trim(); para = []; if (!s) return; const only = s.match(/^<math[^>]*>([\s\S]*?)<\/math>[.,;]?$/i); if (only) box.append(h('div', { class: 'eq' }, A.tex(only[1].trim(), true))); else box.append(h('p', null, inline(s))); };
    while (i < lines.length) {
      const l = lines[i], t = l.trim(); let m;
      if (!t) { flush(); i++; continue; }
      if ((m = t.match(/^<(pre|syntaxhighlight|source)[^>]*>/i))) { flush(); const tag = m[1].toLowerCase(), code = [t.replace(m[0], '')]; while (!new RegExp('</' + tag + '>', 'i').test(code[code.length - 1]) && i + 1 < lines.length) code.push(lines[++i]); const src = code.join('\n').replace(new RegExp('</' + tag + '>[\\s\\S]*$', 'i'), '').replace(/^\n/, ''); box.append(h('pre', { class: 'hl codeblock', html: /def |import |print\(|np\./.test(src) ? A.hl(src) : null }, /def |import |print\(|np\./.test(src) ? null : src)); i++; continue; }
      if ((m = t.match(/^(={3,5})\s*(.*?)\s*\1$/))) { flush(); box.append(h(m[1].length <= 3 ? 'h3' : 'h4', null, inline(m[2]))); i++; continue; }
      if (/^\{\|/.test(t)) { flush(); const rows = []; let row = null; i++; while (i < lines.length && !/^\|\}/.test(lines[i].trim())) { const s = lines[i].trim(); if (/^\|-/.test(s)) row = null; else if (/^[|!]/.test(s) && !/^\|\+/.test(s)) { if (!row) { row = []; rows.push(row); } s.slice(1).split(/\|\||!!/).forEach((c) => row.push([s[0] === '!', c.replace(/^[^|]*\|(?!\|)/, '').trim()])); } i++; } i++; if (rows.length) box.append(h('div', { class: 'tablewrap' }, h('table', null, rows.map((r) => h('tr', null, r.map(([hd, c]) => h(hd ? 'th' : 'td', null, inline(c)))))))); continue; }
      if (/^[*#:]/.test(t)) { flush(); const ord = t[0] === '#', list = h(ord ? 'ol' : 'ul', { class: t[0] === ':' ? 'wk-indent' : null }); while (i < lines.length && lines[i].trim()[0] === t[0]) { list.append(h('li', null, inline(lines[i].trim().replace(/^[*#:]+\s*/, '')))); i++; } box.append(list); continue; }
      if (/^-{4,}$/.test(t)) { flush(); box.append(h('hr')); i++; continue; }
      para.push(t); i++;
    }
    flush();
    return box;
  };
})();
