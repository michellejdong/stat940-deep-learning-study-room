import numpy as np

rng = np.random.default_rng(1)


def init(d_in=1, d_hidden=16, d_out=1):
    return [rng.normal(0, 1.0, (d_hidden, d_in)), np.zeros(d_hidden),
            rng.normal(0, 0.3, (d_out, d_hidden)), np.zeros(d_out)]


def forward(params, X):
    W1, b1, W2, b2 = params
    A1 = X @ W1.T + b1          # pre-activations of the hidden layer, shape (n, d_hidden)
    Z1 = np.tanh(A1)            # hidden activations
    Yhat = Z1 @ W2.T + b2       # linear output, shape (n, d_out)
    return Yhat, (X, Z1)


def loss(params, X, Y):
    Yhat, _ = forward(params, X)
    return 0.5 * np.sum((Yhat - Y) ** 2) / len(X)


def backward(params, cache, Yhat, Y):
    """Return [dW1, db1, dW2, db2], the gradients of the loss, with the same shapes as params."""
    W1, b1, W2, b2 = params
    X, Z1 = cache
    n = len(X)
    D2 = (Yhat - Y) / n
    dW2 = D2.T @ Z1
    db2 = D2.sum(axis=0)
    D1 = (D2 @ W2) * (1 - Z1 ** 2)
    dW1 = D1.T @ X
    db1 = D1.sum(axis=0)
    return [dW1, db1, dW2, db2]


def check(name, ok):
    print(("PASS  " if ok else "FAIL  ") + name)
    return bool(ok)


results = []
X = rng.uniform(-3, 3, (64, 1))
Y = np.sin(X)
params = init()

# directional-derivative check
Yhat, cache = forward(params, X)
grads = backward(params, cache, Yhat, Y)
direction = [rng.normal(size=p.shape) for p in params]
eps = 1e-5
plus = loss([p + eps * v for p, v in zip(params, direction)], X, Y)
minus = loss([p - eps * v for p, v in zip(params, direction)], X, Y)
numeric = (plus - minus) / (2 * eps)
analytic = sum(np.sum(g * v) for g, v in zip(grads, direction))
rel = abs(numeric - analytic) / max(1e-12, abs(numeric) + abs(analytic))
print(f"directional derivative: finite difference {numeric:.8f}, backpropagation {analytic:.8f}, relative gap {rel:.1e}")
results.append(check("gradient shapes match the parameters", all(g.shape == p.shape for g, p in zip(grads, params))))
results.append(check("backpropagation agrees with the finite difference", rel < 1e-6))

# train with plain gradient descent
start = loss(params, X, Y)
for step in range(3000):
    Yhat, cache = forward(params, X)
    grads = backward(params, cache, Yhat, Y)
    params = [p - 0.05 * g for p, g in zip(params, grads)]
end = loss(params, X, Y)
print(f"loss before training {start:.4f}, after 3000 steps {end:.4f}")
results.append(check("training reduces the loss by at least 90%", end < 0.1 * start))

print("\nALL CHECKS PASSED" if all(results) else "\nSome checks failed.")
