"""
id: dpo
title: Preference losses: the reward model and direct preference optimization
lec: 14
minutes: 25
maps: Assignment 2, question 4
---
Both losses in chapter 14 are the same Bradley–Terry form, $-\log \sigma(\text{margin})$.

- Reward model: the margin is $r(x, y_w) - r(x, y_l)$.
- Direct preference optimization: the margin is $u = \beta\big[(\log \pi_\theta(y_w) - \log \pi_{\text{ref}}(y_w)) - (\log \pi_\theta(y_l) - \log \pi_{\text{ref}}(y_l))\big]$.

Here the policy is a softmax over five candidate answers to one prompt, with logits $\theta$. Because $\log \pi_\theta(y) = \theta_y - \log \sum_k e^{\theta_k}$, the normalizer cancels in the margin, and the gradient is

$$ \nabla_\theta \mathcal{L} = -\,\sigma(-u)\; \beta\, (e_w - e_l), $$

where $e_w$ and $e_l$ are one-hot vectors. This cancellation is the reason the method needs no sampling.

**Your job:** implement the two losses and the gradient.
"""
import numpy as np

rng = np.random.default_rng(8)


def sigmoid(u):
    return 1 / (1 + np.exp(-u))


def log_softmax(z):
    return z - (np.log(np.sum(np.exp(z - z.max()))) + z.max())


def reward_model_loss(r_w, r_l):
    """Mean of -log sigmoid(r_w - r_l) over arrays of preferred and rejected rewards."""
    # >>> use log(1 + exp(-margin)), which is -log sigmoid(margin)
    return np.mean(np.log1p(np.exp(-(np.asarray(r_w) - np.asarray(r_l)))))
    # <<<


def dpo_loss(theta, theta_ref, w, l, beta):
    """Direct preference optimization loss for one pair: answer w is preferred to answer l."""
    # >>> compute the margin u from the log-probabilities of the policy and the reference, then -log sigmoid(u)
    lp, lr = log_softmax(theta), log_softmax(theta_ref)
    u = beta * ((lp[w] - lr[w]) - (lp[l] - lr[l]))
    return np.log1p(np.exp(-u))
    # <<<


def dpo_grad(theta, theta_ref, w, l, beta):
    """Gradient of dpo_loss with respect to the logits theta."""
    # >>> -sigmoid(-u) * beta * (e_w - e_l)
    lp, lr = log_softmax(theta), log_softmax(theta_ref)
    u = beta * ((lp[w] - lr[w]) - (lp[l] - lr[l]))
    g = np.zeros_like(theta)
    g[w] -= sigmoid(-u) * beta
    g[l] += sigmoid(-u) * beta
    return g
    # <<<


def check(name, ok):
    print(("PASS  " if ok else "FAIL  ") + name)
    return bool(ok)


results = []
r_w, r_l = rng.normal(size=200) + 0.5, rng.normal(size=200)
results.append(check("equal rewards give a loss of log 2", abs(reward_model_loss([1.3], [1.3]) - np.log(2)) < 1e-12))
results.append(check("adding a constant to every reward changes nothing", abs(reward_model_loss(r_w + 7, r_l + 7) - reward_model_loss(r_w, r_l)) < 1e-12))
results.append(check("ranking the pair correctly by a wide margin gives a small loss", reward_model_loss([6.0], [0.0]) < 0.01))

theta_ref = rng.normal(size=5)
theta = theta_ref.copy()
w, l, beta = 3, 1, 0.5
results.append(check("at the reference policy the loss is log 2", abs(dpo_loss(theta, theta_ref, w, l, beta) - np.log(2)) < 1e-12))

theta_test = theta_ref + rng.normal(size=5)
numeric = np.zeros(5)
for i in range(5):
    e = np.zeros(5); e[i] = 1e-6
    numeric[i] = (dpo_loss(theta_test + e, theta_ref, w, l, beta) - dpo_loss(theta_test - e, theta_ref, w, l, beta)) / 2e-6
results.append(check("the gradient matches finite differences", np.allclose(dpo_grad(theta_test, theta_ref, w, l, beta), numeric, atol=1e-6)))
results.append(check("only the two compared answers receive gradient", np.count_nonzero(np.round(numeric, 6)) == 2))

p_before = np.exp(log_softmax(theta))
for _ in range(200):
    theta = theta - 0.5 * dpo_grad(theta, theta_ref, w, l, beta)
p_after = np.exp(log_softmax(theta))
print(f"probability of the preferred answer: {p_before[w]:.3f} -> {p_after[w]:.3f};  rejected: {p_before[l]:.3f} -> {p_after[l]:.3f}")
print(f"loss after training: {dpo_loss(theta, theta_ref, w, l, beta):.4f}")
results.append(check("training raises the preferred answer and lowers the rejected one", p_after[w] > p_before[w] and p_after[l] < p_before[l]))

kl = np.sum(p_after * (np.log(p_after) - np.log(p_before)))
print(f"divergence from the reference after training: {kl:.3f}")
results.append(check("the policy has moved away from the reference by a finite amount", 0 < kl < 10))

print("\nALL CHECKS PASSED" if all(results) else "\nSome checks failed.")
