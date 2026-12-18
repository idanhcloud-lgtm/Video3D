"""Time the subtitles of "Ghép tủy: phá tủy cũ trước khi ghép" (public/voice/ghep25.mp3 = user's voice 12-17 at
atempo 1.2, scripts/ghep_tuy_truoc_ngay_ghep_80s.md). Whisper hallucinated 25-55 s on the full pass; that span was
re-heard with phrase_pass and patched into the cache. Usage (from tools/): ../.venv/Scripts/python align_ghep25.py
"""
from whisper_align import align

SUBS = [
    ('hook', 'Muốn được ghép tủy,'),
    ('hook2', 'người bệnh phải để bác sĩ'),
    ('hook3', 'phá gần sạch tủy của chính mình trước.'),
    ('real', 'Nghe vô lý, nhưng là thật.'),
    ('light', 'Còn lúc ghép thì nhẹ tênh:'),
    ('bag', 'một túi tế bào chảy vào tĩnh mạch,'),
    ('blood', 'y như truyền máu.'),
    ('why', 'Vậy sao phải liều như vậy?'),
    ('press', 'Tủy xương giống một xưởng in,'),
    ('three', 'ngày đêm in ra 3 loại tế bào:'),
    ('red', 'hồng cầu chở oxy,'),
    ('white', 'bạch cầu chống vi trùng,'),
    ('plt', 'tiểu cầu cầm máu.'),
    ('cancer', 'Ung thư máu là khi máy in bị lỗi,'),
    ('bad', 'tuôn ra hàng loạt tế bào hỏng,'),
    ('crowd', 'chiếm hết chỗ của tế bào lành.'),
    ('two', 'Muốn thay máy mới, bác sĩ phải làm 2 việc:'),
    ('sweep', 'dẹp tận gốc tế bào hỏng còn sót,'),
    ('guard', 'và cho đội bảo vệ cũ của cơ thể nghỉ việc,'),
    ('donor', 'để nó không đuổi đánh tế bào của người hiến.'),
    ('chemo', 'Công cụ là hóa chất liều cao,'),
    ('radio', 'có khi thêm xạ trị toàn thân.'),
    ('cond', 'Bước này gọi là điều kiện hóa.'),
    ('day0', 'Ngày 0 là ngày truyền tủy mới.'),
    ('wait', 'Từ đó, cơ thể phải chờ chừng 2 đến 4 tuần'),
    ('root', 'để tủy mới bám rễ và in lại máu.'),
    ('gates', 'Trong lúc chờ, có ba cửa phải qua.'),
    ('g1', 'Cửa thứ nhất: gần như không còn bạch cầu.'),
    ('germ', 'Một con vi khuẩn bình thường'),
    ('pneu', 'cũng có thể gây viêm phổi, nhiễm trùng máu.'),
    ('iso', 'Nên người bệnh nằm phòng cách ly vô khuẩn.'),
    ('g2', 'Cửa thứ 2: tiểu cầu xuống rất thấp,'),
    ('ulcer', 'miệng và ruột lại bị thuốc làm loét,'),
    ('bleed', 'nên rất dễ chảy máu, kể cả chảy máu trong.'),
    ('g3', 'Cửa thứ ba: gan, thận, tim'),
    ('organ', 'phải gánh liều thuốc rất nặng, có thể bị tổn thương.'),
    ('fam', 'Có người thân đang ghép tủy?'),
    ('nogift', 'Đừng mang hoa tươi, đồ ăn ngoài'),
    ('nomed', 'hay thuốc truyền miệng vào phòng.'),
    ('care', 'Giữ sạch, làm đúng lời bác sĩ,'),
    ('love', 'là cách thương họ tốt nhất.'),
]

if __name__ == '__main__':
    align('../public/voice/ghep25.mp3', '../out/whisper/ghep25_whisper_words.json', SUBS, {}, '../src/data/ghep25Voice.json')
