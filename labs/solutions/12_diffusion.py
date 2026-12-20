import numpy as np

rng = np.random.default_rng(10)
T, S = 200, 2.0
beta = np.concatenate([[0.0], np.linspace(1e-4, 0.05, T)])
alpha = 1 - beta
abar = np.cumprod(alpha)


def q_sample(x0, t, eps):
    """Noise x0 to step t in one jump."""
    return np.sqrt(abar[t]) * x0 + np.sqrt(1 - abar[t]) * eps


def posterior_mean(x0, xt, t):
    """Mean of q(x_{t-1} | x_t, x_0)."""
    return (np.sqrt(abar[t - 1]) * beta[t] * x0 + np.sqrt(alpha[t]) * (1 - abar[t - 1]) * xt) / (1 - abar[t])


def eps_star(xt, t):
    """The optimal noise prediction for data distributed as N(0, S^2)."""
    x0_hat = np.sqrt(abar[t]) * S ** 2 / (abar[t] * S ** 2 + 1 - abar[t]) * xt
    return (xt - np.sqrt(abar[t]) * x0_hat) / np.sqrt(1 - abar[t])


def reverse_step(xt, t, z):
    """One denoising step from x_t to x_{t-1}, using eps_star and fresh noise z (ignored at t = 1)."""
    mean = (xt - beta[t] / np.sqrt(1 - abar[t]) * eps_star(xt, t)) / np.sqrt(alpha[t])
    return mean + (np.sqrt(beta[t]) * z if t > 1 else 0.0)


def check(name, ok):
    print(("PASS  " if ok else "FAIL  ") + name)
    return bool(ok)


results = []
n = 200000
x0 = S * rng.normal(size=n)
print(f"signal left at the last step: abar_T = {abar[T]:.4f}")
for t in (1, 50, 200):
    xt = q_sample(x0, t, rng.normal(size=n))
    print(f"  step {t:3d}: variance of x_t {xt.var():.3f}   theory {abar[t] * S ** 2 + 1 - abar[t]:.3f}")
xt = q_sample(x0, 50, rng.normal(size=n))
results.append(check("the variance of x_t is abar s^2 + 1 - abar", abs(xt.var() - (abar[50] * S ** 2 + 1 - abar[50])) < 0.03))

t = 80
eps = rng.normal(size=5)
x0s = S * rng.normal(size=5)
xts = q_sample(x0s, t, eps)
via_eps = (xts - beta[t] / np.sqrt(1 - abar[t]) * eps) / np.sqrt(alpha[t])
results.append(check("the posterior mean equals its noise form when the true noise is used", np.allclose(posterior_mean(x0s, xts, t), via_eps)))

eps_all = rng.normal(size=n)
xt_all = q_sample(x0, t, eps_all)
mse_star = np.mean((eps_all - eps_star(xt_all, t)) ** 2)
mse_zero = np.mean(eps_all ** 2)
slope = np.sum(eps_all * xt_all) / np.sum(xt_all ** 2)      # the best linear predictor of the noise, fitted on the samples
print(f"noise-prediction error at step {t}: optimal {mse_star:.4f}, predicting zero {mse_zero:.4f}")
results.append(check("eps_star beats predicting zero", mse_star < mse_zero))
results.append(check("eps_star agrees with the best predictor fitted on samples", abs(slope - eps_star(1.0, t)) < 0.01))

x = rng.normal(size=n)
for t in range(T, 0, -1):
    x = reverse_step(x, t, rng.normal(size=n))
print(f"samples from the reverse process: mean {x.mean():.3f}, standard deviation {x.std():.3f} (data: 0 and {S})")
results.append(check("the sampler recovers the data's standard deviation within 3%", abs(x.std() - S) < 0.03 * S))
results.append(check("and its mean", abs(x.mean()) < 0.03))

print("\nALL CHECKS PASSED" if all(results) else "\nSome checks failed.")
