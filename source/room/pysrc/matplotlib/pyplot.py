"""pyplot, small edition. Supported: figure, subplots, subplot, plot, semilogx, semilogy, loglog, step, scatter, bar,
hist, fill_between, errorbar, axhline, axvline, text, annotate, imshow, contour, contourf, colorbar, legend, title,
suptitle, xlabel, ylabel, xlim, ylim, xscale, yscale, xticks, yticks, axis, grid, tight_layout, show, and the matching
methods on axes (set_xlabel, set_title, ...). Anything else raises an error that names the missing function."""
import math
import numpy as np

_figs = []      # figures already shown
_open = []      # figures still being drawn
_COL = {'k': 'ink', 'black': 'ink', 'gray': 'mute', 'grey': 'mute', 'w': 'surface', 'white': 'surface', 'b': 'C0', 'blue': 'C0',
        'orange': 'C1', 'c': 'C2', 'teal': 'C2', 'cyan': 'C2', 'y': 'C3', 'gold': 'C3', 'm': 'C4', 'pink': 'C4', 'magenta': 'C4',
        'g': 'C5', 'green': 'C5', 'purple': 'C6', 'violet': 'C6', 'r': 'C7', 'red': 'C7'}


def _color(c):
    if c is None:
        return None
    if isinstance(c, str):
        c = c.replace('tab:', '')
        if len(c) == 2 and c[0] == 'C' and c[1].isdigit():
            return 'C' + str(int(c[1]) % 8)
        return _COL.get(c, c)
    try:
        r, g, b = [int(round(255 * float(v))) for v in list(c)[:3]]
        return 'rgb(%d,%d,%d)' % (r, g, b)
    except Exception:
        return None


def _num(v):
    v = float(v)
    if not math.isfinite(v):
        return None
    return float('%.5g' % v)


def _list(a, cap=2500):
    a = np.asarray(a, dtype=float).ravel()
    if a.size > cap:
        a = a[::int(math.ceil(a.size / cap))]
    return [_num(v) for v in a]


def _grid(z, cap=140):
    z = np.asarray(z, dtype=float)
    if z.ndim == 3:
        z = z[..., :3].mean(axis=-1)
    sy, sx = int(math.ceil(z.shape[0] / cap)), int(math.ceil(z.shape[1] / cap))
    z = z[::max(1, sy), ::max(1, sx)]
    return [[_num(v) for v in row] for row in z]


def _fmt(fmt):
    color = marker = None
    ls = None
    for token in ('--', '-.', ':', '-'):
        if token in fmt:
            ls = token
            fmt = fmt.replace(token, '')
            break
    for ch in fmt:
        if ch in 'bgrcmykw':
            color = ch
        elif ch in 'o.s^v<>x+*dD':
            marker = ch
    return color, marker, ls


class Axes:
    def __init__(self, fig, slot):
        self._fig, self._n = fig, 0
        self._d = {'slot': slot, 'xscale': 'linear', 'yscale': 'linear', 'xlabel': None, 'ylabel': None, 'title': None, 'legend': False, 'items': []}

    def _next(self, color):
        if color is not None:
            return _color(color)
        c = 'C' + str(self._n % 8)
        self._n += 1
        return c

    # ---- lines
    def plot(self, *args, **kw):
        args = list(args)
        groups = []
        while args:
            a = args.pop(0)
            if args and not isinstance(args[0], str):
                x, y = a, args.pop(0)
            else:
                y = a
                x = None
            fmt = args.pop(0) if args and isinstance(args[0], str) else ''
            groups.append((x, y, fmt))
        for x, y, fmt in groups:
            y = np.asarray(y, dtype=float)
            cols = [y] if y.ndim < 2 else [y[:, j] for j in range(y.shape[1])]
            for yc in cols:
                xc = np.arange(len(yc)) if x is None else np.asarray(x, dtype=float)
                if xc.ndim == 2:
                    xc = xc[:, 0]
                fc, fm, fl = _fmt(fmt)
                ls = kw.get('ls', kw.get('linestyle', fl))
                marker = kw.get('marker', fm)
                if ls is None:
                    ls = '' if marker else '-'
                if ls in ('None', 'none', ' '):
                    ls = ''
                self._d['items'].append({'t': 'line', 'x': _list(xc), 'y': _list(yc), 'color': self._next(kw.get('color', kw.get('c', fc))), 'ls': ls, 'marker': marker,
                                         'lw': kw.get('lw', kw.get('linewidth')), 'alpha': kw.get('alpha'), 'ms': kw.get('ms', kw.get('markersize')), 'label': kw.get('label'),
                                         'step': bool(kw.get('_step'))})
        return []

    def semilogy(self, *a, **k):
        self._d['yscale'] = 'log'
        return self.plot(*a, **k)

    def semilogx(self, *a, **k):
        self._d['xscale'] = 'log'
        return self.plot(*a, **k)

    def loglog(self, *a, **k):
        self._d['xscale'] = self._d['yscale'] = 'log'
        return self.plot(*a, **k)

    def step(self, *a, **k):
        k['_step'] = True
        return self.plot(*a, **k)

    def scatter(self, x, y, s=None, c=None, **kw):
        it = {'t': 'scatter', 'x': _list(x), 'y': _list(y), 'alpha': kw.get('alpha'), 'label': kw.get('label'), 'cmap': kw.get('cmap'), 'vmin': kw.get('vmin'), 'vmax': kw.get('vmax')}
        if s is not None:
            it['s'] = float(np.mean(s))
        col = kw.get('color', c if isinstance(c, str) else None)
        if c is not None and not isinstance(c, str):
            it['c'] = _list(c)
        else:
            it['color'] = self._next(col)
        self._d['items'].append(it)

    def bar(self, x, height, width=0.8, **kw):
        it = {'t': 'bar', 'x': _list(x), 'h': _list(height), 'w': float(width), 'color': self._next(kw.get('color')), 'alpha': kw.get('alpha'), 'label': kw.get('label')}
        if kw.get('yerr') is not None:
            it['e'] = _list(kw['yerr'])
        self._d['items'].append(it)

    def hist(self, x, bins=10, density=False, **kw):
        h, edges = np.histogram(np.asarray(x, dtype=float).ravel(), bins=bins, density=density)
        self._d['items'].append({'t': 'bar', 'x': _list((edges[:-1] + edges[1:]) / 2), 'h': _list(h), 'w': float(edges[1] - edges[0]), 'flush': True,
                                 'color': self._next(kw.get('color')), 'alpha': kw.get('alpha'), 'label': kw.get('label')})
        return h, edges, None

    def fill_between(self, x, y1, y2=0, **kw):
        x = np.asarray(x, dtype=float)
        y1 = np.broadcast_to(np.asarray(y1, dtype=float), x.shape)
        y2 = np.broadcast_to(np.asarray(y2, dtype=float), x.shape)
        self._d['items'].append({'t': 'fill', 'x': _list(x), 'y1': _list(y1), 'y2': _list(y2), 'color': self._next(kw.get('color')), 'alpha': kw.get('alpha', 0.25), 'label': kw.get('label')})

    def errorbar(self, x, y, yerr=None, fmt='o', **kw):
        fc, fm, fl = _fmt(fmt)
        e = np.broadcast_to(np.asarray(0 if yerr is None else yerr, dtype=float), np.asarray(x).shape)
        self._d['items'].append({'t': 'err', 'x': _list(x), 'y': _list(y), 'e': _list(e), 'ls': fl, 'color': self._next(kw.get('color', fc)), 'label': kw.get('label')})

    def axhline(self, y=0, **kw):
        self._d['items'].append({'t': 'hline', 'y': _num(y), 'color': _color(kw.get('color', kw.get('c', 'gray'))), 'ls': kw.get('ls', kw.get('linestyle', '-')), 'label': kw.get('label')})

    def axvline(self, x=0, **kw):
        self._d['items'].append({'t': 'vline', 'x': _num(x), 'color': _color(kw.get('color', kw.get('c', 'gray'))), 'ls': kw.get('ls', kw.get('linestyle', '-')), 'label': kw.get('label')})

    def text(self, x, y, s, **kw):
        self._d['items'].append({'t': 'text', 'x': _num(x), 'y': _num(y), 's': str(s), 'color': _color(kw.get('color')), 'ha': kw.get('ha', 'left')})

    def annotate(self, s, xy, xytext=None, **kw):
        p = xytext if xytext is not None else xy
        self.text(p[0], p[1], s, **{k: v for k, v in kw.items() if k in ('color', 'ha')})

    # ---- fields
    def imshow(self, z, cmap=None, vmin=None, vmax=None, extent=None, origin='upper', aspect=None, **kw):
        it = {'t': 'image', 'z': _grid(z), 'cmap': cmap, 'vmin': vmin, 'vmax': vmax, 'origin': origin}
        if extent is not None:
            it['extent'] = [float(v) for v in extent]
        self._d['items'].append(it)
        if aspect != 'auto':
            self._d['equal'] = True
        self._fig._last = it
        return it

    def _contour(self, args, filled, levels=None, colors=None, cmap=None, alpha=None, linewidths=None, **kw):
        if len(args) >= 3:
            x, y, z = np.asarray(args[0], dtype=float), np.asarray(args[1], dtype=float), np.asarray(args[2], dtype=float)
            if len(args) > 3 and levels is None:
                levels = args[3]
            ext = [float(x.min()), float(x.max()), float(y.min()), float(y.max())]
        else:
            z = np.asarray(args[0], dtype=float)
            ext = [0.0, float(z.shape[1] - 1), 0.0, float(z.shape[0] - 1)]
            if len(args) > 1 and levels is None:
                levels = args[1]
        lo, hi = float(np.nanmin(z)), float(np.nanmax(z))
        if levels is None:
            levels = 8
        if isinstance(levels, (int, np.integer)):
            levels = list(np.linspace(lo, hi, int(levels) + 2)[1:-1])
        col = colors if isinstance(colors, str) or colors is None else colors[0]
        it = {'t': 'contour', 'z': _grid(z), 'extent': ext, 'levels': [_num(v) for v in levels], 'filled': filled, 'cmap': cmap, 'color': _color(col), 'alpha': alpha,
              'lw': linewidths if isinstance(linewidths, (int, float)) else None}
        self._d['items'].append(it)
        self._fig._last = it
        return it

    def contour(self, *args, **kw):
        return self._contour(args, False, **kw)

    def contourf(self, *args, **kw):
        return self._contour(args, True, **kw)

    def pcolormesh(self, *args, **kw):
        z = args[-1]
        ext = None
        if len(args) >= 3:
            x, y = np.asarray(args[0], dtype=float), np.asarray(args[1], dtype=float)
            ext = [float(x.min()), float(x.max()), float(y.min()), float(y.max())]
        return self.imshow(z, cmap=kw.get('cmap'), vmin=kw.get('vmin'), vmax=kw.get('vmax'), extent=ext, origin='lower', aspect='auto')

    # ---- labels and limits
    def set_xlabel(self, s, **kw):
        self._d['xlabel'] = str(s)

    def set_ylabel(self, s, **kw):
        self._d['ylabel'] = str(s)

    def set_title(self, s, **kw):
        self._d['title'] = str(s)

    def set_xlim(self, a=None, b=None, **kw):
        if isinstance(a, (list, tuple)):
            a, b = a
        self._d['xlim'] = [a if a is None else float(a), b if b is None else float(b)]

    def set_ylim(self, a=None, b=None, **kw):
        if isinstance(a, (list, tuple)):
            a, b = a
        self._d['ylim'] = [a if a is None else float(a), b if b is None else float(b)]

    def set_xscale(self, s, **kw):
        self._d['xscale'] = 'log' if s == 'log' else 'linear'

    def set_yscale(self, s, **kw):
        self._d['yscale'] = 'log' if s == 'log' else 'linear'

    def set_xticks(self, pos, labels=None, **kw):
        self._d['xticks'] = {'pos': _list(pos), 'labels': None if labels is None else [str(v) for v in labels]}

    def set_yticks(self, pos, labels=None, **kw):
        self._d['yticks'] = {'pos': _list(pos), 'labels': None if labels is None else [str(v) for v in labels]}

    def set_xticklabels(self, labels, **kw):
        if 'xticks' in self._d:
            self._d['xticks']['labels'] = [str(v) for v in labels]

    def set_yticklabels(self, labels, **kw):
        if 'yticks' in self._d:
            self._d['yticks']['labels'] = [str(v) for v in labels]

    def set_aspect(self, a, **kw):
        self._d['equal'] = a in ('equal', 1, 1.0)

    def axis(self, what=None, **kw):
        if what in ('equal', 'scaled', 'square'):
            self._d['equal'] = True
        elif what == 'off':
            self._d['off'] = True

    def invert_yaxis(self):
        self._d['yflip'] = True

    def legend(self, *a, **kw):
        self._d['legend'] = True

    def grid(self, *a, **kw):
        pass

    def tick_params(self, *a, **kw):
        pass

    def set(self, **kw):
        for k, v in kw.items():
            f = getattr(self, 'set_' + k, None)
            if f:
                f(v)

    def __getattr__(self, name):
        raise AttributeError('The small matplotlib in this page has no "' + name + '" on axes. Supported: plot, semilogy, loglog, scatter, bar, hist, fill_between, errorbar, imshow, contour, contourf, axhline, axvline, text, legend and the set_ methods.')


class _AxList(list):
    def ravel(self):
        out = _AxList()
        for a in self:
            out.extend(a.ravel() if isinstance(a, _AxList) else [a])
        return out

    flatten = ravel

    @property
    def flat(self):
        return iter(self.ravel())

    def __getitem__(self, k):
        if isinstance(k, tuple):
            return list.__getitem__(self, k[0])[k[1]]
        return list.__getitem__(self, k)


class Figure:
    def __init__(self, figsize=None, rows=1, cols=1):
        self._d = {'size': list(figsize) if figsize else None, 'rows': rows, 'cols': cols, 'suptitle': None, 'axes': []}
        self._axes, self._cur, self._last = [], None, None

    def _ax(self, slot=None):
        if slot is None:
            if self._cur is None:
                self._cur = self._ax(0)
            return self._cur
        for a in self._axes:
            if a._d['slot'] == slot:
                self._cur = a
                return a
        a = Axes(self, slot)
        self._axes.append(a)
        self._cur = a
        return a

    def suptitle(self, s, **kw):
        self._d['suptitle'] = str(s)

    def tight_layout(self, *a, **kw):
        pass

    def subplots_adjust(self, *a, **kw):
        pass

    def savefig(self, *a, **kw):
        pass

    def colorbar(self, mappable=None, ax=None, label=None, **kw):
        it = mappable if isinstance(mappable, dict) else self._last
        if it is not None:
            it['colorbar'] = label if label else True

    def add_subplot(self, r=1, c=1, i=1):
        self._d['rows'], self._d['cols'] = r, c
        return self._ax(i - 1)

    def _spec(self):
        d = dict(self._d)
        d['axes'] = [a._d for a in sorted(self._axes, key=lambda a: a._d['slot'])]
        return d


def _fig():
    if not _open:
        _open.append(Figure())
    return _open[-1]


def figure(num=None, figsize=None, **kw):
    f = Figure(figsize)
    _open.append(f)
    return f


def subplots(nrows=1, ncols=1, figsize=None, **kw):
    f = Figure(figsize, nrows, ncols)
    _open.append(f)
    axes = [f._ax(i) for i in range(nrows * ncols)]
    f._cur = axes[-1]
    if nrows * ncols == 1:
        return f, axes[0]
    if nrows == 1 or ncols == 1:
        return f, _AxList(axes)
    return f, _AxList([_AxList(axes[r * ncols:(r + 1) * ncols]) for r in range(nrows)])


def subplot(r=1, c=1, i=1):
    if isinstance(r, int) and r > 100:
        r, c, i = r // 100, (r // 10) % 10, r % 10
    f = _fig()
    f._d['rows'], f._d['cols'] = r, c
    return f._ax(i - 1)


def gca():
    return _fig()._ax()


def gcf():
    return _fig()


def show(*a, **kw):
    while _open:
        f = _open.pop(0)
        if f._axes:
            _figs.append(f._spec())


def close(*a, **kw):
    _open.clear()


def colorbar(mappable=None, label=None, **kw):
    _fig().colorbar(mappable, label=label)


def suptitle(s, **kw):
    _fig().suptitle(s)


def tight_layout(*a, **kw):
    pass


def savefig(*a, **kw):
    pass


def _reset():
    _figs.clear()
    _open.clear()


def _collect():
    show()
    out = list(_figs)
    _figs.clear()
    return out


def _forward(name, target=None):
    def f(*a, **kw):
        return getattr(gca(), target or name)(*a, **kw)
    f.__name__ = name
    return f


for _n in ('plot', 'semilogx', 'semilogy', 'loglog', 'step', 'scatter', 'bar', 'hist', 'fill_between', 'errorbar', 'axhline', 'axvline', 'text', 'annotate', 'imshow', 'contour',
           'contourf', 'pcolormesh', 'legend', 'grid', 'axis', 'tick_params'):
    globals()[_n] = _forward(_n)
for _n, _t in (('xlabel', 'set_xlabel'), ('ylabel', 'set_ylabel'), ('title', 'set_title'), ('xlim', 'set_xlim'), ('ylim', 'set_ylim'), ('xscale', 'set_xscale'), ('yscale', 'set_yscale'),
               ('xticks', 'set_xticks'), ('yticks', 'set_yticks')):
    globals()[_n] = _forward(_n, _t)


def __getattr__(name):
    raise AttributeError('The small matplotlib in this page has no pyplot.' + name + '. See help(plt) for what it supports.')
