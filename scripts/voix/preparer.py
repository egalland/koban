"""Remonter le catalogue de Genzō. Sans argument, aucune dépendance Python externe."""

import argparse
import json
import re
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DEST = ROOT / "public" / "voix"


def catalogue():
    data = subprocess.check_output(["node", str(HERE / "catalogue.mjs")], cwd=ROOT)
    return json.loads(data)


def partition():
    return json.loads((DEST / "partition.json").read_text(encoding="utf-8-sig"))


def pack_name(name):
    if not re.fullmatch(r"[a-z0-9-]+", name):
        raise ValueError(f"Nom de piste invalide {name!r}")
    return DEST / (name + ".mp3")


def validate(row, audio, lips, power):
    size = len(audio)
    # MPEG-1, couche III, mono à 32 kHz et 80 kbit/s. Une trame fait 360 octets.
    if (
        not size
        or size % 360
        or any(
            audio[i] != 255 or audio[i + 1] & 254 != 250 or audio[i + 2] & 252 != 104
            for i in range(0, size, 360)
        )
    ):
        raise ValueError("Format audio incorrect pour " + row["text"])
    if (
        len(lips) != len(power)
        or not re.fullmatch("[0-8]+", lips)
        or not re.search("[1-8]", lips)
        or not re.fullmatch("[0-9a-f]+", power)
        or abs(size / 10000 - len(lips) / 30) > 0.14
    ):
        raise ValueError("Partition incomplète pour " + row["text"])


def write_changes(path, data):
    if not path.exists() or path.read_bytes() != data:
        tmp = path.with_suffix(path.suffix + ".tmp")
        tmp.write_bytes(data)
        tmp.replace(path)


def assemble(takes=None, replace=False):
    lines, previous = catalogue(), partition()
    originals, packs, manifest, actor = {}, {}, {}, {}
    missing = []
    # Valider et charger toutes les pistes avant d'en remplacer une seule.
    for row in lines:
        k, part = row["key"], row["part"]
        pack_name(part)
        candidate = takes and (takes / (k + ".wav")).is_file()
        if candidate and (replace or k not in previous):
            from interpretation import master

            raw, lips, power = master(row, takes)
        elif k in previous:
            source, start, size, lips, power = previous[k]
            if source not in originals:
                originals[source] = pack_name(source).read_bytes()
            raw = originals[source][start : start + size]
            if start < 0 or len(raw) != size:
                raise ValueError("Prise tronquée pour " + row["text"])
        else:
            missing.append(f"{k}.wav  {row['text']}")
            continue
        validate(row, raw, lips, power)
        block = packs.setdefault(part, bytearray())
        segment = [len(block), len(raw), lips, power]
        manifest[k] = [part, *segment]
        if part == "maitre":
            actor[k] = segment
        block.extend(raw)
    if missing:
        raise SystemExit("Prises à enregistrer avec doubler.py\n" + "\n".join(missing))
    for part, data in packs.items():
        write_changes(pack_name(part), data)
    for path, obj in ((HERE / "maitre.json", actor), (DEST / "partition.json", manifest)):
        write_changes(path, json.dumps(obj, separators=(",", ":")).encode())
    print(
        len(manifest), "répliques,", len(packs), "pistes,", sum(map(len, packs.values())), "octets"
    )


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--prises", type=Path, help="Dossier externe des WAV mono et repères .phones")
    cli.add_argument(
        "--remplacer",
        action="store_true",
        help="Remplacer aussi les prises déjà montées si un WAV existe",
    )
    args = cli.parse_args()
    if args.remplacer and not args.prises:
        cli.error("--remplacer nécessite --prises")
    assemble(args.prises, args.remplacer)
