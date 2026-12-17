(function () {
  window.JD = window.JD || {};
  const {
    CONFIG,
    HANDS,
    RESULTS,
    PHASES,
    ENEMIES,
    JankenJudge,
    WinCondition,
    createEnemyBehavior,
    VisualFactory,
    ConfigModal,
    SpeechBubble,
    RoundIndicator,
    HandButtons,
    saveManager,
    sfx
  } = window.JD;

  class BattleScene extends Phaser.Scene {
    constructor() {
      super({ key: 'BattleScene' });
    }

    init(data) {
      this.enemyIndex = typeof data.enemyIndex === 'number' ? data.enemyIndex : 0;
      this.enemyConfig = ENEMIES[this.enemyIndex] || ENEMIES[0];
    }

    create() {
      const cx = CONFIG.WIDTH / 2;

      this.phase = PHASES.INTRO;
      this.roundIndex = 0;
      this.roundResults = [];
      this.activeTimers = [];
      this.isRobotPostChoice = false;
      this.enemyBehavior = createEnemyBehavior(this.enemyConfig);

      // 敵ごとのテーマカラーを活かしたポップなアーケード背景
      const accent = this.enemyConfig.accentColor || 0x3b82f6;
      VisualFactory.createArcadeBackground(this, {
        baseColor: VisualFactory.lightenColor(accent, 0.88),
        rayColor: VisualFactory.lightenColor(accent, 0.72),
        floorColor: VisualFactory.lightenColor(accent, 0.56),
        rayCenterY: 285,
        floorY: 570
      });

      // 左上ナビゲーション（戻る・ヒント）
      const backBtn = VisualFactory.createButton(this, 58, 44, 84, 40, '戻る', 0x64748b, '#ffffff', {
        fontSize: '18px'
      });
      backBtn.setDepth(35);
      backBtn.on('pointerup', () => {
        sfx.click();
        this.clearTimers();
        this.scene.start('StageSelectScene');
      });

      const hintBtn = VisualFactory.createButton(this, 154, 44, 92, 40, 'ヒント', 0xf59e0b, '#ffffff', {
        fontSize: '18px'
      });
      hintBtn.setDepth(35);
      hintBtn.on('pointerup', () => {
        sfx.click();
        this.showHintModal();
      });

      ConfigModal.createGearButton(this, 232, 44, { depth: 35 });

      // 右上HUD
      this.roundIndicator = new RoundIndicator(this, this.enemyConfig);

      // 敵の足元の影
      this.enemyShadow = this.add.ellipse(cx, 595, 190, 34, 0x0f172a, 0.16).setDepth(8);

      // 敵キャラクター立ち絵
      this.enemyVisual = VisualFactory.createEnemyVisual(this, this.enemyConfig.id, 1.0);
      this.enemyVisual.setPosition(cx, 385);
      this.enemyVisual.setDepth(10);
      this.tweens.add({
        targets: this.enemyVisual,
        y: 379,
        duration: 1300,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      // 鏡用オブジェクト
      this.mirrorObj = null;

      // 野球選手用カメラ等、敵固有オブジェクト初期化
      this.camerasMap = {};
      this.asariPlacard = null;
      this.wizardOrbitHand = null;
      this.wizardOrbitState = null;
      this.isInitialGuuPhase = false;
      this.enemyBehavior.onBattleStart(this);

      // 掛け声・プロンプト・つぶやき
      this.chantJanText = this.add
        .text(cx - 72, 480, 'じゃん', {
          fontSize: '60px',
          fontStyle: 'bold',
          color: '#facc15',
          stroke: '#1e293b',
          strokeThickness: 10,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5)
        .setAngle(-8)
        .setVisible(false)
        .setDepth(20);

      this.chantKenText = this.add
        .text(cx + 68, 550, 'けん！', {
          fontSize: '64px',
          fontStyle: 'bold',
          color: '#ef4444',
          stroke: '#1e293b',
          strokeThickness: 10,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5)
        .setAngle(-8)
        .setVisible(false)
        .setDepth(20);

      this.promptText = this.add
        .text(cx, 636, '手を選べ！', {
          fontSize: '32px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#dc2626',
          strokeThickness: 8,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5)
        .setVisible(false)
        .setDepth(20);

      this.whisperText = this.add
        .text(cx, 420, '', {
          fontSize: '21px',
          fontStyle: 'bold',
          color: '#ffffff',
          backgroundColor: '#4f46e5',
          padding: { x: 16, y: 10 },
          align: 'center',
          wordWrap: { width: 460 },
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5)
        .setVisible(false)
        .setDepth(22);

      // 入力制限時間バー（枠付きアーケードゲージ）
      this.timerBarFrame = this.add
        .rectangle(cx, 682, 348, 20, 0x1e293b)
        .setVisible(false)
        .setDepth(19);
      this.timerBarBg = this.add
        .rectangle(cx, 682, 340, 14, 0xf1f5f9)
        .setVisible(false)
        .setDepth(20);
      this.timerBarFill = this.add
        .rectangle(cx - 170, 682, 340, 14, 0xf97316)
        .setOrigin(0, 0.5)
        .setVisible(false)
        .setDepth(21);

      // 吹き出し
      this.speechBubble = new SpeechBubble(this, cx, 690, 460, 200);

      // 下部手ボタン
      this.handButtons = new HandButtons(
        this,
        (hand) => this.handlePlayerChoice(hand),
        (hand, targetKey) => this.enemyBehavior.onHandDroppedOnTarget(this, hand, targetKey)
      );
      this.setupDropTargets();

      // 勝負フェーズ表示用コンテナ
      this.showdownContainer = this.add.container(0, 0).setDepth(25).setVisible(false);

      // 目的表示用テキスト（ポップなバナー風）
      this.objectiveBigText = this.add
        .text(cx, 515, '', {
          fontSize: '42px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#1e293b',
          strokeThickness: 8,
          backgroundColor: '#ef4444',
          padding: { x: 32, y: 20 },
          align: 'center',
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5)
        .setVisible(false)
        .setDepth(30);

      // 画面全体タップ領域（口上・リアクション送り用）
      this.tapZone = this.add
        .zone(cx, CONFIG.HEIGHT / 2, CONFIG.WIDTH, CONFIG.HEIGHT)
        .setInteractive()
        .setDepth(5);
      this.tapZone.on('pointerup', () => this.handleScreenTap());

      sfx.playBgm("game", 0.1);

      // フェーズ1開始
      this.startIntroPhase();
    }

    setupDropTargets() {
      const targets = [{ key: 'enemy', object: this.enemyVisual, radius: 115 }];
      if (this.mirrorObj) {
        targets.push({ key: "mirror", object: this.mirrorObj, radius: 85 });
      }
      if (this.camerasMap.left) {
        targets.push({ key: 'camera_left', object: this.camerasMap.left, radius: 85 });
      }
      if (this.camerasMap.right) {
        targets.push({ key: 'camera_right', object: this.camerasMap.right, radius: 85 });
      }
      this.handButtons.setDropTargets(targets);
    }

    clearTimers() {
      this.activeTimers.forEach((t) => {
        if (t && !t.hasDispatched) t.remove(false);
      });
      this.activeTimers = [];
      this.tweens.killTweensOf(this.timerBarFill);
    }

    addTimer(delay, cb) {
      const t = this.time.delayedCall(delay, cb);
      this.activeTimers.push(t);
      return t;
    }

    // ------------------------------------------------------------------
    // 1. 口上フェーズ
    // ------------------------------------------------------------------
    startIntroPhase() {
      this.phase = PHASES.INTRO;
      this.enemyVisual.setEnemyState('normal');
      this.enemyVisual.setVisible(true);
      if (this.enemyShadow) this.enemyShadow.setVisible(true);
      this.speechBubble.show(this.enemyConfig.introDialogue, true);
    }

    // ------------------------------------------------------------------
    // 2. 目的表示フェーズ
    // ------------------------------------------------------------------
    startObjectivePhase() {
      this.phase = PHASES.OBJECTIVE;
      this.speechBubble.hide();
      this.objectiveBigText.setText(this.enemyConfig.objectiveText);
      this.objectiveBigText.setVisible(true);
      this.objectiveBigText.setScale(0.8);

      this.tweens.add({
        targets: this.objectiveBigText,
        scale: 1,
        duration: 240,
        ease: 'Back.easeOut'
      });

      this.addTimer(1500, () => {
        if (this.phase === PHASES.OBJECTIVE) {
          this.objectiveBigText.setVisible(false);
          this.startSelectPhase();
        }
      });
    }

    // ------------------------------------------------------------------
    // 3. 手選択フェーズ
    // ------------------------------------------------------------------
    getWinCount() {
      return this.roundResults.filter((r) => r === RESULTS.WIN).length;
    }

    clearPlacard() {
      if (this.asariPlacard) {
        this.asariPlacard.destroy();
        this.asariPlacard = null;
      }
    }

    showBaseballCameras() {
      if (this.camerasMap) {
        if (this.camerasMap.left) {
          this.camerasMap.left.setVisible(true);
        }
        if (this.camerasMap.right) {
          this.camerasMap.right.setVisible(true);
        }
      }
    }

    clearWizardHandOrbit() {
      if (this.wizardOrbitHand) {
        this.tweens.killTweensOf(this.wizardOrbitHand);
        this.wizardOrbitHand.destroy();
        this.wizardOrbitHand = null;
      }
      if (this.wizardOrbitState && this.wizardOrbitState.popTween) {
        this.wizardOrbitState.popTween.stop();
      }
      this.wizardOrbitState = null;
    }

    showWizardHandOrbit(hand) {
      this.clearWizardHandOrbit();
      const handVisual = VisualFactory.createHandVisual(this, hand, 56);
      this.wizardOrbitHand = handVisual;
      this.wizardOrbitState = {
        angle: Math.PI * 0.25,
        popScale: 0,
        popTween: null
      };
      this.wizardOrbitState.popTween = this.tweens.add({
        targets: this.wizardOrbitState,
        popScale: 1,
        duration: 220,
        ease: 'Back.easeOut'
      });
      this.updateWizardHandOrbitPosition();
    }

    updateWizardHandOrbitPosition() {
      if (!this.wizardOrbitHand || !this.wizardOrbitState || !this.enemyVisual) return;
      const { angle, popScale } = this.wizardOrbitState;
      const radiusX = 145;
      const radiusY = 26;
      const minScale = 0.52;
      const maxScale = 0.92;

      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const depthFactor = (sinA + 1) * 0.5; // 0 (back) -> 1 (front)
      const scale = (minScale + (maxScale - minScale) * depthFactor) * popScale;

      const centerX = this.enemyVisual.x;
      const centerY = this.enemyVisual.y + 10;

      this.wizardOrbitHand.setPosition(centerX + cosA * radiusX, centerY + sinA * radiusY);
      this.wizardOrbitHand.setScale(scale);
      // 敵(depth=10)の後ろを通るときは9、前を通るときは11にして回り込みを表現
      this.wizardOrbitHand.setDepth(sinA >= 0 ? 11 : 9);
    }

    update(time, delta) {
      if (this.wizardOrbitHand && this.wizardOrbitState) {
        this.wizardOrbitState.angle += (delta / 1000) * 2.6;
        this.updateWizardHandOrbitPosition();
      }
    }

    startSelectPhase() {
      this.clearTimers();
      this.clearPlacard();
      this.clearWizardHandOrbit();
      this.phase = PHASES.SELECT;
      this.isRobotPostChoice = false;
      this.isInitialGuuPhase = false;
      this.preChantTapCallback = null;
      this.showdownTapCallback = null;

      this.enemyVisual.setEnemyState('normal');
      this.enemyVisual.setVisible(true);
      if (this.enemyShadow) this.enemyShadow.setVisible(true);
      if (this.enemyShadow) this.enemyShadow.setVisible(true);
      this.enemyVisual.setAlpha(1);
      this.showdownContainer.setVisible(false);
      this.speechBubble.hide();
      this.whisperText.setVisible(false);

      this.handButtons.resetPositions();
      this.handButtons.setMysteryMode(false);
      this.handButtons.setSilentDisabledHands([]);
      this.handButtons.setConfig(
        this.enemyBehavior.getDisabledHands(),
        this.enemyBehavior.getDraggableHands()
      );
      this.handButtons.setVisible(true);
      this.handButtons.setEnabled(false);

      this.chantJanText.setText('じゃん').setVisible(false);
      this.chantKenText.setText('けん！').setVisible(false);
      this.promptText.setVisible(false);
      this.timerBarFrame.setVisible(false);
      this.timerBarBg.setVisible(false);
      this.timerBarFill.setVisible(false);

      if (this.enemyBehavior.hasPreChantFlow()) {
        this.enemyBehavior.startPreChantFlow(this, () => {
          if (this.phase === PHASES.SELECT) {
            this.beginStandardJankenChant();
          }
        });
      } else {
        this.beginStandardJankenChant();
      }
    }

    beginStandardJankenChant() {
      this.chantJanText.setText('じゃん').setVisible(false);
      this.chantKenText.setText('けん！').setVisible(false);

      // 「じゃん」
      this.addTimer(250, () => {
        if (this.phase !== PHASES.SELECT) return;
        sfx.jan();
        this.chantJanText.setVisible(true).setScale(0.6);
        this.tweens.add({
          targets: this.chantJanText,
          scale: 1,
          duration: 160,
          ease: 'Back.easeOut'
        });
        this.enemyBehavior.onSelectPhaseStart(this, this.roundIndex);
      });

      // 「けん！」→ 入力受付開始
      this.addTimer(1000, () => {
        if (this.phase !== PHASES.SELECT) return;
        sfx.ken();
        this.chantKenText.setVisible(true).setScale(0.6);
        this.tweens.add({
          targets: this.chantKenText,
          scale: 1,
          duration: 160,
          ease: 'Back.easeOut'
        });
        this.promptText.setText('手を選べ！').setVisible(true);
        this.handButtons.setEnabled(true);

        if (this.enemyBehavior.allowTimeoutChoice()) {
          // ロボット用：手選択フェーズはいつも通り進行し、タイムアップで勝負フェーズへ
          this.startCountdownBar(CONFIG.SELECT_TIME_LIMIT_MS, () => {
            this.startRobotShowdownPostChoice();
          });
        } else {
          this.startCountdownBar(CONFIG.SELECT_TIME_LIMIT_MS, () => {
            this.handlePlayerChoice(HANDS.NONE);
          });
        }
      });
    }

    // ------------------------------------------------------------------
    // 特殊フロー：小学生「最初はグー」
    // ------------------------------------------------------------------
    runElementaryInitialGuuFlow(onProceedToJanken) {
      this.addTimer(200, () => {
        if (this.phase !== PHASES.SELECT) return;
        sfx.saishowa();
        this.chantJanText.setText('最初は').setVisible(true);
      });

      this.addTimer(1050, () => {
        if (this.phase !== PHASES.SELECT) return;
        sfx.guu();
        this.chantKenText.setText('グー').setVisible(true);
        this.isInitialGuuPhase = true;
        // 「最初はグー」のタイミングはパーのみ反応し、他を押しても無反応
        this.handButtons.setSilentDisabledHands([HANDS.ROCK, HANDS.SCISSORS]);
        this.handButtons.setEnabled(true);
      });

      this.addTimer(2250, () => {
        if (this.phase !== PHASES.SELECT) return;
        this.isInitialGuuPhase = false;
        this.handButtons.setEnabled(false);
        this.handButtons.setSilentDisabledHands([]);
        this.chantJanText.setVisible(false);
        this.chantKenText.setVisible(false);
        onProceedToJanken();
      });
    }

    // ------------------------------------------------------------------
    // 特殊フロー：魔法使い（シャッフル＆「？」化）
    // ------------------------------------------------------------------
    runWizardMagicFlow(wins, onProceedToJanken) {
      const sayAndDo = (msg, action) => {
        this.speechBubble.show(msg, false);
        this.addTimer(900, () => {
          if (this.phase !== PHASES.SELECT) return;
          this.speechBubble.hide();
          action();
        });
      };

      if (wins === 0) {
        sayAndDo('まずは手始めに…ほれ！', () => {
          this.handButtons.shufflePositions(() => {
            this.addTimer(250, onProceedToJanken);
          });
          sfx.magicMove();
        });
      } else if (wins === 1) {
        sayAndDo('これでどうじゃ？', () => {
          this.handButtons.setMysteryMode(true);
          this.addTimer(400, onProceedToJanken);
          sfx.magicBlind();
        });
      } else {
        sayAndDo('こうなったら最終魔法じゃ！', () => {
          this.handButtons.setMysteryMode(true);
          sfx.magicBlind();
          this.addTimer(350, () => {
            if (this.phase !== PHASES.SELECT) return;
            const doShuffle = (remaining) => {
              if (this.phase !== PHASES.SELECT) return;
              this.handButtons.shufflePositions(() => {
                if (this.phase !== PHASES.SELECT) return;
                if (remaining > 1) {
                  this.addTimer(150, () => doShuffle(remaining - 1));
                } else {
                  this.addTimer(250, onProceedToJanken);
                }
              });
              sfx.magicMove();
            };
            doShuffle(3);
          });
        });
      }
    }

    revealWizardMysteryHands(callback) {
      sfx.click();
      this.handButtons.setMysteryMode(false);
      this.addTimer(650, callback);
    }

    showPreChantSpeech(message, onProceed) {
      this.speechBubble.show(message, true);
      this.preChantTapCallback = () => {
        this.preChantTapCallback = null;
        this.speechBubble.hide();
        onProceed();
      };
    }

    // ------------------------------------------------------------------
    // 特殊演出：アサリさん プラカード
    // ------------------------------------------------------------------
    showAsariPlacard(hand) {
      this.clearPlacard();
      this.asariPlacard = VisualFactory.createPlacardVisual(this, hand);
      this.asariPlacard.setPosition(CONFIG.WIDTH / 2 + 130, 285).setAngle(30).setScale(0.5);
      this.asariPlacard.x -= this.enemyVisual.x;
      this.asariPlacard.y -= this.enemyVisual.y;
      this.enemyVisual.add(this.asariPlacard);
      this.enemyVisual.moveTo(this.asariPlacard, 0);
      this.tweens.add({
        targets: this.asariPlacard,
        scale: 1,
        duration: 200,
        ease: 'Back.easeOut'
      });
    }

    startCountdownBar(durationMs, onTimeout, expectedPhase = PHASES.SELECT, coyoteTime = JD.CONFIG.COYOTE_TIME_MS) {
      this.timerBarFrame.setVisible(true);
      this.timerBarBg.setVisible(true);
      this.timerBarFill.setVisible(true);
      this.timerBarFill.scaleX = 1;

      this.tweens.add({
        targets: this.timerBarFill,
        scaleX: 0,
        duration: durationMs,
        ease: 'Linear'
      });

      this.addTimer(durationMs + coyoteTime, () => {
        if (this.phase === expectedPhase) {
          onTimeout();
        }
      });
    }

    startRobotShowdownPostChoice() {
      if (this.phase !== PHASES.SELECT) return;
      this.clearTimers();
      this.phase = PHASES.SHOWDOWN;
      this.isRobotPostChoice = true;

      // 掛け声・プロンプト・バーは消すが、手を選ぶUI（handButtons）は残す
      this.chantJanText.setVisible(false);
      this.chantKenText.setVisible(false);
      this.promptText.setVisible(false);
      this.timerBarFrame.setVisible(false);
      this.timerBarBg.setVisible(false);
      this.timerBarFill.setVisible(false);
      this.whisperText.setVisible(false);

      const cx = CONFIG.WIDTH / 2;
      const robotHand = this.enemyBehavior.getPreChosenHand();

      this.enemyVisual.setVisible(false);
      if (this.enemyShadow) this.enemyShadow.setVisible(false);
      this.showdownContainer.removeAll(true);
      this.showdownContainer.setVisible(true);

      sfx.pon();

      const enemyHandVis = VisualFactory.createHandVisual(this, robotHand, 86);
      enemyHandVis.setPosition(cx, 250);
      const ponText = this.add
        .text(cx, 470, 'ポン！', {
          fontSize: '60px',
          fontStyle: 'bold',
          color: '#facc15',
          stroke: '#1e293b',
          strokeThickness: 10,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5)
        .setDepth(40)
        .setAngle(-6);

      this.showdownContainer.add([enemyHandVis, ponText]);
      this.showdownEnemyHandObj = enemyHandVis;
      this.showdownPonTextObj = ponText;

      // 手を選ぶUIを有効のまま残し、一定時間入力がなければそのまま負け
      this.handButtons.setVisible(true);
      this.handButtons.setEnabled(true);

      this.addTimer(CONFIG.ROBOT_POST_TIME_MS, () => {
        if (this.phase === PHASES.SHOWDOWN && this.isRobotPostChoice) {
          this.onRobotPostHandSelected(HANDS.NONE);
        }
      });
    }

    onRobotPostHandSelected(playerHand) {
      if (this.phase !== PHASES.SHOWDOWN || !this.isRobotPostChoice) return;
      this.clearTimers();
      this.isRobotPostChoice = false;
      this.handButtons.setEnabled(false);
      this.handButtons.setVisible(false);

      const cx = CONFIG.WIDTH / 2;
      const robotHand = this.enemyBehavior.getPreChosenHand();
      const result = JankenJudge.judge(playerHand, robotHand);

      const playerHandVis = VisualFactory.createHandVisual(this, playerHand, 86);
      playerHandVis.setPosition(cx, 690);
      this.showdownContainer.add(playerHandVis);

      this.showShowdownOutcome(result);
    }

    showWhisper(text) {
      this.whisperText.setText(text).setVisible(true);
    }

    // ------------------------------------------------------------------
    // 手決定 → 4. 勝負フェーズ
    // ------------------------------------------------------------------
    hideBaseballCameras() {
      if (this.camerasMap) {
        if (this.camerasMap.left) {
          this.camerasMap.left.setVisible(false);
        }
        if (this.camerasMap.right) {
          this.camerasMap.right.setVisible(false);
        }
      }
    }

    handlePlayerChoice(playerHand) {
      if (this.phase === PHASES.SHOWDOWN && this.isRobotPostChoice) {
        this.onRobotPostHandSelected(playerHand);
        return;
      }
      if (this.phase !== PHASES.SELECT) return;
      this.clearTimers();
      this.phase = PHASES.SHOWDOWN;

      this.handButtons.setEnabled(false);
      const wasInitialGuu = this.isInitialGuuPhase;
      this.isInitialGuuPhase = false;
      this.handButtons.setSilentDisabledHands([]);

      this.enemyBehavior.onBeforePlayerChoiceCommit(this, playerHand, () => {
        this.clearPlacard();
        this.hideBaseballCameras();
        this.clearWizardHandOrbit();
        this.handButtons.setVisible(false);
        this.chantJanText.setVisible(false);
        this.chantKenText.setVisible(false);
        this.promptText.setVisible(false);
        this.timerBarFrame.setVisible(false);
        this.timerBarBg.setVisible(false);
        this.timerBarFill.setVisible(false);
        this.whisperText.setVisible(false);

        const context = {
          isRobotPostChoice: this.isRobotPostChoice,
          isInitialGuuPhase: wasInitialGuu,
          roundResults: this.roundResults
        };
        const enemyHand = this.enemyBehavior.decideEnemyHand(
          playerHand,
          this.roundIndex,
          context
        );
        const result = JankenJudge.judge(playerHand, enemyHand);

        this.startShowdownPhase(playerHand, enemyHand, result);
      });
    }

    startShowdownPhase(playerHand, enemyHand, result) {
      const cx = CONFIG.WIDTH / 2;
      this.enemyVisual.setVisible(false);
      if (this.enemyShadow) this.enemyShadow.setVisible(false);
      this.showdownContainer.removeAll(true);
      this.showdownContainer.setVisible(true);

      sfx.pon();

      const enemyHandVis = VisualFactory.createHandVisual(this, enemyHand, 86);
      enemyHandVis.setPosition(cx, 250).setScale(0.6);
      this.tweens.add({
        targets: enemyHandVis,
        scale: 1,
        duration: 200,
        ease: 'Back.easeOut'
      });

      const ponText = this.add
        .text(cx, 470, 'ポン！', {
          fontSize: '60px',
          fontStyle: 'bold',
          color: '#facc15',
          stroke: '#1e293b',
          strokeThickness: 10,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5)
        .setDepth(40)
        .setAngle(-6);

      const playerHandVis = VisualFactory.createHandVisual(this, playerHand, 86);
      playerHandVis.setPosition(cx, 690).setScale(0.6);
      this.tweens.add({
        targets: playerHandVis,
        scale: 1,
        duration: 200,
        ease: 'Back.easeOut'
      });

      this.showdownContainer.add([enemyHandVis, ponText, playerHandVis]);
      this.showdownEnemyHandObj = enemyHandVis;
      this.showdownPonTextObj = ponText;
      this.showdownPlayerHandObj = playerHandVis;

      this.addTimer(CONFIG.PON_WAIT_TIME_MS, () => {
        this.enemyBehavior.onBeforeJudgeDisplay(
          this,
          playerHand,
          enemyHand,
          result,
          this.roundIndex,
          (finalEnemyHand, finalResult) => {
            this.showShowdownOutcome(finalResult);
          }
        );
      });
    }

    showShowdownOutcome(finalResult) {
      const cx = CONFIG.WIDTH / 2;
      let label = 'あいこ！';
      let color = '#e2e8f0';

      if (finalResult === RESULTS.WIN) {
        label = '勝ち！';
        color = '#facc15';
        sfx.win();
        VisualFactory.createBurstParticles(this, cx, 470);
      } else if (finalResult === RESULTS.LOSE) {
        label = '負け…';
        color = '#ef4444';
        sfx.lose();
      } else if (finalResult === 'TORINAOSHI') {
        label = '取り直し！';
        color = '#60a5fa';
        sfx.draw();
      } else {
        sfx.draw();
      }

      if (this.showdownPonTextObj) {
        this.showdownPonTextObj
          .setText(label)
          .setColor(color)
          .setStroke('#1e293b', 10)
          .setFontSize('58px')
          .setAlign('center')
          .setAngle(0)
          .setScale(0.6);
        this.tweens.add({
          targets: this.showdownPonTextObj,
          scale: 1,
          duration: 220,
          ease: 'Back.easeOut'
        });
      } else {
        const resText = this.add
          .text(cx, 470, label, {
            fontSize: '58px',
            fontStyle: 'bold',
            color,
            stroke: '#1e293b',
            strokeThickness: 10,
            align: 'center',
            fontFamily: CONFIG.FONT_FAMILY
          })
          .setOrigin(0.5);
        this.showdownContainer.add(resText);
      }

      this.addTimer(1100, () => {
        const rightX = CONFIG.WIDTH - 30;
        const bottomY = CONFIG.HEIGHT - 30;
        const tapText = this.add
          .text(rightX, bottomY, "Tap", {
            fontSize: '40px',
            fontStyle: 'bold',
            color: "#facc15",
            stroke: '#1e293b',
            strokeThickness: 10,
            align: 'center',
            fontFamily: CONFIG.FONT_FAMILY
          })
          .setAlpha(0)
          .setOrigin(0.5);
        tapText.x -= tapText.width / 2;
        tapText.y -= tapText.height / 2;
        tapText.alpha = 1;
        this.tweens.add({
          targets: tapText,
          scale: 0.85,
          yoyo: true,
          duration: 500,
          repeat: -1,
          ease: "Sine.easeInOut"
        });
        this.input.once("pointerdown", (pointer) => {
          this.input.once("pointerup", (pointer) => {
            if (this.phase === PHASES.SHOWDOWN) {
              tapText.destroy();
              sfx.click();
              this.startReactionPhase(finalResult);
            }
          });
        });
      });
    }

    // ------------------------------------------------------------------
    // 5. 敵リアクションフェーズ
    // ------------------------------------------------------------------
    startReactionPhase(finalResult) {
      this.showBaseballCameras();

      this.phase = PHASES.REACTION;
      this.lastRoundResult = finalResult;
      this.showdownContainer.setVisible(false);
      if (finalResult === RESULTS.WIN) {
        this.enemyVisual.setEnemyState('lose');
      } else if (finalResult === RESULTS.LOSE) {
        this.enemyVisual.setEnemyState('win');
      } else {
        this.enemyVisual.setEnemyState('normal');
      }
      this.enemyVisual.setVisible(true);
      if (this.enemyShadow) this.enemyShadow.setVisible(true);

      const dialogue = this.enemyBehavior.getReactionDialogue(
        finalResult,
        this.roundIndex,
        { isRobotPostChoice: this.isRobotPostChoice }
      );
      this.speechBubble.show(dialogue, true);
    }

    // ------------------------------------------------------------------
    // 6. 判定フェーズ
    // ------------------------------------------------------------------
    runJudgePhase(finalResult) {
      this.phase = PHASES.JUDGE;
      this.speechBubble.hide();

      if (finalResult === 'TORINAOSHI') {
        this.startSelectPhase();
        return;
      }

      this.roundResults.push(finalResult);
      this.roundIndicator.update(this.roundResults);

      const evaluation = WinCondition.evaluate(this.enemyConfig, this.roundResults);

      if (this.enemyBehavior.shouldForceLose()) {
        this.showResultOverlay(false);
      } else if (evaluation.status === 'WIN') {
        saveManager.markCleared(this.enemyConfig.id, this.enemyIndex);
        this.showResultOverlay(true);
      } else if (evaluation.status === 'LOSE') {
        this.showResultOverlay(false);
      } else {
        this.roundIndex++;
        this.startSelectPhase();
      }
    }

    // ------------------------------------------------------------------
    // 特殊ギミック：相撲取り（取り直し＆押し出し連打バトル）
    // ------------------------------------------------------------------
    playSumoTorinaoshiSequence(callback) {
      this.addTimer(400, () => {
        callback();
      });
    }

    playSumoPushSequence(callback) {
      const cx = CONFIG.WIDTH / 2;
      // 「あいこ」とは表示せず、少しの間を作る
      if (this.showdownPonTextObj) {
        this.showdownPonTextObj.setText('…').setAngle(0);
        this.showdownContainer.bringToTop(this.showdownPonTextObj);
      }

      let tapCount = 0;
      let isPushBattle = false;
      let finished = false;
      const targetTaps = 12;

      const tapZone = this.add
        .zone(cx, CONFIG.HEIGHT / 2, CONFIG.WIDTH, CONFIG.HEIGHT)
        .setInteractive()
        .setDepth(50);
      this.showdownContainer.add(tapZone);

      const mashHint = this.add
        .text(cx, 540, '', {
          fontSize: '26px',
          fontStyle: 'bold',
          color: '#dc2626',
          stroke: "#1e293b",
          strokeThickness: 5,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5)
        .setVisible(false);
      this.showdownContainer.add(mashHint);

      const pushOutPlayer = () => {
        if (finished) return;
        finished = true;
        tapZone.destroy();
        mashHint.setVisible(false);
        this.tweens.add({
          targets: this.showdownEnemyHandObj,
          y: 590,
          duration: 380,
          ease: 'Power2'
        });
        this.tweens.add({
          targets: this.showdownPlayerHandObj,
          y: CONFIG.HEIGHT + 140,
          duration: 420,
          ease: 'Power2',
          onComplete: () => {
            callback(RESULTS.LOSE);
          }
        });
      };

      const pushOutEnemy = () => {
        if (finished) return;
        finished = true;
        tapZone.destroy();
        mashHint.setVisible(false);
        this.tweens.add({
          targets: this.showdownPlayerHandObj,
          y: 340,
          duration: 320,
          ease: 'Power2'
        });
        this.tweens.add({
          targets: this.showdownEnemyHandObj,
          y: -150,
          duration: 360,
          ease: 'Power2',
          onComplete: () => {
            if (this.showdownPonTextObj) {
              this.showdownPonTextObj
                .setText('決まり手\n押し出し！')
                .setFontSize('48px')
                .setColor('#f59e0b')
                .setAlign('center');
            }
            sfx.win();
            this.addTimer(950, () => {
              callback(RESULTS.WIN);
            });
          }
        });
      };

      tapZone.on('pointerdown', () => {
        if (finished) return;
        tapCount++;
        sfx.click();

        if (!isPushBattle) {
          if (this.showdownPlayerHandObj) {
            this.showdownPlayerHandObj.y = Math.max(580, 690 - tapCount * 12);
          }
          if (tapCount >= 3) {
            isPushBattle = true;
            tapCount = 0;
            if (this.showdownPonTextObj) {
              this.showdownPonTextObj
                .setText('敵を押し出せ！')
                .setFontSize('44px')
                .setColor('#dc2626');
            }
            mashHint.setText(`連打！`).setVisible(true);

            this.addTimer(2600, () => {
              if (!finished) {
                pushOutPlayer();
              }
            });
          }
        } else {
          const progress = Math.min(1, tapCount / targetTaps);
          mashHint.setText(`連打！`);
          this.tweens.add({
            targets: mashHint,
            x: `random(${mashHint.x - 5},${mashHint.x + 5})`,
            y: `random(${mashHint.y - 5},${mashHint.y + 5})`,
            duration: 50,
            ease: 'Linear',
            repeat: -1
          });

          if (this.showdownPlayerHandObj) {
            this.showdownPlayerHandObj.y = 640 - progress * 220;
          }
          if (this.showdownEnemyHandObj) {
            this.showdownEnemyHandObj.y = 250 - progress * 160;
          }
          if (tapCount >= targetTaps) {
            pushOutEnemy();
          }
        }
      });

      // 最初の猶予（950ms以内に連打が始まらなければ押し出される）
      this.addTimer(950, () => {
        if (!isPushBattle && !finished) {
          pushOutPlayer();
        }
      });
    }

    createMirrorObject() {
      this.mirrorObj = this.add.container(330, 230);
      // this.mirrorObj = this.add.circle(330, 230, 30, "#FFF", 1)
      //   .setDepth(999);
    }

    // ------------------------------------------------------------------
    // 特殊ギミック：鏡割れ
    // ------------------------------------------------------------------
    triggerMirrorBreakWin() {
      sfx.breakGlass();
      this.cameras.main.shake(180, 0.012);
      this.handlePlayerChoice(HANDS.ROCK);
    }

    // ------------------------------------------------------------------
    // 特殊ギミック：野球選手のカメラ＆ビデオ判定
    // ------------------------------------------------------------------
    createBaseballCameras() {
      const leftCam = VisualFactory.createCameraVisual(this, 'left');
      leftCam.setPosition(84, 210).setDepth(15);

      const rightCam = VisualFactory.createCameraVisual(this, 'right');
      rightCam.setPosition(CONFIG.WIDTH - 84, 340).setDepth(15);

      this.camerasMap = { left: leftCam, right: rightCam };
    }

    breakBaseballCamera(side, hand) {
      sfx.breakGlass();
      const cam = this.camerasMap[side];
      if (!cam) return;
      cam.setAlpha(0.25);
      if (cam.recDot) cam.recDot.setVisible(false);

      let imgKey = '';
      if (hand === HANDS.ROCK) {
        imgKey = 'stone';
      }
      else if (hand === HANDS.PAPER) {
        imgKey = 'paper';
      }
      const effect = this.add.image(cam.x, cam.y, imgKey)
        .setOrigin(0.5)
        .setDepth(30);

      this.tweens.add({
        targets: effect,
        alpha: 0,
        duration: 700,
        onComplete: () => effect.destroy()
      });
    }

    playVideoReviewSequence(playerHand, bothBroken, callback) {
      const cx = CONFIG.WIDTH / 2,
        cy = CONFIG.HEIGHT / 2;

      this.addTimer(1000, () => {
        this.speechBubble.show('ちょっと待った！\nビデオ判定を要求します！', true);
        this.showdownPonTextObj.setScale(0);

        this.showdownTapCallback = () => {
          const noiseImages = [];
          this.showdownTapCallback = null;
          this.speechBubble.hide();

          const replayLabels = this.createReplayLabels();
          this.showdownContainer.add(replayLabels);

          if (bothBroken) {
            // カメラが両方壊れていて映らない：画面ノイズを表示
            if (this.textures.exists('noise_1')) {
              const noiseImg = this.add
                .image(cx, CONFIG.HEIGHT / 2, 'noise_1')
                .setAlpha(0.5);
              this.showdownContainer.add(noiseImg);
              replayLabels.forEach((label) => this.showdownContainer.bringToTop(label));
              if (this.showdownPonTextObj) {
                this.showdownContainer.bringToTop(this.showdownPonTextObj);
              }

              let noiseFrame = 1;
              const noiseTimer = this.time.addEvent({
                delay: 80,
                loop: true,
                callback: () => {
                  if (!noiseImg.active) return;
                  noiseFrame = (noiseFrame % 5) + 1;
                  const key = `noise_${noiseFrame}`;
                  if (this.textures.exists(key)) {
                    noiseImg.setTexture(key);
                  }
                }
              });
              this.activeTimers.push(noiseTimer);
              noiseImg.once('destroy', () => noiseTimer.remove(false));
              noiseImages.push(noiseImg);
              sfx.noise();
            }

            this.addTimer(3000, () => {
              noiseImages.forEach(img => img.destroy());
              replayLabels.forEach(label => label.destroy());
              callback(JankenJudge.getLosingHand(playerHand), RESULTS.WIN);
            });
          } else {
            // 敵の手がスロー再生のようにフェードインして勝ち手にすり替わる
            const riggedHand = JankenJudge.getWinningHand(playerHand);
            const oldEnemyHand = this.showdownEnemyHandObj;
            if (oldEnemyHand) {
              oldEnemyHand.destroy();
            }

            const newEnemyHand = VisualFactory.createHandVisual(this, riggedHand, 86);
            newEnemyHand.setPosition(cx, 250).setScale(0);
            this.showdownContainer.add(newEnemyHand);
            this.showdownEnemyHandObj = newEnemyHand;

            this.showdownPlayerHandObj.setScale(0);
            this.tweens.add({
              targets: this.showdownPlayerHandObj,
              scale: 1,
              duration: 3000,
              ease: 'Back.easeOut'
            });

            this.tweens.add({
              targets: newEnemyHand,
              scale: 1,
              duration: 3000,
              ease: 'Back.easeOut',
              onComplete: () => {
                replayLabels.forEach(obj => obj.destroy());
                callback(riggedHand, RESULTS.LOSE);
              }
            });
          }
        };
      });
    }

    createReplayLabels() {
      var texts = [];
      var gap = 0;
      var screenWidth = CONFIG.WIDTH;
      var y = CONFIG.HEIGHT / 2;

      // テキストを画面幅いっぱいに並べる
      var sample = this.add.text(0, y, "リプレイ中", {
        fontSize: "32px",
        color: "#ffffff",
        fontStyle: "bold",
        padding: { x: 10, y: 10 },
      });

      var pitch = sample.width + gap;
      sample.destroy();

      for (var i = 0; i < Math.ceil(screenWidth / pitch) + 2; i++) {
        var text = this.add.text(i * pitch, y, "リプレイ中", {
          fontSize: "32px",
          color: '#ef4444',
          backgroundColor: '#111827',
          fontStyle: "bold",
          padding: { x: 10, y: 10 },
        }).setOrigin(0, 0.5);

        texts.push(text);
      }

      // 左方向へループ移動
      this.tweens.add({
        targets: texts,
        x: "-=" + pitch,
        duration: 1500,
        ease: "Linear",
        repeat: -1
      });

      return texts;
    }

    // ------------------------------------------------------------------
    // 画面タップ・結果オーバーレイ・ヒント
    // ------------------------------------------------------------------
    handleScreenTap() {
      if (this.phase === PHASES.INTRO) {
        sfx.click();
        this.startObjectivePhase();
      } else if (this.phase === PHASES.OBJECTIVE) {
        sfx.click();
        this.clearTimers();
        this.objectiveBigText.setVisible(false);
        this.startSelectPhase();
      } else if (this.phase === PHASES.REACTION) {
        sfx.click();
        this.runJudgePhase(this.lastRoundResult);
      } else if (this.phase === PHASES.SELECT && this.preChantTapCallback) {
        sfx.click();
        this.preChantTapCallback();
      } else if (this.phase === PHASES.SHOWDOWN && this.showdownTapCallback) {
        sfx.click();
        this.showdownTapCallback();
      }
    }

    showResultOverlay(isWin) {
      this.phase = PHASES.GAME_OVER;
      const cx = CONFIG.WIDTH / 2;
      const cy = CONFIG.HEIGHT / 2;

      const overlay = this.add.container(0, 0).setDepth(60);
      const dim = this.add
        .rectangle(cx, cy, CONFIG.WIDTH, CONFIG.HEIGHT, 0x0f172a, 0.65)
        .setInteractive();

      const pw = 430;
      const ph = 360;
      const px = cx - pw / 2;
      const py = cy - ph / 2;
      const headerColor = isWin ? 0xf59e0b : 0xef4444;

      const panel = this.add.graphics();
      panel.fillStyle(0x0f172a, 0.3);
      panel.fillRoundedRect(px + 6, py + 10, pw, ph, 26);
      panel.fillStyle(0xffffff, 1);
      panel.fillRoundedRect(px, py, pw, ph, 26);
      panel.fillStyle(headerColor, 1);
      panel.fillRoundedRect(px, py, pw, 94, { tl: 26, tr: 26, bl: 0, br: 0 });
      panel.lineStyle(5, 0x1e293b, 1);
      panel.strokeRoundedRect(px, py, pw, ph, 26);

      const title = this.add
        .text(cx, py + 47, isWin ? 'YOU WIN!!' : 'YOU LOSE...', {
          fontSize: '44px',
          fontStyle: 'bold',
          color: isWin ? '#fef08a' : '#ffffff',
          stroke: '#1e293b',
          strokeThickness: 8,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      const sub = this.add
        .text(
          cx,
          cy - 26,
          isWin
            ? `${this.enemyConfig.name} を攻略した！`
            : `攻略失敗… もう一度挑戦しよう！`,
          {
            fontSize: '21px',
            fontStyle: 'bold',
            color: '#1e293b',
            fontFamily: CONFIG.FONT_FAMILY
          }
        )
        .setOrigin(0.5);

      overlay.add([dim, panel, title, sub]);

      const hasNext = isWin && this.enemyIndex + 1 < ENEMIES.length;
      const primaryLabel = isWin
        ? hasNext
          ? '次の敵へ！'
          : '全ステージ制覇！'
        : 'リトライ';

      const primaryBtn = VisualFactory.createButton(
        this,
        cx,
        cy + 46,
        270,
        58,
        primaryLabel,
        isWin ? 0x2563eb : 0xef4444,
        '#ffffff',
        { fontSize: '22px' }
      );
      primaryBtn.on('pointerup', () => {
        sfx.click();
        if (isWin) {
          if (hasNext) {
            this.scene.restart({ enemyIndex: this.enemyIndex + 1 });
          } else {
            this.scene.start('StageSelectScene');
          }
        } else {
          this.scene.restart({ enemyIndex: this.enemyIndex });
        }
      });

      const selectBtn = VisualFactory.createButton(
        this,
        cx,
        cy + 122,
        270,
        48,
        'ステージ選択へ',
        0x64748b,
        '#ffffff',
        { fontSize: '20px' }
      );
      selectBtn.on('pointerup', () => {
        sfx.click();
        this.scene.start('StageSelectScene');
      });

      overlay.add([primaryBtn, selectBtn]);

      if (isWin) {
        VisualFactory.createBurstParticles(this, cx, py + 47);
        sfx.stageClear();
      }
      else {
        sfx.stageFail();
      }
    }

    showHintModal() {
      if (this.hintModal) return;
      const cx = CONFIG.WIDTH / 2;
      const cy = CONFIG.HEIGHT / 2;

      const modal = this.add.container(0, 0).setDepth(80);
      const dim = this.add
        .rectangle(cx, cy, CONFIG.WIDTH, CONFIG.HEIGHT, 0x0f172a, 0.6)
        .setInteractive();

      const pw = 430;
      const ph = 280;
      const px = cx - pw / 2;
      const py = cy - ph / 2;

      const box = this.add.graphics();
      box.fillStyle(0x0f172a, 0.28);
      box.fillRoundedRect(px + 6, py + 10, pw, ph, 24);
      box.fillStyle(0xffffff, 1);
      box.fillRoundedRect(px, py, pw, ph, 24);
      box.fillStyle(0xf59e0b, 1);
      box.fillRoundedRect(px, py, pw, 62, { tl: 24, tr: 24, bl: 0, br: 0 });
      box.lineStyle(4, 0x1e293b, 1);
      box.strokeRoundedRect(px, py, pw, ph, 24);

      const title = this.add
        .text(cx, py + 31, '💡 攻略ヒント', {
          fontSize: '24px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#1e293b',
          strokeThickness: 5,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      const body = this.add
        .text(cx, cy + 2, this.enemyConfig.hintText, {
          fontSize: '20px',
          fontStyle: 'bold',
          color: '#1e293b',
          align: 'center',
          wordWrap: { width: 370 },
          lineSpacing: 8,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      const closeBtn = VisualFactory.createButton(this, cx, cy + 90, 170, 48, '閉じる', 0x475569, '#ffffff', {
        fontSize: '20px'
      });
      closeBtn.on('pointerup', () => {
        sfx.click();
        modal.destroy();
        this.hintModal = null;
      });

      modal.add([dim, box, title, body, closeBtn]);
      this.hintModal = modal;
    }
  }

  window.JD.BattleScene = BattleScene;
})();
