(function () {
  window.JD = window.JD || {};
  const { CONFIG, ENEMIES, VisualFactory, saveManager, sfx } = window.JD;

  class StageSelectScene extends Phaser.Scene {
    constructor() {
      super({ key: 'StageSelectScene' });
    }

    create() {
      const cx = CONFIG.WIDTH / 2;

      // ポップなアーケード背景
      VisualFactory.createArcadeBackground(this, {
        baseColor: 0xe0f2fe,
        rayColor: 0xbae6fd,
        showFloor: false,
        rayCenterY: 480
      });

      // 上部ヘッダーバー
      const header = this.add.graphics().setDepth(10);
      header.fillStyle(0x0f172a, 0.18);
      header.fillRect(0, 4, CONFIG.WIDTH, 94);
      header.fillStyle(0x2563eb, 1);
      header.fillRect(0, 0, CONFIG.WIDTH, 92);
      header.lineStyle(4, 0x1e293b, 1);
      header.lineBetween(0, 92, CONFIG.WIDTH, 92);

      this.add
        .text(cx - 10, 36, 'STAGE SELECT', {
          fontSize: '28px',
          fontStyle: 'bold',
          color: '#facc15',
          stroke: '#1e293b',
          strokeThickness: 6,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5)
        .setDepth(12);

      this.add
        .text(cx - 10, 68, '挑戦する相手を選べ！', {
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#1e293b',
          strokeThickness: 3,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5)
        .setDepth(12);

      // 戻るボタン
      const backBtn = VisualFactory.createButton(
        this,
        58,
        46,
        84,
        42,
        '戻る',
        0x64748b,
        '#ffffff',
        { fontSize: '18px' }
      ).setDepth(15);
      backBtn.on('pointerup', () => {
        sfx.click();
        this.scene.start('TitleScene');
      });

      // テスト用：全解放トグル
      const isDebugUnlock = saveManager.data.unlockAllDebug;
      const unlockBtn = VisualFactory.createButton(
        this,
        CONFIG.WIDTH - 76,
        46,
        128,
        42,
        isDebugUnlock ? '全解放:ON' : '全解放:OFF',
        isDebugUnlock ? 0x10b981 : 0x475569,
        '#ffffff',
        { fontSize: '15px' }
      ).setDepth(15);
      unlockBtn.on('pointerup', () => {
        sfx.click();
        saveManager.toggleUnlockAll();
        this.scene.restart();
      });

      // 3列グリッド配置（15体対応：5行）
      const cols = 3;
      const cellW = 166;
      const cellH = 146;
      const startX = cx - cellW;
      const startY = 176;

      ENEMIES.forEach((enemy, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        const x = startX + col * cellW;
        const y = startY + row * cellH;

        const unlocked = saveManager.isUnlocked(index);
        const cleared = saveManager.isCleared(enemy.id);
        const isNextTarget = unlocked && !cleared;

        const card = this.add.container(x, y).setDepth(5);
        const cardW = 150;
        const cardH = 132;
        const cardBg = this.add.graphics();

        if (unlocked) {
          const accent = enemy.accentColor || 0x3b82f6;
          const tintBg = VisualFactory.lightenColor(accent, 0.82);

          // ドロップシャドウ
          cardBg.fillStyle(0x0f172a, 0.2);
          cardBg.fillRoundedRect(-cardW / 2 + 3, -cardH / 2 + 6, cardW, cardH, 18);

          // カード本体
          cardBg.fillStyle(0xffffff, 1);
          cardBg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 18);

          // 上部イラストエリアの淡い背景
          cardBg.fillStyle(tintBg, 1);
          cardBg.fillRoundedRect(-cardW / 2 + 4, -cardH / 2 + 4, cardW - 8, 86, {
            tl: 14,
            tr: 14,
            bl: 6,
            br: 6
          });

          // 枠線（次挑むべきステージはゴールド強調）
          cardBg.lineStyle(isNextTarget ? 4 : 3, isNextTarget ? 0xf59e0b : 0x1e293b, 1);
          cardBg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 18);
          card.add(cardBg);

          // 敵サムネイル
          const icon = VisualFactory.createEnemyThumbnail(this, enemy.id);
          icon.setPosition(0, -18);
          card.add(icon);

          // ステージ番号ピル（左上）
          const stageLabel = index === ENEMIES.length - 1 ? 'BOSS' : `${index + 1}`;
          const pillBg = this.add.graphics();
          pillBg.fillStyle(accent, 1);
          pillBg.fillRoundedRect(-cardW / 2 + 6, -cardH / 2 + 6, index === ENEMIES.length - 1 ? 46 : 28, 22, 9);
          pillBg.lineStyle(2, 0x1e293b, 1);
          pillBg.strokeRoundedRect(-cardW / 2 + 6, -cardH / 2 + 6, index === ENEMIES.length - 1 ? 46 : 28, 22, 9);
          const stageNumText = this.add
            .text(-cardW / 2 + (index === ENEMIES.length - 1 ? 29 : 20), -cardH / 2 + 17, stageLabel, {
              fontSize: '12px',
              fontStyle: 'bold',
              color: '#ffffff',
              stroke: '#1e293b',
              strokeThickness: 2,
              fontFamily: CONFIG.FONT_FAMILY
            })
            .setOrigin(0.5);
          card.add([pillBg, stageNumText]);

          // 敵名
          const fontSize = enemy.name.length > 8 ? '13px' : enemy.name.length > 6 ? '15px' : '17px';
          const nameText = this.add
            .text(0, 44, enemy.name, {
              fontSize,
              fontStyle: 'bold',
              color: '#1e293b',
              fontFamily: CONFIG.FONT_FAMILY
            })
            .setOrigin(0.5);
          card.add(nameText);

          // クリア済みバッジ / NEXTバッジ
          if (cleared) {
            const starBg = this.add.circle(cardW / 2 - 16, -cardH / 2 + 16, 14, 0xfacc15);
            starBg.setStrokeStyle(2.5, 0x1e293b, 1);
            const badge = this.add
              .text(cardW / 2 - 16, -cardH / 2 + 15, '★', {
                fontSize: '17px',
                color: '#1e293b',
                fontStyle: 'bold',
                fontFamily: CONFIG.FONT_FAMILY
              })
              .setOrigin(0.5);
            card.add([starBg, badge]);
          } else if (isNextTarget) {
            const nextPill = this.add.graphics();
            nextPill.fillStyle(0xef4444, 1);
            nextPill.fillRoundedRect(cardW / 2 - 48, -cardH / 2 + 6, 42, 20, 8);
            nextPill.lineStyle(2, 0x1e293b, 1);
            nextPill.strokeRoundedRect(cardW / 2 - 48, -cardH / 2 + 6, 42, 20, 8);
            const nextTxt = this.add
              .text(cardW / 2 - 27, -cardH / 2 + 16, 'NEXT', {
                fontSize: '11px',
                fontStyle: 'bold',
                color: '#ffffff',
                fontFamily: CONFIG.FONT_FAMILY
              })
              .setOrigin(0.5);
            card.add([nextPill, nextTxt]);
          }

          card.setSize(cardW, cardH);
          card.setInteractive({ useHandCursor: true });
          card.on('pointerdown', () => card.setScale(0.94));
          card.on('pointerout', () => card.setScale(1));
          card.on('pointerup', () => {
            card.setScale(1);
            sfx.click();
            this.scene.start('BattleScene', { enemyIndex: index });
          });
        } else {
          // 未解放ロックカード
          cardBg.fillStyle(0x0f172a, 0.22);
          cardBg.fillRoundedRect(-cardW / 2 + 3, -cardH / 2 + 6, cardW, cardH, 18);
          cardBg.fillStyle(0x4c1d95, 1);
          cardBg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 18);
          cardBg.fillStyle(0x6d28d9, 0.7);
          cardBg.fillRoundedRect(-cardW / 2 + 6, -cardH / 2 + 6, cardW - 12, 82, 12);
          cardBg.lineStyle(3, 0x1e293b, 1);
          cardBg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 18);
          card.add(cardBg);

          const qText = this.add
            .text(0, -18, '？', {
              fontSize: '56px',
              fontStyle: 'bold',
              color: '#fde047',
              stroke: '#1e293b',
              strokeThickness: 6,
              fontFamily: CONFIG.FONT_FAMILY
            })
            .setOrigin(0.5);

          const unknownName = this.add
            .text(0, 44, '？？？', {
              fontSize: '16px',
              fontStyle: 'bold',
              color: '#e9d5ff',
              fontFamily: CONFIG.FONT_FAMILY
            })
            .setOrigin(0.5);

          card.add([qText, unknownName]);
        }
        sfx.playBgm("stage_select", 0.1);
      });

      // セーブデータリセット
      const resetBtn = VisualFactory.createButton(
        this,
        cx,
        CONFIG.HEIGHT - 46,
        200,
        44,
        '進行リセット',
        0xef4444,
        '#ffffff',
        { fontSize: '18px' }
      ).setDepth(10);
      resetBtn.on('pointerup', () => {
        sfx.click();
        saveManager.reset();
        this.scene.restart();
      });
    }
  }

  window.JD.StageSelectScene = StageSelectScene;
})();
