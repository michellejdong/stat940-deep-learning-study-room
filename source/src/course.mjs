// Course data for the STAT 940 study site. Every link here was opened and checked on 2026-12-18.
const PL = 'PLehuLRPyt1HxuYpdlW4KevYJVOSDG3DEz';
const S23 = 'https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/';
const S26 = 'https://aghodsib.github.io/assets/pdfs/stat940_lecture_';
const WIKI = 'https://wiki.math.uwaterloo.ca/statwiki/index.php?title=stat940W25';
const A26 = 'https://aghodsib.github.io/assets/courses/stat940/assignments/';
const YT = 'https://www.youtube.com/playlist?list=';

// n, title, short title, video id, length, 2023 slide file, Fall 2026 decks, textbook [chapter, sections], Winter 2025 exercise sets, assignment questions
const L = (n, t, short, vid, dur, s23, s26, ch, wiki, asg) => ({ n, t, short, vid, dur, s23: S23 + s23, s26, ch, wiki, asg });
const lectures = [
  L(1, 'Deep learning: motivation and the course', 'Motivation', 'RLH2meHRHHc', '1:18:05', 'lec1.pdf', [1], [[1, '1–5'], [2, '2.1–2.7']], [1], []),
  L(2, 'Feedforward networks and backpropagation', 'Backpropagation', 'ra6jYAdeXSI', '1:16:13', 'lec2.pdf', [2], [[2, '2.2–2.7'], [3, '2–3']], [2], ['A1 Q1']),
  L(3, 'Optimization', 'Optimization', '2HFe32WAvpo', '1:15:42', 'lec3_from_stat940-allslidespdf_1-3.pdf', [3, 4], [[3, '2–5'], [5, '2–5']], [3, 4], ['A1 Q2', 'A1 Q3']),
  L(4, 'Regularization', 'Regularization', 'EhRU-UW0r4A', '1:17:40', 'lec4_from_stat940-allslidespdf_1-4.pdf', [5], [[5, '6–10.3']], [5], ['A1 Q4']),
  L(5, 'Dropout and batch normalization', 'Dropout, batch norm', 'vUaevfg_WC0', '1:07:27', 'lec5_from_stat940-allslidespdf_1-5.pdf', [6], [[5, '10.3–11']], [6], ['A1 Q4', 'A1 Q7']),
  L(6, 'Convolutional neural networks', 'Convolution', 'v--JD0OupGU', '1:17:48', 'lec6_from_stat940-allslidespdf_1-6.pdf', [7], [[4, '1–5.7']], [7], ['A1 Q5']),
  L(7, 'Normalization layers, architectures and Keras', 'Normalization layers', 'puLF9gBt4ok', '52:03', 'lec7_from_stat940-allslidespdf_1-7.pdf', [6], [[5, '11'], [22, '2–3']], [6], []),
  L(8, 'Recurrent neural networks', 'Recurrent networks', 'MkLDNhUrFls', '1:14:35', 'lec8.pdf', [8], [[8, '1–4.3']], [8], ['A1 Q6']),
  L(9, 'Attention and sequence-to-sequence models', 'Attention', 'JNwj1qoiI_c', '1:17:52', 'lec9_from_stat940-allslidespdf_1-9.pdf', [9], [[9, '1–2.5']], [9], ['A2 Q1']),
  L(10, 'Transformers', 'Transformers', 'JgWXZmQ0Q-0', '1:10:11', 'lec10.pdf', [10], [[9, '3.1–3.3']], [10], ['A2 Q1', 'A2 Q2', 'A2 Q3']),
  L(11, 'BERT and GPT', 'BERT and GPT', 'kiVGxInNmoQ', '54:40', 'lec11_from_stat940-allslidespdf_1-11.pdf', [11], [[11, '2–5']], [11], ['A2 Q2']),
  L(12, 'Reinforcement learning 1: values and Bellman equations', 'Reinforcement learning 1', 'gjBvRuO2d3g', '1:39:56', 'lec12_from_stat940-allslidespdf_1-12.pdf', [], [[18, '1–10']], [], []),
  L(13, 'Reinforcement learning 2: deep Q-networks and policy gradients', 'Reinforcement learning 2', 'rA3csDy6aC0', '1:10:35', 'lec13.pdf', [], [[18, '1–10']], [], []),
  L(14, 'Learning from human feedback and alignment', 'Human feedback', 'qAKx96YWm-Y', '1:14:28', 'lec14.pdf', [12], [[11, '7–9'], [18, '2, 9']], [12], ['A2 Q4']),
  L(15, 'Performer and variational autoencoders', 'Variational autoencoders', 'gErs0bAM63E', '1:12:48', 'lec15_from_stat940-allslidespdf_1-15.pdf', [13], [[9, '4.2'], [12, '1–2.1']], [13], ['A2 Q3', 'A2 Q5', 'A2 Q6']),
  L(16, 'Generative adversarial networks', 'Adversarial networks', 'eZEJkvND8Pw', '1:20:03', 'lec16_from_stat940-allslidespdf_1-16.pdf', [14], [[14, '2–3, 7–8']], [14], ['A3 Q1']),
  L(17, 'Diffusion models', 'Diffusion', '7wf06Ae9f4Y', '1:09:24', 'lec17_from_stat940-allslidespdf_1-17.pdf', [15], [[15, '1–2.7']], [15], ['A3 Q2', 'A3 Q3']),
  L(18, 'Graph neural networks 1: the spectral view', 'Graph networks 1', 'BWOT57PPZ0Q', '1:08:28', 'lec18.pdf', [16], [[17, '1–3']], [16], ['A3 Q4']),
  L(19, 'Graph neural networks 2: graph convolution and attention', 'Graph networks 2', 'XnwtEr8c0Xo', '49:06', 'lec19_from_stat940-allslidespdf_1-19.pdf', [17], [[17, '3–6.2']], [17], ['A3 Q4', 'A3 Q5']),
  L(20, 'PAC learnability and generalization', 'Learning theory', 'ztAgmoGGAKU', '43:45', 'lec20_from_stat940-allslidespdf_1-20.pdf', [], [[6, '2–3, 5.1']], [18], []),
];

const parts = [
  { id: 'train', name: 'Networks and how they train', lectures: [1, 2, 3] },
  { id: 'general', name: 'Generalization and convolution', lectures: [4, 5, 6, 7] },
  { id: 'seq', name: 'Sequences and Transformers', lectures: [8, 9, 10, 11] },
  { id: 'rl', name: 'Reinforcement learning and alignment', lectures: [12, 13, 14] },
  { id: 'gen', name: 'Generative models', lectures: [15, 16, 17] },
  { id: 'graph', name: 'Graphs and theory', lectures: [18, 19, 20] },
];

// Winter 2025 wiki: one exercise set per lecture of that term. lv: 1 easy, 2 moderate, 3 hard, 0 untagged. ty: N novel, M modified, C copied.
const seq = (k) => Array.from({ length: k }, (_, i) => String(i + 1));
const W = (k, topic, nums, lv, ty, extra) => ({ k, topic, ex: nums.map((num, i) => ({ id: `${k}.${num}`, a: `Exercise_${k}.${num}`, lv: +lv[i], ty: ty[i] })).concat(extra || []) });
const dup = (set, at) => { let seen = 0; set.ex.forEach((e) => { if (e.id === at && seen++) { e.a += '_2'; e.id += ' (second)'; } }); return set; };
const wikiSets = [
  W(1, 'Activation functions, the perceptron, first networks', seq(30), '211111111211111111111111111111', 'NMMNNNNNNNNNNNNNNNNNNNNNNNNN?N'),
  W(2, 'Perceptron learning and backpropagation', '1,2,3,4,5,6,7,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27'.split(','), '1111111121212111211111121', 'NNMNNNCNNNNNNNNNNNNNNNNNN'),
  W(3, 'Gradient descent, stochastic gradients, momentum', seq(32), '22121111212221211111212222121222', 'NNNNNNNNMNNNNNMCMNMNNNNMMNNNMNNN'),
  W(4, "Stein's unbiased risk estimate, bias and variance", seq(24), '112211211211112111211212', 'NNNNNNNNNNNNNNNMNNNNNNNN'),
  W(5, 'Regularization and weight decay', seq(24), '112212132212211221212212', 'NNNNMNNNNNNNMNMNNNNNNMNN'),
  W(6, 'Dropout and batch normalization', seq(22), '2121211212211121212212', 'MNNNNNMNNNNNNNNNNNNNNN'),
  W(7, 'Convolution and pooling', seq(28), '2111111111111121112111222121', 'NNNNNNNNNNNNNCMNNNMNNNNNNNMN'),
  W(8, 'Recurrent networks and vanishing gradients', seq(26), '11311132212112221311222112', 'NNNNNNNCNNNNNMMMNNNNNNNNNN'),
  dup(dup(W(9, 'Attention', '1,2,3,4,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,21,22,23,24'.split(','), '11121121112211111111122222', 'CNMNCN?NMNN???MMMNNNNCCNNN'), '9.4'), '9.21'),
  W(10, 'Transformers and positional encoding', seq(25).concat(['27']), '12221111112111111211111222', 'NNNNNNMNNNNNNNNNMMNNNNNNMN', [{ id: '10.26', a: '**Exercise_10.26**', lv: 0, ty: '?' }]),
  W(11, 'BERT and GPT', seq(20), '12112211112111111221', 'NNNNCNNNNN?NMNNNNNNN'),
  W(12, 'Learning from human feedback, rewards, alignment', seq(21), '112211121112211111132', 'NNNNNNNNNNNNNNNNNNNMN', [{ id: '12.22', a: '**Exercise_12.22**', lv: 0, ty: '?' }]),
  W(13, 'Variational inference and variational autoencoders', seq(20), '11111111111122211221', 'NNNNNNNNNNNNNNNNNMNN'),
  W(14, 'Generative adversarial networks', seq(21), '121111122222111111221', 'NNNNNNNNNNNNNNNNNNNNN'),
  W(15, 'Diffusion models', seq(17), '11111111111112211', 'NNNN?NNNNNNNNNNNN'),
  W(16, 'Graph Laplacians and spectral filters', seq(17), '12112111211111222', 'NNNNNNNNNNNNNNNNN'),
  W(17, 'Graph convolution and graph attention', seq(17), '12111122221112112', 'NNNNNNNNNNNNNNNNN'),
  W(18, 'PAC learning and the Vapnik–Chervonenkis dimension', seq(18), '121211112122111212', 'NNNNNNNNNNNNNNNNN?'),
];

const assignments = [
  { id: 'A1', name: 'Assignment 1', about: 'Foundations, optimization, regularization, architectures', pdf: A26 + 'stat940_assignment_1.pdf', files: [['data.py', A26 + 'data.py'], ['model.py', A26 + 'model.py']], q: [
    ['Q1', 16, 'XOR is not linearly separable; a hand-built threshold network; gradients of a tanh network; directional-derivative check', [1, 2], ['perceptron', 'backprop']],
    ['Q2', 12, 'Step-size range and momentum stability on a quadratic; stochastic against full-batch gradients; a Newton-direction counterexample', [3], ['optim']],
    ['Q3', 14, "Stein's unbiased risk estimate for linear smoothers; selection bias; three generalization claims", [3, 4], ['sure']],
    ['Q4', 14, 'Dropout as an expected penalty; label smoothing; batch normalization invariance', [4, 5], ['dropout']],
    ['Q5', 10, 'Shapes and parameter counts; receptive field; residual and dense blocks; pooling and translation', [6], ['conv']],
    ['Q6', 12, 'Gradients through time; vanishing and exploding cases; gate paths in gated networks', [8], ['rnn']],
    ['Q7', 22, 'A controlled experiment: batch normalization against optimizer, two seeds, checkpoint selection', [3, 5], ['dropout']],
  ] },
  { id: 'A2', name: 'Assignment 2', about: 'Attention, Transformers, alignment, variational autoencoders', pdf: A26 + 'stat940_assignment_2.pdf', files: [['starter zip', A26 + 'stat940_assignment_2_starter.zip']], q: [
    ['Q1', 10, 'Attention dimensions, a small attention calculation, causal masking', [9, 10], ['attention']],
    ['Q2', 10, 'A positional score counterexample; architecture and pretraining-target tables', [10, 11], ['attention']],
    ['Q3', 30, 'Implement exact, dense-feature and associative attention; permutation and masking tests; approximation error and runtime', [10, 15], ['attention']],
    ['Q4', 12, 'Preference-optimization training errors and the direct preference optimization gradient', [14], ['dpo']],
    ['Q5', 8, 'Evidence lower bound consistency check; a gradient update for a Gaussian variational model', [15], ['vae']],
    ['Q6', 30, 'Implement and check a small variational autoencoder; four experiments', [15], ['vae']],
  ] },
  { id: 'A3', name: 'Assignment 3', about: 'Adversarial networks, diffusion, graph networks', pdf: A26 + 'stat940_assignment_3.pdf', files: [['starter zip', A26 + 'stat940_assignment_3_starter.zip']], q: [
    ['Q1', 15, 'An uninformative discriminator: proof and a feature-gradient calculation', [16], []],
    ['Q2', 10, "Conditional denoising in a scalar diffusion example with Bayes' rule", [17], ['diffusion']],
    ['Q3', 30, 'A small diffusion model on a Gaussian mixture: checks, sampling loop, sampler comparison', [17], ['diffusion']],
    ['Q4', 15, 'Chebyshev filter locality and attention coefficients on a four-node path', [18, 19], ['gcn']],
    ['Q5', 30, 'Normalized adjacency and a graph layer; a matched graph network against a plain network', [19], ['gcn']],
  ] },
];

const R = (t, u, d) => ({ t, u, d });
const resources = [
  { name: 'The course itself', rows: [
    R('STAT 940 course page, Fall 2026', 'https://aghodsib.github.io/courses/stat940/', 'Schedule, slide decks 1 to 17, three assignments with starter code, class code, presentation papers'),
    R('Course outline (syllabus)', 'https://aghodsib.github.io/assets/pdfs/stat940_outline.pdf', 'Three assignments 45%, paper presentation 10%, group project 45%; no exams'),
    R('Fall 2023 lecture playlist', YT + PL, 'All 20 recorded lectures, about 23.5 hours'),
    R('Videos and slides of courses', 'https://uwaterloo.ca/data-analytics/videos-and-slides-courses', 'One slide PDF per 2023 lecture; its video links are malformed, so use the playlist'),
    R('Course materials archive', 'https://aghodsib.github.io/courses/materials/', 'Every recorded course by Ali Ghodsi in one place'),
    R('Data Science Courses channel', 'https://www.youtube.com/@DataScienceCoursesUW', 'Seven playlists back to 2015'),
    R("Ali Ghodsi's homepage", 'https://aghodsib.github.io/', 'Current teaching and news'),
  ] },
  { name: 'Textbooks', rows: [
    R('Elements of Deep Learning, Ghojogh and Ghodsi (Springer, 2026)', 'https://link.springer.com/book/10.1007/978-3-032-10738-1', 'The required text; each chapter of this room lists the textbook chapter and sections that go with it'),
    R('Deep Learning, Goodfellow, Bengio and Courville', 'https://www.deeplearningbook.org/', "The outline's reference text, free online"),
    R('Understanding Deep Learning, Prince', 'https://udlbook.github.io/udlbook/', 'A newer single-volume treatment through Transformers, diffusion and graph networks'),
    R('Deep Learning: Foundations and Concepts, Bishop and Bishop', 'https://www.bishopbook.com/', 'A probabilistic treatment with a free online version'),
    R('Dive into Deep Learning', 'https://d2l.ai/', 'Runnable notebooks and exercises in every section'),
    R('Reinforcement Learning: An Introduction, Sutton and Barto', 'http://incompleteideas.net/book/the-book-2nd.html', 'For chapters 12 and 13; free full PDF'),
    R('Graph Representation Learning, Hamilton', 'https://www.cs.mcgill.ca/~wlh/grl_book/', 'For chapters 18 and 19; free pre-publication PDF'),
  ] },
  { name: 'Tutorial papers by the instructors', rows: [
    R('Recurrent networks and long short-term memory: tutorial and survey', 'https://arxiv.org/abs/2304.11461', 'Chapter 8'),
    R('Variational inference and variational autoencoders: tutorial and survey', 'https://arxiv.org/abs/2101.00734', 'Chapter 15'),
    R('Random projections, random Fourier features: tutorial and survey', 'https://arxiv.org/abs/2108.04172', 'Performer part of chapter 15'),
    R('First-order and second-order optimization: tutorial and survey', 'https://arxiv.org/abs/2110.01858', 'Chapter 3'),
    R('Diffusion models: tutorial and survey', 'https://hal.science/hal-04642649', 'Chapter 17'),
    R('Restricted Boltzmann machines and deep belief networks: tutorial and survey', 'https://arxiv.org/abs/2107.12521', 'Fall 2015 course'),
    R('The full list of tutorials', 'https://www.math.uwaterloo.ca/~aghodsib/', "Titles on the instructor's older homepage, including backpropagation, reinforcement learning, graph networks and PAC learnability"),
  ] },
  { name: 'Other recorded offerings', rows: [
    R('STAT 946, Fall 2020', YT + 'PLehuLRPyt1Hwqk1BopyiREdPfJng2cuNQ', '8 videos'),
    R('STAT 946 Deep Learning, Fall 2017', YT + 'PLehuLRPyt1HxTolYUWeyyIoxDabDmaOSB', '12 videos; a two-part variational autoencoder lecture, guest lectures on sum-product networks and deep reinforcement learning'),
    R('STAT 946 Deep Learning, Fall 2015', YT + 'PLehuLRPyt1Hyi78UOkMPWCGRxGcA9NVOE', '16 videos; word2vec, restricted Boltzmann machines, Theano and Keras tutorials'),
    R('Fall 2015 slides, outline and paper list', 'https://uwaterloo.ca/data-analytics/deep-learning', 'Slides for the 2015 lectures'),
    R('STAT 946 Generative AI and Large Language Models outline', 'https://aghodsib.github.io/assets/pdfs/stat946_outline.pdf', 'States significant overlap with STAT 940'),
    R('STAT 441/841 Classification, 2017', YT + 'PLehuLRPyt1HzXDemu7K4ETcF0Ld_B5adG', 'Background: 15 videos'),
    R('STAT 441/841 Classification, Fall 2015', YT + 'PLehuLRPyt1Hy-4ObWBK4Ab0xk97s6imfC', 'Background: 19 videos'),
    R('STAT 442/842 unsupervised learning, 2017', YT + 'PLehuLRPyt1HzQoXEhtNuYTmd0aNQvtyAK', 'Background: 16 videos'),
  ] },
  { name: 'Practice beyond this site', rows: [
    R('Winter 2025 course wiki', WIKI, 'About 400 student exercises with worked solutions; browse them under Exercises'),
    R('CSC 421/2516, Toronto, Winter 2019', 'https://www.cs.toronto.edu/~rgrosse/courses/csc421_2019/', 'Homeworks, programming assignments, past midterms and finals, mostly with solutions'),
    R('Deep Learning Interviews', 'https://arxiv.org/abs/2201.00650', 'Hundreds of fully solved short problems'),
    R('CS231n assignments', 'https://cs231n.stanford.edu/', 'Vision; chapters 4 to 7'),
    R('CS224N assignments', 'https://web.stanford.edu/class/cs224n/', 'Language; chapters 8 to 11'),
    R('CS 285 homework', 'https://rail.eecs.berkeley.edu/deeprlcourse/', 'Reinforcement learning; chapters 12 to 14'),
    R('CS224W homework and notebooks', 'https://web.stanford.edu/class/cs224w/', 'Graphs; chapters 18 and 19'),
    R('Hugging Face diffusion course', 'https://huggingface.co/learn/diffusion-course/unit0/1', 'Free with notebooks; chapter 17'),
  ] },
];

// A second explanation for each unit: [label, url]
const more = {
  1: [['Neural Networks: Zero to Hero', 'https://karpathy.ai/zero-to-hero.html']],
  2: [['Neural Networks: Zero to Hero', 'https://karpathy.ai/zero-to-hero.html'], ['CSC 421/2516 notes and homeworks', 'https://www.cs.toronto.edu/~rgrosse/courses/csc421_2019/']],
  3: [['Optimization tutorial (arXiv:2110.01858)', 'https://arxiv.org/abs/2110.01858'], ['Dive into Deep Learning', 'https://d2l.ai/']],
  4: [['Deep Learning, chapter 7', 'https://www.deeplearningbook.org/'], ['NYU Deep Learning', 'https://atcold.github.io/NYU-DLSP21/']],
  5: [['NYU Deep Learning', 'https://atcold.github.io/NYU-DLSP21/'], ['Dive into Deep Learning', 'https://d2l.ai/']],
  6: [['CNN Explainer', 'https://poloclub.github.io/cnn-explainer/'], ['CS231n', 'https://cs231n.stanford.edu/'], ['Deep Learning, chapter 9', 'https://www.deeplearningbook.org/']],
  7: [['CS231n', 'https://cs231n.stanford.edu/']],
  8: [['Understanding LSTM Networks', 'https://colah.github.io/posts/2015-08-Understanding-LSTMs/'], ['Recurrent networks tutorial (arXiv:2304.11461)', 'https://arxiv.org/abs/2304.11461'], ['Deep Learning, chapter 10', 'https://www.deeplearningbook.org/']],
  9: [['CS224N', 'https://web.stanford.edu/class/cs224n/'], ['The Illustrated Transformer', 'https://jalammar.github.io/illustrated-transformer/']],
  10: [['The Illustrated Transformer', 'https://jalammar.github.io/illustrated-transformer/'], ['The Annotated Transformer', 'https://nlp.seas.harvard.edu/annotated-transformer/'], ['Transformer Explainer', 'https://poloclub.github.io/transformer-explainer/']],
  11: [['CS224N', 'https://web.stanford.edu/class/cs224n/'], ['Transformer Explainer', 'https://poloclub.github.io/transformer-explainer/']],
  12: [['Sutton and Barto', 'http://incompleteideas.net/book/the-book-2nd.html'], ['CS 285', 'https://rail.eecs.berkeley.edu/deeprlcourse/']],
  13: [['Spinning Up', 'https://spinningup.openai.com/en/latest/'], ['CS 285', 'https://rail.eecs.berkeley.edu/deeprlcourse/']],
  14: [['Fall 2026 class code: preference optimization loss', 'https://aghodsib.github.io/assets/courses/stat940/code/DPO.m']],
  15: [['Variational autoencoder tutorial (arXiv:2101.00734)', 'https://arxiv.org/abs/2101.00734'], ['Random features tutorial (arXiv:2108.04172)', 'https://arxiv.org/abs/2108.04172'], ['CS236 notes', 'https://deepgenerativemodels.github.io/'], ['Fall 2026 class code: autoencoder demo', 'https://aghodsib.github.io/assets/courses/stat940/code/variational_autoencoder_demo.m']],
  16: [['CS236 notes', 'https://deepgenerativemodels.github.io/']],
  17: [['What are Diffusion Models?', 'https://lilianweng.github.io/posts/2021-07-11-diffusion-models/'], ['Diffusion tutorial (HAL)', 'https://hal.science/hal-04642649'], ['Hugging Face diffusion course', 'https://huggingface.co/learn/diffusion-course/unit0/1']],
  18: [['A Gentle Introduction to Graph Neural Networks', 'https://distill.pub/2021/gnn-intro/'], ['Graph Representation Learning', 'https://www.cs.mcgill.ca/~wlh/grl_book/']],
  19: [['CS224W', 'https://web.stanford.edu/class/cs224w/'], ['A Gentle Introduction to Graph Neural Networks', 'https://distill.pub/2021/gnn-intro/']],
  20: [['Rethinking generalization (arXiv:1611.03530)', 'https://arxiv.org/abs/1611.03530'], ['Uniform convergence may be unable to explain generalization (arXiv:1902.04742)', 'https://arxiv.org/abs/1902.04742'], ['Deep learning: a statistical viewpoint (arXiv:2103.09177)', 'https://arxiv.org/abs/2103.09177']],
};

const glossary = [
  ['SGD', 'stochastic gradient descent'], ['SURE', "Stein's unbiased risk estimate"], ['CNN', 'convolutional neural network'], ['RNN', 'recurrent neural network'],
  ['BPTT', 'backpropagation through time'], ['LSTM', 'long short-term memory'], ['GRU', 'gated recurrent unit'], ['FRN', 'filter response normalization'],
  ['TLU', 'thresholded linear unit'], ['BERT', 'bidirectional encoder representations from Transformers'], ['GPT', 'generative pretrained Transformer'],
  ['MDP', 'Markov decision process'], ['TD', 'temporal difference'], ['DQN', 'deep Q-network'], ['RLHF', 'reinforcement learning from human feedback'],
  ['PPO', 'proximal policy optimization'], ['DPO', 'direct preference optimization'], ['SFT', 'supervised fine-tuning'], ['FAVOR+', 'fast attention via positive orthogonal random features'],
  ['VAE', 'variational autoencoder'], ['ELBO', 'evidence lower bound'], ['KL', 'Kullback–Leibler divergence'], ['GAN', 'generative adversarial network'],
  ['AAE', 'adversarial autoencoder'], ['JS', 'Jensen–Shannon divergence'], ['DDPM', 'denoising diffusion probabilistic model'], ['GNN', 'graph neural network'],
  ['GCN', 'graph convolutional network'], ['GAT', 'graph attention network'], ['PAC', 'probably approximately correct'], ['VC', 'Vapnik–Chervonenkis'],
];

export const COURSE = {
  title: 'STAT 940 Deep Learning',
  playlist: PL, s26: S26, wikiUrl: WIKI, checked: '2026-12-18',
  bookUrl: 'https://link.springer.com/book/10.1007/978-3-032-10738-1',
  lectures, parts, wikiSets, assignments, resources, more, glossary,
};
