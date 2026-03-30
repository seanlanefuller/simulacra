/**
 * Main Application Module
 * Connects UI to the conversation engine and audio modules.
 */

import Conversation from './engine/conversation.js';
import SpeechInput from './audio/speechInput.js';
import SpeechOutput from './audio/speechOutput.js';

const App = {
    elements: {
        chatContainer: document.getElementById('chat-container'),
        userInput: document.getElementById('user-input'),
        sendBtn: document.getElementById('send-btn'),
        audioModeToggle: document.getElementById('audio-mode-toggle'),
        clearChat: document.getElementById('clear-chat'),
        welcomeMessage: document.getElementById('welcome-message')
    },

    isAudioModeEnabled: false,
    isProcessing: false,

    async init() {
        console.log('Simulacra v2 Initializing...');
        
        // Initialize Core Engine
        await Conversation.init();

        // Initialize Audio
        SpeechInput.init();
        SpeechOutput.init();

        // Bind Events
        this.bindEvents();

        console.log('Simulacra v2 Ready.');
    },

    bindEvents() {
        // Text Input
        this.elements.sendBtn.addEventListener('click', () => this.handleUserInput());
        this.elements.userInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleUserInput();
        });

        // Speech Input/Output Master Toggle
        this.elements.audioModeToggle.addEventListener('click', () => {
            this.isAudioModeEnabled = !this.isAudioModeEnabled;
            this.elements.audioModeToggle.classList.toggle('active', this.isAudioModeEnabled);

            SpeechOutput.enabled = this.isAudioModeEnabled;

            if (this.isAudioModeEnabled) {
                this.isProcessing = false;
                SpeechInput.start();
            } else {
                SpeechInput.stop();
                if (SpeechOutput.synth) SpeechOutput.synth.cancel();
            }
        });

        SpeechInput.onLiveText = (text) => {
            this.elements.userInput.value = text;
        };

        SpeechInput.onResult = (text) => {
            this.elements.userInput.value = text;
            this.handleUserInput();
        };

        SpeechInput.onEnd = () => {
            if (!this.isAudioModeEnabled) {
                this.elements.audioModeToggle.classList.remove('active');
            } else if (!this.isProcessing) {
                // Restart immediately to keep the hands-free loop active
                setTimeout(() => {
                    if (this.isAudioModeEnabled && !this.isProcessing) {
                        SpeechInput.start();
                    }
                }, 250);
            }
        };

        // Clear Chat
        this.elements.clearChat.addEventListener('click', () => {
            Conversation.clearHistory();
            this.elements.chatContainer.innerHTML = '';
            this.showWelcome();
        });
    },

    async handleUserInput() {
        const text = this.elements.userInput.value.trim();
        if (!text) return;

        this.elements.userInput.value = '';
        this.hideWelcome();

        this.isProcessing = true;
        SpeechInput.stop(); // Prevent mic from hearing AI response

        // User Message UI
        this.addMessageToUI('user', text);

        // Show typing indicator visually representing connection wait
        this.showTypingIndicator();

        // Create empty AI message node
        const aiMessageNode = this.createEmptyMessageNode('ai');
        
        // Log to Brain Terminal
        const brainTerminal = document.getElementById('brain-terminal');
        const brainLog = document.getElementById('ai-brain-log');
        if (brainTerminal) {
            brainTerminal.insertAdjacentHTML('beforeend', `<br><br><span style="color:#fff;">[USER]:</span> ${text}<br><span style="color:#ff00ff;">[OLLAMA]:</span> `);
            brainLog.scrollTop = brainLog.scrollHeight;
        }

        let isThinking = false;

        // Process with Engine
        const response = await Conversation.processInput(text, (token, currentFull, isReasoning) => {
             // 1. Raw output to terminal
             if (brainTerminal && token) {
                 // Escape basic HTML from token to prevent breaking the terminal
                 const safeToken = token.replace(/</g, "&lt;").replace(/>/g, "&gt;");
                 if (isReasoning) {
                     // Style internal monologue in distinct blue italics
                     brainTerminal.insertAdjacentHTML('beforeend', `<span style="color:#5a75ff; font-style:italic;">${safeToken}</span>`);
                 } else {
                     brainTerminal.insertAdjacentHTML('beforeend', safeToken);
                 }
                 // Ensure terminal always auto-scrolls dynamically
                 brainLog.scrollTop = brainLog.scrollHeight;
             }

             // 2. Clean conversational output to main chat
             if (!isReasoning && currentFull) {
                 this.hideTypingIndicator();
                 // Fallback regex strip just in case the model outputs <think> inline rather than via `reasoning_content`
                 let cleanContent = currentFull;
                 const finalThinkMatch = currentFull.match(/<\/think>([\s\S]*)$/i);
                 if (finalThinkMatch) cleanContent = finalThinkMatch[1];
                 else if (/<think>/i.test(currentFull)) cleanContent = ""; 
                 
                 const textToDisplay = cleanContent.trimStart();
                 if (textToDisplay.length > 0 && aiMessageNode.style.display === 'none') {
                     aiMessageNode.style.display = ''; // Restore structural CSS display
                 }

                 aiMessageNode.innerText = textToDisplay;
                 this.elements.chatContainer.scrollTop = this.elements.chatContainer.scrollHeight;
             }
        });

        // Error fallback text mapping
        let replyText = typeof response === 'object' ? response.text : response;
        let skipVoice = typeof response === 'object' ? response.skipVoice : false;
        
        if (aiMessageNode.innerText.trim() === '') {
            aiMessageNode.innerText = replyText;
            if (replyText && replyText.trim().length > 0) aiMessageNode.style.display = '';
        }

        this.hideTypingIndicator(); // Ensure UI state is unconditionally clean after processing

        if (this.isAudioModeEnabled) { 
            if (skipVoice) {
                this.isProcessing = false; 
                setTimeout(() => SpeechInput.start(), 500);
            } else {
                SpeechOutput.speak(replyText, () => {
                    this.isProcessing = false;
                    if (this.isAudioModeEnabled) { // Only check if mode is still active
                        SpeechInput.start();
                    }
                });
            }
        } else {
            this.isProcessing = false;
        }
    },

    createEmptyMessageNode(role) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${role}`;
        msgDiv.innerText = "";
        msgDiv.style.display = 'none'; // Hide default empty bubbles
        
        const typingIndicator = document.getElementById('typing-indicator');
        if (typingIndicator && typingIndicator.parentNode === this.elements.chatContainer) {
            this.elements.chatContainer.insertBefore(msgDiv, typingIndicator);
        } else {
            this.elements.chatContainer.appendChild(msgDiv);
        }
        return msgDiv;
    },

    addMessageToUI(role, text) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${role}`;
        msgDiv.textContent = text;
        
        // Insert before typing indicator
        const typingIndicator = document.getElementById('typing-indicator');
        if (typingIndicator && typingIndicator.parentNode === this.elements.chatContainer) {
            this.elements.chatContainer.insertBefore(msgDiv, typingIndicator);
        } else {
            this.elements.chatContainer.appendChild(msgDiv);
        }
        
        // Scroll to bottom
        this.elements.chatContainer.scrollTop = this.elements.chatContainer.scrollHeight;
    },

    hideWelcome() {
        if (this.elements.welcomeMessage) {
            this.elements.welcomeMessage.style.display = 'none';
        }
    },

    showWelcome() {
        if (this.elements.welcomeMessage) {
            this.elements.welcomeMessage.style.display = 'block';
        }
    },

    showTypingIndicator() {
        const indicator = document.getElementById('typing-indicator');
        if (indicator) {
            indicator.style.display = 'flex';
            this.elements.chatContainer.scrollTop = this.elements.chatContainer.scrollHeight;
        }
    },

    hideTypingIndicator() {
        const indicator = document.getElementById('typing-indicator');
        if (indicator) {
            indicator.style.display = 'none';
        }
    }
};

// Start the app when DOM is ready
document.addEventListener('DOMContentLoaded', () => App.init());
