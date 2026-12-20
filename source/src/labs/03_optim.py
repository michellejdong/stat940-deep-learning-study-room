"""
id: optim
title: Step sizes and momentum on a quadratic
lec: 3
minutes: 25
maps: Assignment 1, question 2
---
On $Q(w) = \tfrac12 w^\top H w$ everything about gradient descent can be computed exactly, which makes it the right place to test the claims from the notes.

- Plain gradient descent converges exactly when $0 < \eta < 2/\lambda_{\max}$.
- At $\eta = 2/(\lambda_{\min} + \lambda_{\max})$ the error shrinks by $(\kappa - 1)/(\kappa + 1)$ per step.
- With momentum $\beta$ the stable range widens to $0 < \eta < 2(1 + \beta)/\lambda_{\max}$.

**Your job:** implement `gradient_descent` and `momentum`. Both return the list of iterates, starting with `w0`.
"""
import numpy as np

H = np.diag([1.0, 25.0])            # eigenvalues 1 and 25, condition number 25
lam_min, lam_max = 1.0, 25.0
w0 = np.array([1.0, 1.0])


def grad(w):
    return H @ w


def gradient_descent(w0, eta, steps):
    """w <- w - eta * grad(w). Return [w0, w1, ..., w_steps]."""
    path = [w0.copy()]
    # >>> loop `steps` times, appending each new iterate to path
    w = w0.copy()
    for _ in range(steps):
        w = w - eta * grad(w)
        path.append(w.copy())
    # <<<
    return path


def momentum(w0, eta, beta, steps):
    """v <- beta * v - eta * grad(w);  w <- w + v, starting from v = 0. Return the list of iterates."""
    path = [w0.copy()]
    # >>> keep a velocity v, initially zero
    w = w0.copy()
    v = np.zeros_like(w)
    for _ in range(steps):
        v = beta * v - eta * grad(w)
        w = w + v
        path.append(w.copy())
    # <<<
    return path


def check(name, ok):
    print(("PASS  " if ok else "FAIL  ") + name)
    return bool(ok)


def final_norm(path):
    return float(np.linalg.norm(path[-1]))


results = []
limit = 2 / lam_max
print(f"stability limit for gradient descent: eta < 2/lambda_max = {limit:.4f}")
below, above = gradient_descent(w0, 0.98 * limit, 400), gradient_descent(w0, 1.02 * limit, 400)
print(f"  eta just below the limit: |w| after 400 steps = {final_norm(below):.2e}")
print(f"  eta just above the limit: |w| after 400 steps = {final_norm(above):.2e}")
results.append(check("converges just below 2/lambda_max", final_norm(below) < 1e-2))
results.append(check("diverges just above 2/lambda_max", final_norm(above) > 1e2))

best = 2 / (lam_min + lam_max)
kappa = lam_max / lam_min
path = gradient_descent(w0, best, 60)
rate = (np.linalg.norm(path[60]) / np.linalg.norm(path[40])) ** (1 / 20)
print(f"best step size {best:.4f}: measured rate {rate:.4f}, theory (kappa-1)/(kappa+1) = {(kappa - 1) / (kappa + 1):.4f}")
results.append(check("rate at the best step size matches the theory", abs(rate - (kappa - 1) / (kappa + 1)) < 1e-3))

beta = 0.5
limit_m = 2 * (1 + beta) / lam_max
below, above = momentum(w0, 0.98 * limit_m, beta, 600), momentum(w0, 1.02 * limit_m, beta, 600)
print(f"momentum 0.5: stable range widens to eta < {limit_m:.4f}")
results.append(check("momentum converges just below 2(1+beta)/lambda_max", final_norm(below) < 1e-2))
results.append(check("momentum diverges just above it", final_norm(above) > 1e2))

gd_100 = final_norm(gradient_descent(w0, best, 100))
mom_100 = final_norm(momentum(w0, 4 / (np.sqrt(lam_max) + np.sqrt(lam_min)) ** 2, ((np.sqrt(kappa) - 1) / (np.sqrt(kappa) + 1)) ** 2, 100))
print(f"after 100 steps with tuned settings: gradient descent {gd_100:.2e}, momentum {mom_100:.2e}")
results.append(check("tuned momentum beats tuned gradient descent", mom_100 < gd_100))

print("\nALL CHECKS PASSED" if all(results) else "\nSome checks failed.")
