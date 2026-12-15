(function () {
  window.JD = window.JD || {};
  const { HANDS, CONFIG } = window.JD;

  window.JD.VisualFactory = {
    /**
     * 色を暗くするヘルパー（0xRRGGBB）
     */
    darkenColor(color, factor = 0.72) {
      const r = Math.max(0, Math.floor(((color >> 16) & 0xff) * factor));
      const g = Math.max(0, Math.floor(((color >> 8) & 0xff) * factor));
      const b = Math.max(0, Math.floor((color & 0xff) * factor));
      return (r << 16) | (g << 8) | b;
    },

    /**
     * 色を明るくするヘルパー（0xRRGGBB）
     */
    lightenColor(color, amount = 0.25) {
      const r = Math.min(255, Math.floor(((color >> 16) & 0xff) + (255 - ((color >> 16) & 0xff)) * amount));
      const g = Math.min(255, Math.floor(((color >> 8) & 0xff) + (255 - ((color >> 8) & 0xff)) * amount));
      const b = Math.min(255, Math.floor((color & 0xff) + (255 - (color & 0xff)) * amount));
      return (r << 16) | (g << 8) | b;
    },

    /**
     * ポップなアーケード風背景を生成（ドット絵なしのベクター図形）
     */
    createArcadeBackground(scene, options = {}) {
      const w = CONFIG.WIDTH;
      const h = CONFIG.HEIGHT;
      const baseColor = options.baseColor !== undefined ? options.baseColor : 0xfffbeb;
      const rayColor = options.rayColor !== undefined ? options.rayColor : 0xfef3c7;
      const rayCenterY = options.rayCenterY !== undefined ? options.rayCenterY : h * 0.34;
      const animateRays = options.animateRays !== false;
      const showFloor = options.showFloor !== false;
      const floorColor = options.floorColor !== undefined ? options.floorColor : 0xfde68a;

      const bgContainer = scene.add.container(0, 0).setDepth(0);

      // ベース塗り
      const base = scene.add.rectangle(w / 2, h / 2, w, h, baseColor);
      bgContainer.add(base);

      // 放射状サンバースト（回転可能）
      const rayContainer = scene.add.container(w / 2, rayCenterY);
      const rays = scene.add.graphics();
      const numRays = 16;
      const maxR = Math.max(w, h) * 1.25;
      rays.fillStyle(rayColor, 0.75);
      for (let i = 0; i < numRays; i++) {
        if (i % 2 === 0) {
          const a1 = (i / numRays) * Math.PI * 2;
          const a2 = ((i + 1) / numRays) * Math.PI * 2;
          rays.fillTriangle(
            0,
            0,
            Math.cos(a1) * maxR,
            Math.sin(a1) * maxR,
            Math.cos(a2) * maxR,
            Math.sin(a2) * maxR
          );
        }
      }
      rayContainer.add(rays);
      bgContainer.add(rayContainer);

      if (animateRays) {
        scene.tweens.add({
          targets: rayContainer,
          angle: 360,
          duration: 42000,
          repeat: -1,
          ease: 'Linear'
        });
      }

      // ステージ床（バトルやタイトルの下部アクセント）
      if (showFloor) {
        const floorY = options.floorY !== undefined ? options.floorY : h - 220;
        const floorG = scene.add.graphics();
        floorG.fillStyle(floorColor, 0.85);
        floorG.fillRect(0, floorY, w, h - floorY);
        floorG.lineStyle(4, 0x1e293b, 0.15);
        floorG.lineBetween(0, floorY, w, floorY);
        // 柔らかいスポットライト楕円
        floorG.fillStyle(0xffffff, 0.45);
        floorG.fillEllipse(w / 2, floorY + 26, 360, 56);
        bgContainer.add(floorG);
      }

      // 上下のポップなドット装飾（ハーフトーンではなく大きめデザインバブル）
      const deco = scene.add.graphics();
      deco.fillStyle(0xffffff, 0.45);
      deco.fillCircle(44, 110, 18);
      deco.fillCircle(w - 38, 145, 12);
      deco.fillCircle(68, h - 280, 10);
      deco.fillCircle(w - 58, h - 310, 16);
      bgContainer.add(deco);

      return bgContainer;
    },

    /**
     * ポップな紙吹雪・スパーク演出（ベクター図形）
     */
    createBurstParticles(scene, x, y, colors = [0xf59e0b, 0xef4444, 0x3b82f6, 0x10b981, 0xec4899], count = 18) {
      for (let i = 0; i < count; i++) {
        const color = colors[i % colors.length];
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const dist = 70 + Math.random() * 110;
        const size = 6 + Math.random() * 7;

        let shape;
        if (i % 3 === 0) {
          shape = scene.add.star(x, y, 5, size * 0.5, size, color).setDepth(70);
        } else if (i % 3 === 1) {
          shape = scene.add.circle(x, y, size * 0.65, color).setDepth(70);
        } else {
          shape = scene.add.rectangle(x, y, size * 1.3, size * 0.7, color).setDepth(70);
        }
        shape.setStrokeStyle(2, 0x1e293b, 0.8);

        scene.tweens.add({
          targets: shape,
          x: x + Math.cos(angle) * dist,
          y: y + Math.sin(angle) * dist - 20,
          angle: (Math.random() - 0.5) * 360,
          scale: { from: 0.4, to: 1.1 },
          alpha: { from: 1, to: 0 },
          duration: 620 + Math.random() * 260,
          ease: 'Cubic.easeOut',
          onComplete: () => shape.destroy()
        });
      }
    },

    /**
     * 手のアイコンContainerを生成（立体アーケードメダル風）
     */
    createHandVisual(scene, hand, radius = 55) {
      const container = scene.add.container(0, 0);

      const bg = scene.add.graphics();
      const colors = {
        [HANDS.ROCK]: 0xfbbf24,
        [HANDS.SCISSORS]: 0x60a5fa,
        [HANDS.PAPER]: 0xf87171,
        [HANDS.WELL]: 0x94a3b8,
        [HANDS.GCP]: 0xfde047,
        [HANDS.NONE]: 0xd1d5db
      };
      const innerColors = {
        [HANDS.ROCK]: 0xfef3c7,
        [HANDS.SCISSORS]: 0xdbeafe,
        [HANDS.PAPER]: 0xfee2e2,
        [HANDS.WELL]: 0xe2e8f0,
        [HANDS.GCP]: 0xfef9c3,
        [HANDS.NONE]: 0xf3f4f6
      };
      const borderColors = {
        [HANDS.ROCK]: 0xb45309,
        [HANDS.SCISSORS]: 0x1d4ed8,
        [HANDS.PAPER]: 0xb91c1c,
        [HANDS.WELL]: 0x334155,
        [HANDS.GCP]: 0x7e22ce,
        [HANDS.NONE]: 0x6b7280
      };

      const mainColor = colors[hand] || 0xf3f4f6;
      const innerColor = innerColors[hand] || 0xffffff;
      const borderColor = borderColors[hand] || 0x4b5563;

      // ドロップシャドウ
      bg.fillStyle(0x0f172a, 0.22);
      bg.fillCircle(0, 6, radius + 1);

      // 外側リング（ボタンの厚み色）
      bg.fillStyle(borderColor, 1);
      bg.fillCircle(0, 3, radius);

      // メインカラー円
      bg.fillStyle(mainColor, 1);
      bg.fillCircle(0, 0, radius);

      // 内側の明るい面
      bg.fillStyle(innerColor, 0.92);
      bg.fillCircle(0, -1, radius * 0.84);

      // 上部のツヤハイライト
      bg.fillStyle(0xffffff, 0.55);
      bg.fillEllipse(0, -radius * 0.45, radius * 0.95, radius * 0.42);

      // 太いダークアウトライン
      bg.lineStyle(4, 0x1e293b, 1);
      bg.strokeCircle(0, 0, radius);

      container.add(bg);

      const emojiMap = {
        [HANDS.ROCK]: '✊',
        [HANDS.SCISSORS]: '✌️',
        [HANDS.PAPER]: '✋',
        [HANDS.WELL]: '🕳️',
        [HANDS.GCP]: '✊✌️✋',
        [HANDS.NONE]: '❓'
      };
      const labelMap = {
        [HANDS.ROCK]: 'グー',
        [HANDS.SCISSORS]: 'チョキ',
        [HANDS.PAPER]: 'パー',
        [HANDS.WELL]: 'Le puits',
        [HANDS.GCP]: 'グーチョキパー',
        [HANDS.NONE]: 'なし'
      };

      const iconFontSize =
        hand === HANDS.GCP ? Math.round(radius * 0.42) : Math.round(radius * 0.84);
      const labelFontSize =
        hand === HANDS.GCP
          ? Math.max(11, Math.round(radius * 0.18))
          : Math.max(14, Math.round(radius * 0.27));

      const icon = scene.add
        .text(0, -8, emojiMap[hand] || '❓', {
          fontSize: `${iconFontSize}px`,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      const label = scene.add
        .text(0, radius * 0.54, labelMap[hand] || '', {
          fontSize: `${labelFontSize}px`,
          color: '#1e293b',
          fontStyle: 'bold',
          stroke: '#ffffff',
          strokeThickness: 4,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      container.add([icon, label]);
      container.iconText = icon;
      container.labelText = label;
      container.defaultEmoji = emojiMap[hand] || '❓';
      container.defaultLabel = labelMap[hand] || '';
      container.setSize(radius * 2, radius * 2);
      return container;
    },

    /**
     * 敵IDに対応する2桁連番（'01'〜）を返す
     */
    getEnemyAssetNumber(enemyId) {
      const enemies = window.JD.ENEMIES || [];
      const index = enemies.findIndex((e) => e.id === enemyId);
      if (index < 0) return null;
      return String(index + 1).padStart(2, '0');
    },

    /**
     * ステージ選択用の敵サムネイルContainerを生成
     */
    createEnemyThumbnail(scene, enemyId, maxWidth = 126, maxHeight = 78) {
      const assetNum = this.getEnemyAssetNumber(enemyId);
      const thumbKey = assetNum ? `enemy_${assetNum}_thumbnail` : null;

      if (thumbKey && scene.textures.exists(thumbKey)) {
        const container = scene.add.container(0, 0);
        const sprite = scene.add.image(0, 0, thumbKey).setOrigin(0.5);
        const fitScale = Math.min(maxWidth / sprite.width, maxHeight / sprite.height);
        sprite.setScale(fitScale);
        container.add(sprite);
        container.enemyImage = sprite;
        container.setSize(Math.round(sprite.displayWidth), Math.round(sprite.displayHeight));
        return container;
      }

      return this.createEnemyVisual(scene, enemyId, 0.34);
    },

    /**
     * 敵キャラクターのビジュアルContainerを生成
     */
    createEnemyVisual(scene, enemyId, scale = 1) {
      const container = scene.add.container(0, 0);
      const assetNum = this.getEnemyAssetNumber(enemyId);
      const normalKey = assetNum ? `enemy_${assetNum}_normal` : null;

      if (normalKey && scene.textures.exists(normalKey)) {
        const targetHeight = 450;
        const sprite = scene.add.image(0, 0, normalKey).setOrigin(0.5);
        sprite.setScale(targetHeight / sprite.height);
        container.add(sprite);

        container.enemyImage = sprite;
        container.setEnemyState = (state) => {
          const targetKey = `enemy_${assetNum}_${state}`;
          const keyToUse = scene.textures.exists(targetKey)
            ? targetKey
            : scene.textures.exists(normalKey)
              ? normalKey
              : null;
          if (keyToUse && sprite.texture.key !== keyToUse) {
            sprite.setTexture(keyToUse);
            sprite.setScale(targetHeight / sprite.height);
          }
        };

        container.setSize(Math.round(sprite.displayWidth), targetHeight);
        container.setScale(scale);
        return container;
      }

      container.setEnemyState = () => { };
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
        case 'elementary_student': {
          // 赤いランドセル＋青い服＋黄色い通学帽
          g.fillStyle(0xef4444, 1);
          g.fillRoundedRect(-52, 10, 104, 78, 12);
          g.fillStyle(0x3b82f6, 1);
          g.fillRoundedRect(-40, 8, 80, 84, 16);
          g.fillStyle(0xfdba74, 1);
          g.fillCircle(0, -34, 38);
          // 黄色い帽子
          g.fillStyle(0xfacc15, 1);
          g.fillEllipse(0, -58, 82, 38);
          g.fillRect(-42, -56, 84, 12);
          container.add(g);
          const face = scene.add.text(0, -28, '😄', { fontSize: '48px' }).setOrigin(0.5);
          container.add(face);
          break;
        }
        case 'returned_scissorhands': {
          // 帰ってきたシザーハンズ：マント＋サングラス＋両手がパー
          g.fillStyle(0x312e81, 1);
          g.fillTriangle(-64, 95, 64, 95, 0, -55);
          g.fillStyle(0x4b443c, 1);
          g.fillCircle(0, -88, 24);
          g.fillRoundedRect(-36, -60, 72, 95, 16);
          container.add(g);
          const glasses = scene.add.text(0, -88, '🕶️', { fontSize: '30px' }).setOrigin(0.5);
          const p1 = scene.add.text(-54, -18, '✋', { fontSize: '46px' }).setOrigin(0.5).setAngle(-20);
          const p2 = scene.add.text(54, -18, '✋', { fontSize: '46px' }).setOrigin(0.5).setAngle(20);
          container.add([glasses, p1, p2]);
          break;
        }
        case 'asari': {
          // アサリさん（サザエさん風）：お団子3つ風髪型＋赤いカーディガン
          g.fillStyle(0x1e293b, 1);
          g.fillCircle(-36, -42, 22);
          g.fillCircle(36, -42, 22);
          g.fillCircle(0, -76, 24);
          g.fillStyle(0xef4444, 1);
          g.fillRoundedRect(-44, 6, 88, 86, 18);
          g.fillStyle(0xfdba74, 1);
          g.fillCircle(0, -34, 38);
          container.add(g);
          const face = scene.add.text(0, -32, '😊', { fontSize: '50px' }).setOrigin(0.5);
          container.add(face);
          break;
        }
        case 'sumo_wrestler': {
          // 相撲取り：大きな体＋まわし＋ちょんまげ
          g.fillStyle(0xfdba74, 1);
          g.fillEllipse(0, 32, 136, 120);
          g.fillCircle(0, -48, 42);
          // まわし
          g.fillStyle(0x1e3a8a, 1);
          g.fillRect(-56, 48, 112, 32);
          // ちょんまげ
          g.fillStyle(0x111827, 1);
          g.fillEllipse(0, -90, 26, 20);
          g.fillEllipse(0, -74, 68, 22);
          container.add(g);
          const face = scene.add.text(0, -42, '😤', { fontSize: '52px' }).setOrigin(0.5);
          container.add(face);
          break;
        }
        case 'wizard': {
          // 魔法使い：紫のローブ＋とんがり帽子＋白ひげ
          g.fillStyle(0x6d28d9, 1);
          g.fillRoundedRect(-48, 2, 96, 92, 18);
          g.fillStyle(0xfdba74, 1);
          g.fillCircle(0, -36, 36);
          // とんがり帽子
          g.fillStyle(0x4c1d95, 1);
          g.fillTriangle(-44, -56, 44, -56, 0, -116);
          g.fillEllipse(0, -56, 108, 20);
          // 白ひげ
          g.fillStyle(0xf8fafc, 1);
          g.fillTriangle(-24, -14, 24, -14, 0, 28);
          container.add(g);
          const star = scene.add.text(58, -16, '🪄', { fontSize: '40px' }).setOrigin(0.5);
          const face = scene.add.text(0, -38, '🧙', { fontSize: '42px' }).setOrigin(0.5);
          container.add([star, face]);
          break;
        }
        case 'naked_man': {
          // 裸の男(ラスボス)：オーラ＋筋肉＋葉っぱ
          g.fillStyle(0xfef08a, 0.45);
          g.fillCircle(0, -10, 95);
          g.fillStyle(0xfdba74, 1);
          g.fillRoundedRect(-46, 0, 92, 94, 20);
          g.fillCircle(0, -44, 40);
          // 筋肉ライン
          g.lineStyle(3, 0xd97706, 0.7);
          g.lineBetween(-26, 22, -4, 30);
          g.lineBetween(26, 22, 4, 30);
          g.lineBetween(0, 28, 0, 62);
          // 葉っぱ
          g.fillStyle(0x16a34a, 1);
          g.fillEllipse(0, 82, 34, 22);
          container.add(g);
          const crown = scene.add.text(0, -94, '👑', { fontSize: '34px' }).setOrigin(0.5);
          const face = scene.add.text(0, -44, '😎', { fontSize: '52px' }).setOrigin(0.5);
          container.add([crown, face]);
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
     * 木の棒の先に手が書いてあるプラカードを生成（アサリさん用）
     */
    createPlacardVisual(scene, hand) {
      const container = scene.add.container(0, 0);
      const g = scene.add.graphics();
      // 木の棒
      g.fillStyle(0x92400e, 1);
      g.fillRect(-5, 25, 10, 85);
      // 板
      g.fillStyle(0xfef3c7, 1);
      g.fillRoundedRect(-42, -45, 84, 76, 10);
      g.lineStyle(4, 0x78350f, 1);
      g.strokeRoundedRect(-42, -45, 84, 76, 10);
      container.add(g);

      const emojiMap = {
        [HANDS.ROCK]: '✊',
        [HANDS.SCISSORS]: '✌️',
        [HANDS.PAPER]: '✋'
      };
      const icon = scene.add
        .text(0, -8, emojiMap[hand] || '❓', {
          fontSize: '46px',
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);
      container.add(icon);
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
     * 汎用アーケード風立体ボタン生成
     */
    createButton(scene, x, y, width, height, labelText, bgColor = 0x2563eb, textColor = '#ffffff', options = {}) {
      const container = scene.add.container(x, y);
      const radius = Math.min(18, Math.floor(height * 0.32));
      const depth = 6;
      const darkColor = this.darkenColor(bgColor, 0.65);
      const fontSize = options.fontSize || (height >= 64 ? '26px' : height >= 48 ? '22px' : '18px');

      const bg = scene.add.graphics();
      // ドロップシャドウ
      bg.fillStyle(0x0f172a, 0.24);
      bg.fillRoundedRect(-width / 2, -height / 2 + depth + 3, width, height, radius);

      // 立体ベベル（下の厚み）
      bg.fillStyle(darkColor, 1);
      bg.fillRoundedRect(-width / 2, -height / 2 + depth, width, height, radius);
      bg.lineStyle(3, 0x1e293b, 1);
      bg.strokeRoundedRect(-width / 2, -height / 2 + depth, width, height, radius);

      // トップ面コンテナ（押下時に沈む）
      const topFace = scene.add.container(0, 0);
      const topG = scene.add.graphics();
      topG.fillStyle(bgColor, 1);
      topG.fillRoundedRect(-width / 2, -height / 2, width, height, radius);

      // 上部ハイライト（ツヤ感）
      topG.fillStyle(0xffffff, 0.28);
      topG.fillRoundedRect(-width / 2 + 6, -height / 2 + 4, width - 12, Math.max(8, height * 0.34), Math.max(6, radius - 4));

      // 太いアウトライン
      topG.lineStyle(3, 0x1e293b, 1);
      topG.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);

      const text = scene.add
        .text(0, -1, labelText, {
          fontSize,
          fontStyle: 'bold',
          color: textColor,
          stroke: '#1e293b',
          strokeThickness: textColor === '#ffffff' ? 4 : 0,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      topFace.add([topG, text]);
      container.add([bg, topFace]);
      container.setSize(width, height + depth);
      container.setInteractive({ useHandCursor: true });

      container.on('pointerdown', () => {
        topFace.y = 4;
        container.setScale(0.97);
      });
      container.on('pointerup', () => {
        topFace.y = 0;
        container.setScale(1);
      });
      container.on('pointerout', () => {
        topFace.y = 0;
        container.setScale(1);
      });

      return container;
    }
  };
})();
