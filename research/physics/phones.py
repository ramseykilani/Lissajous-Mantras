"""Phone timing from an external headset only. Independent timing check on PB2007."""

import os
from collections import defaultdict
import hashlib
import io
import zipfile
import json
import numpy as np
import soundfile as sf
import requests
from requests.adapters import HTTPAdapter
from urllib3.util import Retry
from scoring import CACHE, dump

MODEL = "Cnam-LMSSC/phonemizer_headset_microphone"
VERSION = "aa608ae309519310dfda58dfd029df51393e5eeb"
WEIGHTS = "51ce618705ffaa3d567fbfa342fcd5b6558e06109d8728de832de7ce695c6733"
DIR = CACHE / "speech_model"
FRAME = 0.020
CENTER = 0.0125  # 400-sample receptive field at 16 kHz


def network():
    s = requests.Session()
    retries = Retry(
        total=3, backoff_factor=1, status_forcelist=[429, 500, 502, 503, 504]
    )
    s.mount("https://", HTTPAdapter(max_retries=retries))
    return s


FRENCH = (MODEL, VERSION, WEIGHTS, DIR)
SANSKRIT = (
    "Harveenchadha/vakyansh-wav2vec2-sanskrit-sam-60",
    "def4dd27c9350dc6a9ba1bb45c78cc5cc46e3520",
    "948121dcaca50bcaede256b7d2049d6381a87ff230c725a1eea0cee24fbcd659",
    CACHE / "sa_model",
)


def obtain(snapshot=FRENCH):
    model_name, revision, digest, folder = snapshot
    folder.mkdir(exist_ok=True, parents=True)
    with network() as client:
        for file in [
            "config.json",
            "vocab.json",
            "preprocessor_config.json",
            "model.safetensors",
        ]:
            dest = folder / file
            if not dest.exists():
                url = (
                    "https://huggingface.co/"
                    + model_name
                    + "/resolve/"
                    + revision
                    + "/"
                    + file
                )
                pending = dest.with_suffix(".partial")
                with client.get(url, timeout=90, stream=True) as r:
                    r.raise_for_status()
                    with pending.open("wb") as h:
                        for b in r.iter_content(2**20):
                            h.write(b)
                pending.replace(dest)
            if file.endswith("safetensors"):
                with dest.open("rb") as h:
                    if hashlib.file_digest(h, "sha256").hexdigest() != digest:
                        raise ValueError("Unexpected model snapshot")
            print("Verified", file, dest.stat().st_size, flush=True)


class Mic:
    def __init__(self, snapshot=FRENCH):
        obtain(snapshot)
        folder = snapshot[-1]
        os.environ.setdefault("HF_HOME", str(CACHE / "hf"))
        os.environ["HF_HUB_OFFLINE"] = "1"
        import torch
        from transformers import Wav2Vec2Config, Wav2Vec2ForCTC
        from safetensors.torch import load_file

        self.torch = torch
        torch.set_num_threads(int(os.environ.get("STUDIO_CPU_THREADS", "3")))
        cfg = Wav2Vec2Config.from_json_file(str(folder / "config.json"))
        cfg._attn_implementation = "eager"
        self.model = Wav2Vec2ForCTC(cfg)
        saved = load_file(str(folder / "model.safetensors"), device="cpu")
        # Older checkpoints name the two weight normalization parameters g/v.
        prefix = "wav2vec2.encoder.pos_conv_embed.conv."
        for i, k in enumerate(("weight_g", "weight_v")):
            if prefix + k in saved:
                saved[prefix + "parametrizations.weight.original" + str(i)] = saved.pop(
                    prefix + k
                )
        self.model.load_state_dict(saved, strict=True)
        self.model.eval()
        self.codes = json.loads((folder / "vocab.json").read_text(encoding="utf8"))
        self.letters = {i: x for x, i in self.codes.items()}
        # The pinned Fairseq-derived Sanskrit weights emit <s> (ID 0) for
        # gaps. The conversion kept padding ID 1. See blank.py, including the
        # contrasting French checkpoint. Do not infer this from the file name.
        assert self.codes["<pad>"] == self.model.config.pad_token_id
        self.blank = self.codes["<s>" if snapshot == SANSKRIT else "<pad>"]
        assert self.blank == (0 if snapshot == SANSKRIT else 35)
        print("CTC blank", self.blank, flush=True)

    def infer(self, data):
        torch = self.torch
        x = (data - data.mean()) / np.sqrt(data.var() + 1e-7)
        with torch.inference_mode():
            p = self.model(torch.as_tensor(x, dtype=torch.float32)[None]).logits[0]
            return torch.log_softmax(p.float(), dim=-1).cpu().numpy()

    def greedy(self, p):
        seq = p.argmax(axis=1)
        cuts = np.flatnonzero(np.r_[True, np.diff(seq) != 0, True])
        for i, j in zip(cuts, cuts[1:]):
            k = int(seq[i])
            if k == self.blank:
                continue
            t = i + int(p[i:j, k].argmax())
            yield self.letters.get(k, "?"), CENTER + FRAME * t, float(np.exp(p[t, k]))

    def align(self, p, text, masked=()):
        """Best constrained CTC path, including blanks and consecutive repeats."""
        ids = [
            self.codes.get(c, self.codes["<unk>"])
            for c in text.strip().replace(" ", "|")
        ]
        if not ids:
            return []
        labels = np.full(2 * len(ids) + 1, self.blank)
        labels[1::2] = ids
        allowed = np.r_[
            False, False, (labels[2:] != labels[:-2]) & (labels[2:] != self.blank)
        ]
        if len(masked):
            # For hidden positions every non-blank symbol is equally admissible.
            # No score may depend on the identity of these characters.
            hidden = np.zeros(len(labels), bool)
            hidden[2 * np.asarray(masked) + 1] = True
            allowed[2:] |= hidden[2:] | hidden[:-2]
            pool = np.delete(p, self.blank, axis=1).max(axis=1)
        score = np.full(len(labels), -np.inf)
        score[0] = 0
        pred = np.empty((len(p), len(labels)), dtype=np.int8)
        for t, logp in enumerate(p):
            stay = score
            step = np.concatenate(([-np.inf], score[:-1]))
            skip = np.where(
                allowed, np.concatenate(([-np.inf, -np.inf], score[:-2])), -np.inf
            )
            table = np.stack([stay, step, skip])
            pred[t] = np.argmax(table, axis=0)
            emission = logp[labels]
            if len(masked):
                emission[hidden] = pool[t]
            score = emission + np.max(table, axis=0)
        i = len(labels) - 2 + int(score[-1] > score[-2])
        if not np.isfinite(score[i]):
            return []
        states = np.empty(len(p), dtype=int)
        for t in range(len(p) - 1, -1, -1):
            states[t] = i
            i -= int(pred[t, i])
        if i != 0:
            raise ValueError("Alignment traceback")
        found = []
        for i, k in enumerate(ids):
            ix = np.flatnonzero(states == 2 * i + 1)
            assigned = pool[ix] if len(masked) and hidden[2 * i + 1] else p[ix, k]
            t = int(ix[assigned.argmax()])
            found.append(
                (
                    self.letters.get(k, "?"),
                    CENTER + t * FRAME,
                    bool(p[t].argmax() == k),
                    float(np.exp(p[t, k])),
                )
            )
        return found


def summary(t):
    z = np.array(t)
    return {
        "n": len(z),
        "medianMs": round(float(1000 * np.median(z[:, 0])), 3),
        "maeMs": round(float(1000 * np.mean(abs(z[:, 0]))), 3),
        "inLabel": float(np.mean(z[:, 1])),
        "medianDurationMs": round(float(1000 * np.median(z[:, 2])), 3),
    }


def benchmark():
    """Timing of independently recognized, unambiguously labeled VCV sounds."""
    mic = Mic()
    # PB2007 short names. Use direct single IPA symbols to avoid splitting nasal labels.
    conv = {x: x for x in "aeiyuopbtdkfvsʒzmnljw"}
    conv.update(
        {"r": "ʁ", "R": "ʁ", "g": "ɡ", "e^": "ɛ", "o^": "ɔ", "S": "ʃ", "Z": "ʒ"}
    )
    total = exact = 0
    words = []
    groups = defaultdict(list)
    with zipfile.ZipFile(CACHE / "PB2007.zip") as z:
        for name in sorted(z.namelist()):
            if not name.endswith(".lab"):
                continue
            labels = [
                l.split() for l in z.read(name).decode().splitlines() if l.strip()
            ]
            labels = [
                (int(a) / 1e7, int(b) / 1e7, c)
                for a, b, c in labels
                if not c.startswith("_")
            ]
            if len(labels) != 3 or not all(c in conv for a, b, c in labels):
                continue
            v, c, v2 = [conv[k] for a, b, k in labels]
            if v != v2 or v not in "aeiyuoɛɔ" or c in "aeiyuoɛɔ":
                continue
            wav = name.replace("_lab/", "_wav16/").replace(".lab", ".wav")
            signal, sr = sf.read(io.BytesIO(z.read(wav)), always_2d=True)
            assert sr == 16000
            rec = list(mic.greedy(mic.infer(signal.mean(axis=1))))
            events = [r for r in rec if r[0] != "|"]
            text = "".join(sym for sym, t, p in events)
            total += 1
            if not total % 100:
                print("Timed", total, "VCV examples", flush=True)
            if v + c + v2 != text:
                continue
            exact += 1
            word = []
            for (sym, t, p), (a, b, lab) in zip(events, labels):
                mid = (a + b) / 2
                triple = (mid - t, a <= t <= b, b - a)
                word.append(triple)
                groups[sym].append(triple)
            words.append(word)
    if not words:
        raise ValueError("No exact VCV matches. Check labels.")
    obs = np.array(words).reshape(-1, 3)
    correction = float(np.median(obs[:, 0]))
    result = dict(
        total=total,
        exact=exact,
        all=summary(obs),
        correction=correction,
        byPhone={key: summary(vals) for key, vals in sorted(groups.items())},
    )
    print("Reference timing", result, flush=True)
    dump("phone_timing.json", result)
    return result


if __name__ == "__main__":
    benchmark()
