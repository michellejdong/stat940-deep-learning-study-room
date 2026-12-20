"""
id: perceptron
title: The perceptron and its mistake bound
lec: 2
minutes: 20
maps: Assignment 1, question 1
---
Implement the perceptron update, then check the convergence theorem on data you can measure.

The data are separable through the origin by the unit vector $w^\star$, with margin $\gamma = \min_i y_i\, w^{\star\top} x_i$ and radius $R = \max_i \lVert x_i \rVert$. The theorem says the number of updates is at most $(R/\gamma)^2$, whatever the order of the points.

**Your job:** fill in the update inside `perceptron`. Then run the file: it trains on three different orderings and compares the number of mistakes with the bound.
"""
import numpy as np

rng = np.random.default_rng(0)


def make_data(n=200, margin=0.3):
    """Points in the square [-1, 1]^2, at least `margin` away from the line through the origin with normal w_star."""
    w_star = np.array([0.6, -0.8])  # a unit vector
    X = rng.uniform(-1, 1, size=(6 * n, 2))
    X = X[np.abs(X @ w_star) >= margin][:n]
    y = np.sign(X @ w_star)
    return X, y, w_star


def perceptron(X, y, max_epochs=1000):
    """Run the perceptron from w = 0. Returns (w, number of mistakes)."""
    w = np.zeros(X.shape[1])
    mistakes = 0
    for _ in range(max_epochs):
        clean_pass = True
        for x_i, y_i in zip(X, y):
            # >>> if this point is misclassified (y_i * w.x_i <= 0): add y_i * x_i to w, count the mistake, set clean_pass = False
            if y_i * (w @ x_i) <= 0:
                w = w + y_i * x_i
                mistakes += 1
                clean_pass = False
            # <<<
        if clean_pass:
            break
    return w, mistakes


def check(name, ok):
    print(("PASS  " if ok else "FAIL  ") + name)
    return bool(ok)


X, y, w_star = make_data()
R = np.max(np.linalg.norm(X, axis=1))
gamma = np.min(y * (X @ w_star))
bound = (R / gamma) ** 2
print(f"radius R = {R:.3f}, margin gamma = {gamma:.3f}, bound (R/gamma)^2 = {bound:.1f}")

results = []
for trial in range(3):
    order = rng.permutation(len(X))
    w, mistakes = perceptron(X[order], y[order])
    separated = np.all(y * (X @ w) > 0)
    print(f"ordering {trial + 1}: {mistakes} mistakes, all points separated: {separated}")
    results.append(check(f"ordering {trial + 1} separates the data", separated))
    results.append(check(f"ordering {trial + 1} stays within the bound", 0 < mistakes <= bound))

print("\nALL CHECKS PASSED" if all(results) else "\nSome checks failed.")
