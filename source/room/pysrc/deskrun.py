"""Runs one piece of code for the study room: captures what it prints, the figures it draws and, for an exercise, its checks."""
import sys, time, json, traceback
import matplotlib.pyplot as plt

LIMIT = 60000


class _Out:
    def __init__(self, emit):
        self.parts, self.n, self.cut, self.emit = [], 0, False, emit

    def write(self, s):
        s = s if isinstance(s, str) else str(s)
        if self.n < LIMIT:
            s2 = s[:LIMIT - self.n]
            self.parts.append(s2)
            self.n += len(s2)
            self.emit(s2)
            if len(s2) < len(s):
                self.cut = True
        else:
            self.cut = True
        return len(s)

    def flush(self):
        pass

    def isatty(self):
        return False


def _trace(code, name):
    etype, e, tb = sys.exc_info()
    lines = code.split('\n')
    rows = []
    for fr in traceback.extract_tb(tb):
        if fr.filename == name and fr.lineno:
            src = lines[fr.lineno - 1].strip() if 0 < fr.lineno <= len(lines) else ''
            rows.append('line %d%s:  %s' % (fr.lineno, '' if fr.name == '<module>' else ', in ' + fr.name, src))
    if isinstance(e, SyntaxError) and e.lineno:
        rows.append('line %d:  %s' % (e.lineno, (e.text or '').strip()))
    msg = str(e)
    return '\n'.join(rows[-6:] + [etype.__name__ + (': ' + msg if msg else '')])


def run(code, tests, emit):
    if not isinstance(tests, (list, tuple)):
        tests = None  # no checks: a missing value from JavaScript is not always None
    plt._reset()
    out = _Out(emit)
    old = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = out
    g = {'__name__': '__main__'}
    ok, err, results, t0 = True, '', None, time.time()
    try:
        try:
            exec(compile(code, '<your code>', 'exec'), g)
        except BaseException:
            ok, err = False, _trace(code, '<your code>')
        try:
            figs = plt._collect()
        except Exception:
            figs = []
        if tests is not None:
            results = []
            g['_stdout'] = ''.join(out.parts)
            for label, src in tests:
                if not ok:
                    results.append([label, False, 'your code stopped with an error before this check could run'])
                    continue
                try:
                    exec(compile(src, '<check>', 'exec'), g)
                    results.append([label, True, ''])
                except AssertionError as e:
                    results.append([label, False, str(e) or 'the check failed'])
                except BaseException as e:
                    results.append([label, False, type(e).__name__ + ': ' + str(e)])
    finally:
        sys.stdout, sys.stderr = old
    return json.dumps({'ok': ok, 'error': err, 'out': ''.join(out.parts), 'cut': out.cut, 'figs': figs, 'tests': results, 'ms': int((time.time() - t0) * 1000)})
