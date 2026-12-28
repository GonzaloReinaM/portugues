"""Hace content/diccionario.csv y content/formas-es.csv. Solo se pasa si se quiere cambiar el diccionario.

Uso: python diccionario.py <carpeta con las fuentes> <palabras.csv del material>
Fuentes, con licencia CC BY-SA 4.0:
  por-spa.tei  https://download.freedict.org/generated/por-spa/
  wk.jsonl     https://kaikki.org/eswiktionary/Portugués/ (Wikcionario en español)
  frec.txt, frec-es.txt  pt_br_50k.txt y es_50k.txt de https://github.com/hermitdave/FrequencyWords
Las formas se juntan con simplemma (MIT).
"""
import collections
import csv
import json
import pathlib
import re
import sys
import xml.etree.ElementTree as ET

import simplemma

CUANTAS = 5000
fuentes, material = map(pathlib.Path, sys.argv[1:3])
contenido = pathlib.Path(__file__).resolve().parent.parent / 'content'

# Corregidas a mano: en Brasil significan otra cosa que en Portugal, o la fuente se quedaba con lo raro.
CORREGIDAS = {pt: es.split('|') for pt, es in (linea.split('=') for linea in """
comboio=convoy;propina=soborno;camisola=camisón;apelido=apodo;sítio=finca|sitio;peão=peón|peatón;cueca=calzoncillos;terno=traje;durex=celo
puxar=tirar|jalar;atingir=alcanzar|golpear;acertar=acertar;lançar=lanzar;apanhar=coger|atrapar|recibir una paliza;diabo=diablo;vaga=plaza libre|vacante
torcida=afición|hinchada;bombeiro=bombero;desenhar=dibujar;gringo=extranjero|guiri;riscar=tachar|rayar;loiro=rubio;ruivo=pelirrojo;portátil=portátil
deter=detener;preencher=rellenar;manutenção=mantenimiento;fiscal=inspector;morena=morena;tagarelar=hablar mucho;magoado=dolido;data=fecha;padre=cura|sacerdote
visto=visado;passeio=paseo;liquidação=rebajas|liquidación;coelho=conejo;leão=león;aveia=avena;fezes=heces;broca=broca|taladro;inocente=inocente;colher=cuchara|recoger
permitir=permitir;autorizar=autorizar;cão=perro;abordar=abordar;panela=olla;suspender=suspender;espumar=espumar;encaixar=encajar;palma=palma;raposa=zorro
planeta=planeta;exterminador=exterminador;trimestre=trimestre;gozar=disfrutar|bromear;pílula=píldora;quadra=cancha|pista;moleque=chaval|niño;padrão=patrón|modelo|estándar
""".strip().replace('\n', ';').split(';'))}
FUERA = set("""rapariga telemóvel autocarro facto equipa desporto ecrã chávena peúga montra ementa puto talho autoclismo bicha giro fixe miúdo
penso ruiva pula go fi des ka au u al si li no as é quer color outra aquela vai num ido quarentenar comedir""".split())
# Las que simplemma junta mal.
VERBOS_ES = {
    'venir': 'vengo vienes viene venimos vienen vine vino vinieron venga ven', 'ir': 'voy vas va vamos van fui fue fuimos fueron vaya vayan iba iban',
    'ser': 'soy eres es somos son era eran fui fue fuimos fueron sea sean', 'dar': 'doy das da damos dan di dio dieron', 'ver': 'veo ves ve vemos ven vi vio vieron',
    'sentir': 'siento sientes siente sentimos sienten', 'contar': 'cuento cuentas cuenta contamos cuentan', 'comer': 'como comes come comemos comen',
    'poder': 'puedo puedes puede podemos pueden pude pudo', 'salir': 'salgo sales sale salimos salen salí salió', 'beber': 'bebo bebes bebe bebemos beben',
    'vivir': 'vivo vives vive vivimos viven', 'llevar': 'llevo llevas lleva llevamos llevan', 'costar': 'cuesta cuestan costó', 'gustar': 'gusta gustan gustó',
}


RARO = re.compile(r'[^\w\s\'-]|[\d_₀-₉]|^(gerundio|participio|variante) de ')


def limpias(textos, tope=4):
    """Traducciones cortas, sin repetir y sin aclaraciones."""
    vistas = []
    for x in textos:
        x = re.sub(r'\s*\([^)]*\)|\s*\[[^]]*\]', '', x).strip(' .,;')
        if x and not RARO.search(x) and len(x.split()) <= 3 and x.lower() not in (y.lower() for y in vistas):
            vistas.append(x)
    return vistas[:tope]


def frecuencias(fichero):
    return {p: int(n) for p, n in (linea.split() for linea in (fuentes / fichero).read_text(encoding='utf-8').splitlines())}


def del_wikcionario():
    salida = collections.defaultdict(list)
    for linea in (fuentes / 'wk.jsonl').read_text(encoding='utf-8').splitlines():
        ficha = json.loads(linea)
        if ficha.get('pos') in ('name', 'suffix', 'prefix', 'character'):
            continue
        for sentido in ficha.get('senses', []):
            if 'form_of' in sentido:
                continue
            for g in sentido.get('glosses', [])[:1]:
                g = g.strip(' .')
                # Una definición larga no sirve de traducción.
                if len(g.split()) <= 3:
                    salida[ficha['word']] += [x.strip()[:1].lower() + x.strip()[1:] for x in re.split(r',| o ', g)]
    return salida


def de_freedict():
    n = '{http://www.tei-c.org/ns/1.0}'
    salida = collections.defaultdict(list)
    for e in ET.parse(fuentes / 'por-spa.tei').iter(n + 'entry'):
        if e.findtext(f'.//{n}pos') != 'pn':
            salida[e.findtext(f'.//{n}orth')] += [q.text for q in e.iter(n + 'quote') if q.text]
    return salida


with material.open(encoding='utf-8') as f:
    curso = {p['pt']: p['es'].split(' / ') for p in csv.DictReader(f)}
usos, usos_es = frecuencias('frec.txt'), frecuencias('frec-es.txt')
wikcionario, freedict = del_wikcionario(), de_freedict()

entradas = {}
for fuente, tabla in (('material', curso), ('freedict', freedict), ('wikcionario', wikcionario)):
    for pt, es in tabla.items():
        es = es if fuente == 'material' else CORREGIDAS.get(pt) or limpias(es)
        if fuente == 'wikcionario' and simplemma.lemmatize(pt, lang='pt') != pt:
            continue
        # Los nombres propios no hacen falta.
        if es and pt not in entradas and pt not in FUERA and (fuente == 'material' or pt[:1].islower()):
            entradas[pt] = (es, fuente)

formas, puesto = collections.defaultdict(list), collections.Counter()
for forma, n in usos.items():
    lema = simplemma.lemmatize(forma, lang='pt')
    puesto[lema] += n
    if forma != lema:
        formas[lema].append(forma)
        if forma in entradas:
            puesto[forma] += n
# La lista de uso parte las que llevan guion, así que estas se ponen a mano.
CON_GUION = set('''abre-latas algodão-doce ano-novo ar-condicionado arco-íris arranha-céu batata-doce beija-flor bem-estar bem-sucedido cavalo-marinho cor-de-rosa
couve-flor grão-de-bico guarda-chuva guarda-costas guarda-vidas latino-americano matéria-prima meia-calça meia-irmã meia-noite meio-dia meio-irmão montanha-russa
obra-prima papel-alumínio para-brisa para-choque peixe-boi porta-voz quebra-cabeça recém-nascido saca-rolhas salva-vidas sexta-feira vaga-lume'''.split())
elegidas = sorted((p for p in entradas if puesto[p] or entradas[p][1] == 'material'), key=lambda p: (-puesto[p], p))[:CUANTAS]
elegidas += sorted(p for p in CON_GUION if p in entradas and p not in elegidas)

with (contenido / 'diccionario.csv').open('w', encoding='utf-8', newline='') as f:
    salida = csv.writer(f, lineterminator='\n')
    salida.writerow(['pt', 'es', 'formas', 'fuente'])
    for pt in elegidas:
        es, fuente = entradas[pt]
        salida.writerow([pt, '|'.join(es), '|'.join(x for x in formas[pt] if x not in entradas), fuente])

lemas = {x.lower() for pt in elegidas for x in entradas[pt][0] if ' ' not in x}
formas_es = collections.defaultdict(list)
for forma in usos_es:
    lema = simplemma.lemmatize(forma, lang='es')
    if lema != forma and lema in lemas:
        formas_es[lema].append(forma)
for lema, suyas in VERBOS_ES.items():
    formas_es[lema] += [x for x in suyas.split() if x not in formas_es[lema] and x != lema]
with (contenido / 'formas-es.csv').open('w', encoding='utf-8', newline='') as f:
    salida = csv.writer(f, lineterminator='\n')
    salida.writerow(['lema', 'formas'])
    salida.writerows([lema, '|'.join(formas_es[lema])] for lema in sorted(formas_es))
print(len(elegidas), collections.Counter(entradas[p][1] for p in elegidas), len(formas_es))
