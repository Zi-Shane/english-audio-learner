import os
import sys
import json
import glob
try:
    import torch
    import whisper
except ImportError:
    print("Error: Required libraries not found.")
    print("Please run: pip install torch openai-whisper")
    sys.exit(1)

def select_audio_file():
    files = []
    for ext in ("*.mp3", "*.wav", "*.m4a"):
        files.extend(glob.glob(ext))
        files.extend(glob.glob(f"**/{ext}", recursive=True))
    
    files = list(set(files))
    
    if not files:
        filepath = input("No audio files found. Please enter the path to your audio file: ")
        return filepath.strip()
        
    print("\n--- Select an Audio File ---")
    for i, f in enumerate(files):
        print(f"[{i+1}] {f}")
    print(f"[{len(files)+1}] Enter a custom path manually")
    
    while True:
        try:
            choice = int(input("\nSelect a file by number: "))
            if 1 <= choice <= len(files):
                return files[choice-1]
            elif choice == len(files) + 1:
                return input("Enter the path to your audio file: ").strip()
            else:
                print("Invalid choice. Try again.")
        except ValueError:
            print("Please enter a valid number.")

def main():
    filepath = select_audio_file()
    if not os.path.isfile(filepath):
        print(f"Error: File '{filepath}' not found.")
        sys.exit(1)

    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"\n--- Loading Whisper on {device.upper()} ---")
    
    model_size = input("Enter model size (tiny, base, small, medium, large) [default: base]: ").strip()
    if not model_size:
        model_size = "base"
        
    print(f"Loading '{model_size}' model...")
    model = whisper.load_model(model_size, device=device)
    
    print(f"Transcribing '{filepath}'... This may take a while depending on the file length.")
    result = model.transcribe(filepath, word_timestamps=True)
    
    output_data = []
    for segment in result.get("segments", []):
        output_data.append({
            "startTime": segment["start"],
            "endTime": segment["end"],
            "text": segment["text"].strip()
        })
        
    output_path = os.path.splitext(filepath)[0] + ".json"
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(output_data, f, ensure_ascii=False, indent=2)
        
    print(f"\n✅ Transcription complete! Saved to: {output_path}")

if __name__ == "__main__":
    main()
