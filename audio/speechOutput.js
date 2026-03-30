/**
 * Speech Output module
 * Uses Web Speech API for Text-to-Speech.
 */

const SpeechOutput = {
    synth: window.speechSynthesis,
    voices: [],
    enabled: false,

    init() {
        if (!this.synth) {
            console.warn('Speech Synthesis API not supported in this browser.');
            return false;
        }

        // Wait for voices to load
        this.synth.onvoiceschanged = () => {
            this.voices = this.synth.getVoices();
        };

        return true;
    },

    speak(text, onEndCallback = null) {
        if (!this.enabled || !this.synth) {
            if (onEndCallback) onEndCallback();
            return;
        }

        // Cancel any current speech
        this.synth.cancel();

        // Strip markdown double asterisks so the engine doesn't read them aloud
        const cleanText = text.replace(/\*\*/g, '');
        const utterance = new SpeechSynthesisUtterance(cleanText);
        
        // Choose a male voice if possible
        const maleNames = ['male', 'david', 'alex', 'daniel', 'guy', 'brian', 'mark'];
        const preferredVoice = this.voices.find(v => 
            maleNames.some(name => v.name.toLowerCase().includes(name))
        ) || this.voices.find(v => v.lang.startsWith('en-'));
        
        if (preferredVoice) utterance.voice = preferredVoice;

        utterance.pitch = 1.0;
        utterance.rate = 1.0;

        if (onEndCallback) {
            utterance.onend = onEndCallback;
            // Safari/Chrome fallback: ensure onend fires if text is spoken too quickly or bugs out
            utterance.onerror = onEndCallback;
        }

        // Store globally on the module to prevent aggressive Chrome Garbage Collection mid-speech
        this.currentUtterance = utterance;
        this.synth.speak(utterance);
    },

    toggle() {
        this.enabled = !this.enabled;
        if (!this.enabled) {
            this.synth.cancel();
        }
        return this.enabled;
    }
};

export default SpeechOutput;
