(function () {
  window.JD = window.JD || {};

  const DEFAULT_SOUND_FILES = {
    jan: 'assets/se/jan.wav',
    ken: 'assets/se/ken.wav',
    pon: 'assets/se/pon.wav',
    saishowa: 'assets/se/saishowa.wav',
    guu: 'assets/se/guu.wav',
    stageClear: 'assets/se/win.mp3',
    stageFail: 'assets/se/lose.mp3',
    noise: 'assets/se/noise.wav',
    magicMove: 'assets/se/magic_move.mp3',
    magicBlind: 'assets/se/magic_blind.mp3'
  };

  // BGMファイルを追加する場合はここに key: 'assets/bgm/xxx.mp3' の形式で登録できます
  const DEFAULT_BGM_FILES = {
    title: "assets/bgm/title.mp3",
    stage_select: "assets/bgm/stage_select.mp3",
    game: "assets/bgm/game.mp3"
  };

  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
      const saveManager = window.JD.saveManager;
      this.bgmEnabled = saveManager ? saveManager.isBgmEnabled() : true;
      this.seEnabled = saveManager ? saveManager.isSeEnabled() : true;
      this.buffers = new Map();
      this.rawBuffers = new Map();
      this.loading = new Map();

      this.bgmSource = null;
      this.bgmGain = null;
      this.currentBgmKey = null;
      this.lastBgmParams = null;
      this._bgmRequestId = 0;
      this._unlockBound = false;
      this._isPageInactive = typeof document !== 'undefined' && document.hidden;

      this._bindVisibilityHandlers();
      this.loadAll(DEFAULT_SOUND_FILES);
      this.loadAll(DEFAULT_BGM_FILES);
    }

    isBgmEnabled() {
      return this.bgmEnabled;
    }

    isSeEnabled() {
      return this.seEnabled;
    }

    setBgmEnabled(enabled) {
      this.bgmEnabled = Boolean(enabled);
      if (window.JD.saveManager) {
        window.JD.saveManager.setBgmEnabled(this.bgmEnabled);
      }
      if (!this.bgmEnabled) {
        this.stopBgm(true);
      } else if (this.lastBgmParams) {
        const { key, volume, loop } = this.lastBgmParams;
        this.playBgm(key, volume, loop);
      }
      return this.bgmEnabled;
    }

    setSeEnabled(enabled) {
      this.seEnabled = Boolean(enabled);
      if (window.JD.saveManager) {
        window.JD.saveManager.setSeEnabled(this.seEnabled);
      }
      return this.seEnabled;
    }

    ensureContext(ignoreMuted = false) {
      if (!ignoreMuted && this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx) {
        if (this._isPageInactive) {
          if (this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => { });
          }
        } else if (this.ctx.state === 'suspended' && !this.muted) {
          this.ctx.resume().catch(() => { });
          this._bindUnlockOnGesture();
        }
      }
      return this.ctx;
    }

    _bindVisibilityHandlers() {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      const handleInactive = () => {
        this._pauseForInactive();
      };

      const handleActive = () => {
        if (!document.hidden) {
          this._resumeFromInactive();
        }
      };

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          handleInactive();
        } else {
          handleActive();
        }
      });

      window.addEventListener('blur', handleInactive);
      window.addEventListener('focus', handleActive);
      window.addEventListener('pagehide', handleInactive);
      window.addEventListener('pageshow', handleActive);
    }

    _pauseForInactive() {
      this._isPageInactive = true;
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => { });
      }
    }

    _resumeFromInactive() {
      this._isPageInactive = false;
      if (this.ctx && this.ctx.state === 'suspended' && !this.muted) {
        this.ctx.resume().catch(() => { });
        this._bindUnlockOnGesture();
      }
    }

    _bindUnlockOnGesture() {
      if (this._unlockBound) return;
      this._unlockBound = true;
      const unlock = () => {
        if (this._isPageInactive) return;
        if (this.ctx && this.ctx.state === 'suspended' && !this.muted) {
          this.ctx.resume().catch(() => { });
        }
        if (!this.ctx || this.ctx.state === 'running') {
          window.removeEventListener('pointerdown', unlock);
          window.removeEventListener('keydown', unlock);
          this._unlockBound = false;
        }
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
    }

    /**
     * 音声ファイルを読み込んでデコード・キャッシュする
     * @param {string} key 識別キー
     * @param {string} url 音声ファイルのURL/パス
     * @returns {Promise<AudioBuffer|null>}
     */
    load(key, url) {
      if (!key || !url) return Promise.resolve(null);
      if (this.buffers.has(key)) {
        return Promise.resolve(this.buffers.get(key));
      }
      if (this.loading.has(key)) {
        return this.loading.get(key);
      }

      const promise = fetch(url)
        .then((res) => {
          if (!res.ok) {
            throw new Error(`Failed to load sound "${key}" from "${url}": ${res.status}`);
          }
          return res.arrayBuffer();
        })
        .then((arrayBuffer) => {
          this.rawBuffers.set(key, arrayBuffer);
          return this._decodeAndCache(key, arrayBuffer);
        })
        .catch((err) => {
          console.warn('[SoundFX]', err);
          return null;
        })
        .finally(() => {
          this.loading.delete(key);
        });

      this.loading.set(key, promise);
      return promise;
    }

    /**
     * 複数の音声ファイルをまとめて読み込む
     * @param {Record<string, string>} soundMap
     * @returns {Promise<Array<AudioBuffer|null>>}
     */
    loadAll(soundMap) {
      if (!soundMap || typeof soundMap !== 'object') return Promise.resolve([]);
      return Promise.all(
        Object.entries(soundMap).map(([key, url]) => this.load(key, url))
      );
    }

    _decodeAndCache(key, arrayBuffer) {
      const ctx = this.ensureContext(true);
      if (!ctx) return Promise.resolve(null);
      // decodeAudioData が元バッファを detach する環境向けにコピーを渡す
      return ctx.decodeAudioData(arrayBuffer.slice(0)).then((audioBuffer) => {
        this.buffers.set(key, audioBuffer);
        this.rawBuffers.delete(key);
        return audioBuffer;
      });
    }

    /**
     * 読み込み済みの音声ファイルを再生する
     * @param {string} key 識別キー
     * @param {number} [volume=0.8] 音量
     * @param {number} [delay=0] 再生遅延（秒）
     * @returns {boolean} 再生を開始できた場合は true
     */
    playFile(key, volume = 0.8, delay = 0) {
      if (!this.seEnabled) return false;
      const ctx = this.ensureContext();
      if (!ctx) return false;

      const buffer = this.buffers.get(key);
      if (buffer) {
        const now = ctx.currentTime + delay;
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        gain.gain.setValueAtTime(volume, now);
        source.connect(gain);
        gain.connect(ctx.destination);
        source.start(now);
        return true;
      }

      if (this.rawBuffers.has(key)) {
        this._decodeAndCache(key, this.rawBuffers.get(key))
          .then((decoded) => {
            if (decoded) this.playFile(key, volume, delay);
          })
          .catch(() => { });
        return true;
      }

      return false;
    }

    _playFileOrTone(key, fallbackFn, volume = 0.8) {
      if (!this.playFile(key, volume)) {
        fallbackFn();
      }
    }

    playTone(freq, duration, type = 'sine', volume = 0.12, delay = 0) {
      if (!this.seEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    click() {
      this._playFileOrTone('click', () => {
        this.playTone(620, 0.06, 'triangle', 0.1);
      });
    }

    chant() {
      this._playFileOrTone('chant', () => {
        this.playTone(440, 0.09, 'square', 0.07);
      });
    }

    jan() {
      this._playFileOrTone('jan', () => {
        this.playTone(440, 0.09, 'square', 0.07);
      });
    }

    ken() {
      this._playFileOrTone('ken', () => {
        this.playTone(440, 0.09, 'square', 0.07);
      });
    }

    pon() {
      this._playFileOrTone('pon', () => {
        this.playTone(720, 0.14, 'triangle', 0.14);
      });
    }

    win() {
      this._playFileOrTone('win', () => {
        this.playTone(523.25, 0.1, 'triangle', 0.12, 0);
        this.playTone(659.25, 0.1, 'triangle', 0.12, 0.09);
        this.playTone(783.99, 0.18, 'triangle', 0.14, 0.18);
      });
    }

    lose() {
      this._playFileOrTone('lose', () => {
        this.playTone(340, 0.14, 'sawtooth', 0.08, 0);
        this.playTone(260, 0.22, 'sawtooth', 0.08, 0.12);
      });
    }

    draw() {
      this._playFileOrTone('draw', () => {
        this.playTone(440, 0.1, 'sine', 0.1, 0);
        this.playTone(440, 0.12, 'sine', 0.1, 0.12);
      });
    }

    breakGlass() {
      this._playFileOrTone('breakGlass', () => {
        this.playTone(1200, 0.05, 'sawtooth', 0.12, 0);
        this.playTone(1700, 0.06, 'square', 0.1, 0.04);
        this.playTone(900, 0.1, 'sawtooth', 0.09, 0.08);
      });
    }

    saishowa() {
      this.playFile('saishowa', 0.8);
    }

    guu() {
      this.playFile('guu', 0.8);
    }

    stageClear() {
      this.playFile('stageClear', 0.1);
    }

    stageFail() {
      this.playFile('stageFail', 0.3);
    }

    noise() {
      this.playFile('noise', 0.5);
    }

    magicMove() {
      this.playFile('magicMove', 0.3);
    }

    magicBlind() {
      this.playFile('magicBlind', 0.3);
    }

    _startBgmBuffer(ctx, buffer, volume, loop) {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      source.loop = Boolean(loop);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      source.connect(gain);
      gain.connect(ctx.destination);
      source.onended = () => {
        if (this.bgmSource === source) {
          this.bgmSource = null;
          this.bgmGain = null;
          this.currentBgmKey = null;
        }
      };
      source.start(0);
      this.bgmSource = source;
      this.bgmGain = gain;
    }

    /**
     * BGMを再生する
     * @param {string} key 登録済みキーまたは音声ファイルのURL/パス
     * @param {number|{volume?: number, loop?: boolean}} [volume=0.4] 音量またはオプション
     * @param {boolean} [loop=true] ループ再生するか
     * @returns {boolean} 再生または読み込みを開始できた場合は true
     */
    playBgm(key, volume = 0.4, loop = true) {
      if (!key) return false;

      let resolvedVolume = volume;
      let resolvedLoop = loop;
      if (typeof volume === 'object' && volume !== null) {
        resolvedVolume = typeof volume.volume === 'number' ? volume.volume : 0.4;
        resolvedLoop = typeof volume.loop === 'boolean' ? volume.loop : true;
      }

      this.lastBgmParams = { key, volume: resolvedVolume, loop: resolvedLoop };

      if (!this.bgmEnabled) {
        this.stopBgm(true);
        return false;
      }

      if (this.currentBgmKey === key && this.bgmSource) {
        return true;
      }

      this.stopBgm(true);
      const requestId = ++this._bgmRequestId;
      this.currentBgmKey = key;

      const ctx = this.ensureContext();
      if (!ctx) return false;

      const buffer = this.buffers.get(key);
      if (buffer) {
        this._startBgmBuffer(ctx, buffer, resolvedVolume, resolvedLoop);
        return true;
      }

      const playDecoded = (decoded) => {
        if (!decoded || requestId !== this._bgmRequestId || this.muted || !this.bgmEnabled) return;
        const activeCtx = this.ensureContext();
        if (!activeCtx) return;
        this._startBgmBuffer(activeCtx, decoded, resolvedVolume, resolvedLoop);
      };

      if (this.rawBuffers.has(key)) {
        this._decodeAndCache(key, this.rawBuffers.get(key))
          .then(playDecoded)
          .catch(() => { });
        return true;
      }

      if (this.loading.has(key)) {
        this.loading.get(key).then(playDecoded).catch(() => { });
        return true;
      }

      if (key.includes('/') || key.includes('.')) {
        this.load(key, key).then(playDecoded).catch(() => { });
        return true;
      }

      return false;
    }

    /**
     * 再生中のBGMを停止する
     */
    stopBgm(preserveLast = false) {
      this._bgmRequestId += 1;
      this.currentBgmKey = null;
      if (!preserveLast) {
        this.lastBgmParams = null;
      }

      if (this.bgmSource) {
        try {
          this.bgmSource.onended = null;
          this.bgmSource.stop();
        } catch (_) { }
        try {
          this.bgmSource.disconnect();
        } catch (_) { }
        this.bgmSource = null;
      }

      if (this.bgmGain) {
        try {
          this.bgmGain.disconnect();
        } catch (_) { }
        this.bgmGain = null;
      }
    }

    /**
     * 再生中のBGMの音量を変更する
     * @param {number} volume 音量
     */
    setBgmVolume(volume) {
      if (this.bgmGain && this.ctx) {
        this.bgmGain.gain.setValueAtTime(volume, this.ctx.currentTime);
      }
    }
  }

  const sfx = new SoundFX();
  window.JD.sfx = sfx;
  window.JD.bgm = {
    load: (key, url) => sfx.load(key, url),
    loadAll: (soundMap) => sfx.loadAll(soundMap),
    play: (key, volume, loop) => sfx.playBgm(key, volume, loop),
    stop: () => sfx.stopBgm(),
    setVolume: (volume) => sfx.setBgmVolume(volume)
  };
})();
