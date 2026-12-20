"""Time the subtitles of "xe côn tay bán chạy nhất" (contay) on public/voice/contay.mp3 (user's voice at x1.2).
Run from the repo root:  .venv/bin/python tools/align_contay.py
SUBS: one short line each, text exactly as spoken (same words, same order as the voice).
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from syllable_align import align  # noqa: E402

SLUG = 'contay'
SUBS = [
    ('hook', 'Hỏi một trăm anh em xe côn tay nào bán chạy nhất Việt Nam,'),
    ('hook1', 'chắc chín mươi người trả lời Exciter.'),
    ('hook2', 'Đúng. Nhưng chỉ đúng một nửa.'),
    ('s1', 'Exciter về Việt Nam năm 2006,'),
    ('s1b', 'nhưng đến 2009 mới có bản côn tay.'),
    ('s2', 'Suzuki có Axelo, có Raider, nhưng không ai lay nổi nó.'),
    ('s3', 'Năm 2017, Exciter bán hơn 214 nghìn chiếc,'),
    ('s3b', 'chiếm hơn bảy mươi phần trăm phân khúc côn tay 150 phân khối.'),
    ('s4', 'Honda tung Winner năm 2016 để đấu,'),
    ('s4b', 'và thua đậm: chưa bằng một nửa doanh số.'),
    ('turn', 'Rồi Honda nâng cấp thành Winner X, giá lại mềm hơn.'),
    ('s5', 'Năm 2020, lần đầu tiên sau hơn mười năm, Exciter mất ngôi.'),
    ('s6', 'Đến 2025, Winner X bán gần 30 nghìn chiếc,'),
    ('s6b', 'Exciter chưa tới 20 nghìn.'),
    ('twist', 'Nhưng nhìn kỹ, cả hai đều đang tụt.'),
    ('twist2', 'Cả phân khúc côn tay mất gần một phần ba doanh số chỉ trong một năm,'),
    ('twist3', 'trong khi xe máy điện VinFast bán gấp tám lần.'),
    ('end', 'Vậy câu trả lời là: Exciter là vua của quá khứ,'),
    ('endb', 'Winner X là vua của hiện tại.'),
    ('end2', 'Còn tương lai, có khi chẳng còn cái tay côn nào.'),
    ('vote', 'Anh em đứng phe nào, Exciter hay Winner?'),
    ('vote2', 'Bình luận đi.'),
]

if __name__ == '__main__':
    align(os.path.join(ROOT, 'out', 'voice_orig', f'{SLUG}_orig.mp3'), SUBS, os.path.join(ROOT, 'src', 'data', f'{SLUG}Voice.json'), speed=1.2,
          spoken={'Exciter': 3, 'Yamaha': 3, 'Winner': 2, 'VinFast': 2, 'Axelo': 3, 'Raider': 2, 'Suzuki': 3, 'Honda': 2, 'X': 1})
