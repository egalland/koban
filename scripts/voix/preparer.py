"""Assemble les prises déjà montées de Genzō. Ne synthétise que les répliques inédites.

Pour un nouveau texte, fournir le modèle Piper fr_FR-gilles-medium.onnx et un
répertoire de cache en arguments. Le modèle garde son .json à côté de lui.
Les MP3 et la partition d’origine font partie des sources à conserver.
"""
from pathlib import Path
import json
import re
import sys
import subprocess
from hashlib import sha256

ROOT = Path(__file__).resolve().parents[2]
DEST = ROOT / "public" / "voix"
previous = json.loads((DEST / "partition.json").read_text(encoding="utf-8-sig"))
originals = {}
RATE = 22050
FPS = 30
lines = json.loads(subprocess.check_output(["node", str(ROOT / "scripts/voix/catalogue.mjs")],cwd=ROOT))
if any(row["style"] != "actor" and row["key"] not in previous for row in lines):
    if len(sys.argv) != 3:
        sys.exit("Texte inédit. Indique le modèle ONNX et le dossier de cache pour le synthétiser.")
    import numpy as np
    from scipy import signal
    from piper_tts import PiperVoice, SynthesisConfig
    from num2words import num2words
    import lameenc
    from interpretation import direct
    MODEL = Path(sys.argv[1])
    CACHE = Path(sys.argv[2])
    CACHE.mkdir(exist_ok=True, parents=True)
    if sha256(MODEL.read_bytes()).hexdigest() != 'a1708d16f17f16739921c50bec68178483f5e345d2b98109e3e7043843825cd5':
        raise ValueError("Le modèle attendu est fr_FR-gilles-medium.")
    voice = PiperVoice.load(MODEL, include_alignments=True)
lexicon = {
    "Genzō":"Guènzo", "kōbans":"kobanes","shōgun":"chogoune","shoguns":"chogounes",
    "Fuji":"Foudji","Haku":"Hakou","Yari":"Yari","haïku":"haïkou","bonzaï":"bonzaï","shinto":"chine-to",
    "genmaicha":"guène maïtcha","hōjicha":"hodjitcha","sumo":"soumo","judo":"judo","dohyō":"do yo",
    "Tokugawa":"Tokougawa","Kinkaku-ji":"kinkakou dji","Shinkansen":"chine kanne sène",
    "Kamakura":"Kamakoura","torii":"tori","Honshū":"Honne chou","Kyūshū":"Kiouchou",
    "Hokkaidō":"Hokkaïdo","Shikoku":"Chikokou","shamisen":"chamissène","Himeji":"Himédji",
    "Murasaki Shikibu":"Mourassaki Chikibou","Shōnagon":"Chonagone","Higuchi Ichiyō":"Higoutchi Itchiyo",
    "Kurosawa":"Kourossawa","Genji":"Guènedji","Chihiro":"Tchihiro","Fukuoka":"Foukouoka",
    "Matsumoto":"Matsoumoto","Kobe":"Kobé","Toei":"Toéï","Ghibli":"Guibli",
    "DiCaprio":"Di Caprio","Titanic":"Titanique","Tom Cruise":"Tom Crouze","Matthew":"Matiou",
    "Jack ":"Djack ","James Cameron":"Djèmse Camérone","James Stewart":"Djèmse Stiouarte",
    "Brad Pitt":"Brade Pitte","Kate Winslet":"Kèïte Ouinslète","Matt Damon":"Mate Dèmone",
    "Jurassic Park":"Djourassique Park","Pixar":"Picsar","Zemeckis":"Zémékisse",
    "Steven Spielberg":"Stivène Spilberg","Ridley Scott":"Ridli Scotte","The Artist":"Zi Artiste",
    "Bong Joon-ho":"Bong Djoune Ho","Ingmar Bergman":"Ingmar Bergmane",
    "Sturges":"Steurdjiz","Pulp Fiction":"Peulpe Fikcheune","Reservoir Dogs":"Réservoir Dogze",
    "Jackie Brown":"Djaki Braoune","Kill Bill":"Kile Bile","Clint Eastwood":"Clinte Istwoude",
    "Zubrowka":"Zoubrovka","Wes Anderson":"Ouès Andersone","George Lucas":"George Loukasse",
    "Neil Armstrong":"Nile Armstrongue","Charles Darwin":"Charles Darouine",
    "The Rolling Stones":"Les Roling Stônz","Rolling Stones":"Roling Stônz","Kinks":"Kinkse",
    "Who":"Hou","Beatles":"Bitelze","Lennon":"Lénone","McCartney":"Mac Cartni",
    "Open d’Australie":"Opène d’Australie","Sydney":"Sidné","Yang":"Yangue",
    "strike":"straïk","spare":"spère","birdie":"beurdi","eagle":"igueule","baryton":"bariton",
    "Juve":"Juve","Tiersen":"Tièrsène","thierry":"Thierry","l’axolotl":"l’axolotle",
    "Eswatini":"Èssouatini","Guernica":"Guèrnika","Frank Lloyd Wright":"Frank Loïde Raïte",
    "Quasimodo":"Kouazimodo","Klimt":"Klimte","Hamlet":"Hamelette","Rafflesia":"Raflézia",
    "Ladoga":"Ladoga","Caesar":"César","Don Giovanni":"Done Djiovanni",
    "Nuremberg":"Nurèmberg","Van Gogh":"Vanne Gogue","Le yen":"Le yène","Le won":"Le ouone",
    "Aso":"Asso","Suez":"Suèze","Le thérémine":"Le térémine","Un ace":"Un èce"
}
def say(text):
    text = re.sub(r"(?<=\d)[ \u202f\u00a0](?=\d{3}\b)","",text)
    text = re.sub(r"\d+", lambda m: num2words(int(m[0]), lang="fr"), text)
    for k,v in lexicon.items():
        text = text.replace(k,v)
    text = text.replace("’","'").replace("ō","o").replace("ū","ou").replace("…",",")
    if text.endswith(","): text = text[:-1]+"."
    return text if text[-1] in ".!?" else text+"."

def render(row):
    text = say({"Cinq":"Cinke","Arts":"Art"}.get(row["text"],row["text"]))
    style=row["style"]
    scale={"announce":.968,"option":.914,"fact":.925,"question":.919,"quip":.966,"cash":.983}[style]
    if row["text"]=="La bonne réponse est…": scale=1.135
    if row["text"]=="Cinq secondes !": scale=.85
    syn=SynthesisConfig(length_scale=scale,noise_scale=.49,noise_w_scale=.325)
    pad = (style=="option" or (style=="announce" and len(text)<=10))
    if pad:
        text = "Et maintenant, "+text
        scale = .945
    ids=sha256(("audio-v4"+text+str(scale)).encode()).hexdigest()
    filename=CACHE/(ids+".mp3")
    lips=CACHE/(ids+".txt")
    if filename.exists() and lips.exists(): return filename.read_bytes(),lips.read_text()
    sounds=[]
    track=[]
    for it,part in enumerate(voice.synthesize(text, syn, include_alignments=True)):
        if not part.phoneme_alignments: raise ValueError(text)
        w=part.audio_float_array
        pose=np.zeros(len(w),dtype=np.int8)
        offset=0
        # 0 repos, 1 lèvres fermées, 2 bouche ouverte, 3 arrondie, 4 étirée,
        # 5 ouverture moyenne, 6 labiodentales, 7 consonnes, 8 voyelle pincée
        prev=0
        for a in part.phoneme_alignments:
            ph=a.phoneme
            kind=next((k for k,chars in enumerate(("^$.,!?_","mbp","aɑæɐ","oɔ","ieɛɪ","əœʌø","fv","kɡtdʁɹlrŋɲszʃʒn","uywɥʊ")) if ph in chars),prev)
            if ph==" " and a.num_samples>RATE*.088: kind=0
            pose[offset:offset+a.num_samples]=kind
            offset+=a.num_samples
            prev=kind
        # A short name alone can confuse the acoustic model. A carrier phrase
        # stabilises pitch and pronunciation. Cut it at the aligned silence.
        if pad and not it:
            cut=0
            for a in part.phoneme_alignments:
                cut+=a.num_samples
                if a.phoneme==",":
                    break
            a=max(0,cut-1100)
            b=min(len(w),cut+1700)
            env=signal.fftconvolve(np.abs(w), np.ones(640),mode='same')
            crop=a+np.argmin(env[a:b])
            w=w[crop:]
            pose=pose[crop:]
        # Drop trailing breaths at the end of the phrase.
        voiced=np.flatnonzero(pose>0)
        if len(voiced):
            w=w[:voiced[-1]+3100]
            pose=pose[:len(w)]
        active=np.flatnonzero(abs(w)>max(.018,.021*np.max(np.abs(w))))
        if not len(active): raise ValueError(row)
        start=max(0,active[0]-850)
        stop=min(len(w),active[-1]+1090)
        if sounds:
            sounds.append(np.zeros(4800,dtype=np.float32))
            track.append(np.zeros(4800,dtype=np.int8))
        sounds.append(w[start:stop])
        track.append(pose[start:stop])
    x=np.concatenate(sounds)
    pose=np.concatenate(track)
    # Inclinaison du timbre et renfort léger du bas-médium.
    x=signal.sosfilt(signal.butter(2,65,fs=RATE,btype="high",output="sos"),x)
    chest=signal.sosfilt(signal.butter(2,[100,245],fs=RATE,btype="bandpass",output="sos"),x)
    x=x+chest*.16
    x=np.tanh(.155*x/max(.04,np.sqrt((x*x).mean())))*.94
    x[:210]*=np.linspace(0,1,210)
    x[-260:]*=np.linspace(1,0,260)
    x=signal.resample_poly(x,103,100)
    samples=np.arange(0,len(x),RATE/FPS)
    frames=pose[np.minimum(len(pose)-1,(samples*100/103).astype('int'))]
    # The standalone LAME frames have encoder and decoder priming of ~50 ms.
    visemes="00"+"".join(str(f) for f in frames)+"0"
    enc=lameenc.Encoder()
    enc.set_bit_rate(56)
    enc.set_in_sample_rate(RATE)
    enc.set_channels(1)
    enc.set_quality(2)
    raw=bytes(enc.encode((32767*x).astype("<i2").tobytes())+enc.flush())
    filename.write_bytes(raw)
    lips.write_text(visemes)
    return raw,visemes

master = json.loads((ROOT / "scripts/voix/maitre.json").read_text(encoding="utf-8-sig"))
performance = (DEST / "maitre.mp3").read_bytes()
packs={}
manifest={}
for i,row in enumerate(lines):
    block=packs.setdefault(row['part'],bytearray())
    if row["style"]=="actor":
        start,size,visemes,envelope=master[row["key"]]
        raw=performance[start:start+size]
        if len(raw) != size or start != len(block):
            raise ValueError("Vérifie l’ordre des prises de maitre.mp3.")
    elif row["key"] in previous:
        # Un déplacement de question peut changer de bloc sans changer de voix.
        # Lire toutes les prises avant d'écrire le moindre MP3.
        name,start,size,visemes,envelope=previous[row["key"]]
        if not re.fullmatch(r"[a-z0-9-]+",name):
            raise ValueError("Nom de piste invalide.")
        if name not in originals:
            originals[name]=(DEST / (name+".mp3")).read_bytes()
        raw=originals[name][start:start+size]
        if len(raw)!=size or raw[:1]!=b"\xff" or len(visemes)!=len(envelope):
            raise ValueError("Prise incomplète dans "+name+" pour "+row["text"])
    else:
        raw,visemes,envelope=direct(row,*render(row))
    manifest[row['key']]=[row['part'],len(block),len(raw),visemes,envelope]
    block.extend(raw)
    if i%50==0:print(i,row['part'],row['text'],flush=True)
if packs.get("maitre") != performance:
    raise ValueError("Le montage de maitre.mp3 doit rester complet.")
for path,data in packs.items():
    out=DEST/(path+".mp3")
    if not out.exists() or out.read_bytes()!=data:
        out.write_bytes(data)
if previous != manifest:
    (DEST/"partition.json").write_text(json.dumps(manifest, separators=(",",":")))
print("Voix prête",len(packs),len(manifest),sum(map(len,packs.values())))
