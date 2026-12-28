"""Diction française du dojo, avant génération des prises par VoxCPM2."""

import re

from num2words import num2words

PRONONCIATIONS = {
    "Genzō": "Guènzo",
    "kōbans": "kobanes",
    "shōgun": "chogoune",
    "shoguns": "chogounes",
    "Fuji": "Foudji",
    "Haku": "Hakou",
    "haïku": "haïkou",
    "shinto": "chine-to",
    "genmaicha": "guène maïtcha",
    "hōjicha": "hodjitcha",
    "sencha": "sèntcha",
    "sumo": "soumo",
    "dohyō": "do yo",
    "Tokugawa": "Tokougawa",
    "Kinkaku-ji": "kinkakou dji",
    "Shinkansen": "chine kanne sène",
    "Kamakura": "Kamakoura",
    "torii": "tori",
    "Honshū": "Honne chou",
    "Kyūshū": "Kiouchou",
    "Hokkaidō": "Hokkaïdo",
    "Shikoku": "Chikokou",
    "shamisen": "chamissène",
    "Himeji": "Himédji",
    "Murasaki Shikibu": "Mourassaki Chikibou",
    "Shōnagon": "Chonagone",
    "Higuchi Ichiyō": "Higoutchi Itchiyo",
    "Kurosawa": "Kourossawa",
    "Genji": "Guènedji",
    "Chihiro": "Tchihiro",
    "Fukuoka": "Foukouoka",
    "Matsumoto": "Matsoumoto",
    "Kobe": "Kobé",
    "Toei": "Toéï",
    "Ghibli": "Guibli",
    "Inuyama": "Inouyama",
    "Edo": "Édo",
    "Heian": "Héillanne",
    "Yamanote": "Yamanoté",
    "Osaka": "Ossaka",
    "Sendai": "Sèndaï",
    "Skyliner": "Skye Laïneure",
    "Sapporo": "Sapporo",
    "Aso": "Asso",
    "Le yen": "Le yène",
    "le yen": "le yène",
    "Le won": "Le ouone",
    "Le yuan": "Le youane",
    "Le baht": "Le batte",
    "DiCaprio": "Di Caprio",
    "Matthew": "Matiou",
    "Juve": "Juve",
    "L’axolotl": "L'axolotle",
    "l’axolotl": "l'axolotle",
    "Pixar": "Picsar",
    "Zemeckis": "Zémékisse",
    "Bong Joon-ho": "Bong Djoune Ho",
    "Ingmar Bergman": "Ingmar Bergmane",
    "Sturges": "Steurdjiz",
    "Zubrowka": "Zoubrovka",
    "Eswatini": "Èssouatini",
    "Guernica": "Guèrnika",
    "Open d’Australie": "Open d'Australie",
    "Sydney": "Sidné",
    "Yang": "Yangue",
    "Un ace": "Un èce",
    "strike": "straïk",
    "spare": "spère",
    "birdie": "beurdi",
    "eagle": "igueule",
    "baryton": "bariton",
    "Le Lesotho": "Le Léssoto",
    "Rafflesia": "Raflézia",
    "Vostok": "Vostok",
    "la lettre W": "la lettre double vé",
    "Kinks": "Kinkse",
    "Yann Tiersen": "Yann Tièrsène",
    "Le thérémine": "Le térémine",
    "Klimt": "Klimte",
    "Hamlet": "Hamelette",
    "Caesar": "César",
    "Don Giovanni": "Done Djiovanni",
    "Nuremberg": "Nurèmberg",
    "Van Gogh": "Vanne Gogue",
    "Suez": "Suèze",
    "Runnymede": "Reunimide",
    "Mozart": "Mozart",
    "Mohs": "Moss",
    "« ": "",
    " »": "",
    "!.": "!",
}
DITES = {
    "Duo de choc !": "Du-o de choc !",
    "Une seule ! Pas un geste…": "Une seule ! Pas un geste !",
    "Oh ! Un duo de ninjas !": "Oh ! Un duo de ninja !",
    "Naruhodo…": "Naruhodo !",
    "Yosh !": "Yoche !",
    "Yare yare…": "Yaré, yaré...",
    "Mmh ?": "Hmm ?",
    "Petite toux": "Kh... kh !",
    "Hum, hum…": "Hum, hum...",
    "Ou bien…": "Ou bien...",
    "La bonne réponse est…": "La bonne réponse est...",
    "Enfin…": "Enfin...",
    "La réponse A !": "La réponse A !",
}


def spoken(row):
    text = row["text"]
    if text in DITES:
        return DITES[text]
    text = re.sub(r"(?<=\d)[ \u202f\u00a0](?=\d{3}\b)", "", text)
    text = re.sub(r"\d+", lambda m: num2words(int(m[0]), lang="fr"), text)
    for k, v in PRONONCIATIONS.items():
        text = text.replace(k, v)
    text = text.replace("’", "'").replace("ō", "o").replace("ū", "ou").replace("…", "...")
    if text.startswith("Question numéro"):
        text = text.rstrip(".") + " !"
    if text[-1] not in ".!?":
        if row["style"] == "option" and int(row["key"], 36) % 3 == 0:
            text += " ?"
        else:
            text += "."
    return text
