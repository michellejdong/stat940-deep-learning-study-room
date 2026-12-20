/* Which plot belongs to which glossary term, and the page that shows all the plots of a chapter.
   A term either has a plot of its own (eqlab-e.js, eqlab-f.js) or points to the plot of an equation that shows it. */
(() => {
  'use strict';
  const A = window.App, L = window.EqLab, M = L.M, f = L.fmt, clamp = M.clamp, h = A.h, ic = A.ic;

  /* one more small plot: the readout of a graph */
  L.add('d:readout', {
    name: 'One vector for the whole graph', wide: true, grab: true,
    hint: 'Drag the node features, then press "Shuffle the nodes". The bars change places, but the readout on the right does not move: a sum, a mean or a maximum does not care in which order the nodes are listed, and neither should a prediction about the graph.',
    o: { op: ['Readout', [['sum', 'Sum'], ['mean', 'Mean'], ['max', 'Maximum']], 'sum'] },
    b: [['Shuffle the nodes', (p, d) => { d.h = d.h.map((v, i) => [v, d.id[i], Math.sin(i * 12.9898 + d.k * 78.233)]).sort((x, y) => x[2] - y[2]); d.id = d.h.map((q) => q[1]); d.h = d.h.map((q) => q[0]); d.k++; }]],
    init: () => ({ h: [0.9, -0.4, 0.3, 1.2, -0.8, 0.5], id: [1, 2, 3, 4, 5, 6], k: 1 }),
    draw(g, p, d) {
      const n = d.h.length, out = p.op === 'sum' ? M.sum(d.h) : p.op === 'mean' ? M.mean(d.h) : Math.max(...d.h), all = [M.sum(d.h), M.mean(d.h), Math.max(...d.h)], top = Math.max(2, ...all.map(Math.abs)) * 1.15;
      g.frame({ box: [0, 0, 0.64, 1], x: [0, n], y: [-1.5, 1.5], cats: d.id.map((v) => 'node ' + v), title: 'feature of each node (drag)', yt: [-1, 0, 1] }).bars(d.h, { c: (v, i) => (d.id[i] - 1) % 4, gap: 0.4 });
      d.h.forEach((v, i) => g.handle('h' + i, i + 0.5, v, { c: 'ink', r: 5.5, on: (x, y) => { d.h[i] = clamp(Math.round(y * 20) / 20, -1.5, 1.5); } }));
      g.frame({ box: [0.64, 0, 1, 1], x: [0, 3], y: [-top, top], cats: ['sum', 'mean', 'max'], title: 'readout of the graph' }).bars(all, { c: (v, i) => (['sum', 'mean', 'max'][i] === p.op ? 'accent' : 'line2'), gap: 0.35, val: (v) => f(v, 2) });
      return 'Readout by ' + { sum: 'sum', mean: 'mean', max: 'maximum' }[p.op] + ': **' + f(out, 2) + '**, whatever the order of the nodes. The sum also grows with the number of nodes, the mean does not; the maximum only reports the single strongest node.';
    }
  });

  /* terms that are shown by the plot of an equation or of another term: [term, plot, starting values, a line for this term] */
  [
    ['sigmoid', 'intro:eq:sigmoid'], ['feedforward network', 'intro:eq:network'],
    ['perceptron', 'backprop:eq:perceptron'], ['linear separability', 'd:margin', null, 'The points are linearly separable exactly when a black line is drawn. Drag one point into the other class to lose it.'],
    ['backpropagation', 'backprop:eq:backprop'], ['error signal', 'backprop:eq:backprop', null, 'The error signals are the three boxes in the lower row, $\\delta_1, \\delta_2, \\delta_3$.'], ['gradient descent', 'optim:eq:gdstable'],
    ['learning rate', 'optim:eq:gdstable', null, 'The learning rate is $\\eta$; the slider sets it as a multiple of $1/\\lambda_{\\max}$, and 2 is the limit.'],
    ['condition number', 'optim:eq:gdstable', { kap: 15, r: 1.8, k: 40 }, 'Move $\\kappa$: the bowl turns into a ravine, and the path needs more and more steps along its floor.'],
    ['mini-batch', 'd:stochastic gradient descent', { lb: 5 }], ['momentum', 'optim:eq:momentum'], ['adam', 'optim:eq:adam'], ['stein\'s unbiased risk estimate', 'optim:eq:sure'],
    ['regularization', 'regular:eq:weightdecay', null, 'Here the penalty $\\Omega$ is the squared norm; the term "L1 penalty" has the plot for the other common choice.'], ['weight decay', 'regular:eq:weightdecay'], ['bagging', 'regular:eq:ensemble'],
    ['inverted dropout', 'd:dropout', { inv: '1' }], ['thinned network', 'd:dropout', { inv: '0' }], ['internal covariate shift', 'dropout:eq:batchnorm', null, 'Change the mean and spread of what comes in: that drift is the shift, and the layer after the normalization never sees it.'], ['batch normalization', 'dropout:eq:batchnorm'],
    ['smoothness', 'd:lipschitz continuity', { mode: 'smooth', c: 2.4 }],
    ['convolution', 'cnn:eq:conv'], ['kernel', 'cnn:eq:conv', { ker: 'corner' }, 'The kernel is the 3 \u00D7 3 grid in the middle. Try the four kernels.'], ['stride', 'cnn:eq:convshape'], ['padding', 'cnn:eq:convshape', { s: 1, pad: 1, k: 3 }, 'The dashed cells are padding. With stride 1, a padding of $(k-1)/2$ keeps the output as wide as the input.'],
    ['receptive field', 'cnn:eq:receptive'], ['residual connection', 'cnn:eq:resnet'],
    ['layer normalization', 'norms:eq:normfamily', { kind: 'layer' }], ['group normalization', 'norms:eq:normfamily', { kind: 'group' }], ['filter response normalization', 'norms:eq:frn'], ['thresholded linear unit', 'norms:eq:frn', null, 'The thresholded linear unit is the last step: drag $\\tau$ in the right panel.'], ['adaptive gradient clipping', 'norms:eq:agc'],
    ['recurrent neural network', 'rnn:eq:rnn'], ['hidden state', 'rnn:eq:rnn', null, 'The hidden state is the blue curve: all the network keeps of the inputs it has seen so far.'], ['backpropagation through time', 'rnn:eq:bptt'],
    ['vanishing gradient', 'rnn:eq:bptt', { s: 0.7 }], ['exploding gradient', 'rnn:eq:bptt', { s: 1.8, a: 0 }, 'With small inputs the units are not saturated and the product grows like the bound.'],
    ['long short-term memory', 'rnn:eq:lstm'], ['gated recurrent unit', 'rnn:eq:gru'], ['leaky unit', 'rnn:eq:gru', { z: 0.1 }, 'A leaky unit is this map with a fixed leak $\\alpha$ in place of the gate $z$: set $r = 1$ and read $z$ as $\\alpha$.'],
    ['sequence-to-sequence model', 'attention:eq:bahdanau'], ['attention', 'attention:eq:attention'], ['alignment score', 'attention:eq:bahdanau'], ['context vector', 'attention:eq:bahdanau'],
    ['self-attention', 'transformer:eq:multihead', null, 'In self-attention the queries and the keys are the same tokens: rows and columns of each picture are the same sequence.'], ['query, key and value', 'attention:eq:attention'], ['scaled dot-product attention', 'attention:eq:sdpa'],
    ['transformer', 'transformer:eq:encoder'], ['multi-head attention', 'transformer:eq:multihead'], ['causal mask', 'transformer:eq:causalmask'], ['cross-attention', 'attention:eq:bahdanau', null, 'In cross-attention the queries come from the decoder (rows) and the keys from the encoder (columns), as here.'], ['residual stream', 'transformer:eq:encoder'],
    ['masked language model', 'pretrain:eq:mlm'], ['autoregressive language model', 'pretrain:eq:lm'], ['bert', 'pretrain:eq:mlm'], ['gpt', 'pretrain:eq:lm'],
    ['markov decision process', 'rl:eq:bellman', null, 'This grid is a small Markov decision process: 25 states, four moves, a reward on arrival and a discount.'], ['policy', 'd:softmax policy'], ['discounted return', 'rl:eq:return'], ['value function', 'rl:eq:bellman'],
    ['action-value function', 'rl:eq:qlearning', null, 'The arrow in each cell points to the action with the largest $Q(s, a)$; the color is that largest value.'], ['bellman equation', 'rl:eq:bellman'], ['temporal-difference learning', 'rl:eq:td'], ['q-learning', 'rl:eq:qlearning'],
    ['function approximation', 'deeprl:eq:dqn'], ['deep q-network', 'deeprl:eq:dqn'], ['target network', 'deeprl:eq:dqn', null, 'The bars on the left are the target network\u2019s values: they stay fixed while the estimate on the right is trained.'], ['policy gradient', 'deeprl:eq:reinforce'], ['reinforce', 'deeprl:eq:reinforce'],
    ['reward model', 'rlhf:eq:rewardmodel'], ['bradley-terry model', 'rlhf:eq:rewardmodel'], ['reinforcement learning from human feedback', 'rlhf:eq:rlhf'], ['kl penalty', 'rlhf:eq:rlhf', null, 'The penalty is the distance reported in the readout; $\\beta$ sets its price.'], ['direct preference optimization', 'rlhf:eq:dpo'],
    ['variational inference', 'vae:eq:elbo'], ['evidence lower bound', 'vae:eq:elbo'], ['variational autoencoder', 'vae:eq:elbo'], ['reparameterization trick', 'vae:eq:reparam'], ['random features', 'vae:eq:favor'],
    ['generative adversarial network', 'gan:eq:gan'], ['generator', 'd:latent variable model', { s: 0.05 }, 'A generator is this picture with almost no noise added: $x = G(z)$, the blue curve.'], ['discriminator', 'gan:eq:ganopt'], ['jensen-shannon divergence', 'gan:eq:ganopt'],
    ['conditional gan', 'gan:eq:ganopt', null, 'A conditional GAN plays this same game once for every label $y$: both networks are also given $y$, and the picture is the one for a single label.'],
    ['diffusion model', 'diffusion:eq:ddpmsample'], ['forward process', 'diffusion:eq:forward'], ['reverse process', 'diffusion:eq:ddpmsample'], ['noise prediction', 'diffusion:eq:ddpmloss'], ['denoising diffusion probabilistic model', 'diffusion:eq:ddpmsample'],
    ['degree matrix', 'd:adjacency matrix', { view: 'D' }], ['graph laplacian', 'graph:eq:laplacian'], ['normalized laplacian', 'd:adjacency matrix', { view: 'N' }], ['graph fourier transform', 'graph:eq:gft'], ['spectral convolution', 'graph:eq:gft', { view: 'filt' }], ['chebyshev filter', 'graph:eq:chebnet'],
    ['graph convolutional network', 'gcn:eq:gcn'], ['message passing', 'gcn:eq:gcn', null, 'One layer is one round of messages: every node collects from its neighbors and from itself.'], ['graph attention network', 'gcn:eq:gat'], ['oversmoothing', 'gcn:eq:gcn', { l: 12 }],
    ['sample complexity', 'pac:eq:pacfinite'], ['realizability', 'pac:eq:pacfinite', null, 'The blue curve is the realizable case: some hypothesis in the class makes no error at all.'], ['agnostic learning', 'pac:eq:pacfinite', null, 'The orange curve is the agnostic case: no hypothesis has to be perfect, and the learner competes with the best one.'],
    ['vc dimension', 'd:shattering', { n: 4 }, 'The VC dimension is the size of the largest set that is shattered. For straight lines in the plane that is 3: no arrangement of 4 points works.'], ['empirical risk minimization', 'intro:eq:erm']
  ].forEach((q) => L.alias('d:' + q[0], q[1], q[2], q[3]));

  /* ---------- the Plots page of the Library: one chapter at a time, or all the 3D ones ---------- */
  const real = () => L.ids().filter((id) => !L.isAlias(id));
  L.forUnit = (u) => A.keysOf(u).filter((it) => L.has(it.id) && !L.isAlias(it.id)).sort((a, b) => (a.k === 'eq' ? 0 : 1) - (b.k === 'eq' ? 0 : 1)); // the equations first, then the ideas
  A.plotGallery = (arg) => {
    const units = A.units.filter((u) => L.forUnit(u).length), three = arg === '3d', cur = three ? null : (A.unit(arg) && L.forUnit(A.unit(arg)).length ? A.unit(arg) : units[0]);
    const items = three ? A.keyItems.filter((it) => L.has(it.id) && !L.isAlias(it.id) && L.spec(it.id).three) : L.forUnit(cur), n3 = A.keyItems.filter((it) => L.has(it.id) && !L.isAlias(it.id) && L.spec(it.id).three).length;
    const also = (it) => A.keyItems.filter((x) => x.k === 'def' && L.isAlias(x.id) && L.target(x.id) === it.id).map((x) => x.name);
    const card = (it) => { const sp = L.spec(it.id), names = also(it);
      return h('article', { class: 'plotcard w-' + A.worldOf(it.u).color }, h('p', { class: 'pc-k' }, (it.k === 'eq' ? 'Equation' : 'Idea') + (three ? ', chapter ' + it.u.n : '')), h('h3', null, ic(sp.three ? 'cube' : 'chart'), h('span', null, A.inline(it.name))), it.tex ? A.eq(it.tex) : null, L.el(it.id, { tap: false, now: true }),
        names.length ? h('p', { class: 'pc-also' }, 'Also the plot for: ', names.join(', '), '.') : null); };
    return [h('p', { class: 'muted' }, real().length + ' plots, ' + n3 + ' of them in three dimensions. Move the sliders, drag the dots, and drag a 3D plot to turn it. Pick a chapter:'),
      h('nav', { class: 'plotpick', 'aria-label': 'Chapter' }, units.map((u) => h('a', { href: '#plots-' + u.id, class: cur === u ? 'cur' : '', title: 'Chapter ' + u.n + ': ' + u.title, 'aria-current': cur === u ? 'page' : null }, String(u.n))), h('a', { href: '#plots-3d', class: three ? 'cur' : '', 'aria-current': three ? 'page' : null }, ic('cube'), 'All 3D')),
      h('h2', null, three ? 'The plots you can turn' : 'Chapter ' + cur.n + ': ' + cur.title, three ? null : h('a', { class: 'btn ghost sm', href: '#u-' + cur.id, style: 'margin-left:12px' }, ic('book'), 'Open the chapter')),
      h('div', { class: 'plotgrid' }, items.map(card))];
  };
})();
