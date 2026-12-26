"""Shared ending and common additive-template bounds. Read SUFFIX.md.

These are impossibility tests with the answers visible to the verifier.
There is no fitting or use of the guide in the carrier itself.
"""

import numpy as np
from scipy.linalg import cho_factor, cho_solve
from scoring import guides, regions, inputs, dump
from sweeps import conditions
from prefix import waveform

SPANS = (128, 256, 384)
BETA = 0.5
ROTATIONS = ("live", "old", "cubic", "reference")


def time_domain(rows, n, b):
    stride = (len(rows[0]["height"]) - 1) // n
    z = []
    f = []
    for r in rows:
        h = r["height"][::stride]
        a = r["area"][::stride]
        assert len(h) == n + 1
        z.append(waveform(h, a, b))
        f.append(32 + b * h[:-1])
    return np.stack(z), np.stack(f)


def band(z, b):
    return np.fft.fft(z, axis=-1)[..., 32 : 33 + b] / z.shape[-1]


def membership(b, guide, count):
    j = regions(np.arange(b + 1) / b, guide)
    return np.arange(count)[:, None] == j[None, :]


def aligned(z, f, cut):
    # Once all subsequent frequencies agree, the next half increment is
    # common. This is the phase of the left half of the joining interval.
    n = z.shape[1]
    phase = np.sum(f[:, :cut], axis=1) * 2 * np.pi / n - np.pi * f[:, 0] / n
    return z * np.exp(-1j * phase[:, None])


def minimum(p, mask, beta=BETA, weights=None, verify=False):
    """Min weighted deficit after adding an arbitrary common Fourier vector."""
    count = len(mask)
    if weights is None:
        weights = np.full(count, 1 / count)
    q = (beta - mask) * weights[:, None]
    Q = q.sum(0)
    assert np.all(Q > 0)
    proj = (p * q).sum(-2)
    base = (q * abs(p) ** 2).sum(axis=(-2, -1))
    out = base - (abs(proj) ** 2 / Q).sum(-1)
    if verify:
        x = -proj / Q
        np.testing.assert_allclose(
            out,
            (q * abs(p + x[..., None, :]) ** 2).sum((-2, -1)),
            rtol=1e-10,
            atol=1e-12,
        )
        # A second identity, using pairwise distances only and no optimizer.
        pairs = 0.0
        for i in range(count):
            for j in range(i):
                pairs = pairs + (
                    (q[i] * q[j] / Q) * abs(p[..., i, :] - p[..., j, :]) ** 2
                ).sum(-1)
        np.testing.assert_allclose(out, pairs, rtol=1e-10, atol=1e-12)
    return out


def residual(p, mask, beta=BETA):
    """Lower bound on the noncommon in-band norm needed to remove an exclusion.

    Use the spectral norm of the negative part to bound all possible directions.
    An independent nonnegative multiplier yields a second lower bound.
    """
    q = (beta - mask) / len(mask)
    H = (
        q.T[:, :, None] * np.eye(len(mask))
        - np.einsum("ij,kj->jik", q, q) / q.sum(0)[:, None, None]
    )
    eig, V = np.linalg.eigh(H)
    a = abs(np.einsum("fij,if->fj", V, p)) ** 2
    norm2 = np.sum(a)
    loss = (a * eig).sum()
    np.testing.assert_allclose(loss, minimum(p, mask, beta), atol=1e-12)
    if loss <= 0:
        return None
    L = max(0.0, -eig.min())
    G = np.sqrt((a * eig**2).sum())
    simple = loss / (G + np.sqrt(G**2 + L * loss))
    # Any acceptable v must have v*Hv <= 0. For t>=0 the minimum of
    # ||p-v||²+t v*Hv over all v is therefore a lower bound on the squared cost.
    lo, hi = 0.0, 0.999999 / L
    for _ in range(48):
        x = (lo + hi) * 0.5
        if (a * eig / (1 + x * eig) ** 2).sum() > 0:
            lo = x
        else:
            hi = x
    value = (a * lo * eig / (1 + lo * eig)).sum()
    assert value >= simple**2 - 1e-12 and value <= norm2 + 1e-12
    return dict(
        simple=simple / np.sqrt(norm2), relative=np.sqrt(value / norm2), multiplier=lo
    )


def unrestricted(p, mask, beta):
    """Permit an arbitrary complex coefficient per trace times one common vector."""
    k = len(mask)
    h = beta - mask
    a = np.sum(h * abs(p) ** 2, 1)
    d = h.mean(0)
    if min(a) <= 0 or min(d) <= 0:
        return None
    W = (h * p).T / np.sqrt(d[:, None] * k * a)
    G = W.conj().T @ W
    margin = 1 - np.linalg.eigvalsh(G)[-1]
    if margin > 0:
        np.linalg.cholesky((1 - margin * 0.99) * np.eye(k) - G)
    return margin


def limited(p, mask, n, c, penalty=0.001, verify=False):
    """As above but start an arbitrary common replacement at c.

    y_i = p_i + g_i Xv, ||g_i v||² <= T for each i. p_i is prefix only.
    X is the time-to-band submatrix of the unitary DFT. The free coefficients
    can change both phase and amplitude. v is divided by sqrt(n).
    """
    b = p.shape[1] - 1
    k = len(mask)
    T = (n - c) / n
    h = BETA - mask
    a = np.sum(h * abs(p) ** 2, 1) - penalty * T
    d = h.mean(0)
    if np.min(a) <= 0 or min(d) <= 0:
        return None
    # Evaluate W* X (X* D X + penalty I)^-1 X* W via the smaller Gram
    # on retained frequencies and a positive definite solve.
    j = np.arange(32, 33 + b)
    lag = (j[:, None] - j) % n
    K = np.fft.fft(np.arange(n) >= c)[lag] / n
    root = np.sqrt(d)
    D = root[:, None] * K * root
    W = (h * p).T
    V = W / root[:, None]
    A = D + penalty * np.eye(len(d))
    work = cho_solve(cho_factor(A), V)
    assert abs(A @ work - V).max() < 1e-10
    G = V.conj().T @ (V - penalty * work)
    if verify:
        X = np.exp((-2j * np.pi / n) * np.outer(j, np.arange(c, n))) / np.sqrt(n)
        np.testing.assert_allclose(X @ X.conj().T, K, atol=1e-11)
        U = X.conj().T @ W
        M = X.conj().T @ (d[:, None] * X) + penalty * np.eye(n - c)
        direct = U.conj().T @ np.linalg.solve(M, U)
        np.testing.assert_allclose(G, direct, rtol=1e-9, atol=1e-11)
        # Independently check positivity by factorizing the entire Schur block.
        block = np.block([[M, U], [U.conj().T, np.diag(k * a)]])
        np.linalg.cholesky(block)
    margin = np.linalg.eigvalsh(np.diag(k * a) - G)[0]
    return margin


def cut_sweep(z, f, guide, b, max_cut):
    """Check every possible cut up to the vowel, without fitting an endpoint."""
    k, n = z.shape
    step = np.arange(max_cut)
    raw = np.exp((-2j * np.pi / n) * np.outer(np.arange(32, 33 + b), step)) / n
    acc = np.cumsum(z[:, None, :max_cut] * raw, axis=2)
    phases = (2 * np.cumsum(f[:, :max_cut], axis=1) - f[:, 0, None]) * np.pi / n
    p = np.moveaxis(acc * np.exp(-1j * phases[:, None, :]), 2, 0)
    v = minimum(p, membership(b, guide, k), verify=True)
    # Check direct transforms for cuts, including early, middle and final.
    for c in [2, 32, 64, 130, 212, 300, max_cut]:
        u = aligned(z, f, c)
        u[:, c:] = 0
        np.testing.assert_allclose(p[c - 1], band(u, b), atol=1e-12)
    # A one-sample prefix contains only the silent initial limit. All four
    # signals would then be equal. Scale the other positive lengths together
    # for a relative check rather than dropping very low-energy openings.
    norm = np.sqrt(np.sum(abs(p) ** 2, axis=(1, 2)))
    assert norm[0] == 0 and np.min(norm[1:]) > 0
    rel = minimum(p[1:] / norm[1:, None, None], membership(b, guide, k), verify=True)
    assert min(rel) > 1e-6
    failed = np.flatnonzero(v <= 1e-10) + 1
    last = int(failed[-1]) if len(failed) else 0
    return dict(
        cuts=len(v),
        minRelative=rel.min(),
        checkedCuts=len(rel),
        inconclusive=len(failed),
        lastInconclusive=last,
        afterLastMin=float(v[last:].min()) if last < len(v) else None,
        by64=[v[i - 1] for i in [64, 128, 192, 256, 320, max_cut]],
    )


def integrated(z, f, b, guide, cut):
    """Band integrals for the DTFT of every possible prefix.

    Integrate in cycles per pass. No FFT bin widths or scored sample points.
    Keep a cumulative Gram matrix for each interval. Verify the whole-signal
    Gram using a separate fine quadrature at the reference setting.
    """
    count, n = z.shape
    intervals = np.r_[0.0, 0.5 * (guide[:-1] + guide[1:]), 1.0] * b + 32
    lag = np.arange(n) / n
    c = 4
    rot = np.exp(
        -1j * (2 * np.cumsum(f[:c, :cut], axis=1) - f[:c, 0, None]) * np.pi / n
    ).T
    loss = np.zeros(cut)
    scale = np.zeros(cut)
    whole = np.zeros((7, count, count), complex)
    err = 0.0
    for j, (lo, hi) in enumerate(zip(intervals[:-1], intervals[1:])):
        wid = hi - lo
        kernel = wid * np.sinc(wid * lag) * np.exp(1j * np.pi * (lo + hi) * lag)
        # Causal product for the new row s<=t. Split the diagonal in half
        # before adding its conjugate transpose to form the full matrix.
        kernel[0] *= 0.5
        assert n <= 4096
        Y = np.fft.ifft(np.fft.fft(z, n=2 * n) * np.fft.fft(kernel, n=2 * n))[:, :n]
        adds = np.einsum("it,jt->tij", z.conj(), Y) / n**2
        grams = np.cumsum(adds + adds.conj().swapaxes(-2, -1), 0)
        whole[j] = grams[-1]
        p = grams[:cut, :c, :c] * rot.conj()[:, :, None] * rot[:, None, :]
        q = (0.5 - (np.arange(c) == j)) / c
        H = np.diag(q) - np.outer(q, q) / q.sum()
        loss += np.einsum("tij,ij->t", p, H).real
        scale += np.trace(p, axis1=1, axis2=2).real
        if n == 1024 and b == 256 and abs(guide[1] - 0.18) < 1e-8:
            # Independent Simpson quadrature by explicit powers of a
            # complex scalar, without the recurrence or the integral kernel.
            from scipy.integrate import simpson

            steps = int(np.ceil(wid * 40)) * 2
            freq = np.linspace(lo, hi, steps + 1)
            values = z @ np.exp(-2j * np.pi * np.outer(lag, freq)) / n
            numeric = simpson(values.conj()[:, None] * values[None, :], x=freq)
            err = max(err, float(abs(whole[j] - numeric).max()))
            assert err < 2e-8

    # Rank-one template with freely chosen complex coefficient per input.
    def margin(indices, beta):
        m = len(indices)
        h = beta - (np.arange(7)[:, None] == np.arange(m)[None, :])
        g = whole[:, indices, :][:, :, indices]
        a = np.einsum("ji,jii->i", h, g).real
        assert min(a) > 0
        Q = h.sum(1)
        W = np.einsum("ji,jk,jik->ik", h, h / Q[:, None], g)
        return 1 - np.linalg.eigvalsh(W / np.sqrt(np.outer(a, a)))[-1]

    assert abs(scale[0]) < 1e-14 and np.min(scale[1:]) > 0
    rel = loss[1:] / scale[1:]
    return dict(
        vowel=loss[-1],
        minRelative=rel.min(),
        at=int(2 + rel.argmin()),
        checkedCuts=len(rel),
        quadError=err if err > 0 else None,
        marginFive=margin([0, 1, 2, 3, 4], 0.5),
        marginPalatal=margin([0, 1, 2, 3, 4, 5], 0.5),
        marginRetroflex=margin([0, 1, 2, 3, 4, 6], 0.5),
    )


def main():
    s = inputs()
    cases = conditions(s)
    vowel = s["results"][0]["times"][1]
    assert all(x["times"][1] == vowel for x in s["results"][:4])
    out = dict(equal=[], coefficients=[], cuts=[], control=[])
    for n, b in [(1024, b) for b in SPANS] + [(2048, 256), (4096, 256)]:
        c = int(np.ceil(n * vowel))
        for mode in ROTATIONS:
            z, f = time_domain(cases[mode], n, b)
            v = aligned(z, f, c)
            if mode != "reference":
                np.testing.assert_allclose(
                    v[1:4, c:], np.repeat(v[0:1, c:], 3, axis=0), atol=1e-10
                )
            p = band(v, b)
            full = band(z, b)
            np.testing.assert_allclose(abs(p), abs(full), atol=1e-10)
            v[:, c:] = 0
            prefix = band(v, b)
            for key, g in guides(s).items():
                mask = membership(b, g, 4)
                shared = minimum(prefix[:4], mask, verify=True)
                whole = minimum(p[:4], mask, verify=True)
                if mode != "reference":
                    np.testing.assert_allclose(whole, shared, atol=1e-11)
                settings = dict(n=n, b=b, mode=mode, guide=key)
                info = dict(**settings, cut=c, equal=shared, whole=whole)
                if mode == "live":
                    info["continuousFrequency"] = integrated(z, f, b, g, c)
                    assert info["continuousFrequency"]["minRelative"] > 1e-6
                    info["necessary"] = residual(p[:4], mask)
                    info["arbitraryGain"] = limited(
                        prefix[:4],
                        mask,
                        n,
                        c,
                        verify=(n, b, key) == (1024, 256, "studio"),
                    )
                    assert info["arbitraryGain"] > 1e-6 and shared > 1e-6
                    if n == 1024:
                        info["byCut"] = cut_sweep(z[:4], f[:4], g, b, c)
                    out["equal"].append(info)
                    print(
                        "Studio",
                        n,
                        b,
                        key,
                        "shared",
                        round(shared, 6),
                        "relative",
                        round(info["necessary"]["relative"], 4),
                        "arbitrary gain",
                        round(info["arbitraryGain"], 6),
                        "last inconclusive",
                        info.get("byCut", {}).get("lastInconclusive"),
                    )
                elif key == "studio":
                    if mode == "reference":
                        assert whole < 0
                        mass = ((abs(full[:4]) ** 2) * mask).sum(1) / np.sum(
                            abs(full[:4]) ** 2, 1
                        )
                        assert np.min(mass) > 0.5
                    out["control"].append(info)
                for count, ids in {
                    "4": [0, 1, 2, 3],
                    "5": [0, 1, 2, 3, 4],
                    "palatal": [0, 1, 2, 3, 4, 5],
                    "retroflex": [0, 1, 2, 3, 4, 6],
                }.items():
                    m = membership(b, g, len(ids))
                    vals = [
                        unrestricted(full[ids], m, beta)
                        for beta in [0.5, 0.475, 0.45, 0.425, 0.4, 0.375, 0.35]
                    ]
                    assert all(x is None or np.isfinite(x) for x in vals)
                    if mode == "live":
                        assert vals[0] is not None and vals[0] > 0
                    out["coefficients"].append(
                        dict(**settings, selection=count, margins=vals)
                    )
        # Allow different gains from several predetermined earlier times.
        if n == 1024:
            z, f = time_domain(cases["live"], n, b)
            m = membership(b, guides(s)["studio"], 4)
            for k in [16, 64, 96, 130, 168, 200, 208, 220, 240, 260, 300, 340, c]:
                seg = z[:4].copy()
                seg[:, k:] = 0
                margin = limited(band(seg, b), m, n, k)
                out["cuts"].append(dict(b=b, cut=k, margin=margin))
    dump("suffix.json", out)


if __name__ == "__main__":
    main()
