// Voice-over timing written by tools/whisper_align.py: subtitle phrases with the start of every word.
export type Phrase = {id: string; text: string; start: number; end: number; words: number[]};
export type VoiceJson = {duration: number; phrases: Phrase[]; beats?: Record<string, number[]>};

export function makeVoice(json: VoiceJson) {
  const phrases = json.phrases;
  const byId = new Map(phrases.map((p) => [p.id, p]));
  const phrase = (id: string) => {
    const p = byId.get(id);
    if (!p) throw new Error(`Unknown phrase "${id}"`);
    return p;
  };
  return {
    phrases,
    duration: json.duration,
    phrase,
    at: (id: string) => phrase(id).start,
    endOf: (id: string) => phrase(id).end,
    // start of word i of a phrase (spoken words, split on spaces)
    word: (id: string, i: number) => phrase(id).words[i],
  };
}
