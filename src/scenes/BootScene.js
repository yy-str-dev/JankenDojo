(function () {
  window.JD = window.JD || {};
  const CONFIG = JD.CONFIG;

  class BootScene extends Phaser.Scene {
    constructor() {
      super({ key: 'BootScene' });
    }

    preload() {
      const enemies = window.JD.ENEMIES || [];
      const states = ['normal', 'lose', 'win', 'thumbnail'];
      enemies.forEach((_, index) => {
        const num = String(index + 1).padStart(2, '0');
        states.forEach((state) => {
          const key = `enemy_${num}_${state}`;
          this.load.image(key, `assets/images/${key}.png`);
        });
      });

      for (let i = 1; i <= 5; i++) {
        const key = `noise_${i}`;
        this.load.image(key, `assets/images/${key}.png`);
      }
      this.load.image('camera', 'assets/images/camera.png');
      this.load.image('stone', 'assets/images/stone.png');
      this.load.image('paper', 'assets/images/paper.png');
      this.load.image('puits', 'assets/images/puits.png');

      const HANDS = ["✊", "✌️", "✋"];
      let count = 0;
      const text = this.add.text(CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2, "読み込み中...", {
        color: "#1e293b",
        fontStyle: 'bold',
        fontSize: `42px`,
        fontFamily: CONFIG.FONT_FAMILY
      }).setOrigin(0.5);
      const handText = this.add.text(CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 150, "✊", {
        fontSize: `72px`,
        fontFamily: CONFIG.FONT_FAMILY
      }).setOrigin(0.5);
      this.load.on("progress", (value) => {
        const now = new Date().getTime();
        text.setText(`読み込み中...${Math.floor(value * 100)}%`);
      });
      this.time.addEvent({
        delay: 500,
        loop: true,
        callback: () => {
          count++;
          handText.setText(HANDS[count % HANDS.length]);
        }
      });
    }

    create() {
      this.scene.start('TitleScene');
    }
  }

  window.JD.BootScene = BootScene;
})();
