/**
 * Speech Input module
 * Uses Web Speech API for Speech-to-Text.
 */

const SpeechInput = {
    recognition: null,
    isListening: false,
    onResult: null,
    onEnd: null,

    init() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            console.warn('Speech Recognition API not supported in this browser.');
            return false;
        }

        this.recognition = new SpeechRecognition();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';

        this.silenceTimer = null;
        this.currentTranscript = '';

        this.recognition.onresult = (event) => {
            let interimTranscript = '';
            let finalTranscriptChunk = '';

            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    finalTranscriptChunk += event.results[i][0].transcript;
                } else {
                    interimTranscript += event.results[i][0].transcript;
                }
            }

            if (finalTranscriptChunk) {
                this.currentTranscript += (this.currentTranscript ? ' ' : '') + finalTranscriptChunk;
            }

            const displayTranscript = (this.currentTranscript + (interimTranscript ? ' ' + interimTranscript : '')).trim();

            if (this.onLiveText) {
                this.onLiveText(displayTranscript);
            }

            // Extend allowable silence breaks; user has 2500ms before auto-submit triggers
            clearTimeout(this.silenceTimer);
            this.silenceTimer = setTimeout(() => {
                const finalStr = displayTranscript;
                this.currentTranscript = '';
                if (finalStr && this.onResult) {
                    this.onResult(finalStr);
                }
            }, 2500);
        };

        this.recognition.onend = () => {
            this.isListening = false;
            if (this.onEnd) this.onEnd();
        };

        this.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            this.isListening = false;
            // Removed manual this.onEnd() - the browser automatically fires onend after onerror
        };

        return true;
    },

    start() {
        if (!this.recognition) return;
        try {
            this.recognition.start();
            this.isListening = true;
        } catch (e) {
            console.error('Speech recognition already started or failed:', e);
        }
    },

    stop() {
        if (!this.recognition) return;
        clearTimeout(this.silenceTimer);
        this.currentTranscript = '';
        this.recognition.stop();
        this.isListening = false;
    },

    toggle() {
        if (this.isListening) {
            this.stop();
        } else {
            this.start();
        }
    }
};

export default SpeechInput;
