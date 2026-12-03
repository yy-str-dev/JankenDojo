(function () {
  window.JD = window.JD || {};
  const { HANDS, CONFIG } = window.JD;

  window.JD.VisualFactory = {
    /**
     * 手のアイコンContainerを生成（背景円＋絵文字/記号）
     */
    createHandVisual(scene, hand, radius = 55) {
      const container = scene.add.container(0, 0);

      const bg = scene.add.graphics();
      const colors = {
        [HANDS.ROCK]: 0xfde68a,
        [HANDS.SCISSORS]: 0xbfdbfe,
        [HANDS.PAPER]: 0xfecaca,
        [HANDS.WELL]: 0xcbd5e1,
        [HANDS.NONE]: 0xe5e7eb
      };
      const borderColors = {
        [HANDS.ROCK]: 0xd97706,
        [HANDS.SCISSORS]: 0x2563eb,
        [HANDS.PAPER]: 0xdc2626,
        [HANDS.WELL]: 0x475569,
        [HANDS.NONE]: 0x9ca3af
      };

      bg.fillStyle(colors[hand] || 0xf3f4f6, 1);
      bg.fillCircle(0, 0, radius);
      bg.lineStyle(4, borderColors[hand] || 0x4b5563, 1);
      bg.strokeCircle(0, 0, radius);
      container.add(bg);

      const emojiMap = {
        [HANDS.ROCK]: '✊',
        [HANDS.SCISSORS]: '✌️',
        [HANDS.PAPER]: '✋',
        [HANDS.WELL]: '🕳️',
        [HANDS.NONE]: '❓'
      };
      const labelMap = {
        [HANDS.ROCK]: 'グー',
        [HANDS.SCISSORS]: 'チョキ',
        [HANDS.PAPER]: 'パー',
        [HANDS.WELL]: '井戸',
        [HANDS.NONE]: 'なし'
      };

      const icon = scene.add
        .text(0, -6, emojiMap[hand] || '❓', {
          fontSize: `${Math.round(radius * 0.9)}px`,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      const label = scene.add
        .text(0, radius * 0.56, labelMap[hand] || '', {
          fontSize: `${Math.max(14, Math.round(radius * 0.28))}px`,
          color: '#1f2937',
          fontStyle: 'bold',
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      container.add([icon, label]);
      container.setSize(radius * 2, radius * 2);
      return container;
    },

    /**
     * 敵キャラクターのビジュアルContainerを生成
     */
    createEnemyVisual(scene, enemyId, scale = 1) {
      const container = scene.add.container(0, 0);
      const g = scene.add.graphics();

      switch (enemyId) {
        case 'scissorhands': {
          // 黒いシルエット＋青いハサミ2本
          g.fillStyle(0x4b443c, 1);
          g.fillCircle(0, -88, 24);
          g.fillRoundedRect(-36, -60, 72, 95, 16);
          g.fillRoundedRect(-30, 30, 26, 75, 8);
          g.fillRoundedRect(4, 30, 26, 75, 8);
          container.add(g);
          const s1 = scene.add.text(-52, -18, '✂️', { fontSize: '46px' }).setOrigin(0.5).setAngle(-30);
          const s2 = scene.add.text(52, -18, '✂️', { fontSize: '46px' }).setOrigin(0.5).setAngle(30);
          container.add([s1, s2]);
          break;
        }
        case 'stubborn_old_man': {
          g.fillStyle(0x334155, 1);
          g.fillRoundedRect(-55, 5, 110, 85, 24);
          g.fillStyle(0xfdba74, 1);
          g.fillCircle(0, -36, 48);
          // 白髪・眉
          g.fillStyle(0x94a3b8, 1);
          g.fillEllipse(-38, -42, 20, 32);
          g.fillEllipse(38, -42, 20, 32);
          container.add(g);
          const face = scene.add.text(0, -34, '😠', { fontSize: '64px' }).setOrigin(0.5);
          container.add(face);
          break;
        }
        case 'ninja': {
          g.fillStyle(0x111827, 1);
          g.fillRoundedRect(-48, 5, 96, 90, 20);
          g.fillCircle(0, -40, 44);
          // 鉢巻の紐
          g.fillRect(36, -54, 42, 10);
          g.fillRect(34, -40, 34, 8);
          // 目の部分
          g.fillStyle(0xfed7aa, 1);
          g.fillRoundedRect(-28, -52, 56, 22, 8);
          g.fillStyle(0x111827, 1);
          g.fillCircle(-12, -41, 4);
          g.fillCircle(12, -41, 4);
          container.add(g);
          const shuriken = scene.add.text(56, 20, '🥷', { fontSize: '38px' }).setOrigin(0.5);
          container.add(shuriken);
          break;
        }
        case 'robot': {
          g.fillStyle(0x64748b, 1);
          g.fillRoundedRect(-52, -80, 104, 84, 14);
          g.fillRoundedRect(-60, 12, 120, 84, 14);
          g.lineStyle(4, 0x0f172a, 1);
          g.strokeRoundedRect(-52, -80, 104, 84, 14);
          // アンテナ
          g.lineStyle(5, 0x334155, 1);
          g.lineBetween(0, -80, 0, -108);
          g.fillStyle(0xef4444, 1);
          g.fillCircle(0, -112, 8);
          // 目
          g.fillStyle(0x22d3ee, 1);
          g.fillCircle(-22, -42, 11);
          g.fillCircle(22, -42, 11);
          // 口
          g.fillStyle(0xfacc15, 1);
          g.fillRect(-26, -18, 52, 10);
          container.add(g);
          break;
        }
        case 'mirror': {
          // 黄金の手鏡
          g.fillStyle(0xf59e0b, 1);
          g.fillEllipse(0, -24, 116, 152);
          g.fillRoundedRect(-14, 46, 28, 66, 12);
          g.fillStyle(0xbae6fd, 1);
          g.fillEllipse(0, -24, 92, 126);
          g.lineStyle(3, 0xffffff, 0.8);
          g.lineBetween(-22, -55, 14, -15);
          g.lineBetween(-14, -30, 22, 10);
          container.add(g);
          const sparkle = scene.add.text(44, -84, '✨', { fontSize: '28px' }).setOrigin(0.5);
          container.add(sparkle);
          break;
        }
        case 'baseball_player': {
          g.fillStyle(0xf8fafc, 1);
          g.fillRoundedRect(-44, 6, 88, 86, 18);
          g.lineStyle(3, 0x1e293b, 1);
          g.strokeRoundedRect(-44, 6, 88, 86, 18);
          g.fillStyle(0xfdba74, 1);
          g.fillCircle(0, -34, 40);
          // ヘルメット
          g.fillStyle(0x2563eb, 1);
          g.fillEllipse(0, -54, 86, 46);
          g.fillRect(-42, -54, 84, 16);
          container.add(g);
          const bat = scene.add.text(56, -24, '⚾', { fontSize: '42px' }).setOrigin(0.5);
          const face = scene.add.text(0, -26, '😏', { fontSize: '46px' }).setOrigin(0.5);
          container.add([bat, face]);
          break;
        }
        case 'restricted_janken': {
          g.fillStyle(0x312e81, 1);
          g.fillRoundedRect(-54, -4, 108, 95, 18);
          g.fillStyle(0xfde68a, 1);
          g.fillCircle(0, -44, 42);
          container.add(g);
          const cards = scene.add.text(0, 38, '🃏🃏🃏', { fontSize: '28px' }).setOrigin(0.5);
          const face = scene.add.text(0, -44, '😎', { fontSize: '56px' }).setOrigin(0.5);
          container.add([face, cards]);
          break;
        }
        case 'own_shadow': {
          g.fillStyle(0x0f172a, 0.92);
          g.fillCircle(0, -54, 40);
          g.fillRoundedRect(-48, -10, 96, 102, 24);
          g.fillStyle(0xef4444, 1);
          g.fillCircle(-14, -56, 5);
          g.fillCircle(14, -56, 5);
          container.add(g);
          break;
        }
        case 'frenchman': {
          // ボーダーシャツ＋ベレー帽
          g.fillStyle(0xffffff, 1);
          g.fillRoundedRect(-48, 6, 96, 86, 18);
          g.fillStyle(0x2563eb, 1);
          for (let y = 20; y < 84; y += 18) {
            g.fillRect(-46, y, 92, 8);
          }
          g.lineStyle(3, 0x1e293b, 1);
          g.strokeRoundedRect(-48, 6, 96, 86, 18);
          g.fillStyle(0xfdba74, 1);
          g.fillCircle(0, -34, 40);
          // ベレー帽
          g.fillStyle(0x1e293b, 1);
          g.fillEllipse(-6, -68, 84, 30);
          container.add(g);
          const face = scene.add.text(0, -32, '🧔', { fontSize: '52px' }).setOrigin(0.5);
          const flag = scene.add.text(56, 20, '🇫🇷', { fontSize: '34px' }).setOrigin(0.5);
          container.add([face, flag]);
          break;
        }
        default: {
          g.fillStyle(0x9ca3af, 1);
          g.fillCircle(0, 0, 50);
          container.add(g);
        }
      }

      container.setSize(160, 210);
      container.setScale(scale);
      return container;
    },

    /**
     * 監視カメラのビジュアルContainerを生成（野球選手用）
     */
    createCameraVisual(scene, side = 'left') {
      const container = scene.add.container(0, 0);
      const g = scene.add.graphics();
      g.fillStyle(0x94a3b8, 1);
      g.fillRoundedRect(-36, -22, 72, 44, 8);
      g.lineStyle(3, 0x334155, 1);
      g.strokeRoundedRect(-36, -22, 72, 44, 8);
      // レンズ
      const lensX = side === 'left' ? 28 : -28;
      g.fillStyle(0x0ea5e9, 1);
      g.fillCircle(lensX, 0, 14);
      g.lineStyle(3, 0x1e293b, 1);
      g.strokeCircle(lensX, 0, 14);
      container.add(g);

      const recDot = scene.add.circle(side === 'left' ? -20 : 20, -10, 5, 0xef4444);
      container.add(recDot);
      container.recDot = recDot;

      container.setSize(90, 70);
      return container;
    },

    /**
     * 汎用角丸ボタン生成
     */
    createButton(scene, x, y, width, height, labelText, bgColor = 0x2563eb, textColor = '#ffffff') {
      const container = scene.add.container(x, y);
      const bg = scene.add.graphics();
      bg.fillStyle(bgColor, 1);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, 14);
      bg.lineStyle(3, 0x1e293b, 0.25);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, 14);

      const text = scene.add
        .text(0, 0, labelText, {
          fontSize: '24px',
          fontStyle: 'bold',
          color: textColor,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      container.add([bg, text]);
      container.setSize(width, height);
      container.setInteractive({ useHandCursor: true });

      container.on('pointerdown', () => {
        container.setScale(0.95);
      });
      container.on('pointerup', () => {
        container.setScale(1);
      });
      container.on('pointerout', () => {
        container.setScale(1);
      });

      return container;
    }
  };
})();
