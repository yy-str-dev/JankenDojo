(function () {
  window.JD = window.JD || {};
  const { CONFIG, VisualFactory, sfx } = window.JD;

  class TitleScene extends Phaser.Scene {
    constructor() {
      super({ key: 'TitleScene' });
    }

    create() {
      const cx = CONFIG.WIDTH / 2;

      this.add.text(cx, 180, '✊ ✌️ ✋', {
        fontSize: '64px',
        fontFamily: CONFIG.FONT_FAMILY
      }).setOrigin(0.5);

      this.add.text(cx, 280, 'JankenDojo', {
        fontSize: '56px',
        fontStyle: 'bold',
        color: '#111827',
        fontFamily: CONFIG.FONT_FAMILY
      }).setOrigin(0.5);

      this.add.text(cx, 345, '〜 じゃんけん道場 〜', {
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#4b5563',
        fontFamily: CONFIG.FONT_FAMILY
      }).setOrigin(0.5);

      // ルール説明ボックス
      const box = this.add.graphics();
      box.fillStyle(0xf3f4f6, 1);
      box.fillRoundedRect(45, 420, CONFIG.WIDTH - 90, 210, 18);
      box.lineStyle(3, 0xd1d5db, 1);
      box.strokeRoundedRect(45, 420, CONFIG.WIDTH - 90, 210, 18);

      this.add.text(
        cx,
        525,
        'クセ者ぞろいの敵たちを攻略せよ！\n\n' +
          '・「じゃん」「けん！」の後に手を選べ！\n' +
          '・敵の手は後出し…パターンを見抜け！\n' +
          '・時には手をドラッグするギミックも！？',
        {
          fontSize: '20px',
          color: '#1f2937',
          align: 'center',
          lineSpacing: 10,
          fontFamily: CONFIG.FONT_FAMILY
        }
      ).setOrigin(0.5);

      const startBtn = VisualFactory.createButton(
        this,
        cx,
        730,
        280,
        76,
        '道場へ挑む！',
        0x2563eb
      );
      startBtn.on('pointerup', () => {
        sfx.click();
        this.scene.start('StageSelectScene');
      });
    }
  }

  window.JD.TitleScene = TitleScene;
})();
