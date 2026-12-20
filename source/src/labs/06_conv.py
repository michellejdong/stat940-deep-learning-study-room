"""
id: conv
title: Convolution by hand: shapes, parameters, receptive fields
lec: 6
minutes: 30
maps: Assignment 1, question 5
---
Build the three things Assignment 1 asks you to reason about for a convolutional architecture.

- `out_size`: $\lfloor (n + 2p - k)/s \rfloor + 1$.
- `conv2d`: cross-correlation of one channel with one kernel, with stride and zero padding. Output entry $(i, j)$ is the sum of kernel weights times the patch whose top-left corner is $(i s, j s)$ in the padded input.
- `receptive_field`: for layers given as (kernel, stride) pairs, $r_l = r_{l-1} + (k_l - 1)\, j_{l-1}$ and $j_l = j_{l-1}\, s_l$, starting from $r_0 = j_0 = 1$.

**Your job:** implement all three. The checks include translation equivariance and a counterexample showing that pooling is not exactly translation invariant.
"""
import numpy as np

rng = np.random.default_rng(4)


def out_size(n, k, s=1, p=0):
    # >>> the output-width formula
    return (n + 2 * p - k) // s + 1
    # <<<


def conv2d(x, kernel, stride=1, pad=0):
    """Cross-correlate the 2-D array x with the 2-D kernel."""
    # >>> pad x with zeros, then fill an output array of the right size patch by patch
    xp = np.pad(x, pad)
    kh, kw = kernel.shape
    oh, ow = (xp.shape[0] - kh) // stride + 1, (xp.shape[1] - kw) // stride + 1
    out = np.zeros((oh, ow))
    for i in range(oh):
        for j in range(ow):
            out[i, j] = np.sum(xp[i * stride:i * stride + kh, j * stride:j * stride + kw] * kernel)
    return out
    # <<<


def receptive_field(layers):
    """layers: list of (kernel, stride). Returns the receptive field of one unit of the last layer, in input pixels."""
    # >>> track the receptive field r and the jump j through the layers
    r, j = 1, 1
    for k, s in layers:
        r += (k - 1) * j
        j *= s
    return r
    # <<<


def n_parameters(k, c_in, c_out):
    return (k * k * c_in + 1) * c_out


def check(name, ok):
    print(("PASS  " if ok else "FAIL  ") + name)
    return bool(ok)


results = []
results.append(check("7x7 kernel, stride 2, padding 3 on width 64 gives 32", out_size(64, 7, 2, 3) == 32))
results.append(check("5x5 kernel on width 32 gives 28", out_size(32, 5) == 28))
print(f"six 5x5 filters on 3 channels: {n_parameters(5, 3, 6)} parameters; a dense layer between the same shapes: {32 * 32 * 3 * 28 * 28 * 6:,}")

x = rng.normal(size=(9, 9))
k = rng.normal(size=(3, 3))
slow = np.array([[sum(x[i + a, j + b] * k[a, b] for a in range(3) for b in range(3)) for j in range(7)] for i in range(7)])
results.append(check("conv2d matches the definition entry by entry", np.allclose(conv2d(x, k), slow)))
results.append(check("stride and padding give the predicted shape", conv2d(x, k, stride=2, pad=1).shape == (out_size(9, 3, 2, 1),) * 2))

step = np.zeros((6, 8)); step[:, 4:] = 1.0
edge = np.array([[-1.0, 0.0, 1.0]] * 3)
response = conv2d(step, edge)
print("vertical-edge kernel on a step image, one row of the output:", response[0])
results.append(check("the edge kernel fires only at the step", np.allclose(response[0], [0, 0, 3, 3, 0, 0])))

big = rng.normal(size=(12, 12))
shifted = np.roll(big, 2, axis=1)
a, b = conv2d(big, k), conv2d(shifted, k)
results.append(check("translation equivariance: shifting the input shifts the feature map", np.allclose(a[:, :-2], b[:, 2:])))

pool = lambda m: m.reshape(m.shape[0] // 2, 2, m.shape[1] // 2, 2).max(axis=(1, 3))
spot = np.zeros((4, 4)); spot[0, 1] = 1.0
moved = np.roll(spot, 1, axis=1)
print("2x2 max pooling of a single bright pixel, before and after a one-pixel shift:", pool(spot)[0], pool(moved)[0])
results.append(check("pooling is not exactly invariant: a one-pixel shift can move the pooled output", not np.allclose(pool(spot), pool(moved))))

results.append(check("three 3x3 stride-1 layers see 7 pixels", receptive_field([(3, 1)] * 3) == 7))
results.append(check("conv 3, pool 2 with stride 2, conv 3 sees 8 pixels", receptive_field([(3, 1), (2, 2), (3, 1)]) == 8))

print("\nALL CHECKS PASSED" if all(results) else "\nSome checks failed.")
