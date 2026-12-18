"""Time the subtitles of <title> (public/voice/<slug>.mp3). Copy to tools/align_<slug>.py, fill SUBS, then run
from the repo root:  .venv/bin/python tools/align_<slug>.py
SUBS: one short line each, text exactly as spoken (same words, same order as the voice).
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from syllable_align import align  # noqa: E402

SLUG = '<slug>'
SUBS = [
    ('hook', 'Câu mở đầu ngắn,'),
    ('hook2', 'nói thẳng vào vấn đề.'),
]

if __name__ == '__main__':
    align(os.path.join(ROOT, 'public', 'voice', f'{SLUG}.mp3'), SUBS, os.path.join(ROOT, 'src', 'data', f'{SLUG}Voice.json'))
