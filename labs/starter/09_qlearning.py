import numpy as np

rng = np.random.default_rng(7)
N, GAMMA = 6, 0.9
TERMINAL = {0, 5}
P = np.zeros((N, 2, N))          # P[s, a, s'] with a = 0 (left) or 1 (right)
R = np.zeros((N, 2, N))
for s in range(1, 5):
    for a, step in ((0, -1), (1, 1)):
        P[s, a, s + step] += 0.9
        P[s, a, s] += 0.1
R[:, :, 5] = 1.0
R[:, :, 0] = 0.2


def sweep(V):
    """One sweep of value iteration. Returns the new value array; terminal states keep value 0."""
    V_new = np.zeros(N)
    for s in range(N):
        if s in TERMINAL:
            continue
        # TODO: V_new[s] = max over the two actions of the expected (reward + gamma * V[next state])
        raise NotImplementedError("TODO")
    return V_new


def q_update(Q, s, a, r, s_next, alpha):
    """Apply one Q-learning update in place. A terminal next state has value 0."""
    # TODO: target = r + gamma * max_a' Q[s_next, a'] (just r if s_next is terminal); move Q[s, a] a fraction alpha toward it
    raise NotImplementedError("TODO")


def check(name, ok):
    print(("PASS  " if ok else "FAIL  ") + name)
    return bool(ok)


results = []
V, deltas = np.zeros(N), []
for _ in range(200):
    V_next = sweep(V)
    deltas.append(np.max(np.abs(V_next - V)))
    V = V_next
    if deltas[-1] < 1e-12:
        break
print("optimal values for cells 1 to 4:", np.round(V[1:5], 4))
ratios = [b / a for a, b in zip(deltas[3:20], deltas[4:21]) if a > 1e-12]
print(f"largest ratio of successive changes: {max(ratios):.4f} (discount factor {GAMMA})")
results.append(check("value iteration reaches a fixed point", np.max(np.abs(sweep(V) - V)) < 1e-10))
results.append(check("each sweep contracts by at least the discount factor", max(ratios) <= GAMMA + 1e-9))
results.append(check("cell 4 is worth 0.9 / (1 - 0.09)", abs(V[4] - 0.9 / 0.91) < 1e-9))

Q = np.zeros((N, 2))
for episode in range(6000):
    s = int(rng.integers(1, 5))
    alpha = max(0.02, 1.0 / (1 + episode / 50))
    while s not in TERMINAL:
        a = int(rng.integers(2)) if rng.random() < 0.3 else int(np.argmax(Q[s]))
        s_next = int(rng.choice(N, p=P[s, a]))
        q_update(Q, s, a, R[s, a, s_next], s_next, alpha)
        s = s_next
print("Q-learning estimate of the values:  ", np.round(Q[1:5].max(axis=1), 3))
print("greedy action in cells 1 to 4 (1 = right):", Q[1:5].argmax(axis=1))
results.append(check("Q-learning finds the optimal policy: always go right", np.all(Q[1:5].argmax(axis=1) == 1)))
results.append(check("its values are within 0.05 of the optimal ones", np.max(np.abs(Q[1:5].max(axis=1) - V[1:5])) < 0.05))
results.append(check("in cell 1 it has learned that the nearby small reward is the worse choice", Q[1, 0] < Q[1, 1]))

print("\nALL CHECKS PASSED" if all(results) else "\nSome checks failed.")
