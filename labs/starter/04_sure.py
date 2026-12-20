import numpy as np

rng = np.random.default_rng(2)
n, d, sigma = 40, 12, 0.5
X = rng.normal(size=(n, d))
f = X @ (rng.normal(size=d) * (rng.random(d) < 0.4))     # the true mean, from a sparse weight vector


def smoother(X, alpha):
    """Return the n-by-n matrix S with yhat = S @ y for ridge regression with penalty alpha."""
    # TODO: S = X (X^T X + alpha I)^{-1} X^T
    raise NotImplementedError("TODO")


def sure(y, S, sigma2):
    """Stein's unbiased estimate of the true error ||S y - f||^2."""
    # TODO: training error, minus n sigma^2, plus 2 sigma^2 trace(S)
    raise NotImplementedError("TODO")


def check(name, ok):
    print(("PASS  " if ok else "FAIL  ") + name)
    return bool(ok)


results = []
S0 = smoother(X, 0.0)
print(f"least squares: trace(S) = {np.trace(S0):.3f} (number of features d = {d})")
results.append(check("with no penalty the trace of S equals d", abs(np.trace(S0) - d) < 1e-6))

alphas = [0.0, 0.3, 1.0, 3.0, 10.0, 30.0, 100.0]
noise = sigma * rng.normal(size=(3000, n))      # the same noise draws for every penalty
est, true, train = [], [], []
for alpha in alphas:
    S = smoother(X, alpha)
    e_sum = t_sum = r_sum = 0.0
    for e in noise:
        y = f + e
        e_sum += sure(y, S, sigma ** 2)
        t_sum += np.sum((S @ y - f) ** 2)
        r_sum += np.sum((S @ y - y) ** 2)
    est.append(e_sum / len(noise)); true.append(t_sum / len(noise)); train.append(r_sum / len(noise))
    print(f"alpha {alpha:6.1f}: trace(S) {np.trace(S):5.2f}   training error {train[-1]:6.2f}   estimate {est[-1]:6.3f}   true error {true[-1]:6.3f}")

gap = max(abs(a - b) for a, b in zip(est, true))
chosen = int(np.argmin(est))
results.append(check("the estimate matches the true error on average (within 0.15)", gap < 0.15))
results.append(check("training error only ever rises with the penalty", train == sorted(train)))
results.append(check("true error is lowest at a penalty strictly between the extremes", 0 < int(np.argmin(true)) < len(alphas) - 1))
results.append(check("the penalty chosen by the estimate is within 2% of the best true error", true[chosen] <= 1.02 * min(true)))
print(f"penalty chosen by the estimate: alpha = {alphas[chosen]}")

print("\nALL CHECKS PASSED" if all(results) else "\nSome checks failed.")
