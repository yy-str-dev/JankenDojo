(function () {
  window.JD = window.JD || {};
  const { HANDS, VisualFactory, CONFIG } = window.JD;

  /**
   * 画面下部のグー・チョキ・パーボタン（タップ選択＋ドラッグ両対応）
   */
  class HandButtons {
    constructor(scene, onSelectHand, onDropOnTarget) {
      this.scene = scene;
      this.onSelectHand = onSelectHand;
      this.onDropOnTarget = onDropOnTarget;
      this.enabled = false;
      this.buttons = {};
      this.basePositions = {};
      this.disabledHands = [];
      this.draggableHands = [];
      this.dropTargets = []; // { key, object, radius }

      const hands = [HANDS.ROCK, HANDS.SCISSORS, HANDS.PAPER];
      const startX = 110;
      const gap = 160;
      const y = CONFIG.HEIGHT - 125;

      hands.forEach((hand, idx) => {
        const x = startX + idx * gap;
        this.basePositions[hand] = { x, y };

        const btn = VisualFactory.createHandVisual(scene, hand, 56);
        btn.setPosition(x, y);
        btn.setDepth(25);
        btn.handType = hand;
        btn.isDragging = false;
        btn.setInteractive({ useHandCursor: true, draggable: true });
        scene.input.setDraggable(btn);

        btn.on('pointerdown', () => {
          if (!this.enabled || this.isHandDisabled(hand)) return;
          btn.dragStartX = btn.x;
          btn.dragStartY = btn.y;
          btn.movedDistance = 0;
        });

        btn.on('drag', (pointer, dragX, dragY) => {
          if (!this.enabled || this.isHandDisabled(hand)) return;
          if (!this.draggableHands.includes(hand)) return;
          btn.isDragging = true;
          btn.setPosition(dragX, dragY);
          btn.setDepth(50);
          btn.movedDistance = Phaser.Math.Distance.Between(
            this.basePositions[hand].x,
            this.basePositions[hand].y,
            dragX,
            dragY
          );
        });

        btn.on('dragend', () => {
          if (!btn.isDragging) return;
          btn.isDragging = false;
          btn.setDepth(25);

          // ドロップターゲット判定
          let hit = false;
          for (const target of this.dropTargets) {
            if (!target.object || !target.object.visible) continue;
            const dist = Phaser.Math.Distance.Between(
              btn.x,
              btn.y,
              target.object.x,
              target.object.y
            );
            if (dist <= target.radius) {
              if (this.onDropOnTarget && this.onDropOnTarget(hand, target.key)) {
                hit = true;
                break;
              }
            }
          }

          // 元の位置に戻す
          this.scene.tweens.add({
            targets: btn,
            x: this.basePositions[hand].x,
            y: this.basePositions[hand].y,
            duration: 150,
            ease: 'Power2'
          });
        });

        btn.on('pointerup', () => {
          if (!this.enabled || this.isHandDisabled(hand)) return;
          // ドラッグ移動が小さければ通常のタップ選択とみなす
          if ((btn.movedDistance || 0) < 25) {
            this.onSelectHand(hand);
          }
          btn.movedDistance = 0;
        });

        this.buttons[hand] = btn;
      });

      this.setVisible(false);
    }

    setDropTargets(targets) {
      this.dropTargets = targets;
    }

    setConfig(disabledHands = [], draggableHands = []) {
      this.disabledHands = disabledHands;
      this.draggableHands = draggableHands;

      Object.entries(this.buttons).forEach(([hand, btn]) => {
        const disabled = this.isHandDisabled(hand);
        btn.setAlpha(disabled ? 0.25 : 1);
      });
    }

    isHandDisabled(hand) {
      return this.disabledHands.includes(hand);
    }

    setEnabled(enabled) {
      this.enabled = enabled;
      Object.entries(this.buttons).forEach(([hand, btn]) => {
        if (!enabled) {
          btn.setPosition(this.basePositions[hand].x, this.basePositions[hand].y);
          btn.isDragging = false;
        }
      });
    }

    setVisible(visible) {
      Object.values(this.buttons).forEach((btn) => btn.setVisible(visible));
    }
  }

  window.JD.HandButtons = HandButtons;
})();
