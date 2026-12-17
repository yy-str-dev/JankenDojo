(function () {
  window.JD = window.JD || {};
  const { CONFIG, HANDS, VisualFactory, ConfigModal, sfx } = window.JD;

  class TitleScene extends Phaser.Scene {
    constructor() {
      super({ key: 'TitleScene' });
    }

    create() {
      const cx = CONFIG.WIDTH / 2;

      // ポップなアーケード背景
      VisualFactory.createArcadeBackground(this, {
        baseColor: 0xfffbeb,
        rayColor: 0xfef08a,
        floorColor: 0xfde68a,
        rayCenterY: 250,
        floorY: CONFIG.HEIGHT - 230
      });

      // じゃんけんメダルアイコン（ふわふわ浮遊）
      const hands = [
        { type: HANDS.ROCK, x: cx - 118, y: 158, angle: -12, delay: 0 },
        { type: HANDS.SCISSORS, x: cx, y: 132, angle: 0, delay: 180 },
        { type: HANDS.PAPER, x: cx + 118, y: 158, angle: 12, delay: 360 }
      ];
      hands.forEach((h) => {
        const medal = VisualFactory.createHandVisual(this, h.type, 44);
        medal.setPosition(h.x, h.y).setAngle(h.angle);
        this.tweens.add({
          targets: medal,
          y: h.y - 10,
          duration: 1100,
          delay: h.delay,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut'
        });
      });

      // タイトルロゴ（アーケード風ドロップシャドウ＋太枠）
      this.add
        .text(cx + 4, 266, 'JankenDojo', {
          fontSize: '60px',
          fontStyle: 'bold',
          color: '#1e293b',
          stroke: '#1e293b',
          strokeThickness: 12,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      const logoText = this.add
        .text(cx, 260, 'JankenDojo', {
          fontSize: '60px',
          fontStyle: 'bold',
          color: '#facc15',
          stroke: '#1e293b',
          strokeThickness: 12,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      this.tweens.add({
        targets: logoText,
        scale: { from: 1, to: 1.03 },
        duration: 1400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      // サブタイトルリボン
      const ribbon = this.add.graphics();
      ribbon.fillStyle(0x1e293b, 0.2);
      ribbon.fillRoundedRect(cx - 142, 318, 288, 44, 22);
      ribbon.fillStyle(0xef4444, 1);
      ribbon.fillRoundedRect(cx - 144, 314, 288, 44, 22);
      ribbon.lineStyle(3, 0x1e293b, 1);
      ribbon.strokeRoundedRect(cx - 144, 314, 288, 44, 22);

      this.add
        .text(cx, 336, '〜 じゃんけん道場 〜', {
          fontSize: '23px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#1e293b',
          strokeThickness: 4,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      // ルール説明カード
      const cardX = 38;
      const cardY = 404;
      const cardW = CONFIG.WIDTH - 76;
      const cardH = 232;
      const box = this.add.graphics();
      box.fillStyle(0x0f172a, 0.18);
      box.fillRoundedRect(cardX + 4, cardY + 8, cardW, cardH, 24);
      box.fillStyle(0xffffff, 1);
      box.fillRoundedRect(cardX, cardY, cardW, cardH, 24);
      box.fillStyle(0x3b82f6, 1);
      box.fillRoundedRect(cardX, cardY, cardW, 46, { tl: 24, tr: 24, bl: 0, br: 0 });
      box.lineStyle(4, 0x1e293b, 1);
      box.strokeRoundedRect(cardX, cardY, cardW, cardH, 24);

      this.add
        .text(cx, cardY + 23, '道場ルール', {
          fontSize: '22px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#1e293b',
          strokeThickness: 4,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      this.add
        .text(
          cx,
          cardY + 138,
          'クセ者ぞろいの敵たちを攻略せよ！\n\n' +
          '・掛け声の後に手を選べ！\n' +
          '・敵のパターンを見破れ！\n' +
          '・常識にとらわれるな！',
          {
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#1e293b',
            align: 'center',
            lineSpacing: 10,
            fontFamily: CONFIG.FONT_FAMILY
          }
        )
        .setOrigin(0.5);

      const startBtn = VisualFactory.createButton(
        this,
        cx,
        748,
        300,
        80,
        '道場へ挑む！',
        0x2563eb,
        '#ffffff',
        { fontSize: '28px' }
      );
      this.tweens.add({
        targets: startBtn,
        scale: { from: 1, to: 1.04 },
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      ConfigModal.createGearButton(this, CONFIG.WIDTH - 42, 44, { depth: 15 });

      startBtn.on('pointerup', () => {
        sfx.click();
        this.scene.start('StageSelectScene');
      });
      sfx.playBgm("title", 0.1);
    }
  }

  window.JD.TitleScene = TitleScene;
})();
