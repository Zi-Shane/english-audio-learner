# English Audio Learner 🎧

A powerful, browser-based audio player designed specifically for language learning, shadowing, and dictation. It pairs your audio files with JSON transcripts, allowing you to seamlessly navigate, replay, and read along with sentence-level precision.

## ✨ Features

- **Perfect Audio-Sync Engine:** Powered by the Web Audio API, the player decodes audio entirely in memory. This completely eliminates the notorious Chrome/HTML5 bugs with VBR MP3 seeking, guaranteeing zero-latency and 100% accurate sentence jumps.
- **Interactive Transcript:** Click on any sentence in the transcript to instantly jump to that timestamp in the audio.
- **Smart Replay & Navigation:** 
  - **Replay:** Quickly replay the current sentence.
  - **Previous/Next:** Jump seamlessly between sentences. 
  - **Smart Previous:** If you are more than 2 seconds into a sentence, hitting "Previous" restarts the current sentence. If you hit it again quickly, it jumps to the previous one.
- **Keyboard Shortcuts:** Use the `←` (Left Arrow) and `→` (Right Arrow) keys to navigate between sentences without using your mouse.
- **Auto-Scrolling:** The transcript automatically scrolls and highlights the active sentence as the audio plays.
- **Custom Volume Control:** A built-in volume slider using Web Audio GainNodes to easily manage loud audio files.
- **Local Offline Transcription Scripts:** Comes with built-in Python scripts to automatically transcribe your MP3/WAV files into the required JSON format using OpenAI's Whisper model (supporting both NVIDIA GPUs and macOS Apple Silicon).

## 🚀 Getting Started

### 1. Running the Web App

This is a pure static frontend web application. You don't need any complex backend to run the player.

1. Clone this repository.
2. Start a simple local HTTP server. For example, using Python:
   ```bash
   python3 -m http.server 8000
   ```
3. Open your browser and navigate to `http://localhost:8000`.
4. Upload your audio file (`.mp3`, `.wav`) and its corresponding `.json` transcript.

### 2. Generating Transcripts (JSON)

If you have an audio file but no transcript, you can use the provided offline scripts in the `scripts/` folder to generate one automatically using Whisper.

#### For macOS (Apple Silicon M1/M2/M3)
Apple Silicon users can use the highly optimized `mlx-whisper` script for lightning-fast transcription.
```bash
# Install requirements
pip install mlx-whisper

# Run the script
python scripts/transcribe_mlx.py
```

#### For Windows / Linux / macOS (Intel)
Use the standard PyTorch-based Whisper script (automatically uses NVIDIA GPU if CUDA is available).
```bash
# Install requirements
pip install torch openai-whisper

# Run the script
python scripts/transcribe_whisper.py
```

*When you run either script, it will automatically scan the project folder for audio files and present an interactive menu. Select your file and model size, and it will output a `.json` file ready to be uploaded to the web app!*

## 📁 Project Structure

- `index.html`, `style.css`, `script.js` - Core web application files.
- `scripts/` - Python scripts for generating Whisper transcripts.
- `example/` - Contains a sample audio file and transcript for quick testing.

## 📜 Transcript JSON Format

If you are generating transcripts using a different tool, the application expects a JSON array of objects with `startTime`, `endTime` (in seconds), and `text`:

```json
[
  {
    "startTime": 0.0,
    "endTime": 2.5,
    "text": "Hello and welcome to the podcast."
  }
]
```

## 🤝 Contributing
Contributions, issues, and feature requests are welcome! Feel free to open an issue or submit a pull request.
