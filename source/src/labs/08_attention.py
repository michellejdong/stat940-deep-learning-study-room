"""
id: attention
title: Scaled dot-product attention, masks and positions
lec: 9, 10
minutes: 30
maps: Assignment 2, questions 1 to 3
---
Implement the attention function and test the properties Assignment 2 probes.

$$ \operatorname{Attention}(Q, K, V) = \operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}} + M\right) V $$

with $M_{ij} = -\infty$ for $j > i$ when the causal mask is on, and zero otherwise.

**Your job:** implement `attention` (return both the output and the weight matrix) and `positional_encoding` with $PE(pos, 2i) = \sin(pos/10000^{2i/d})$ and $PE(pos, 2i+1) = \cos(pos/10000^{2i/d})$.

The checks: rows of weights sum to one; the mask zeroes every future position; self-attention is permutation equivariant (shuffle the inputs, the outputs shuffle the same way), which is exactly why positions must be added; and the similarity of two positional encodings depends only on their distance.
"""
import numpy as np

rng = np.random.default_rng(6)


def softmax(Z):
    Z = Z - Z.max(axis=-1, keepdims=True)
    E = np.exp(Z)
    return E / E.sum(axis=-1, keepdims=True)


def attention(Q, K, V, causal=False):
    """Q: (m, d_k), K: (n, d_k), V: (n, d_v). Returns (output of shape (m, d_v), weights of shape (m, n))."""
    # >>> scores = Q K^T / sqrt(d_k); with causal=True set scores[i, j] = -inf for j > i; weights = softmax over each row
    scores = Q @ K.T / np.sqrt(K.shape[1])
    if causal:
        scores = np.where(np.triu(np.ones_like(scores), k=1) == 1, -np.inf, scores)
    weights = softmax(scores)
    return weights @ V, weights
    # <<<


def positional_encoding(n, d):
    """Return an (n, d) array; d is even."""
    # >>> even columns are sines, odd columns cosines, with frequencies 1 / 10000^(2i/d)
    pos = np.arange(n)[:, None]
    freq = 1.0 / 10000 ** (np.arange(0, d, 2) / d)
    pe = np.zeros((n, d))
    pe[:, 0::2] = np.sin(pos * freq)
    pe[:, 1::2] = np.cos(pos * freq)
    return pe
    # <<<


def check(name, ok):
    print(("PASS  " if ok else "FAIL  ") + name)
    return bool(ok)


results = []
n, d = 6, 16
X = rng.normal(size=(n, d))
out, A = attention(X, X, X)
results.append(check("shapes are (n, d) and (n, n)", out.shape == (n, d) and A.shape == (n, n)))
results.append(check("every row of weights sums to one", np.allclose(A.sum(axis=1), 1)))

_, uniform = attention(np.zeros((2, d)), X, X)
results.append(check("a zero query attends uniformly", np.allclose(uniform, 1 / n)))

out_c, A_c = attention(X, X, X, causal=True)
results.append(check("the causal mask removes every future position", np.allclose(np.triu(A_c, k=1), 0) and np.allclose(A_c.sum(axis=1), 1)))
X2 = X.copy(); X2[4:] = rng.normal(size=(2, d))
out_c2, _ = attention(X2, X2, X2, causal=True)
results.append(check("with the mask, changing later inputs leaves earlier outputs untouched", np.allclose(out_c[:4], out_c2[:4])))

perm = rng.permutation(n)
out_p, _ = attention(X[perm], X[perm], X[perm])
results.append(check("self-attention is permutation equivariant", np.allclose(out_p, out[perm])))

PE = positional_encoding(50, d)
out_pos, _ = attention(X + PE[:n], X + PE[:n], X + PE[:n])
out_pos_p, _ = attention((X + PE[:n])[perm], (X + PE[:n])[perm], (X + PE[:n])[perm])
out_shuffled_words, _ = attention(X[perm] + PE[:n], X[perm] + PE[:n], X[perm] + PE[:n])
results.append(check("with positions added, reordering the words changes the result", not np.allclose(out_shuffled_words, out_pos[perm])))

S = PE @ PE.T
print("similarity of positions (0, 5), (10, 15), (30, 35):", np.round([S[0, 5], S[10, 15], S[30, 35]], 4))
results.append(check("positional similarity depends only on the offset", np.allclose(S[0, 5], S[10, 15]) and np.allclose(S[10, 15], S[30, 35])))
results.append(check("each encoding has squared norm d/2", np.allclose(np.diag(S), d / 2)))

queries, keys = rng.normal(size=(200, 256)), rng.normal(size=(200, 256))
spread_raw = (queries @ keys.T).std()
print(f"standard deviation of raw dot products in 256 dimensions: {spread_raw:.1f}; after dividing by sqrt(256): {spread_raw / 16:.2f}")
results.append(check("dividing by sqrt(d_k) brings the scores back to unit scale", 0.8 < spread_raw / 16 < 1.3))

print("\nALL CHECKS PASSED" if all(results) else "\nSome checks failed.")
