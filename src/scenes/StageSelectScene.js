(function () {
  window.JD = window.JD || {};
  const { CONFIG, ENEMIES, VisualFactory, saveManager, sfx } = window.JD;

  class StageSelectScene extends Phaser.Scene {
    constructor() {
      super({ key: 'StageSelectScene' });
    }

    create() {
      const cx = CONFIG.WIDTH / 2;

      this.add.text(cx, 54, '【ステージ選択】', {
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#111827',
        fontFamily: CONFIG.FONT_FAMILY
      }).setOrigin(0.5);

      // 戻るボタン
      const backBtn = VisualFactory.createButton(this, 70, 54, 96, 42, '戻る', 0x6b7280);
      backBtn.on('pointerup', () => {
        sfx.click();
        this.scene.start('TitleScene');
      });

      // テスト用：全解放トグル
      const isDebugUnlock = saveManager.data.unlockAllDebug;
      const unlockBtn = VisualFactory.createButton(
        this,
        CONFIG.WIDTH - 86,
        54,
        140,
        42,
        isDebugUnlock ? '全解放:ON' : '全解放:OFF',
        isDebugUnlock ? 0x10b981 : 0x64748b
      );
      unlockBtn.on('pointerup', () => {
        sfx.click();
        saveManager.toggleUnlockAll();
        this.scene.restart();
      });

      // 3列グリッド配置（15体対応：5行）
      const cols = 3;
      const cellW = 164;
      const cellH = 148;
      const startX = cx - cellW;
      const startY = 162;

      ENEMIES.forEach((enemy, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        const x = startX + col * cellW;
        const y = startY + row * cellH;

        const unlocked = saveManager.isUnlocked(index);
        const cleared = saveManager.isCleared(enemy.id);

        const card = this.add.container(x, y);

        if (unlocked) {
          const icon = VisualFactory.createEnemyVisual(this, enemy.id, 0.42);
          icon.setPosition(0, -16);
          card.add(icon);

          const fontSize = enemy.name.length > 7 ? '14px' : '18px';
          const nameText = this.add
            .text(0, 44, enemy.name, {
              fontSize,
              fontStyle: 'bold',
              color: '#111827',
              fontFamily: CONFIG.FONT_FAMILY
            })
            .setOrigin(0.5);
          card.add(nameText);

          if (cleared) {
            const badge = this.add
              .text(42, -52, '★', {
                fontSize: '24px',
                color: '#f59e0b',
                fontStyle: 'bold'
              })
              .setOrigin(0.5);
            card.add(badge);
          }

          card.setSize(148, 134);
          card.setInteractive({ useHandCursor: true });
          card.on('pointerdown', () => card.setScale(0.95));
          card.on('pointerout', () => card.setScale(1));
          card.on('pointerup', () => {
            card.setScale(1);
            sfx.click();
            this.scene.start('BattleScene', { enemyIndex: index });
          });
        } else {
          // 未解放「？」
          const qText = this.add
            .text(0, -16, '？', {
              fontSize: '70px',
              fontStyle: 'bold',
              color: '#9333ea',
              fontFamily: CONFIG.FONT_FAMILY
            })
            .setOrigin(0.5);

          const unknownName = this.add
            .text(0, 44, '？？？', {
              fontSize: '18px',
              fontStyle: 'bold',
              color: '#374151',
              fontFamily: CONFIG.FONT_FAMILY
            })
            .setOrigin(0.5);

          card.add([qText, unknownName]);
        }
      });

      // セーブデータリセット
      const resetBtn = VisualFactory.createButton(
        this,
        cx,
        CONFIG.HEIGHT - 55,
        200,
        44,
        '進行リセット',
        0xef4444
      );
      resetBtn.on('pointerup', () => {
        sfx.click();
        saveManager.reset();
        this.scene.restart();
      });
    }
  }

  window.JD.StageSelectScene = StageSelectScene;
})();
