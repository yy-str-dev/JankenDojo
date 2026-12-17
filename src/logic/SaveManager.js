(function () {
  window.JD = window.JD || {};

  const STORAGE_KEY = 'janken_dojo_save_v1';

  class SaveManager {
    constructor() {
      this.data = this.load();
    }

    getDefaultData() {
      return {
        unlockedIndex: 0, // 0 = 最初のステージのみ解放
        clearedIds: [],
        unlockAllDebug: false,
        bgmEnabled: true,
        seEnabled: true
      };
    }

    load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return this.getDefaultData();
        const parsed = JSON.parse(raw);
        return {
          ...this.getDefaultData(),
          ...parsed
        };
      } catch (e) {
        return this.getDefaultData();
      }
    }

    save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      } catch (e) {
        // ignore storage errors
      }
    }

    isUnlocked(index) {
      if (this.data.unlockAllDebug) return true;
      return index <= this.data.unlockedIndex;
    }

    isCleared(enemyId) {
      return this.data.clearedIds.includes(enemyId);
    }

    markCleared(enemyId, index) {
      if (!this.data.clearedIds.includes(enemyId)) {
        this.data.clearedIds.push(enemyId);
      }
      if (index + 1 > this.data.unlockedIndex) {
        this.data.unlockedIndex = index + 1;
      }
      this.save();
    }

    toggleUnlockAll() {
      this.data.unlockAllDebug = !this.data.unlockAllDebug;
      this.save();
      return this.data.unlockAllDebug;
    }

    isBgmEnabled() {
      return this.data.bgmEnabled !== false;
    }

    isSeEnabled() {
      return this.data.seEnabled !== false;
    }

    setBgmEnabled(enabled) {
      this.data.bgmEnabled = Boolean(enabled);
      this.save();
    }

    setSeEnabled(enabled) {
      this.data.seEnabled = Boolean(enabled);
      this.save();
    }

    reset() {
      const { bgmEnabled, seEnabled } = this.data;
      this.data = {
        ...this.getDefaultData(),
        bgmEnabled: bgmEnabled !== false,
        seEnabled: seEnabled !== false
      };
      this.save();
    }
  }

  window.JD.saveManager = new SaveManager();
})();
