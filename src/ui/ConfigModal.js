(function () {
  window.JD = window.JD || {};
  const { CONFIG, VisualFactory, sfx } = window.JD;

  /**
   * 歯車アイコンをGraphicsで描画する
   */
  function drawGearIcon(g, cx, cy, outerR, innerR, holeR, teeth, fillColor, strokeColor) {
    const step = (Math.PI * 2) / teeth;
    const points = [];
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.2;
      const a2 = a0 + step * 0.32;
      const a3 = a0 + step * 0.68;
      const a4 = a0 + step * 0.8;

      points.push({ x: cx + Math.cos(a0) * innerR, y: cy + Math.sin(a0) * innerR });
      points.push({ x: cx + Math.cos(a1) * innerR, y: cy + Math.sin(a1) * innerR });
      points.push({ x: cx + Math.cos(a2) * outerR, y: cy + Math.sin(a2) * outerR });
      points.push({ x: cx + Math.cos(a3) * outerR, y: cy + Math.sin(a3) * outerR });
      points.push({ x: cx + Math.cos(a4) * innerR, y: cy + Math.sin(a4) * innerR });
    }

    g.fillStyle(fillColor, 1);
    g.lineStyle(2, strokeColor, 1);
    g.beginPath();
    g.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      g.lineTo(points[i].x, points[i].y);
    }
    g.closePath();
    g.fillPath();
    g.strokePath();

    g.fillStyle(strokeColor, 1);
    g.fillCircle(cx, cy, holeR);
    g.fillStyle(0x475569, 1);
    g.fillCircle(cx, cy, Math.max(2, holeR - 1.5));
  }

  class ConfigModal {
    /**
     * 各画面共通の歯車ボタンを生成する
     */
    static createGearButton(scene, x, y, options = {}) {
      const width = options.width || 48;
      const height = options.height || 40;
      const depth = options.depth !== undefined ? options.depth : 15;
      const bgColor = options.bgColor || 0x475569;

      const btn = VisualFactory.createButton(scene, x, y, width, height, '', bgColor, '#ffffff', {
        radius: 12
      });
      btn.setDepth(depth);

      // topFaceコンテナ（btn.list[1]）に歯車アイコンを追加して押下アニメーションに追従させる
      const topFace = btn.list[1];
      const gearG = scene.add.graphics();
      drawGearIcon(gearG, 0, -1, 13, 9.5, 4.5, 8, 0xffffff, 0x1e293b);
      topFace.add(gearG);

      btn.on('pointerup', () => {
        sfx.click();
        ConfigModal.open(scene);
      });

      return btn;
    }

    /**
     * コンフィグモーダルを開く
     */
    static open(scene) {
      if (scene._configModal) return scene._configModal;

      const cx = CONFIG.WIDTH / 2;
      const cy = CONFIG.HEIGHT / 2;

      const modal = scene.add.container(0, 0).setDepth(90);
      const dim = scene.add
        .rectangle(cx, cy, CONFIG.WIDTH, CONFIG.HEIGHT, 0x0f172a, 0.62)
        .setInteractive();

      const pw = 420;
      const ph = 446;
      const px = cx - pw / 2;
      const py = cy - ph / 2;

      const box = scene.add.graphics();
      box.fillStyle(0x0f172a, 0.28);
      box.fillRoundedRect(px + 6, py + 10, pw, ph, 24);
      box.fillStyle(0xffffff, 1);
      box.fillRoundedRect(px, py, pw, ph, 24);
      box.fillStyle(0x3b82f6, 1);
      box.fillRoundedRect(px, py, pw, 62, { tl: 24, tr: 24, bl: 0, br: 0 });
      box.lineStyle(4, 0x1e293b, 1);
      box.strokeRoundedRect(px, py, pw, ph, 24);

      const headerGear = scene.add.graphics();
      drawGearIcon(headerGear, cx - 78, py + 31, 13, 9.5, 4.5, 8, 0xffffff, 0x1e293b);

      const title = scene.add
        .text(cx + 12, py + 31, 'コンフィグ', {
          fontSize: '25px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#1e293b',
          strokeThickness: 5,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      // 音量設定カード枠
      const volCardX = px + 28;
      const volCardY = py + 82;
      const volCardW = pw - 56;
      const volCardH = 148;
      const volCard = scene.add.graphics();
      volCard.fillStyle(0xf8fafc, 1);
      volCard.fillRoundedRect(volCardX, volCardY, volCardW, volCardH, 16);
      volCard.lineStyle(2.5, 0xcbd5e1, 1);
      volCard.strokeRoundedRect(volCardX, volCardY, volCardW, volCardH, 16);

      const volHeading = scene.add
        .text(volCardX + 16, volCardY + 20, '音量設定', {
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#475569',
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0, 0.5);

      modal.add([dim, box, headerGear, title, volCard, volHeading]);

      // トグル行生成ヘルパー
      const addToggleRow = (rowY, label, getEnabled, onToggle) => {
        const labelText = scene.add
          .text(volCardX + 24, rowY, label, {
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#1e293b',
            fontFamily: CONFIG.FONT_FAMILY
          })
          .setOrigin(0, 0.5);
        modal.add(labelText);

        let toggleBtn = null;
        const renderToggle = () => {
          if (toggleBtn) {
            toggleBtn.destroy();
          }
          const enabled = getEnabled();
          toggleBtn = VisualFactory.createButton(
            scene,
            volCardX + volCardW - 74,
            rowY,
            110,
            40,
            enabled ? 'ON' : 'OFF',
            enabled ? 0x10b981 : 0x64748b,
            '#ffffff',
            { fontSize: '18px', radius: 12 }
          );
          toggleBtn.on('pointerup', () => {
            onToggle();
            sfx.click();
            renderToggle();
          });
          modal.add(toggleBtn);
        };

        renderToggle();
      };

      addToggleRow(
        volCardY + 62,
        'BGM',
        () => sfx.isBgmEnabled(),
        () => sfx.setBgmEnabled(!sfx.isBgmEnabled())
      );

      addToggleRow(
        volCardY + 114,
        'SE',
        () => sfx.isSeEnabled(),
        () => sfx.setSeEnabled(!sfx.isSeEnabled())
      );

      // 遊び方ボタン（新規タブで guide.html を開く）
      const guideBtn = VisualFactory.createButton(
        scene,
        cx,
        py + 266,
        320,
        48,
        '遊び方',
        0x2563eb,
        '#ffffff',
        { fontSize: '20px' }
      );
      guideBtn.on('pointerup', () => {
        sfx.click();
        window.open('guide.html', '_blank', 'noopener,noreferrer');
      });

      // クレジットボタン（新規タブで credits.html を開く）
      const creditsBtn = VisualFactory.createButton(
        scene,
        cx,
        py + 328,
        320,
        48,
        'クレジット',
        0x0ea5e9,
        '#ffffff',
        { fontSize: '20px' }
      );
      creditsBtn.on('pointerup', () => {
        sfx.click();
        window.open('credits.html', '_blank', 'noopener,noreferrer');
      });

      // 閉じるボタン
      const closeBtn = VisualFactory.createButton(
        scene,
        cx,
        py + 398,
        180,
        46,
        '閉じる',
        0x475569,
        '#ffffff',
        { fontSize: '20px' }
      );

      const closeModal = () => {
        if (scene._configModal !== modal) return;
        scene._configModal = null;
        modal.destroy();
      };

      closeBtn.on('pointerup', () => {
        sfx.click();
        closeModal();
      });

      modal.add([guideBtn, creditsBtn, closeBtn]);
      scene._configModal = modal;

      scene.events.once('shutdown', () => {
        if (scene._configModal === modal) {
          scene._configModal = null;
        }
      });

      return modal;
    }
  }

  window.JD.ConfigModal = ConfigModal;
})();
