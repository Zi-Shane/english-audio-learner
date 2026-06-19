# Transcription Scripts

These scripts allow you to automatically transcribe MP3, WAV, or M4A audio files into the JSON format required by the English Audio Learner application.

## 1. macOS (Apple Silicon / M1, M2, M3)
If you are using a Mac with an Apple Silicon chip, it is highly recommended to use the `mlx-whisper` script. It takes full advantage of the unified memory and neural engine, running incredibly fast.

**Installation:**
```bash
pip install mlx-whisper
```

**Usage:**
```bash
python scripts/transcribe_mlx.py
```

## 2. Windows / Linux / macOS (Intel)
If you are on Windows, Linux, or an older Mac, use the standard `transcribe_whisper.py` script. It will automatically use an NVIDIA GPU (CUDA) if available, otherwise it will fall back to CPU.

**Installation:**
```bash
pip install torch openai-whisper
```

**Usage:**
```bash
python scripts/transcribe_whisper.py
```

## Instructions
1. Put your `.mp3` or `.wav` files somewhere in the project folder (e.g., in `example/`).
2. Run the script.
3. The script will automatically scan for audio files and present an interactive menu for you to choose from.
4. Select the file, choose the Whisper model size (`tiny`, `base`, `small`, `medium`, `large`), and it will output a `.json` file with the exact same name as the audio file.
5. Upload the audio and the new `.json` into the English Audio Learner app!
