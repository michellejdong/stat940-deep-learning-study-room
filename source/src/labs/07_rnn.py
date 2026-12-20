"""
id: rnn
title: Gradients through time
lec: 8
minutes: 25
maps: Assignment 1, question 6
---
For $h_j = \tanh(W h_{j-1} + U x_j)$ the sensitivity of a late state to an early one is a product of Jacobians,

$$ \frac{\partial h_t}{\partial h_k} = \prod_{j=k+1}^{t} \operatorname{diag}(1 - h_j^2)\, W, \qquad \Big\lVert \frac{\partial h_t}{\partial h_k} \Big\rVert \le \sigma_{\max}(W)^{\,t-k} . $$

**Your job:** implement `jacobian`, which multiplies those factors in the right order (the latest step on the left). The checks compare it with a finite-difference Jacobian, verify the bound, and then look at the gated alternative: along the cell path of a long short-term memory unit the factor is just the forget gate.
"""
import numpy as np

rng = np.random.default_rng(5)
H, T = 8, 40


def scaled_weights(sigma_max):
    W = rng.normal(size=(H, H))
    return W * (sigma_max / np.linalg.svd(W, compute_uv=False)[0])


def run(W, U, xs, h_start, start=0):
    """Apply the recurrence for inputs xs[start:], beginning from state h_start. Returns the list of states after each step."""
    hs, h = [], h_start
    for x in xs[start:]:
        h = np.tanh(W @ h + U @ x)
        hs.append(h)
    return hs


def jacobian(W, hs, k, t):
    """d h_t / d h_k for states hs[0..] where hs[j] is the state after step j (so hs[k] is h_k). Requires k < t."""
    # >>> start from the identity and left-multiply by diag(1 - hs[j]**2) @ W for j = k+1, ..., t
    J = np.eye(len(W))
    for j in range(k + 1, t + 1):
        J = (np.diag(1 - hs[j] ** 2) @ W) @ J
    return J
    # <<<


def check(name, ok):
    print(("PASS  " if ok else "FAIL  ") + name)
    return bool(ok)


results = []
U = rng.normal(size=(H, 3)) * 0.5
xs = rng.normal(size=(T + 1, 3))
W = scaled_weights(0.9)
hs = run(W, U, xs, np.zeros(H))                # hs[j] = state after input j

k, t = 5, 12
J = jacobian(W, hs, k, t)
numeric = np.zeros((H, H))
for i in range(H):
    e = np.zeros(H); e[i] = 1e-6
    plus = run(W, U, xs, hs[k] + e, start=k + 1)[t - k - 1]
    minus = run(W, U, xs, hs[k] - e, start=k + 1)[t - k - 1]
    numeric[:, i] = (plus - minus) / 2e-6
results.append(check("the Jacobian product matches finite differences", np.allclose(J, numeric, atol=1e-6)))

print("largest singular value 0.9:")
ok_bound = True
for gap in (1, 5, 10, 20, 39):
    norm = np.linalg.norm(jacobian(W, hs, 0, gap), 2)
    ok_bound &= norm <= 0.9 ** gap + 1e-12
    print(f"  {gap:2d} steps back: norm {norm:.2e}   bound 0.9^{gap} = {0.9 ** gap:.2e}")
results.append(check("the norm never exceeds sigma_max^(t-k)", ok_bound))
results.append(check("after 39 steps the gradient has all but vanished", np.linalg.norm(jacobian(W, hs, 0, 39), 2) < 1e-2))

W_big = scaled_weights(3.0)
hs_big = run(W_big, U, 0.01 * xs, 1e-3 * rng.normal(size=H))
grow = [np.linalg.norm(jacobian(W_big, hs_big, 0, g), 2) for g in (1, 2, 3)]
print("largest singular value 3.0, small states: norms after 1, 2, 3 steps:", [f"{v:.2f}" for v in grow])
results.append(check("with large weights the product can grow before tanh saturates", grow[2] > grow[0] > 1))

forget = np.full(T, 0.97)                      # forget gate held at 0.97
cell_path = np.prod(forget[:39])
print(f"gated cell path with forget gate 0.97 over 39 steps: factor {cell_path:.3f}")
results.append(check("the gated path keeps far more gradient than the simple network", cell_path > 100 * np.linalg.norm(jacobian(W, hs, 0, 39), 2)))

print("\nALL CHECKS PASSED" if all(results) else "\nSome checks failed.")
