"""Time the subtitles of "Honda bền thật hay chỉ là tiếng?" (hondaben) on public/voice/hondaben.mp3 (user's voice at x1.2).
Run from the repo root:  .venv/bin/python tools/align_hondaben.py
SUBS: one short line each, text exactly as spoken (same words, same order as the voice).
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from syllable_align import align  # noqa: E402

SLUG = 'hondaben'
SUBS = [
    ('hook', 'Ai cũng nói Honda bền nhất.'),
    ('hook1', 'Nhưng có ai từng thấy số liệu chứng minh chưa?'),
    ('hook2', 'Đi tìm số liệu rồi, và kết quả làm fan Honda hơi khó chịu.'),
    ('s1', 'Năm 2025, Honda bán hơn 2,2 triệu xe máy ở Việt Nam.'),
    ('s1b', 'Cứ mười chiếc xe mới của các hãng lớn, gần chín chiếc là Honda.'),
    ('s2', 'Niềm tin đó có từ thời Dream Thái,'),
    ('s2b', 'khi một chiếc xe máy được coi như cả gia tài.'),
    ('s3', 'Nhưng bền hay không, phải đo bằng số xe hỏng.'),
    ('s4', 'Consumer Reports ở Mỹ từng khảo sát hơn mười một nghìn chủ xe.'),
    ('s5', 'Sau bốn năm, Yamaha có tỷ lệ hỏng thấp nhất, 11 phần trăm.'),
    ('s6', 'Honda 12 phần trăm, ngang Suzuki.'),
    ('twist', 'Tức là Honda bền thật, nhưng không bền hơn Yamaha.'),
    ('s7', 'Chênh lệch lớn nằm ở chỗ khác:'),
    ('s7b', 'xe Nhật hỏng khoảng một phần mười, còn BMW tới bốn phần mười.'),
    ('s8', 'Vậy vì sao người Việt vẫn tin Honda nhất?'),
    ('s9', 'Vì đi đâu cũng có tiệm sửa, phụ tùng rẻ, bán lại dễ,'),
    ('s9b', 'nên có hỏng cũng chẳng thấy khổ.'),
    ('end', 'Honda chưa chắc là hãng bền nhất.'),
    ('endb', 'Nhưng là hãng làm người ta yên tâm nhất.'),
    ('vote', 'Xe nhà anh em hãng gì, chạy bao nhiêu năm rồi?'),
    ('vote2', 'Bình luận đi.'),
]

if __name__ == '__main__':
    align(os.path.join(ROOT, 'out', 'voice_orig', f'{SLUG}_orig.mp3'), SUBS, os.path.join(ROOT, 'src', 'data', f'{SLUG}Voice.json'), speed=1.2,
          spoken={'Exciter': 3, 'Yamaha': 3, 'Winner': 2, 'VinFast': 2, 'Axelo': 3, 'Raider': 2, 'Suzuki': 3, 'Honda': 2, 'X': 1, 'Consumer': 3, 'Reports': 2, 'BMW': 4, 'Dream': 1, 'fan': 1})
    # manual fix: the aligner put "Sau" before the 24.28-24.73 s sentence pause (times at x1.2)
    import json
    p = os.path.join(ROOT, 'src', 'data', f'{SLUG}Voice.json')
    d = json.load(open(p, encoding='utf-8'))
    for ph in d['phrases']:
        if ph['id'] == 's4':
            ph['end'] = 24.28
        if ph['id'] == 's5':
            ph['start'] = 24.73
            ph['words'] = [24.74, 24.91, 25.06, 25.47, 25.87, 26.06, 26.23, 26.37, 26.52, 26.62, 26.97, 27.26, 27.4]
    json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
