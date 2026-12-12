import csv
import json
import re
import shutil
import sys
from pathlib import Path

source = Path(sys.argv[1])
output = Path(__file__).resolve().parents[1] / 'dist'
data = output / 'data'

with (source / 'reranked.json').open() as reader:
    official_rows = next(value for value in json.load(reader).values() if isinstance(value, list))

cet4 = []
cet6 = []
for row in official_rows:
    entry = [row['单词'], row['英式音标'] or '', row['释义']]
    if row['六级'] == '★':
        cet6.append(entry)
    else:
        cet4.append(entry)
assert (len(cet4), len(cet6)) == (4025, 1253)

ecd_decks = {tag: [] for tag in ('ky', 'ielts', 'toefl')}
frequent = []
with (source / 'ec.csv').open(newline='') as reader:
    for row in csv.DictReader(reader):
        tags = set(row['tag'].split()) & ecd_decks.keys()
        frequency = int(row['frq'] or 0)
        is_plain = re.fullmatch(r"[a-z]+(?:[-'][a-z]+)*", row['word']) is not None
        if not tags and not (0 < frequency <= 6500 and is_plain):
            continue

        translations = [line.strip() for line in row['translation'].split(r'\n')]
        translation = '\n'.join(line for line in translations if line and not line.startswith('[网络]'))
        if not translation:
            continue
        phonetic = row['phonetic']
        item = (frequency or 1_000_000, row['word'], f'/{phonetic}/' if phonetic else '', translation)
        for tag in tags:
            ecd_decks[tag].append(item)
        if 0 < frequency <= 6500 and is_plain:
            frequent.append(item)

def sorted_entries(rows):
    return [list(row[1:]) for row in sorted(rows)]

decks = [
    ('cet4', '大学英语四级', 'CET-4', '大纲基础词汇', cet4),
    ('cet6', '大学英语六级', 'CET-6', '大纲六级新增', cet6),
    ('ky', '考研英语', 'NETEM', '考试词汇', sorted_entries(ecd_decks['ky'])),
    ('ielts', '雅思', 'IELTS', '考试词汇', sorted_entries(ecd_decks['ielts'])),
    ('toefl', '托福', 'TOEFL', '考试词汇', sorted_entries(ecd_decks['toefl'])),
    ('daily', '日常基础', '基础', '常用英语高频词汇', sorted_entries(frequent)[:1000])
]
assert len(decks[-1][-1]) == 1000

def dump(name, content):
    (data / name).write_text(json.dumps(content, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')

catalog = []
for ident, name, tag, description, entries in decks:
    assert len(entries) == len({entry[0] for entry in entries})
    assert all(entry[0] and entry[2] for entry in entries)
    print(ident, len(entries), entries[0][0])
    dump(ident + '.json', entries)
    catalog.append(dict(id=ident, name=name, tag=tag, description=f'{tag} · {description}', count=len(entries)))
dump('catalog.json', catalog)

for filename in ('cet-license.txt', 'ecdict-license.txt'):
    shutil.copyfile(source / filename, data / filename)
