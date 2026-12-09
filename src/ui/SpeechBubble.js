(function () {
  window.JD = window.JD || {};
  const { CONFIG } = window.JD;

  /**
   * 上向き三角しっぽ付きの角丸黒枠吹き出し
   */
  class SpeechBubble {
    constructor(scene, x, y, width = 440, height = 180) {
      this.scene = scene;
      this.width = width;
      this.height = height;

      this.container = scene.add.container(x, y);
      this.bg = scene.add.graphics();
      this.drawBox();

      this.text = scene.add
        .text(0, -6, '', {
          fontSize: '24px',
          fontStyle: 'bold',
          color: '#111827',
          align: 'center',
          wordWrap: { width: width - 48 },
          lineSpacing: 8,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      this.hintNext = scene.add
        .text(width / 2 - 26, height / 2 - 22, '▼', {
          fontSize: '20px',
          fontStyle: 'bold',
          color: '#f59e0b',
          stroke: '#1e293b',
          strokeThickness: 3,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      scene.tweens.add({
        targets: this.hintNext,
        y: height / 2 - 16,
        duration: 450,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      this.container.add([this.bg, this.text, this.hintNext]);
      this.container.setVisible(false);
    }

    drawBox() {
      const w = this.width;
      const h = this.height;
      const g = this.bg;
      g.clear();

      // ドロップシャドウ
      g.fillStyle(0x0f172a, 0.2);
      g.fillRoundedRect(-w / 2 + 4, -h / 2 + 8, w, h, 26);

      // 白背景＋太い黒枠
      g.fillStyle(0xffffff, 1);
      g.fillRoundedRect(-w / 2, -h / 2, w, h, 26);
      g.lineStyle(5, 0x1e293b, 1);
      g.strokeRoundedRect(-w / 2, -h / 2, w, h, 26);

      // 内側のポップなアクセント枠
      g.lineStyle(3, 0xfef3c7, 1);
      g.strokeRoundedRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 20);

      // 上向きの吹き出ししっぽ
      g.fillStyle(0xffffff, 1);
      g.fillTriangle(-85, -h / 2 + 3, -55, -h / 2 + 3, -75, -h / 2 - 28);
      g.lineStyle(5, 0x1e293b, 1);
      g.lineBetween(-85, -h / 2, -75, -h / 2 - 28);
      g.lineBetween(-75, -h / 2 - 28, -55, -h / 2);
    }

    show(message, showArrow = true) {
      this.text.setText(message);
      this.hintNext.setVisible(showArrow);
      this.container.setVisible(true);
      this.container.setDepth(55);
      this.container.setScale(0.88);
      this.scene.tweens.add({
        targets: this.container,
        scale: 1,
        duration: 180,
        ease: 'Back.easeOut'
      });
    }

    hide() {
      this.container.setVisible(false);
    }
  }

  window.JD.SpeechBubble = SpeechBubble;
})();
