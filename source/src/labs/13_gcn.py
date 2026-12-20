"""
id: gcn
title: Graph filters and the graph convolutional layer
lec: 18, 19
minutes: 35
maps: Assignment 3, questions 4 and 5
---
Three pieces, each small.

1. `normalized_adjacency(A)`: $\hat A = \tilde D^{-1/2}(A + I)\tilde D^{-1/2}$, the propagation matrix of a graph convolutional layer.
2. `gcn_layer(A_hat, H, W)`: $\max(0,\; \hat A H W)$.
3. `cheb_filter(L, x, theta)`: $\sum_k \theta_k T_k(\tilde L)\, x$ with $\tilde L = 2L/\lambda_{\max} - I$, computed with the recurrence $T_k = 2\tilde L\, T_{k-1} - T_{k-2}$ applied to the vector, never by forming powers of the matrix.

The checks reproduce the path-graph example from the notes, show that a degree-$K$ Chebyshev filter reaches exactly $K$ hops (the locality question in Assignment 3), compare a graph layer with a plain layer on a two-community graph, and exhibit oversmoothing.
"""
import numpy as np

rng = np.random.default_rng(11)


def path_graph(n):
    A = np.zeros((n, n))
    for i in range(n - 1):
        A[i, i + 1] = A[i + 1, i] = 1
    return A


def laplacian(A):
    return np.diag(A.sum(axis=1)) - A


def normalized_adjacency(A):
    """Add self-loops, then normalize symmetrically by the new degrees."""
    # >>> A_tilde = A + I;  d = row sums of A_tilde;  return D^{-1/2} A_tilde D^{-1/2}
    A_tilde = A + np.eye(len(A))
    d = A_tilde.sum(axis=1)
    return A_tilde / np.sqrt(np.outer(d, d))
    # <<<


def gcn_layer(A_hat, H, W):
    """One graph convolutional layer with a rectifier."""
    # >>> propagate, transform, rectify
    return np.maximum(0, A_hat @ H @ W)
    # <<<


def cheb_filter(L, x, theta):
    """Apply sum_k theta[k] T_k(L_tilde) to the vector x."""
    lam_max = np.linalg.eigvalsh(L)[-1]
    L_tilde = 2 * L / lam_max - np.eye(len(L))
    # >>> t0 = x, t1 = L_tilde x, then t_k = 2 L_tilde t_{k-1} - t_{k-2}; accumulate theta[k] * t_k
    t_prev, t_cur = x, L_tilde @ x
    out = theta[0] * t_prev
    if len(theta) > 1:
        out = out + theta[1] * t_cur
    for k in range(2, len(theta)):
        t_prev, t_cur = t_cur, 2 * L_tilde @ t_cur - t_prev
        out = out + theta[k] * t_cur
    return out
    # <<<


def check(name, ok):
    print(("PASS  " if ok else "FAIL  ") + name)
    return bool(ok)


results = []
L3 = laplacian(path_graph(3))
print("Laplacian eigenvalues of the path 1 - 2 - 3:", np.round(np.linalg.eigvalsh(L3), 6))
results.append(check("they are 0, 1 and 3", np.allclose(np.linalg.eigvalsh(L3), [0, 1, 3])))

A = path_graph(9)
A_hat = normalized_adjacency(A)
ev = np.linalg.eigvalsh(A_hat)
results.append(check("the propagation matrix is symmetric with eigenvalues in (-1, 1]", np.allclose(A_hat, A_hat.T) and ev.min() > -1 and abs(ev.max() - 1) < 1e-9))

impulse = np.zeros(9); impulse[4] = 1.0
theta = rng.normal(size=3)                       # a degree-2 filter
y = cheb_filter(laplacian(A), impulse, theta)
print("degree-2 Chebyshev filter applied to an impulse at the middle node:", np.round(y, 3))
results.append(check("the response is zero beyond two hops", np.allclose(y[[0, 1, 7, 8]], 0)))
results.append(check("and non-zero at exactly two hops", abs(y[2]) > 1e-6 and abs(y[6]) > 1e-6))
Lt = 2 * laplacian(A) / np.linalg.eigvalsh(laplacian(A))[-1] - np.eye(9)
dense = theta[0] * np.eye(9) + theta[1] * Lt + theta[2] * (2 * Lt @ Lt - np.eye(9))
results.append(check("the recurrence agrees with the polynomial written out", np.allclose(y, dense @ impulse)))

# two communities of 20 nodes; features are pure noise plus a weak class signal
n, half = 40, 20
labels = np.array([0] * half + [1] * half)
prob = np.where(labels[:, None] == labels[None, :], 0.4, 0.02)
G = np.triu((rng.random((n, n)) < prob).astype(float), 1); G = G + G.T
Xf = rng.normal(size=(n, 4)); Xf[:, 0] += 0.6 * (2 * labels - 1)
plain_acc = np.mean((Xf[:, 0] > 0) == labels)
smoothed = normalized_adjacency(G) @ normalized_adjacency(G) @ Xf
graph_acc = np.mean((smoothed[:, 0] > 0) == labels)
print(f"classifying by the sign of the signal feature: without the graph {plain_acc:.2f}, after two propagations {graph_acc:.2f}")
results.append(check("propagating over the graph improves on features alone", graph_acc > plain_acc))

W = rng.normal(size=(4, 3))
H1 = gcn_layer(normalized_adjacency(G), Xf, W)
results.append(check("the layer returns non-negative features of shape (n, 3)", H1.shape == (n, 3) and H1.min() >= 0))

deep = Xf.copy()
P = normalized_adjacency(G)
for _ in range(200):
    deep = P @ deep
profile = np.sqrt(G.sum(axis=1) + 1)
ratio = deep[:, 0] / profile
print(f"after 200 propagations, spread of (feature / sqrt(degree + 1)) across nodes: {ratio.std() / abs(ratio.mean()):.2e}")
results.append(check("oversmoothing: every node's feature is proportional to sqrt(degree + 1)", ratio.std() < 1e-3 * abs(ratio.mean())))

print("\nALL CHECKS PASSED" if all(results) else "\nSome checks failed.")
