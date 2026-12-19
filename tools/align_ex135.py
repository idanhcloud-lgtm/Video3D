"""Time the subtitles of Exciter 135 côn tay (ex135) (public/voice/<slug>.mp3). Copy to tools/align_<slug>.py, fill SUBS, then run
from the repo root:  .venv/bin/python tools/align_<slug>.py
SUBS: one short line each, text exactly as spoken (same words, same order as the voice).
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from syllable_align import align  # noqa: E402

SLUG = 'ex135'
SUBS = [
    ('hook', 'Nhìn cái bóng này mà đoán ra xe gì, anh em chắc không còn trẻ nữa.'),
    ('hook2', 'Bị khai tử từ cuối 2014, mười hai năm sau dân chơi vẫn đi săn nó.'),
    ('loop', 'Vì có một thứ, đến con 150 cũng không thay được.'),
    ('s1', 'Năm 2011, đứa nào chạy Exciter 135,'),
    ('s1b', 'là cả xóm nghe tiếng.'),
    ('anh', 'Đàn anh đời đầu của nó chỉ có côn tự động.'),
    ('spec', 'Còn nó: côn tay, năm số, đĩa trước, đĩa sau.'),
    ('spec2', 'Máy 135 phân khối làm mát bằng dung dịch,'),
    ('spec3', 'chạy cả ngày vẫn mát, vặn ga là bốc.'),
    ('price', 'Giá chừng 40 triệu, ngang một con xe ga.'),
    ('num', 'Riêng năm 2014 bán khoảng 155 nghìn chiếc,'),
    ('num2', 'tính ra mỗi ngày hơn 400 chiếc lăn bánh.'),
    ('turn', 'Nhưng anh em nhớ nó không phải vì thông số,'),
    ('feel', 'mà vì cảm giác bóp côn, vào số, nghe máy gào.'),
    ('feel2', 'Mới tập, ai cũng từng nhả côn vội, xe khựng một cái rồi tắt máy.'),
    ('end', 'Con 150 ra đời, mạnh hơn, phun xăng, hiện đại hơn.'),
    ('end2', 'Nhưng chiếc côn tay đầu đời của rất nhiều anh em, là con 135.'),
    ('vote', 'Chiếc côn tay đầu tiên của anh em là gì?'),
    ('vote2', 'Bình luận đi, xem bao nhiêu người từng chạy 135.'),
]

if __name__ == '__main__':
    align(os.path.join(ROOT, 'out', 'voice_orig', f'{SLUG}_orig.mp3'), SUBS, os.path.join(ROOT, 'src', 'data', f'{SLUG}Voice.json'), speed=1.2,
          spoken={'Exciter': 3, 'Yamaha': 3})
