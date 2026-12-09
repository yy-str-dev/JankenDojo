(function () {
  window.JD = window.JD || {};
  const { RESULTS, CONFIG } = window.JD;

  /**
   * 右上HUD：アーケード風ステータスプレート（敵名・勝利条件・ラウンド進行）
   */
  class RoundIndicator {
    constructor(scene, enemyConfig) {
      this.scene = scene;
      this.enemyConfig = enemyConfig;
      this.container = scene.add.container(CONFIG.WIDTH - 16, 16);
      this.container.setDepth(30);

      const panelW = 248;
      const panelH = 104;
      const accent = enemyConfig.accentColor || 0x2563eb;

      const bg = scene.add.graphics();
      // 影
      bg.fillStyle(0x0f172a, 0.22);
      bg.fillRoundedRect(-panelW + 3, 5, panelW, panelH, 16);
      // 本体
      bg.fillStyle(0xffffff, 0.96);
      bg.fillRoundedRect(-panelW, 0, panelW, panelH, 16);
      // 上部カラー帯
      bg.fillStyle(accent, 1);
      bg.fillRoundedRect(-panelW, 0, panelW, 34, { tl: 16, tr: 16, bl: 0, br: 0 });
      // 外枠
      bg.lineStyle(3, 0x1e293b, 1);
      bg.strokeRoundedRect(-panelW, 0, panelW, panelH, 16);

      const nameFontSize = enemyConfig.name.length > 9 ? '17px' : '20px';
      this.nameText = scene.add
        .text(-panelW / 2, 17, enemyConfig.name, {
          fontSize: nameFontSize,
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#1e293b',
          strokeThickness: 4,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      this.objectiveText = scene.add
        .text(-panelW / 2, 50, enemyConfig.objectiveText, {
          fontSize: '20px',
          fontStyle: 'bold',
          color: '#dc2626',
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      this.marksContainer = scene.add.container(0, 82);
      this.container.add([bg, this.nameText, this.objectiveText, this.marksContainer]);

      this.update([]);
    }

    update(results) {
      this.marksContainer.removeAll(true);
      const total = this.enemyConfig.totalRounds;
      const spacing = 38;
      const panelCenterX = -124;
      const startX = panelCenterX - ((total - 1) * spacing) / 2;

      for (let i = 0; i < total; i++) {
        const x = startX + i * spacing;
        const res = results[i];

        const slot = this.scene.add.graphics();
        slot.fillStyle(0xf1f5f9, 1);
        slot.fillCircle(x, 0, 14);
        slot.lineStyle(2, 0x94a3b8, 1);
        slot.strokeCircle(x, 0, 14);
        this.marksContainer.add(slot);

        let symbol = '';
        let color = '#111827';
        let fontSize = '18px';

        if (res === RESULTS.WIN) {
          slot.clear();
          slot.fillStyle(0xfef3c7, 1);
          slot.fillCircle(x, 0, 14);
          slot.lineStyle(2.5, 0xd97706, 1);
          slot.strokeCircle(x, 0, 14);
          symbol = '★';
          color = '#f59e0b';
          fontSize = '21px';
        } else if (res === RESULTS.LOSE) {
          slot.clear();
          slot.fillStyle(0xfee2e2, 1);
          slot.fillCircle(x, 0, 14);
          slot.lineStyle(2.5, 0xdc2626, 1);
          slot.strokeCircle(x, 0, 14);
          symbol = '×';
          color = '#ef4444';
          fontSize = '22px';
        } else if (res === RESULTS.DRAW) {
          slot.clear();
          slot.fillStyle(0xe2e8f0, 1);
          slot.fillCircle(x, 0, 14);
          slot.lineStyle(2.5, 0x64748b, 1);
          slot.strokeCircle(x, 0, 14);
          symbol = '●';
          color = '#64748b';
          fontSize = '16px';
        }

        if (symbol) {
          const mark = this.scene.add
            .text(x, 0, symbol, {
              fontSize,
              fontStyle: 'bold',
              color,
              fontFamily: CONFIG.FONT_FAMILY
            })
            .setOrigin(0.5);

          this.marksContainer.add(mark);
        }
      }
    }
  }

  window.JD.RoundIndicator = RoundIndicator;
})();
