"""Créer localement des prises de travail à partir de la voix fictive du dojo."""

import argparse
import json
import os
import random
from pathlib import Path
from tempfile import TemporaryDirectory

from preparer import HERE, catalogue, partition

TEXT = "Ah, te voilà ! Je suis maître Guènzo. Huit questions pour sauver ton or... Si tu en es capable !"


def load_model(folder, device):
    from voxcpm import VoxCPM

    config = json.loads((folder / "config.json").read_text(encoding="utf-8"))
    if config.get("architecture") != "voxcpm2":
        raise ValueError("Le modèle attendu est VoxCPM2.")
    # Une prise est courte. Les liens physiques permettent une configuration
    # adaptée à la carte graphique sans modifier ni recopier les poids.
    config.update(max_length=1536, dtype="float16" if device == "cuda" else "float32")
    with TemporaryDirectory(dir=folder.parent) as temp:
        dest = Path(temp)
        for file in folder.iterdir():
            if (
                file.is_file()
                and file.name != "config.json"
                and file.suffix in (".json", ".safetensors", ".pth", ".model")
            ):
                (dest / file.name).hardlink_to(file.resolve())
        (dest / "config.json").write_text(json.dumps(config), encoding="utf-8")
        return VoxCPM.from_pretrained(
            str(dest), device=device, load_denoiser=False, optimize=False, local_files_only=True
        )


def prepare_phones(folder):
    import numpy as np
    import torch
    from scipy.signal import resample_poly
    from transformers import Wav2Vec2ForCTC

    model = Wav2Vec2ForCTC.from_pretrained(
        str(folder), local_files_only=True, weights_only=True
    ).eval()
    vocab = json.loads((folder / "vocab.json").read_text(encoding="utf-8"))
    symbols = {index: text for text, index in vocab.items()}

    def align(signal, rate):
        x = resample_poly(signal, 16000, rate).astype("float32")
        x = (x - x.mean()) / (x.var() + 1e-7) ** 0.5
        a = torch.from_numpy(np.pad(x, (800, 800))).unsqueeze(0)
        ids = model(a).logits[0].argmax(dim=-1).tolist()
        return [
            [max(0, 20 * i - 40), symbols[v]]
            for i, v in enumerate(ids)
            if v >= 4 and (i == 0 or ids[i - 1] != v)
        ]

    return align


def main(args):
    lines = catalogue()
    previous = partition()
    selected = set(args.cle or ())
    unknown = selected.difference(row["key"] for row in lines)
    if unknown:
        raise SystemExit("Clés inconnues " + ", ".join(sorted(unknown)))
    if not selected:
        selected = {row["key"] for row in lines if row["key"] not in previous}
    work = [row for row in lines if row["key"] in selected]
    if not work:
        print("Le catalogue est complet.")
        return
    os.environ["HF_HUB_OFFLINE"] = "1"
    os.environ["TRANSFORMERS_OFFLINE"] = "1"
    import numpy as np
    import soundfile as sf
    import torch
    from diction import spoken

    args.prises.mkdir(parents=True, exist_ok=True)
    torch.set_num_threads(min(4, torch.get_num_threads()))
    torch_device = "cuda" if torch.cuda.is_available() else "cpu"
    ref = str(HERE / "reference.flac")
    align = prepare_phones(args.phonemes) if args.phonemes else None
    model = None
    with torch.inference_mode():
        for row in work:
            k = row["key"]
            path = args.prises / (k + ".wav")
            phones = path.with_suffix(".phones")
            if not path.exists():
                if model is None:
                    model = load_model(args.modele.resolve(), torch_device)
                seed = (33 + int(k, 36) % 1040000 + args.variante) % 2147483647
                torch.manual_seed(seed)
                np.random.seed(seed)
                random.seed(seed)
                phrase = spoken(row)
                print(k, phrase, flush=True)
                sound = model.generate(
                    text=phrase,
                    prompt_text=TEXT,
                    reference_wav_path=ref,
                    prompt_wav_path=ref,
                    cfg_value=2.0,
                    inference_timesteps=10,
                    max_len=130,
                    retry_badcase=False,
                )
                if not np.isfinite(sound).all() or np.max(np.abs(sound)) < 1e-5:
                    raise ValueError("Vérifier la prise de " + row["text"])
                tmp = path.with_suffix(".temp.wav")
                sf.write(tmp, sound, model.tts_model.sample_rate, subtype="PCM_24")
                tmp.replace(path)
            if align and (not phones.exists() or phones.stat().st_mtime < path.stat().st_mtime):
                wave, sr = sf.read(path, dtype="float32")
                phones.write_text(json.dumps(align(wave, sr)), encoding="utf-8")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--modele", type=Path, required=True, help="Répertoire local de VoxCPM2")
    cli.add_argument(
        "--prises", type=Path, required=True, help="Dossier externe des WAV de travail"
    )
    cli.add_argument(
        "--phonemes", type=Path, help="Répertoire local de wav2vec2-xlsr-53-espeak-cv-ft"
    )
    cli.add_argument(
        "--cle", action="append", help="Enregistrer cette clé du catalogue même si elle est montée"
    )
    cli.add_argument(
        "--variante", type=int, default=0, help="Varier la prise dans un nouveau dossier"
    )
    main(cli.parse_args())
