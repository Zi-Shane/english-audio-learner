document.addEventListener('DOMContentLoaded', () => {
    const audioUpload = document.getElementById('audio-upload');
    const audioName = document.getElementById('audio-name');
    const transcriptUpload = document.getElementById('transcript-upload');
    const transcriptName = document.getElementById('transcript-name');
    
    const transcriptContainer = document.getElementById('transcript-container');
    
    const btnPlayPause = document.getElementById('btn-play-pause');
    const playPauseIcon = document.getElementById('play-pause-icon');
    const progressContainer = document.getElementById('progress-container');
    const progressBar = document.getElementById('progress-bar');
    const timeDisplay = document.getElementById('time-display');
    const volumeSlider = document.getElementById('volume-slider');

    const btnPrev = document.getElementById('btn-prev');
    const btnReplay = document.getElementById('btn-replay-sentence');
    const btnNext = document.getElementById('btn-next');

    let transcriptData = [];
    let currentSentenceIndex = -1;
    let isUserScrolling = false;
    let scrollTimeout;

    // Web Audio API State
    let audioContext = null;
    let audioBuffer = null;
    let sourceNode = null;
    let gainNode = null;
    let isPlaying = false;
    let playbackStartTime = 0; 
    let pausedAt = 0; 

    transcriptContainer.addEventListener('scroll', () => {
        isUserScrolling = true;
        clearTimeout(scrollTimeout);
        scrollTimeout = setTimeout(() => {
            isUserScrolling = false;
        }, 3000);
    });

    function formatTime(seconds) {
        if (isNaN(seconds) || !isFinite(seconds)) return "00:00";
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = Math.floor(seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    }

    function initAudioContext() {
        if (!audioContext) {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            gainNode = audioContext.createGain();
            gainNode.connect(audioContext.destination);
            gainNode.gain.value = parseFloat(volumeSlider.value);
        }
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
    }

    function getCurrentTime() {
        if (isPlaying && audioContext) {
            return pausedAt + (audioContext.currentTime - playbackStartTime);
        }
        return pausedAt;
    }

    function updateProgressUI() {
        if (!audioBuffer) return;
        const current = getCurrentTime();
        const duration = audioBuffer.duration;
        const percent = Math.min((current / duration) * 100, 100);
        
        progressBar.style.width = `${percent}%`;
        timeDisplay.textContent = `${formatTime(current)} / ${formatTime(duration)}`;
        checkTranscriptSync(current);
        
        if (isPlaying) {
            requestAnimationFrame(updateProgressUI);
        }
    }

    function stopAudio() {
        if (sourceNode) {
            sourceNode.onended = null;
            sourceNode.stop();
            sourceNode.disconnect();
            sourceNode = null;
        }
        isPlaying = false;
        playPauseIcon.textContent = 'play_arrow';
    }

    function playAudio(offset = null) {
        if (!audioBuffer) return;
        initAudioContext();
        
        if (offset !== null) {
            pausedAt = offset;
        }

        if (pausedAt >= audioBuffer.duration) {
            pausedAt = 0;
        }

        stopAudio();

        sourceNode = audioContext.createBufferSource();
        sourceNode.buffer = audioBuffer;
        sourceNode.connect(gainNode);
        
        playbackStartTime = audioContext.currentTime;
        sourceNode.start(0, pausedAt);
        isPlaying = true;
        playPauseIcon.textContent = 'pause';
        
        // Force snap to current sentence
        isUserScrolling = false;
        if (currentSentenceIndex !== -1 && transcriptContainer.children[currentSentenceIndex]) {
            transcriptContainer.children[currentSentenceIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        
        sourceNode.onended = () => {
            // Automatically stop when buffer reaches the end
            if (getCurrentTime() >= audioBuffer.duration - 0.1) {
                pausedAt = audioBuffer.duration;
                stopAudio();
                updateProgressUI();
            }
        };

        requestAnimationFrame(updateProgressUI);
    }

    function pauseAudio() {
        if (isPlaying) {
            pausedAt = getCurrentTime();
            stopAudio();
            updateProgressUI();
        }
    }

    function seekAudio(time) {
        if (!audioBuffer) return;
        time = Math.max(0, Math.min(time, audioBuffer.duration));
        if (isPlaying) {
            playAudio(time);
        } else {
            pausedAt = time;
            updateProgressUI();
        }
    }

    // Upload Handlers
    audioUpload.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        audioName.textContent = "Decoding audio (may take a few secs)...";
        stopAudio();
        audioBuffer = null;
        pausedAt = 0;
        updateProgressUI();

        initAudioContext();

        try {
            const arrayBuffer = await file.arrayBuffer();
            audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
            audioName.textContent = file.name;
            updateProgressUI();
        } catch (err) {
            console.error("Audio decode error", err);
            audioName.textContent = "Error decoding audio";
        }
    });

    transcriptUpload.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            transcriptName.textContent = file.name;
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const json = JSON.parse(event.target.result);
                    let segments = [];
                    if (Array.isArray(json)) {
                        segments = json;
                    } else if (json && Array.isArray(json.segments)) {
                        segments = json.segments;
                    } else {
                        alert('Invalid JSON format.');
                        return;
                    }

                    transcriptData = segments.map(item => {
                        let startTime = parseFloat(item.startTime !== undefined ? item.startTime : item.start) || 0;
                        let endTime = parseFloat(item.endTime !== undefined ? item.endTime : item.end) || 0;
                        return { startTime, endTime, text: item.text || '' };
                    });

                    let isMilliseconds = transcriptData.slice(0, 10).some(t => t.startTime > 1000 || t.endTime > 1000);
                    if (isMilliseconds) {
                        transcriptData = transcriptData.map(item => ({
                            startTime: item.startTime / 1000,
                            endTime: item.endTime / 1000,
                            text: item.text
                        }));
                    }
                    renderTranscript();
                } catch (error) {
                    alert('Error parsing JSON file.');
                }
            };
            reader.readAsText(file);
        }
    });

    function renderTranscript() {
        transcriptContainer.innerHTML = '';
        if (transcriptData.length === 0) return;

        transcriptData.forEach((item, index) => {
            const div = document.createElement('div');
            div.className = 'sentence';
            div.textContent = item.text;
            div.dataset.index = index;
            
            div.addEventListener('click', () => {
                if (audioBuffer) {
                    playSentence(index);
                }
            });

            transcriptContainer.appendChild(div);
        });
    }

    function checkTranscriptSync(currentTime) {
        if (transcriptData.length === 0) return;
        
        let foundIndex = -1;
        for (let i = 0; i < transcriptData.length; i++) {
            const item = transcriptData[i];
            if (currentTime + 0.15 >= item.startTime && currentTime <= item.endTime) {
                foundIndex = i;
                break;
            }
        }
        
        if (foundIndex === -1) {
             for (let i = transcriptData.length - 1; i >= 0; i--) {
                 if (currentTime >= transcriptData[i].endTime) {
                     foundIndex = i;
                     break;
                 }
             }
             if (foundIndex === -1 && currentTime < transcriptData[0].startTime) {
                 foundIndex = 0;
             }
        }

        if (foundIndex !== -1 && foundIndex !== currentSentenceIndex) {
            updateActiveSentence(foundIndex);
        }
    }

    function updateActiveSentence(index) {
        if (currentSentenceIndex !== -1 && transcriptContainer.children[currentSentenceIndex]) {
            transcriptContainer.children[currentSentenceIndex].classList.remove('active');
        }
        
        currentSentenceIndex = index;
        const current = transcriptContainer.children[currentSentenceIndex];
        
        if (current) {
            current.classList.add('active');
            if (!isUserScrolling) {
                current.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }

    function playSentence(index) {
        if (index < 0 || index >= transcriptData.length) return;
        updateActiveSentence(index);
        
        // No debounce needed with Web Audio API! It instantly responds.
        seekAudio(transcriptData[index].startTime + 0.01);
        if (!isPlaying) {
            playAudio();
        }
    }

    // UI Controls
    btnPlayPause.addEventListener('click', () => {
        if (!audioBuffer) return;
        if (isPlaying) {
            pauseAudio();
        } else {
            playAudio();
        }
    });

    progressContainer.addEventListener('click', (e) => {
        if (!audioBuffer) return;
        const rect = progressContainer.getBoundingClientRect();
        const pos = (e.clientX - rect.left) / rect.width;
        seekAudio(pos * audioBuffer.duration);
    });

    btnReplay.addEventListener('click', () => {
        if (!audioBuffer || transcriptData.length === 0) return;
        let targetIndex = currentSentenceIndex !== -1 ? currentSentenceIndex : 0;
        playSentence(targetIndex);
    });

    let lastPrevClickTime = 0;

    btnPrev.addEventListener('click', () => {
        if (!audioBuffer || transcriptData.length === 0) return;
        let targetIndex = currentSentenceIndex;
        
        const now = Date.now();
        const isRapidClick = (now - lastPrevClickTime) < 500;
        lastPrevClickTime = now;
        
        if (currentSentenceIndex !== -1) {
            const currentSentence = transcriptData[currentSentenceIndex];
            if (isRapidClick || (getCurrentTime() - currentSentence.startTime <= 2)) {
                targetIndex = currentSentenceIndex - 1;
            } else {
                targetIndex = currentSentenceIndex;
            }
        }

        if (targetIndex < 0) targetIndex = 0;
        playSentence(targetIndex);
    });

    btnNext.addEventListener('click', () => {
        if (!audioBuffer || transcriptData.length === 0) return;
        let targetIndex = currentSentenceIndex !== -1 ? currentSentenceIndex + 1 : 0;
        if (targetIndex >= transcriptData.length) targetIndex = transcriptData.length - 1;
        playSentence(targetIndex);
    });

    volumeSlider.addEventListener('input', (e) => {
        if (gainNode) {
            // Apply exponential curve for better volume feel (optional, but standard linear is fine here)
            gainNode.gain.value = parseFloat(e.target.value);
        }
    });

    document.addEventListener('keydown', (e) => {
        if (!audioBuffer) return;
        // Ignore if typing in an input field
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

        if (e.key === 'ArrowLeft') {
            e.preventDefault();
            btnPrev.click();
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            btnNext.click();
        }
    });
});
