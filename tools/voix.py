"""Enregistre la voix des cartes Flash (modèle libre Kokoro) dans <données>/audio/.

pip install kokoro-onnx lameenc ; modèles : github.com/thewh1teagle/kokoro-onnx, release model-files-v1.0.
node tools/voix.js <données> > textes.json && python3 tools/voix.py textes.json <données> <dossier des modèles>
Ne refait que les textes nouveaux ou modifiés. Une part sur N : ajouter « i N ».
"""
import json, os, re, sys
import numpy as np, lameenc
from kokoro_onnx import Kokoro

textes, donnees, modeles = sys.argv[1:4]
part, sur = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 4 else (0, 1)
sortie = os.path.join(donnees, "audio")
os.makedirs(sortie, exist_ok=True)
cartes = json.load(open(textes))
k = Kokoro(os.path.join(modeles, "kokoro-v1.0.onnx"), os.path.join(modeles, "voices-v1.0.bin"))
VOIX = {"fr": ("ff_siwis", "fr-fr", 1.0), "en": ("bf_emma", "en-gb", 0.92)}

# Mots que le phonétiseur français lit à l'anglaise ou mal : on les lui écrit comme ils se disent
DITS = {"thêta": "tèta", "rythme": "ritme", "rythmes": "ritme", "logarithme": "logaritme", "logarithmique": "logaritmique", "hooke": "houque",
        "newton": "nioutonne", "newtons": "nioutonne", "maxwell": "maksouelle", "young": "yeung", "green": "grine", "wilson": "ouilsonne",
        "darcy": "darsi", "charpy": "charpi", "rayleigh": "rélé", "weibull": "vaïboule", "wöhler": "veuleur", "griffith": "grifite",
        "michell": "michelle", "époxy": "époksi", "polyéthylène": "poliétilène", "exothermique": "egzotermique"}

def francais(texte):
    texte = re.sub(r"[A-Za-zÀ-ÿ]+", lambda m: DITS.get(m.group().lower(), m.group()), texte)
    # « les modes » sortait avec un o fermé : au singulier, le o est bien ouvert
    return re.sub(r"(?i)\b(\w*o(?:b|c|d|f|g|l|m|n|p|qu|r|t|v)e)s\b", r"\1", texte)

def phonemes(texte, code):
    if code == "fr-fr":
        texte = francais(texte)
    # « (en) … (fr) » : marques de changement de langue, qui étaient prononcées
    return re.sub(r"\([a-z-]+\)", "", k.tokenizer.phonemize(texte, code))

for n, (son, segments) in enumerate(cartes):
    fichier = os.path.join(sortie, son + ".mp3")
    if n % sur != part or os.path.exists(fichier):
        continue
    morceaux, sr = [], 24000
    for langue, texte in segments:
        voix, code, vitesse = VOIX[langue]
        try:
            audio, sr = k.create(phonemes(texte, code), voice=voix, speed=vitesse, lang=code, is_phonemes=True)
        except Exception as e:  # texte trop long ou illisible : on le signale et on continue
            print("échec", son, e, flush=True)
            morceaux = []
            break
        morceaux += [audio, np.zeros(int(sr * 0.35), dtype=audio.dtype)]
    if not morceaux:
        continue
    pcm = (np.clip(np.concatenate(morceaux), -1, 1) * 32767).astype(np.int16)
    mp3 = lameenc.Encoder()
    mp3.set_bit_rate(32); mp3.set_in_sample_rate(sr); mp3.set_channels(1); mp3.set_quality(3); mp3.silence()
    with open(fichier + ".tmp", "wb") as f:
        f.write(mp3.encode(pcm.tobytes()) + mp3.flush())
    os.replace(fichier + ".tmp", fichier)
    if n % 40 < sur:
        print(n, "/", len(cartes), flush=True)

# index des sons présents (utilisé par l'appli)
if sur == 1 or "index" in sys.argv:
    presents = {son: 1 for son, _ in cartes if os.path.exists(os.path.join(sortie, son + ".mp3"))}
    json.dump(presents, open(os.path.join(sortie, "index.json"), "w"))
    print("index :", len(presents), "/", len(cartes))
