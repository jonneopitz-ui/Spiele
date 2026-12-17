export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function stopWerwolfSpeech(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech errors
  }
}

export function speakWerwolfLine(text: string): void {
  if (!isSpeechSupported() || !text.trim()) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'de-DE';
    utter.rate = 0.94;
    utter.pitch = 0.95;

    const voices = window.speechSynthesis.getVoices();
    const germanVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('de-de')) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('de'));
    if (germanVoice) {
      utter.voice = germanVoice;
    }

    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore browser autoplay/speech errors
  }
}
