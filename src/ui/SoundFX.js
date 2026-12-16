(function () {
  window.JD = window.JD || {};

  const DEFAULT_SOUND_FILES = {
    jan: 'assets/se/jan.wav',
    ken: 'assets/se/ken.wav',
    pon: 'assets/se/pon.wav',
    saishowa: 'assets/se/saishowa.wav',
    guu: 'assets/se/guu.wav'
  };

  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.buffers = new Map();
      this.rawBuffers = new Map();
      this.loading = new Map();

      this.loadAll(DEFAULT_SOUND_FILES);
    }

    ensureContext(ignoreMuted = false) {
      if (!ignoreMuted && this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended' && !this.muted) {
        this.ctx.resume().catch(() => { });
      }
      return this.ctx;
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
  }

  window.JD.sfx = new SoundFX();
})();
