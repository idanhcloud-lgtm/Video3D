"""Time the subtitles of Vì sao xe ga chạy curoa (curoa25) (public/voice/<slug>.mp3). Copy to tools/align_<slug>.py, fill SUBS, then run
from the repo root:  .venv/bin/python tools/align_<slug>.py
SUBS: one short line each, text exactly as spoken (same words, same order as the voice).
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from syllable_align import align  # noqa: E402

SLUG = 'curoa25'
SUBS = [
    ('hook', 'Vì sao xe ga lại chạy dây curoa'),
    ('hook2', 'mà không dùng sên?'),
    ('hook3', 'Trong khi curoa hao công hơn,'),
    ('hook4', 'lại mau mòn hơn sên.'),
    ('open', 'Mở lốc nồi ra là thấy.'),
    ('two', 'Bên trong có hai cái nồi:'),
    ('front', 'nồi trước gắn với động cơ,'),
    ('rear', 'nồi sau nối ra bánh xe.'),
    ('vbelt', 'Dây curoa hình chữ V kẹp giữa hai má nồi.'),
    ('rev', 'Khi anh vặn ga,'),
    ('balls', 'mấy viên bi văng ra,'),
    ('push', 'ép hai má nồi trước khép lại,'),
    ('climb', 'đẩy dây leo lên vòng to.'),
    ('drop', 'Ở nồi sau, dây tụt xuống vòng nhỏ.'),
    ('gear', 'Thế là xe tự lên số,'),
    ('smooth', 'không có một cú giật nào.'),
    ('key', 'Đây là chỗ sên chịu thua.'),
    ('chain', 'Sên ăn vào nhông răng cố định,'),
    ('fixed', 'không thể to ra hay nhỏ lại.'),
    ('need', 'Muốn đổi số thì phải có hộp số và cần số.'),
    ('gain', 'Được gì?'),
    ('g1', 'Không phải sang số,'),
    ('g2', 'chạy êm, không phải tra dầu sên.'),
    ('lose', 'Mất gì?'),
    ('l1', 'Thường hao xăng hơn xe số một chút,'),
    ('l2', 'chừng hai mươi nghìn cây số là nên thay dây,'),
    ('l3', 'dây đứt là xe nằm đường.'),
    ('vote', 'Anh em thích êm thì gõ 1,'),
    ('vote2', 'thích bền và tiết kiệm thì gõ 2.'),
]

if __name__ == '__main__':
    align(os.path.join(ROOT, 'out', 'voice_orig', f'{SLUG}_orig.mp3'), SUBS, os.path.join(ROOT, 'src', 'data', f'{SLUG}Voice.json'), speed=1.2)
