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
        .text(width / 2 - 22, height / 2 - 20, '▼', {
          fontSize: '18px',
          color: '#6b7280',
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      this.container.add([this.bg, this.text, this.hintNext]);
      this.container.setVisible(false);
    }

    drawBox() {
      const w = this.width;
      const h = this.height;
      const g = this.bg;
      g.clear();

      // 白背景＋黒枠
      g.fillStyle(0xffffff, 1);
      g.fillRoundedRect(-w / 2, -h / 2, w, h, 26);
      g.lineStyle(6, 0x111827, 1);
      g.strokeRoundedRect(-w / 2, -h / 2, w, h, 26);

      // 上向きの吹き出ししっぽ
      g.fillStyle(0xffffff, 1);
      g.fillTriangle(-85, -h / 2 + 2, -55, -h / 2 + 2, -75, -h / 2 - 28);
      g.lineStyle(6, 0x111827, 1);
      g.lineBetween(-85, -h / 2, -75, -h / 2 - 28);
      g.lineBetween(-75, -h / 2 - 28, -55, -h / 2);
    }

    show(message, showArrow = true) {
      this.text.setText(message);
      this.hintNext.setVisible(showArrow);
      this.container.setVisible(true);
      this.container.setDepth(20);
    }

    hide() {
      this.container.setVisible(false);
    }
  }

  window.JD.SpeechBubble = SpeechBubble;
})();
