import os
import sys
import json
import glob
try:
    import mlx_whisper
except ImportError:
    print("Error: Required libraries not found.")
    print("Please run: pip install mlx-whisper")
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

    print("\n--- Loading MLX-Whisper on Apple Silicon (macOS) ---")
    
    model_size = input("Enter model size (tiny, base, small, medium, large, turbo) [default: base]: ").strip()
    if not model_size:
        model_size = "base"
        
    # MLX models in the mlx-community repo typically have a '-mlx' suffix
    if model_size == "large":
        repo_name = "mlx-community/whisper-large-v3-mlx"
    elif model_size == "turbo":
        repo_name = "mlx-community/whisper-large-v3-turbo"
    else:
        repo_name = f"mlx-community/whisper-{model_size}-mlx"
        
    print(f"Loading '{repo_name}' model...")
    print(f"Transcribing '{filepath}'... This will be extremely fast on M-series chips!")
    
    try:
        result = mlx_whisper.transcribe(filepath, path_or_hf_repo=repo_name, word_timestamps=True)
    except Exception as e:
        print(f"Transcription failed: {e}")
        sys.exit(1)
    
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
