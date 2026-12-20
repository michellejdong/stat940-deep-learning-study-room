"""
id: dropout
title: Dropout as a penalty, and what batch normalization ignores
lec: 5
minutes: 30
maps: Assignment 1, questions 4 and 7
---
Two facts from the notes, checked numerically.

**Dropout on linear regression.** With a mask of independent $\mathrm{Bernoulli}(p)$ entries on the inputs,

$$ \mathbb{E}_R \lVert y - (R \odot X) w \rVert^2 = \lVert y - pXw \rVert^2 + p(1-p)\, w^\top \operatorname{diag}(X^\top X)\, w , $$

and the test-time weights $\tilde w = p\,w$ solve a ridge problem with penalty $\frac{1-p}{p}\operatorname{diag}(X^\top X)$.

**Batch normalization.** Normalizing each column of a batch removes its scale, so $\mathrm{BN}(aU) = \mathrm{BN}(U)$ for $a > 0$, and the gradient with respect to the incoming weights shrinks by $1/a$.

**Your job:** implement the three short functions marked TODO.
"""
import numpy as np

rng = np.random.default_rng(3)
n, d, p = 50, 6, 0.7
X = rng.normal(size=(n, d)) * rng.uniform(0.5, 2.0, size=d)
y = X @ rng.normal(size=d) + 0.3 * rng.normal(size=n)
w = rng.normal(size=d)


def dropout_loss(X, y, w, p):
    """Expected squared error under input dropout with keep probability p, in closed form."""
    # >>> squared bias term ||y - p X w||^2 plus variance term p (1-p) sum_j (sum_i x_ij^2) w_j^2
    return np.sum((y - p * X @ w) ** 2) + p * (1 - p) * np.sum((X ** 2).sum(axis=0) * w ** 2)
    # <<<


def dropout_loss_sampled(X, y, w, p, batches=300, per_batch=100):
    total = 0.0
    for _ in range(batches):
        R = rng.random((per_batch,) + X.shape) < p
        total += np.sum((y - (R * X) @ w) ** 2)
    return total / (batches * per_batch)


def test_time_weights(X, y, p):
    """The weights used at test time, p * (minimizer of the dropout loss), as the solution of a ridge problem."""
    # >>> solve (X^T X + ((1-p)/p) diag(X^T X)) w_tilde = X^T y
    G = X.T @ X
    return np.linalg.solve(G + (1 - p) / p * np.diag(np.diag(G)), X.T @ y)
    # <<<


def batchnorm(U):
    """Standardize each column of U over the batch (rows): zero mean, unit standard deviation."""
    # >>> subtract the column means, divide by the column standard deviations
    return (U - U.mean(axis=0)) / U.std(axis=0)
    # <<<


def check(name, ok):
    print(("PASS  " if ok else "FAIL  ") + name)
    return bool(ok)


results = []
exact, sampled = dropout_loss(X, y, w, p), dropout_loss_sampled(X, y, w, p)
print(f"dropout loss: closed form {exact:.2f}, average over 30000 sampled masks {sampled:.2f}")
results.append(check("closed form matches the sampled average within 1%", abs(exact - sampled) < 0.01 * exact))

w_tilde = test_time_weights(X, y, p)
eps, grad = 1e-6, np.zeros(d)
for j in range(d):
    e = np.zeros(d); e[j] = eps
    grad[j] = (dropout_loss(X, y, w_tilde / p + e, p) - dropout_loss(X, y, w_tilde / p - e, p)) / (2 * eps)
ols = np.linalg.solve(X.T @ X, X.T @ y)
print(f"norm of least-squares weights {np.linalg.norm(ols):.3f}, of dropout test-time weights {np.linalg.norm(w_tilde):.3f}")
results.append(check("w_tilde / p is a stationary point of the dropout loss", np.linalg.norm(grad) < 1e-3))
results.append(check("dropout shrinks the weights relative to least squares", np.linalg.norm(w_tilde) < np.linalg.norm(ols)))

U = rng.normal(size=(32, 4)) * 5 + 2
results.append(check("batch normalization output has zero mean and unit spread", np.allclose(batchnorm(U).mean(0), 0) and np.allclose(batchnorm(U).std(0), 1)))
results.append(check("batch normalization ignores the scale of its input", np.allclose(batchnorm(3 * U), batchnorm(U))))

Xb, T, W, V = rng.normal(size=(32, 5)), rng.normal(size=(32, 4)), rng.normal(size=(5, 4)), rng.normal(size=(5, 4))


def directional_grad(W0):
    f = lambda Wm: np.sum(batchnorm(Xb @ Wm) * T)
    return (f(W0 + 1e-6 * V) - f(W0 - 1e-6 * V)) / 2e-6


g1, g3 = directional_grad(W), directional_grad(3 * W)
print(f"directional gradient at W: {g1:.5f}; at 3W: {g3:.5f}; ratio {g3 / g1:.4f}")
results.append(check("tripling the weights divides their gradient by three", abs(g3 / g1 - 1 / 3) < 1e-4))

print("\nALL CHECKS PASSED" if all(results) else "\nSome checks failed.")
