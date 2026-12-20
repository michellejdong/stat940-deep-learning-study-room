"""
id: vae
title: The evidence lower bound where everything is known
lec: 15
minutes: 30
maps: Assignment 2, questions 5 and 6
---
In the model $z \sim \mathcal{N}(0, 1)$, $x \mid z \sim \mathcal{N}(z, s^2)$ every quantity in a variational autoencoder has a closed form, so each identity can be checked to many digits.

With $q(z) = \mathcal{N}(m, v^2)$:

- reconstruction term $\mathbb{E}_q[\log p(x \mid z)] = -\tfrac12 \log(2\pi s^2) - \dfrac{(x - m)^2 + v^2}{2 s^2}$,
- divergence from the prior $\mathrm{KL} = \tfrac12 (m^2 + v^2 - \log v^2 - 1)$,
- evidence $\log p(x) = \log \mathcal{N}(x;\, 0,\, 1 + s^2)$, and true posterior $\mathcal{N}\big(x/(1+s^2),\; s^2/(1+s^2)\big)$.

**Your job:** implement the closed-form bound, a Monte Carlo estimate of it using the reparameterization $z = m + v\,\epsilon$, and its gradient. The checks verify that the gap equals the divergence from $q$ to the true posterior, and that gradient ascent on the bound finds that posterior.
"""
import numpy as np

rng = np.random.default_rng(9)
S2 = 0.5


def elbo(x, m, v):
    """Evidence lower bound in closed form for q = N(m, v^2)."""
    # >>> reconstruction term minus the divergence from the prior
    recon = -0.5 * np.log(2 * np.pi * S2) - ((x - m) ** 2 + v ** 2) / (2 * S2)
    kl = 0.5 * (m ** 2 + v ** 2 - np.log(v ** 2) - 1)
    return recon - kl
    # <<<


def elbo_sampled(x, m, v, n=200000):
    """Monte Carlo estimate: average of log p(x, z) - log q(z) over z = m + v * eps."""
    eps = rng.normal(size=n)
    # >>> z from the reparameterization, then the average of log p(x|z) + log p(z) - log q(z)
    z = m + v * eps
    log_lik = -0.5 * np.log(2 * np.pi * S2) - (x - z) ** 2 / (2 * S2)
    log_prior = -0.5 * np.log(2 * np.pi) - z ** 2 / 2
    log_q = -0.5 * np.log(2 * np.pi * v ** 2) - eps ** 2 / 2
    return np.mean(log_lik + log_prior - log_q)
    # <<<


def elbo_grad(x, m, v):
    """Partial derivatives of the closed-form bound with respect to m and v."""
    # >>> d/dm = (x - m)/s^2 - m ;  d/dv = -v/s^2 - v + 1/v
    return (x - m) / S2 - m, -v / S2 - v + 1 / v
    # <<<


def log_evidence(x):
    return -0.5 * np.log(2 * np.pi * (1 + S2)) - x ** 2 / (2 * (1 + S2))


def kl_gauss(m1, v1, m2, v2):
    """KL( N(m1, v1^2) || N(m2, v2^2) )."""
    return np.log(v2 / v1) + (v1 ** 2 + (m1 - m2) ** 2) / (2 * v2 ** 2) - 0.5


def check(name, ok):
    print(("PASS  " if ok else "FAIL  ") + name)
    return bool(ok)


results = []
x, m, v = 1.5, 0.2, 0.9
post_m, post_v = x / (1 + S2), np.sqrt(S2 / (1 + S2))
exact, sampled = elbo(x, m, v), elbo_sampled(x, m, v)
print(f"bound: closed form {exact:.4f}, sampled {sampled:.4f};  log p(x) = {log_evidence(x):.4f}")
results.append(check("the sampled bound matches the closed form", abs(exact - sampled) < 0.01))
results.append(check("the bound is below the evidence", exact < log_evidence(x)))
gap = log_evidence(x) - exact
print(f"gap {gap:.6f};  divergence from q to the true posterior {kl_gauss(m, v, post_m, post_v):.6f}")
results.append(check("the gap is exactly KL(q || true posterior)", abs(gap - kl_gauss(m, v, post_m, post_v)) < 1e-10))
results.append(check("at the true posterior the bound equals the evidence", abs(elbo(x, post_m, post_v) - log_evidence(x)) < 1e-10))

gm, gv = elbo_grad(x, m, v)
num_m = (elbo(x, m + 1e-6, v) - elbo(x, m - 1e-6, v)) / 2e-6
num_v = (elbo(x, m, v + 1e-6) - elbo(x, m, v - 1e-6)) / 2e-6
results.append(check("the gradient matches finite differences", abs(gm - num_m) < 1e-6 and abs(gv - num_v) < 1e-6))

for _ in range(2000):
    gm, gv = elbo_grad(x, m, v)
    m, v = m + 0.05 * gm, v + 0.05 * gv
print(f"after gradient ascent: q = N({m:.4f}, {v:.4f}^2);  true posterior N({post_m:.4f}, {post_v:.4f}^2)")
results.append(check("gradient ascent on the bound recovers the true posterior", abs(m - post_m) < 1e-6 and abs(v - post_v) < 1e-6))

print("\nALL CHECKS PASSED" if all(results) else "\nSome checks failed.")
