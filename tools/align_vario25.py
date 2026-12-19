"""Time the subtitles of Vì sao dân chơi mê Vario (vario25) (public/voice/<slug>.mp3). Copy to tools/align_<slug>.py, fill SUBS, then run
from the repo root:  .venv/bin/python tools/align_<slug>.py
SUBS: one short line each, text exactly as spoken (same words, same order as the voice).
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from syllable_align import align  # noqa: E402

SLUG = 'vario25'
SUBS = [
    ('hook', 'Vì sao dân chơi xe, vốn chỉ mê xe số,'),
    ('hook2', 'lại sẵn sàng xuống tiền cho Vario?'),
    ('t1', 'Chuyện bắt đầu khoảng năm 2016.'),
    ('t1b', 'Vario 150 được nhập tư nhân từ Indonesia,'),
    ('t1c', 'giá có lúc lên tới 70 triệu.'),
    ('t1d', 'Hàng hiếm, giá chát, chạy Vario là có chất chơi.'),
    ('t2', 'Năm 2018, thế hệ mới ra mắt.'),
    ('t2b', 'Chưa đầy một tháng, lô đầu 56 chiếc đã về Việt Nam.'),
    ('t2c', 'Đầu nhọn, đèn LED, đuôi vuốt cao, máy bốc.'),
    ('t2d', 'Dân độ thay mâm, lên ốc titan,'),
    ('t2e', 'thợ Indonesia còn làm theo kiểu độ Việt Nam.'),
    ('t3', 'Cuối năm 2022, Honda Việt Nam bán Vario 160 chính hãng,'),
    ('t3b', 'lắp ráp trong nước, giá từ gần 52 triệu,'),
    ('t3c', 'nhắm thẳng vào nam giới Gen Z.'),
    ('why', 'Tóm lại, Vario được lòng dân chơi vì ba thứ:'),
    ('why2', 'dáng thể thao, máy bốc, và dễ độ.'),
    ('why3', 'Đi phố tiện như xe ga, mà vẫn có chất xe chơi.'),
    ('vote', 'Anh em đang đi Vario 150 nhập hay 160 chính hãng?'),
    ('vote2', 'Bình luận đời xe của anh em nhé.'),
]

if __name__ == '__main__':
    align(os.path.join(ROOT, 'out', 'voice_orig', f'{SLUG}_orig.mp3'), SUBS, os.path.join(ROOT, 'src', 'data', f'{SLUG}Voice.json'), speed=1.2,
          spoken={'Vario': 3, 'Indonesia': 5, 'Honda': 2, 'LED': 1, 'titan': 2})
