(function () {
  window.JD = window.JD || {};
  const { RESULTS, CONFIG } = window.JD;

  /**
   * 右上HUD：敵名・勝利条件・○★×●ラウンド進行表示
   */
  class RoundIndicator {
    constructor(scene, enemyConfig) {
      this.scene = scene;
      this.enemyConfig = enemyConfig;
      this.container = scene.add.container(CONFIG.WIDTH - 24, 24);
      this.container.setDepth(30);

      const nameFontSize = enemyConfig.name.length > 8 ? '21px' : '28px';
      this.nameText = scene.add
        .text(0, 0, enemyConfig.name, {
          fontSize: nameFontSize,
          fontStyle: 'bold',
          color: '#111827',
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(1, 0);

      this.objectiveText = scene.add
        .text(0, 38, enemyConfig.objectiveText, {
          fontSize: '24px',
          fontStyle: 'bold',
          color: '#dc2626',
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(1, 0);

      this.marksContainer = scene.add.container(0, 74);
      this.container.add([this.nameText, this.objectiveText, this.marksContainer]);

      this.update([]);
    }

    update(results) {
      this.marksContainer.removeAll(true);
      const total = this.enemyConfig.totalRounds;
      const spacing = 30;

      for (let i = 0; i < total; i++) {
        // 右寄せで並べる
        const x = -(total - 1 - i) * spacing - 10;
        const res = results[i];

        let symbol = '○';
        let color = '#111827';
        let fontSize = '24px';

        if (res === RESULTS.WIN) {
          symbol = '★';
          color = '#f59e0b';
          fontSize = '26px';
        } else if (res === RESULTS.LOSE) {
          symbol = '×';
          color = '#ef4444';
          fontSize = '28px';
        } else if (res === RESULTS.DRAW) {
          symbol = '●';
          color = '#9ca3af';
          fontSize = '24px';
        }

        const mark = this.scene.add
          .text(x, 0, symbol, {
            fontSize,
            fontStyle: 'bold',
            color,
            fontFamily: CONFIG.FONT_FAMILY
          })
          .setOrigin(0.5, 0);

        this.marksContainer.add(mark);
      }
    }
  }

  window.JD.RoundIndicator = RoundIndicator;
})();
