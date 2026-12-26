"""From tetrahedra to a pressure/flow transfer prediction, with no measured curve as input."""

import json
from pathlib import Path
import time

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import cg
from bench import F, SPEED, shapes, compare, summary
from download import CACHE
from cache_io import pending_file, ready_npz, save_npz


def parse_msh(path: Path):
    # ASCII Gmsh 2.2. DVTD-specific physical tags 1: inlet, 2: walls, 3: outlet.
    raw = path.read_bytes()
    assert b"2.2 0 8" in raw[:64]
    nd = raw.split(b"$Nodes\n")[1].split(b"$EndNodes")[0].split(b"\n", 1)
    xyz = np.fromstring(nd[1], sep=" ").reshape(-1, 4)
    assert np.array_equal(xyz[:, 0], np.arange(1, int(nd[0]) + 1))
    rows = raw.split(b"$Elements\n")[1].split(b"$EndElements")[0].split(b"\n", 1)
    n = int(rows[0])
    # Each triangle has eight entries, each tetrahedron nine. File order is by dimension.
    el = np.fromstring(rows[1], dtype=np.int32, sep=" ")
    m = 9 * n - el.size
    tri = el[: m * 8].reshape(-1, 8)
    tet = el[m * 8 :].reshape(-1, 9)
    assert np.all(tri[:, 1] == 2) and np.all(tet[:, 1] == 4) and np.all(tri[:, 2] == 2)
    tags = tri[:, 3]
    assert set(tags) == {1, 2, 3}
    return (
        xyz[:, 1:] * 0.001,
        tet[:, -4:] - 1,
        [tri[tags == j, -3:] - 1 for j in (1, 2, 3)],
    )


def surface(xyz, tri):
    a, b, c = xyz[tri].transpose(1, 0, 2)
    return np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2


def harmonic(xyz, tet, faces):
    # Static Laplace potential 0 at glottis and 1 at lips, insulated walls.
    # Linear elements. The gradients are the columns of the inverse edge matrix.
    edges = xyz[tet[:, 1:]] - xyz[tet[:, 0], None]
    v = np.abs(np.linalg.det(edges)) / 6
    assert np.min(v) > 0
    grad = np.linalg.inv(edges)
    grad = np.concatenate([-grad.sum(axis=2, keepdims=True), grad], axis=2)
    local = (grad.transpose(0, 2, 1) @ grad) * v[:, None, None]
    m = len(xyz)
    K = coo_matrix(
        (
            local.ravel(),
            (np.repeat(tet, 4, axis=1).ravel(), np.tile(tet, (1, 4)).ravel()),
        ),
        shape=(m, m),
    ).tocsr()
    del local, edges
    inlet, wall, outlet = faces
    x = np.zeros(m)
    x[outlet] = 1
    free = np.ones(m, dtype=bool)
    free[inlet] = False
    free[outlet] = False
    free &= K.diagonal() > 0
    A = K[free, :][:, free]
    rhs = -(K @ x)[free]
    inv = 1 / np.sqrt(A.diagonal())
    pre = A.multiply(inv[:, None]).multiply(inv[None, :]).tocsr()
    t, info = cg(pre, rhs * inv, rtol=1e-10, atol=0, maxiter=8000)
    if info:
        raise RuntimeError(f"Potential solve did not converge ({info})")
    x[free] = inv * t
    g = np.linalg.norm(np.einsum("tij,tj->ti", grad, x[tet]), axis=1)
    Q = np.sum(v * g * g)
    flux = K @ x
    assert (
        abs(flux[np.unique(inlet)].sum() / Q + 1) < 1e-4
        and abs(flux[np.unique(outlet)].sum() / Q - 1) < 1e-4
    )
    return dict(
        q=x[tet].mean(axis=1),
        v=v,
        l=v * g / Q,
        Q=Q,
        wall_q=x[wall].mean(axis=1),
        wall_area=surface(xyz, wall),
        lip=surface(xyz, outlet).sum(),
    )


def sections(data, n):
    # In a tube, |grad(q)|=Q/A. Sum |grad(q)|dV/Q for a longitudinal coordinate.
    # Preserve both volume and static resistance in each coarse cell.
    q, v, lengths, Q = [data[k] for k in ("q", "v", "l", "Q")]
    order = np.argsort(q)
    s = np.cumsum(lengths[order]) - lengths[order] / 2
    edges = np.interp(np.arange(1, n) * lengths.sum() / n, s, q[order])
    edges = np.r_[0, edges, 1]
    where = np.searchsorted(edges[1:-1], q)
    volume = np.bincount(where, weights=v, minlength=n)
    wall_bin = np.searchsorted(edges[1:-1], data["wall_q"])
    wall = np.bincount(wall_bin, weights=data["wall_area"], minlength=n)
    resistance = np.diff(edges) / Q
    assert np.min(resistance) > 0 and np.min(volume) > 0
    return (
        np.sqrt(volume * resistance),
        np.sqrt(volume / resistance),
        wall,
        float(data["lip"]),
    )


def response(lengths, areas, walls, lip, f=F, loss=True, radiate=True):
    # Plane-wave pressure (divided by rho*c) and volume velocity. Propagate
    # backwards from unit lip flow. At low f the normalized flow approaches 1.
    k = 2 * np.pi * np.asarray(f) / SPEED
    z = k * np.sqrt(lip / (2 * np.pi))
    p = (
        (z * z / (1 + z * z) + 1j * z / (1 + z)) / lip
        if radiate
        else np.zeros_like(k, dtype=complex)
    )
    u = np.ones_like(p)
    for length, area, wall in zip(lengths[::-1], areas[::-1], walls[::-1]):
        wave = np.sqrt(k * k - 1j * k * wall / (500 * length * area)) if loss else k
        impedance = k / (area * wave)
        a = np.cos(wave * length)
        b = 1j * np.sin(wave * length)
        p, u = a * p + b * impedance * u, b * p / impedance + a * u
    return np.abs(1 / u)


def check():
    from bench import tube, LENGTH

    n = 64
    x = response(
        np.full(n, LENGTH / n),
        np.full(n, 0.0002),
        np.zeros(n),
        0.0002,
        loss=False,
        radiate=False,
    )
    np.testing.assert_allclose(x, tube(), rtol=1e-9)
    # Unit cube split into 6 tetrahedra, x=0 to x=1. Analytic potential is x.
    xyz = np.array([[i & 1, (i >> 1) & 1, i >> 2] for i in range(8)], float)
    ring = [1, 3, 2, 6, 4, 5]
    tet = np.array([[0, a, b, 7] for a, b in zip(ring, ring[1:] + ring[:1])])
    data = harmonic(
        xyz,
        tet,
        [
            np.array([[0, 2, 6], [0, 4, 6]]),
            np.array([[0, 1, 3], [0, 2, 3]]),
            np.array([[1, 3, 7], [1, 5, 7]]),
        ],
    )
    np.testing.assert_allclose([data["Q"], data["l"].sum(), data["v"].sum()], [1, 1, 1])
    np.testing.assert_allclose(data["q"], xyz[tet, 0].mean(axis=1))


def solve():
    check()
    out = CACHE / "reduced-v1"
    out.mkdir(exist_ok=True)
    files = sorted((CACHE / "mesh").glob("*.msh"))
    assert len(files) == 44
    sizes = (16, 32, 64)
    fields = ["lip"] + [f"{k}{n}" for n in sizes for k in ("area", "length", "wall")]
    for i, mesh in enumerate(files):
        name = mesh.name.removesuffix("-fem.msh")
        start = time.time()
        dest = out / (name + ".npz")
        if not ready_npz(dest, fields):
            data = harmonic(*parse_msh(mesh))
            values = {}
            for n in sizes:
                dx, area, wall, lip = sections(data, n)
                values["area" + str(n)] = area
                values["length" + str(n)] = dx
                values["wall" + str(n)] = wall
                values["lip"] = lip
            save_npz(dest, compressed=False, **values)
        print(i + 1, name, round(time.time() - start, 2), flush=True)
    return out


def measure(out):
    names, measured, _ = shapes()
    results = {}
    for n in (16, 32, 64):
        pred = []
        flats = []
        for name in names:
            with np.load(out / (name + ".npz")) as d:
                dx, A, W, lip = [
                    d[k]
                    for k in (
                        "length" + str(n),
                        "area" + str(n),
                        "wall" + str(n),
                        "lip",
                    )
                ]
                pred.append(response(dx, A, W, lip))
                # Equal volume, surface area, lip termination and equivalent path length.
                flats.append(
                    response([dx.sum()], [np.average(A, weights=dx)], [W.sum()], lip)
                )
        for key, table in [("sections", pred), ("uniform", flats)]:
            rows = compare(names, measured, np.array(table))
            report = summary(rows)
            print(key, n, report["all"], flush=True)
            results[key + str(n)] = dict(rows=rows, summary=report)
    with pending_file(CACHE / "reduced.json") as pending:
        pending.write_text(json.dumps(results, allow_nan=False))


if __name__ == "__main__":
    measure(solve())
