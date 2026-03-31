# Simulacra

Simulacra is a modern, semantic AI interface designed for seamless interaction with Large Language Models (LLMs) via Ollama. It features a live data stream terminal for real-time output observation and a hands-free audio mode for voice-driven conversations.

## Features

- **Live Ollama Data Stream**: A dedicated terminal view showing raw model output, including internal reasoning/monologue.
- **Hands-Free Audio Mode**: Integration with Web Speech API for speech-to-text (STT) and text-to-speech (TTS) capabilities.
- **Clean Chat Interface**: A minimalist, responsive design for focused interaction.
- **Conversation Engine**: Robust handling of message history and AI response processing.

## Getting Started

### Prerequisites

- A modern web browser.
- [Ollama](https://ollama.ai/) installed and running locally with your desired models.

### Installation

1. Clone or download this repository.
2. Ensure Ollama is running and accessible (usually at `http://localhost:11434`).
3. Open `index.html` in your browser.
    - *Note: For full functionality, it is recommended to serve the files using a local development server (e.g., Live Server for VS Code or `npx serve`).*

## Project Structure

- `app.js`: Main application logic and UI binding.
- `index.html`: The core structure and styling links.
- `style.css`: Modern, glassmorphic UI styles.
- `engine/`: Core conversation and belief tracking logic.
- `audio/`: Speech input and output modules.
- `utils/`: Helper functions and utilities.

## License

This project is licensed under the MIT License - see the [LICENSE.md](LICENSE.md) file for details.
