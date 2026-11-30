(() => {
  "use strict";

  const DEFAULT_COVER = "assets/covers/midnight-echoes.svg";

  const INITIAL_TRACKS = [
    {
      id: "track-1",
      title: "Midnight Echoes",
      artist: "Aether Waves",
      genre: "Lo-Fi Chill",
      src: "assets/audio/midnight-echoes.wav",
      cover: "assets/covers/midnight-echoes.svg",
      accent: "#f43f5e",
      accentSecondary: "#6366f1",
      duration: 20.87,
    },
    {
      id: "track-2",
      title: "Neon Horizon",
      artist: "Kairo Synth",
      genre: "Synthwave",
      src: "assets/audio/neon-horizon.wav",
      cover: "assets/covers/neon-horizon.svg",
      accent: "#f97316",
      accentSecondary: "#8b5cf6",
      duration: 17.78,
    },
    {
      id: "track-3",
      title: "Velvet Rain",
      artist: "Nora Lin",
      genre: "Ambient",
      src: "assets/audio/velvet-rain.wav",
      cover: "assets/covers/velvet-rain.svg",
      accent: "#06b6d4",
      accentSecondary: "#0f766e",
      duration: 18.0,
    },
    {
      id: "track-4",
      title: "Golden Hour",
      artist: "Solstice Trio",
      genre: "Warm Acoustic",
      src: "assets/audio/golden-hour.wav",
      cover: "assets/covers/golden-hour.svg",
      accent: "#f59e0b",
      accentSecondary: "#ea580c",
      duration: 19.2,
    },
    {
      id: "track-5",
      title: "Starlight Drift",
      artist: "Vespera",
      genre: "Dream Pop",
      src: "assets/audio/starlight-drift.wav",
      cover: "assets/covers/starlight-drift.svg",
      accent: "#a855f7",
      accentSecondary: "#3b82f6",
      duration: 16.55,
    },
  ];

  // DOM Elements
  const audio = document.getElementById("audio-element");
  const playerCard = document.querySelector(".player-card");

  const trackCover = document.getElementById("track-cover");
  const trackTitle = document.getElementById("track-title");
  const trackArtist = document.getElementById("track-artist");
  const trackGenre = document.getElementById("track-genre");
  const trackDurationBadge = document.getElementById("track-duration-badge");

  const progressContainer = document.getElementById("progress-container");
  const progressFill = document.getElementById("progress-fill");
  const seekTooltip = document.getElementById("seek-tooltip");
  const currentTimeEl = document.getElementById("current-time");
  const totalDurationEl = document.getElementById("total-duration");

  const btnPlayPause = document.getElementById("btn-play-pause");
  const iconPlay = document.getElementById("icon-play");
  const iconPause = document.getElementById("icon-pause");
  const btnPrev = document.getElementById("btn-prev");
  const btnNext = document.getElementById("btn-next");
  const btnShuffle = document.getElementById("btn-shuffle");
  const btnRepeat = document.getElementById("btn-repeat");

  const btnMute = document.getElementById("btn-mute");
  const iconVolHigh = document.getElementById("icon-vol-high");
  const iconVolLow = document.getElementById("icon-vol-low");
  const iconVolMute = document.getElementById("icon-vol-mute");
  const volumeSlider = document.getElementById("volume-slider");
  const volumeValue = document.getElementById("volume-value");
  const autoplayCheckbox = document.getElementById("autoplay-checkbox");

  const playlistList = document.getElementById("playlist-list");
  const playlistSearch = document.getElementById("playlist-search");
  const playlistSummary = document.getElementById("playlist-summary");
  const audioUpload = document.getElementById("audio-upload");
  const statusIndicator = document.getElementById("status-indicator");
  const queuePosition = document.getElementById("queue-position");

  const btnShortcuts = document.getElementById("btn-shortcuts");
  const shortcutsPanel = document.getElementById("shortcuts-panel");
  const visualizerCanvas = document.getElementById("visualizer-canvas");
  const canvasCtx = visualizerCanvas.getContext("2d");

  // Application State
  const state = {
    tracks: [...INITIAL_TRACKS],
    currentIndex: 0,
    isPlaying: false,
    isDraggingProgress: false,
    pendingSeekTime: null,
    shuffle: false,
    repeatMode: "off", // "off" | "all" | "one"
    autoplay: true,
    volume: 0.8,
    previousVolume: 0.8,
    searchQuery: "",
  };

  // Web Audio Visualizer State
  let audioCtx = null;
  let analyser = null;
  let freqData = null;
  let analyserConnected = false;
  let visualizerFrameId = null;

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) {
      return "0:00";
    }
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  function applyTheme(track) {
    const root = document.documentElement;
    const accent = track.accent || "#f43f5e";
    const accentSecondary = track.accentSecondary || "#8b5cf6";
    root.style.setProperty("--accent", accent);
    root.style.setProperty("--accent-secondary", accentSecondary);
    root.style.setProperty("--accent-glow", `${accent}59`);
  }

  function initAudioAnalyser() {
    if (analyserConnected) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    try {
      if (!audioCtx) {
        audioCtx = new AudioContextClass();
      }
      if (!analyser) {
        const source = audioCtx.createMediaElementSource(audio);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        analyser.connect(audioCtx.destination);
        freqData = new Uint8Array(analyser.frequencyBinCount);
        analyserConnected = true;
      }
    } catch {
      // Fallback to procedural visualizer if browser restricts MediaElementSource (e.g. file:// origin)
      analyser = null;
      analyserConnected = false;
    }
  }

  function drawVisualizer(timestamp = 0) {
    const width = visualizerCanvas.width;
    const height = visualizerCanvas.height;
    canvasCtx.clearRect(0, 0, width, height);

    const barCount = 32;
    const gap = 5;
    const barWidth = (width - gap * (barCount - 1)) / barCount;
    const activeTrack = state.tracks[state.currentIndex];
    const grad = canvasCtx.createLinearGradient(0, height, width, 0);
    grad.addColorStop(0, activeTrack?.accent || "#f43f5e");
    grad.addColorStop(1, activeTrack?.accentSecondary || "#8b5cf6");

    if (analyser && state.isPlaying) {
      analyser.getByteFrequencyData(freqData);
    }

    for (let i = 0; i < barCount; i++) {
      let normalized = 0.08;
      if (state.isPlaying) {
        if (analyser && freqData) {
          const bin = Math.min(freqData.length - 1, Math.floor((i / barCount) * freqData.length));
          normalized = Math.max(0.1, freqData[bin] / 255);
        } else {
          const wave1 = Math.sin(timestamp * 0.005 + i * 0.45);
          const wave2 = Math.cos(timestamp * 0.0032 - i * 0.3);
          normalized = 0.22 + 0.52 * Math.abs(wave1 * 0.6 + wave2 * 0.4);
        }
      }

      const barHeight = Math.max(4, normalized * (height - 6));
      const x = i * (barWidth + gap);
      const y = (height - barHeight) / 2;

      canvasCtx.fillStyle = grad;
      canvasCtx.globalAlpha = state.isPlaying ? 0.9 : 0.28;
      canvasCtx.beginPath();
      if (typeof canvasCtx.roundRect === "function") {
        canvasCtx.roundRect(x, y, barWidth, barHeight, 3);
      } else {
        canvasCtx.rect(x, y, barWidth, barHeight);
      }
      canvasCtx.fill();
    }
    canvasCtx.globalAlpha = 1;

    if (state.isPlaying) {
      visualizerFrameId = requestAnimationFrame(drawVisualizer);
    } else {
      visualizerFrameId = null;
    }
  }

  function startVisualizerLoop() {
    if (!visualizerFrameId) {
      visualizerFrameId = requestAnimationFrame(drawVisualizer);
    }
  }

  function stopVisualizerLoop() {
    if (visualizerFrameId) {
      cancelAnimationFrame(visualizerFrameId);
      visualizerFrameId = null;
    }
    drawVisualizer();
  }

  function loadTrack(index, shouldAutoPlay = false) {
    if (!state.tracks.length) return;
    const boundedIndex = ((index % state.tracks.length) + state.tracks.length) % state.tracks.length;
    state.currentIndex = boundedIndex;
    const track = state.tracks[boundedIndex];

    audio.src = track.src;
    state.pendingSeekTime = null;
    audio.load();

    trackCover.src = track.cover || DEFAULT_COVER;
    trackCover.alt = `${track.title} by ${track.artist}`;
    trackTitle.textContent = track.title;
    trackArtist.textContent = track.artist;
    trackGenre.textContent = track.genre || "Audio";
    const initialDur = formatTime(track.duration);
    trackDurationBadge.textContent = initialDur;
    totalDurationEl.textContent = initialDur;
    currentTimeEl.textContent = "0:00";

    updateProgressUI(0, track.duration || 1);
    applyTheme(track);
    updateQueueInfo();
    renderPlaylist();

    if (shouldAutoPlay) {
      playAudio();
    } else {
      setPlayingState(false);
    }
  }

  async function playAudio() {
    if (!state.tracks.length) return;
    initAudioAnalyser();
    if (audioCtx && audioCtx.state === "suspended") {
      try {
        await audioCtx.resume();
      } catch {
        // Ignore resume errors before user gesture
      }
    }

    try {
      await audio.play();
      setPlayingState(true);
    } catch (err) {
      setPlayingState(false);
      statusIndicator.textContent = "Click Play to start";
      console.warn("Playback prevented:", err);
    }
  }

  function pauseAudio() {
    audio.pause();
    setPlayingState(false);
  }

  function togglePlayPause() {
    if (state.isPlaying) {
      pauseAudio();
    } else {
      playAudio();
    }
  }

  function setPlayingState(playing) {
    state.isPlaying = playing;
    playerCard.classList.toggle("is-playing", playing);
    iconPlay.toggleAttribute("hidden", playing);
    iconPause.toggleAttribute("hidden", !playing);
    btnPlayPause.setAttribute("aria-label", playing ? "Pause" : "Play");

    statusIndicator.textContent = playing ? "Playing" : "Paused";
    statusIndicator.classList.toggle("is-playing", playing);

    if (playing) {
      startVisualizerLoop();
    } else {
      stopVisualizerLoop();
    }

    // Sync active playlist item animation
    const activeItem = playlistList.querySelector(".playlist-item.is-active");
    if (activeItem) {
      activeItem.classList.toggle("is-playing", playing);
    }
  }

  function getNextIndex() {
    if (state.tracks.length <= 1) return 0;
    if (state.shuffle) {
      let randomIndex = state.currentIndex;
      while (randomIndex === state.currentIndex) {
        randomIndex = Math.floor(Math.random() * state.tracks.length);
      }
      return randomIndex;
    }
    return (state.currentIndex + 1) % state.tracks.length;
  }

  function getPrevIndex() {
    if (state.tracks.length <= 1) return 0;
    if (state.shuffle) {
      return getNextIndex();
    }
    return (state.currentIndex - 1 + state.tracks.length) % state.tracks.length;
  }

  function playNext(forcePlay = state.isPlaying) {
    const nextIdx = getNextIndex();
    loadTrack(nextIdx, forcePlay);
  }

  function playPrevious(forcePlay = state.isPlaying) {
    const prevIdx = getPrevIndex();
    loadTrack(prevIdx, forcePlay);
  }

  function handleTrackEnded() {
    if (state.repeatMode === "one") {
      audio.currentTime = 0;
      playAudio();
      return;
    }

    const isLastTrack = state.currentIndex === state.tracks.length - 1;
    if (state.autoplay) {
      if (isLastTrack && state.repeatMode === "off" && !state.shuffle) {
        setPlayingState(false);
        statusIndicator.textContent = "Queue finished";
        return;
      }
      playNext(true);
    } else if (state.repeatMode === "all") {
      playNext(true);
    } else {
      setPlayingState(false);
      statusIndicator.textContent = "Ended";
    }
  }

  function updateProgressUI(current, duration) {
    const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
    const pct = safeDuration > 0 ? Math.min(100, Math.max(0, (current / safeDuration) * 100)) : 0;

    progressFill.style.width = `${pct}%`;
    progressContainer.setAttribute("aria-valuenow", String(Math.round(pct)));
    currentTimeEl.textContent = formatTime(current);
    if (safeDuration > 0) {
      totalDurationEl.textContent = formatTime(safeDuration);
      trackDurationBadge.textContent = formatTime(safeDuration);
    }
  }

  function seekToClientX(clientX) {
    const rect = progressContainer.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const duration = Number.isFinite(audio.duration) && audio.duration > 0
      ? audio.duration
      : state.tracks[state.currentIndex]?.duration || 0;
    if (duration > 0) {
      const targetTime = ratio * duration;
      if (audio.readyState >= 1) {
        audio.currentTime = targetTime;
      } else {
        state.pendingSeekTime = targetTime;
      }
      updateProgressUI(targetTime, duration);
    }
  }

  function updateVolumeUI(volume) {
    const clamped = Math.min(1, Math.max(0, volume));
    audio.volume = clamped;
    audio.muted = clamped === 0;
    state.volume = clamped;
    volumeSlider.value = String(clamped);
    volumeValue.textContent = `${Math.round(clamped * 100)}%`;

    iconVolHigh.toggleAttribute("hidden", clamped <= 0.5);
    iconVolLow.toggleAttribute("hidden", clamped === 0 || clamped > 0.5);
    iconVolMute.toggleAttribute("hidden", clamped > 0);
    btnMute.setAttribute("aria-label", clamped === 0 ? "Unmute" : "Mute");
  }

  function toggleMute() {
    if (state.volume > 0) {
      state.previousVolume = state.volume;
      updateVolumeUI(0);
    } else {
      updateVolumeUI(state.previousVolume > 0 ? state.previousVolume : 0.8);
    }
  }

  function toggleShuffle() {
    state.shuffle = !state.shuffle;
    btnShuffle.classList.toggle("is-active", state.shuffle);
    btnShuffle.setAttribute("aria-pressed", String(state.shuffle));
    updateQueueInfo();
  }

  function cycleRepeatMode() {
    const modes = ["off", "all", "one"];
    const nextMode = modes[(modes.indexOf(state.repeatMode) + 1) % modes.length];
    state.repeatMode = nextMode;
    btnRepeat.dataset.mode = nextMode;
    btnRepeat.classList.toggle("is-active", nextMode !== "off");

    const labelMap = {
      off: "Repeat: Off",
      all: "Repeat: All",
      one: "Repeat: One",
    };
    btnRepeat.title = labelMap[nextMode];
    btnRepeat.setAttribute("aria-label", labelMap[nextMode]);
  }

  function updateQueueInfo() {
    const total = state.tracks.length;
    const pos = total > 0 ? state.currentIndex + 1 : 0;
    queuePosition.textContent = `Track ${pos} of ${total}`;
    const autoplayText = state.autoplay ? "Autoplay On" : "Autoplay Off";
    playlistSummary.textContent = `${total} ${total === 1 ? "track" : "tracks"} • ${autoplayText}`;
  }

  function renderPlaylist() {
    const query = state.searchQuery.trim().toLowerCase();
    playlistList.innerHTML = "";

    const filtered = state.tracks
      .map((track, idx) => ({ track, idx }))
      .filter(({ track }) => {
        if (!query) return true;
        return (
          track.title.toLowerCase().includes(query) ||
          track.artist.toLowerCase().includes(query) ||
          (track.genre && track.genre.toLowerCase().includes(query))
        );
      });

    if (filtered.length === 0) {
      const emptyEl = document.createElement("li");
      emptyEl.className = "playlist-empty";
      emptyEl.textContent = "No matching tracks found.";
      playlistList.appendChild(emptyEl);
      return;
    }

    filtered.forEach(({ track, idx }) => {
      const li = document.createElement("li");
      const isActive = idx === state.currentIndex;
      li.className = `playlist-item${isActive ? " is-active" : ""}${isActive && state.isPlaying ? " is-playing" : ""}`;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(isActive));
      li.tabIndex = 0;

      const indexSlot = document.createElement("div");
      indexSlot.className = "track-index";
      if (isActive) {
        indexSlot.innerHTML = `<span class="eq-bars" aria-hidden="true"><span></span><span></span><span></span></span>`;
      } else {
        indexSlot.textContent = String(idx + 1).padStart(2, "0");
      }

      const thumb = document.createElement("img");
      thumb.className = "item-thumb";
      thumb.src = track.cover || DEFAULT_COVER;
      thumb.alt = "";

      const info = document.createElement("div");
      info.className = "item-info";

      const titleEl = document.createElement("div");
      titleEl.className = "item-title";
      titleEl.textContent = track.title;

      const artistEl = document.createElement("div");
      artistEl.className = "item-artist";
      artistEl.textContent = track.artist;

      info.appendChild(titleEl);
      info.appendChild(artistEl);

      const durEl = document.createElement("span");
      durEl.className = "item-duration";
      durEl.textContent = track.duration ? formatTime(track.duration) : "--:--";

      li.appendChild(indexSlot);
      li.appendChild(thumb);
      li.appendChild(info);
      li.appendChild(durEl);

      const selectTrack = () => {
        if (idx === state.currentIndex) {
          togglePlayPause();
        } else {
          loadTrack(idx, true);
        }
      };

      li.addEventListener("click", selectTrack);
      li.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectTrack();
        }
      });

      playlistList.appendChild(li);
    });
  }

  function parseUploadedFilename(filename) {
    const clean = filename.replace(/\.[^/.]+$/, "").replace(/[_]+/g, " ").trim();
    if (clean.includes(" - ")) {
      const [artist, ...rest] = clean.split(" - ");
      return {
        artist: artist.trim() || "Local Artist",
        title: rest.join(" - ").trim() || clean,
      };
    }
    return {
      artist: "Local Upload",
      title: clean || "Untitled Track",
    };
  }

  function probeAudioDuration(url, trackObj) {
    const tempAudio = new Audio();
    tempAudio.preload = "metadata";
    tempAudio.src = url;
    tempAudio.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(tempAudio.duration)) {
        trackObj.duration = tempAudio.duration;
        renderPlaylist();
        if (state.tracks[state.currentIndex] === trackObj) {
          updateProgressUI(audio.currentTime, trackObj.duration);
        }
      }
    });
  }

  function handleFileUpload(files) {
    if (!files || !files.length) return;
    const firstNewIndex = state.tracks.length;

    Array.from(files).forEach((file) => {
      const objectUrl = URL.createObjectURL(file);
      const parsed = parseUploadedFilename(file.name);
      const newTrack = {
        id: `upload-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        title: parsed.title,
        artist: parsed.artist,
        genre: "Local File",
        src: objectUrl,
        cover: DEFAULT_COVER,
        accent: "#22d3ee",
        accentSecondary: "#6366f1",
        duration: 0,
      };
      state.tracks.push(newTrack);
      probeAudioDuration(objectUrl, newTrack);
    });

    updateQueueInfo();
    renderPlaylist();
    loadTrack(firstNewIndex, true);
  }

  // Event Listeners
  btnPlayPause.addEventListener("click", togglePlayPause);
  btnNext.addEventListener("click", () => playNext(true));
  btnPrev.addEventListener("click", () => playPrevious(true));
  btnShuffle.addEventListener("click", toggleShuffle);
  btnRepeat.addEventListener("click", cycleRepeatMode);
  btnMute.addEventListener("click", toggleMute);

  volumeSlider.addEventListener("input", (e) => {
    const val = parseFloat(e.target.value);
    if (val > 0) state.previousVolume = val;
    updateVolumeUI(val);
  });

  autoplayCheckbox.addEventListener("change", (e) => {
    state.autoplay = e.target.checked;
    updateQueueInfo();
  });

  playlistSearch.addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    renderPlaylist();
  });

  audioUpload.addEventListener("change", (e) => {
    handleFileUpload(e.target.files);
    e.target.value = "";
  });

  // Progress bar mouse / pointer scrubbing
  progressContainer.addEventListener("pointerdown", (e) => {
    state.isDraggingProgress = true;
    progressContainer.classList.add("is-dragging");
    progressContainer.setPointerCapture(e.pointerId);
    seekToClientX(e.clientX);
  });

  progressContainer.addEventListener("pointermove", (e) => {
    const rect = progressContainer.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const duration = Number.isFinite(audio.duration) && audio.duration > 0
      ? audio.duration
      : state.tracks[state.currentIndex]?.duration || 0;
    seekTooltip.style.left = `${ratio * 100}%`;
    seekTooltip.textContent = formatTime(ratio * duration);

    if (state.isDraggingProgress) {
      seekToClientX(e.clientX);
    }
  });

  const endDrag = () => {
    if (state.isDraggingProgress) {
      state.isDraggingProgress = false;
      progressContainer.classList.remove("is-dragging");
    }
  };
  progressContainer.addEventListener("pointerup", endDrag);
  progressContainer.addEventListener("pointercancel", endDrag);

  progressContainer.addEventListener("keydown", (e) => {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    if (!duration) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      audio.currentTime = Math.max(0, audio.currentTime - 5);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      audio.currentTime = Math.min(duration, audio.currentTime + 5);
    } else if (e.key === "Home") {
      e.preventDefault();
      audio.currentTime = 0;
    } else if (e.key === "End") {
      e.preventDefault();
      audio.currentTime = duration;
    }
  });

  // HTML5 Audio Events
  audio.addEventListener("loadedmetadata", () => {
    const activeTrack = state.tracks[state.currentIndex];
    if (activeTrack && Number.isFinite(audio.duration)) {
      activeTrack.duration = audio.duration;
      if (state.pendingSeekTime !== null) {
        audio.currentTime = Math.min(audio.duration, Math.max(0, state.pendingSeekTime));
        state.pendingSeekTime = null;
      }
      updateProgressUI(audio.currentTime, audio.duration);
      renderPlaylist();
    }
  });

  audio.addEventListener("timeupdate", () => {
    if (!state.isDraggingProgress) {
      const duration = Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : state.tracks[state.currentIndex]?.duration || 0;
      updateProgressUI(audio.currentTime, duration);
    }
  });

  audio.addEventListener("ended", handleTrackEnded);

  audio.addEventListener("play", () => {
    if (!state.isPlaying) setPlayingState(true);
  });

  audio.addEventListener("pause", () => {
    if (state.isPlaying && !audio.ended) setPlayingState(false);
  });

  // Shortcuts popover & Global Keyboard Shortcuts
  btnShortcuts.addEventListener("click", () => {
    const willOpen = shortcutsPanel.hidden;
    shortcutsPanel.hidden = !willOpen;
    btnShortcuts.setAttribute("aria-expanded", String(willOpen));
  });

  document.addEventListener("click", (e) => {
    if (!shortcutsPanel.hidden && !shortcutsPanel.contains(e.target) && !btnShortcuts.contains(e.target)) {
      shortcutsPanel.hidden = true;
      btnShortcuts.setAttribute("aria-expanded", "false");
    }
  });

  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    switch (e.key) {
      case " ":
        if (document.activeElement !== progressContainer) {
          e.preventDefault();
          togglePlayPause();
        }
        break;
      case "ArrowRight":
        if (document.activeElement !== progressContainer && Number.isFinite(audio.duration)) {
          e.preventDefault();
          audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
        }
        break;
      case "ArrowLeft":
        if (document.activeElement !== progressContainer) {
          e.preventDefault();
          audio.currentTime = Math.max(0, audio.currentTime - 5);
        }
        break;
      case "ArrowUp":
        e.preventDefault();
        updateVolumeUI(state.volume + 0.05);
        break;
      case "ArrowDown":
        e.preventDefault();
        updateVolumeUI(state.volume - 0.05);
        break;
      case "n":
      case "N":
        playNext(true);
        break;
      case "p":
      case "P":
        playPrevious(true);
        break;
      case "m":
      case "M":
        toggleMute();
        break;
      case "s":
      case "S":
        toggleShuffle();
        break;
      case "?":
        btnShortcuts.click();
        break;
      default:
        break;
    }
  });

  // Initialize Player
  updateVolumeUI(state.volume);
  autoplayCheckbox.checked = state.autoplay;
  loadTrack(0, false);
  drawVisualizer();
})();
