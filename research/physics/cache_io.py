"""Publish expensive feature files only after closing them successfully."""

from contextlib import contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
import zipfile
import zlib

import numpy as np


@contextmanager
def pending_file(path):
    # A private sibling preserves the file suffix and keeps replace on one volume.
    with TemporaryDirectory(dir=path.parent, prefix=".pending-") as folder:
        pending = Path(folder) / path.name
        yield pending
        pending.replace(path)


def save_npz(path, *, compressed=True, **fields):
    writer = np.savez_compressed if compressed else np.savez
    with pending_file(path) as pending:
        writer(pending, **fields)


def ready_npz(path, fields, rows=None):
    """Reject partial archives left by earlier runs, including missing columns."""
    if not path.is_file() or not zipfile.is_zipfile(path):
        return False
    try:
        with np.load(path, allow_pickle=False) as data:
            if not set(fields).issubset(data.files):
                return False
            # NPZ is lazy. Read each member to check its payload and ZIP checksum.
            for key in fields:
                value = data[key]
                if not isinstance(value, np.ndarray):
                    return False
                if rows is not None and value.shape[:1] != (rows,):
                    return False
    except (EOFError, ValueError, zipfile.BadZipFile, zlib.error):
        return False
    return True
