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

      // 左上ナビゲーション（戻る・ヒント）
      const backBtn = VisualFactory.createButton(this, 58, 42, 84, 38, '戻る', 0x6b7280);
      backBtn.setDepth(35);
      backBtn.on('pointerup', () => {
        sfx.click();
        this.clearTimers();
        this.scene.start('StageSelectScene');
      });

      const hintBtn = VisualFactory.createButton(this, 154, 42, 88, 38, 'ヒント', 0xf59e0b);
      hintBtn.setDepth(35);
      hintBtn.on('pointerup', () => {
        sfx.click();
        this.showHintModal();
      });

      // 右上HUD
      this.roundIndicator = new RoundIndicator(this, this.enemyConfig);

      // 敵キャラクター立ち絵
      this.enemyVisual = VisualFactory.createEnemyVisual(this, this.enemyConfig.id, 1.0);
      this.enemyVisual.setPosition(cx, 285);
      this.enemyVisual.setDepth(10);

      // 野球選手用カメラ等、敵固有オブジェクト初期化
      this.camerasMap = {};
      this.asariPlacard = null;
      this.isInitialGuuPhase = false;
      this.enemyBehavior.onBattleStart(this);

      // 掛け声・プロンプト・つぶやき
      this.chantJanText = this.add
        .text(cx - 70, 480, 'じゃん', {
          fontSize: '58px',
          fontStyle: 'bold',
          color: '#111827',
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5)
        .setAngle(-8)
        .setVisible(false)
        .setDepth(20);

      this.chantKenText = this.add
        .text(cx + 65, 550, 'けん！', {
          fontSize: '62px',
          fontStyle: 'bold',
          color: '#111827',
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5)
        .setAngle(-8)
        .setVisible(false)
        .setDepth(20);

      this.promptText = this.add
        .text(cx, 640, '手を選べ！', {
          fontSize: '32px',
          fontStyle: 'bold',
          color: '#dc2626',
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5)
        .setVisible(false)
        .setDepth(20);

      this.whisperText = this.add
        .text(cx, 420, '', {
          fontSize: '21px',
          fontStyle: 'bold',
          color: '#4f46e5',
          backgroundColor: '#eef2ff',
          padding: { x: 14, y: 8 },
          align: 'center',
          wordWrap: { width: 460 },
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5)
        .setVisible(false)
        .setDepth(22);

      // 入力制限時間バー
      this.timerBarBg = this.add
        .rectangle(cx, 682, 340, 12, 0xe5e7eb)
        .setVisible(false)
        .setDepth(20);
      this.timerBarFill = this.add
        .rectangle(cx - 170, 682, 340, 12, 0xef4444)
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

      // 目的表示用テキスト
      this.objectiveBigText = this.add
        .text(cx, 500, '', {
          fontSize: '46px',
          fontStyle: 'bold',
          color: '#dc2626',
          backgroundColor: '#fef2f2',
          padding: { x: 28, y: 18 },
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

      // フェーズ1開始
      this.startIntroPhase();
    }

    setupDropTargets() {
      const targets = [{ key: 'enemy', object: this.enemyVisual, radius: 115 }];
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

    startSelectPhase() {
      this.clearTimers();
      this.clearPlacard();
      this.phase = PHASES.SELECT;
      this.isRobotPostChoice = false;
      this.isInitialGuuPhase = false;
      this.preChantTapCallback = null;

      this.enemyVisual.setEnemyState('normal');
      this.enemyVisual.setVisible(true);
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
        sfx.chant();
        this.chantJanText.setVisible(true);
        this.enemyBehavior.onSelectPhaseStart(this, this.roundIndex);
      });

      // 「けん！」→ 入力受付開始
      this.addTimer(750, () => {
        if (this.phase !== PHASES.SELECT) return;
        sfx.chant();
        this.chantKenText.setVisible(true);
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
        sfx.chant();
        this.chantJanText.setText('最初は').setVisible(true);
      });

      this.addTimer(650, () => {
        if (this.phase !== PHASES.SELECT) return;
        sfx.chant();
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
        });
      } else if (wins === 1) {
        sayAndDo('これでどうじゃ？', () => {
          this.handButtons.setMysteryMode(true);
          this.addTimer(400, onProceedToJanken);
        });
      } else {
        sayAndDo('こうなったら最終魔法じゃ！', () => {
          this.handButtons.setMysteryMode(true);
          this.addTimer(350, () => {
            if (this.phase !== PHASES.SELECT) return;
            this.handButtons.shufflePositions(() => {
              this.addTimer(250, onProceedToJanken);
            });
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
      this.asariPlacard.setPosition(CONFIG.WIDTH / 2 + 130, 285).setDepth(16).setScale(0.5);
      this.tweens.add({
        targets: this.asariPlacard,
        scale: 1,
        duration: 200,
        ease: 'Back.easeOut'
      });
    }

    startCountdownBar(durationMs, onTimeout, expectedPhase = PHASES.SELECT, coyoteTime = JD.CONFIG.COYOTE_TIME_MS) {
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
      this.timerBarBg.setVisible(false);
      this.timerBarFill.setVisible(false);
      this.whisperText.setVisible(false);

      const cx = CONFIG.WIDTH / 2;
      const robotHand = this.enemyBehavior.getPreChosenHand();

      this.enemyVisual.setVisible(false);
      this.showdownContainer.removeAll(true);
      this.showdownContainer.setVisible(true);

      sfx.pon();

      const enemyHandVis = VisualFactory.createHandVisual(this, robotHand, 86);
      enemyHandVis.setPosition(cx, 250);
      const ponText = this.add
        .text(cx, 470, 'ポン！', {
          fontSize: '58px',
          fontStyle: 'bold',
          color: '#111827',
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5)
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
        this.handButtons.setVisible(false);
        this.chantJanText.setVisible(false);
        this.chantKenText.setVisible(false);
        this.promptText.setVisible(false);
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
      this.showdownContainer.removeAll(true);
      this.showdownContainer.setVisible(true);

      sfx.pon();

      const enemyHandVis = VisualFactory.createHandVisual(this, enemyHand, 86);
      enemyHandVis.setPosition(cx, 250);
      const ponText = this.add
        .text(cx, 470, 'ポン！', {
          fontSize: '58px',
          fontStyle: 'bold',
          color: '#111827',
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5)
        .setAngle(-6);
      const playerHandVis = VisualFactory.createHandVisual(this, playerHand, 86);
      playerHandVis.setPosition(cx, 690);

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
      let color = '#4b5563';

      if (finalResult === RESULTS.WIN) {
        label = '勝ち！';
        color = '#f59e0b';
        sfx.win();
      } else if (finalResult === RESULTS.LOSE) {
        label = '負け…';
        color = '#ef4444';
        sfx.lose();
      } else if (finalResult === 'TORINAOSHI') {
        label = '取り直し！';
        color = '#2563eb';
        sfx.draw();
      } else {
        sfx.draw();
      }

      if (this.showdownPonTextObj) {
        this.showdownPonTextObj
          .setText(label)
          .setColor(color)
          .setFontSize('54px')
          .setAlign('center')
          .setAngle(0);
      } else {
        const resText = this.add
          .text(cx, 470, label, {
            fontSize: '54px',
            fontStyle: 'bold',
            color,
            align: 'center',
            fontFamily: CONFIG.FONT_FAMILY
          })
          .setOrigin(0.5);
        this.showdownContainer.add(resText);
      }

      this.addTimer(1100, () => {
        if (this.phase === PHASES.SHOWDOWN) {
          this.startReactionPhase(finalResult);
        }
      });
    }

    // ------------------------------------------------------------------
    // 5. 敵リアクションフェーズ
    // ------------------------------------------------------------------
    startReactionPhase(finalResult) {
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
            mashHint.setText(`連打！ (0 / ${targetTaps})`).setVisible(true);

            this.addTimer(2600, () => {
              if (!finished) {
                pushOutPlayer();
              }
            });
          }
        } else {
          const progress = Math.min(1, tapCount / targetTaps);
          mashHint.setText(`連打！ (${tapCount} / ${targetTaps})`);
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

    breakBaseballCamera(side) {
      sfx.breakGlass();
      const cam = this.camerasMap[side];
      if (!cam) return;
      cam.setAlpha(0.25);
      if (cam.recDot) cam.recDot.setVisible(false);

      const boom = this.add
        .text(cam.x, cam.y, '💥破壊!', {
          fontSize: '24px',
          fontStyle: 'bold',
          color: '#ef4444',
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5)
        .setDepth(30);

      this.tweens.add({
        targets: boom,
        y: cam.y - 30,
        alpha: 0,
        duration: 700,
        onComplete: () => boom.destroy()
      });
    }

    playVideoReviewSequence(playerHand, bothBroken, callback) {
      const cx = CONFIG.WIDTH / 2;

      this.addTimer(1000, () => {
        this.speechBubble.show('ちょっと待った！\nビデオ判定を要求します！', false);

        this.addTimer(1300, () => {
          this.speechBubble.hide();

          const recLabel = this.add
            .text(30, 95, '● REC', {
              fontSize: '28px',
              fontStyle: 'bold',
              color: '#ef4444',
              backgroundColor: '#111827',
              padding: { x: 10, y: 4 },
              fontFamily: CONFIG.FONT_FAMILY
            })
            .setDepth(40);
          this.showdownContainer.add(recLabel);

          if (bothBroken) {
            // カメラが両方壊れていて映らない
            if (this.showdownPonTextObj) {
              this.showdownPonTextObj.setText('映像なし！？').setColor('#2563eb');
            }
            this.addTimer(900, () => {
              callback(JankenJudge.getLosingHand(playerHand), RESULTS.WIN);
            });
          } else {
            // 敵の手が勝ち手にすり替わる
            const riggedHand = JankenJudge.getWinningHand(playerHand);
            if (this.showdownEnemyHandObj) {
              this.showdownEnemyHandObj.destroy();
            }
            const newEnemyHand = VisualFactory.createHandVisual(this, riggedHand, 86);
            newEnemyHand.setPosition(cx, 250);
            this.showdownContainer.add(newEnemyHand);
            this.showdownEnemyHandObj = newEnemyHand;
            sfx.lose();

            this.addTimer(700, () => {
              callback(riggedHand, RESULTS.LOSE);
            });
          }
        });
      });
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
      }
    }

    showResultOverlay(isWin) {
      this.phase = PHASES.GAME_OVER;
      const cx = CONFIG.WIDTH / 2;
      const cy = CONFIG.HEIGHT / 2;

      const overlay = this.add.container(0, 0).setDepth(60);
      const dim = this.add
        .rectangle(cx, cy, CONFIG.WIDTH, CONFIG.HEIGHT, 0x000000, 0.6)
        .setInteractive();
      const panel = this.add.graphics();
      panel.fillStyle(0xffffff, 1);
      panel.fillRoundedRect(cx - 210, cy - 170, 420, 340, 24);

      const title = this.add
        .text(cx, cy - 85, isWin ? 'You Win!' : 'You Lose...', {
          fontSize: '50px',
          fontStyle: 'bold',
          color: isWin ? '#f59e0b' : '#ef4444',
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      const sub = this.add
        .text(
          cx,
          cy - 20,
          isWin
            ? `${this.enemyConfig.name} を攻略した！`
            : `攻略失敗… もう一度挑戦しよう！`,
          {
            fontSize: '20px',
            color: '#374151',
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
        cy + 55,
        260,
        58,
        primaryLabel,
        isWin ? 0x2563eb : 0xef4444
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
        cy + 128,
        260,
        48,
        'ステージ選択へ',
        0x6b7280
      );
      selectBtn.on('pointerup', () => {
        sfx.click();
        this.scene.start('StageSelectScene');
      });

      overlay.add([primaryBtn, selectBtn]);
    }

    showHintModal() {
      if (this.hintModal) return;
      const cx = CONFIG.WIDTH / 2;
      const cy = CONFIG.HEIGHT / 2;

      const modal = this.add.container(0, 0).setDepth(80);
      const dim = this.add
        .rectangle(cx, cy, CONFIG.WIDTH, CONFIG.HEIGHT, 0x000000, 0.55)
        .setInteractive();
      const box = this.add.graphics();
      box.fillStyle(0xffffff, 1);
      box.fillRoundedRect(cx - 210, cy - 130, 420, 260, 20);
      box.lineStyle(4, 0xf59e0b, 1);
      box.strokeRoundedRect(cx - 210, cy - 130, 420, 260, 20);

      const title = this.add
        .text(cx, cy - 82, '💡 攻略ヒント', {
          fontSize: '26px',
          fontStyle: 'bold',
          color: '#d97706',
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      const body = this.add
        .text(cx, cy - 10, this.enemyConfig.hintText, {
          fontSize: '20px',
          color: '#1f2937',
          align: 'center',
          wordWrap: { width: 360 },
          lineSpacing: 8,
          fontFamily: CONFIG.FONT_FAMILY
        })
        .setOrigin(0.5);

      const closeBtn = VisualFactory.createButton(this, cx, cy + 80, 160, 46, '閉じる', 0x4b5563);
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
