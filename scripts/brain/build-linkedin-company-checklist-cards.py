"""Render the original LinkedIn cards with Pillow and the DejaVu Sans font family."""
from pathlib import Path
from hashlib import sha256
from io import BytesIO
from base64 import b64encode
from PIL import Image, ImageDraw, ImageFont
import json, textwrap

cards = [
    ('mandaten', ['Bedrijfsregisters'], ['Wie mag wat', 'beslissen?'], [
        ('Benoem de eigenaar', 'Wie mag deze beslissing nemen?'),
        ('Spreek de grens af', 'Wanneer is een tweede akkoord nodig?'),
        ('Leg het besluit vast', 'Waar kan iemand dit later terugvinden?'),
    ]),
    ('koppelingen', ['AFAS'], ['Een koppeling', 'die blijft werken'], [
        ('Kies de bron', 'Welk systeem is leidend per gegeven?'),
        ('Test een uitzondering', 'Wat gebeurt er als een record ontbreekt?'),
        ('Wijs een eigenaar aan', 'Wie ziet een fout en volgt die op?'),
    ]),
    ('ai-praktijk', ['AI en technologie'], ['Begin met', 'één AI-taak'], [
        ('Baken de taak af', 'Welke handeling komt vaak terug?'),
        ('Toets met echte voorbeelden', 'Welke uitkomst is goed genoeg?'),
        ('Leg de controle vast', 'Wie beoordeelt twijfelgevallen?'),
    ]),
]
font_root=Path('/usr/share/fonts/truetype/dejavu')
def font(size,bold=False): return ImageFont.truetype(str(font_root/('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf')),size)
entries=[]
for slug,topics,head,steps in cards:
    img=Image.new('RGB',(1200,1350),'#142D29')
    d=ImageDraw.Draw(img)
    d.rounded_rectangle((62,60,1138,1290),radius=34,fill='#F5F0E4')
    d.rounded_rectangle((98,100,1102,508),radius=24,fill='#203F37')
    d.text((147,138),'BEDRIJFSGEHEUGEN',fill='#C3E4AD',font=font(25,True))
    for i,line in enumerate(head):
        assert d.textlength(line,font=font(72,True))<905
        d.text((145,215+i*89),line,fill='#FFF9E8',font=font(72,True))
    d.text((148,427),'Drie vragen voor je volgende overleg',fill='#D4E5CE',font=font(29))
    for i,(label,question) in enumerate(steps):
        y=555+i*196
        d.line((136,y+166,1062,y+166),fill='#C1C3B4',width=3)
        d.rounded_rectangle((138,y+22,221,y+105),radius=17,fill='#DCE7C8')
        d.text((179,y+63),str(i+1),fill='#203F37',font=font(39,True),anchor='mm')
        assert d.textlength(question,font=font(32))<811
        d.text((254,y+17),label,fill='#274135',font=font(41,True))
        d.text((255,y+86),question,fill='#3D5547',font=font(32))
    d.text((137,1200),'bedrijfsgeheugen.nl',fill='#385646',font=font(26,True))
    d.line((919,1217,1060,1217),fill='#53795B',width=4)
    output = BytesIO()
    img.quantize(colors=48,method=Image.Quantize.MEDIANCUT).save(output,format='PNG',optimize=True)
    blob = output.getvalue()
    entries.append((slug,topics,' '.join(head),steps,sha256(blob).hexdigest(),b64encode(blob).decode('ascii')))
path=Path(__file__).resolve().parents[2]/'supabase/functions/_shared/linkedin-company-checklist-cards.mjs'
with path.open('w') as f:
    f.write('// Original Bedrijfsgeheugen illustrations. PNG bytes are fixed for exact review and upload.\nexport const COMPANY_CHECKLIST_CARDS = Object.freeze({\n')
    for slug,topics,title,steps,sha,data in entries:
        f.write('  '+json.dumps(slug)+': Object.freeze({\n')
        for k,v in [('topics',topics),('title',title),('questions',[s[1] for s in steps]),('sha256',sha)]:
            f.write('    '+k+': '+json.dumps(v,ensure_ascii=False)+',\n')
        f.write('    png: [\n')
        for line in textwrap.wrap(data,128): f.write('      '+json.dumps(line)+',\n')
        f.write("    ].join(''),\n  }),\n")
    f.write('});\n')
