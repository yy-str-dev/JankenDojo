(function () {
  window.JD = window.JD || {};
  const { HANDS, HAND_LABELS, RESULTS, JankenJudge } = window.JD;

  class BaseEnemyBehavior {
    constructor(config) {
      this.config = config;
    }

    onBattleStart(scene) { }

    onSelectPhaseStart(scene, roundIndex) { }

    hasPreChantFlow() {
      return false;
    }

    startPreChantFlow(scene, onProceed) {
      onProceed();
    }

    onBeforePlayerChoiceCommit(scene, playerHand, callback) {
      callback();
    }

    allowTimeoutChoice() {
      return false;
    }

    getDisabledHands() {
      return [];
    }

    getDraggableHands() {
      return [];
    }

    onHandDroppedOnTarget(scene, hand, targetKey) {
      return false;
    }

    decideEnemyHand(playerHand, roundIndex, context) {
      return HANDS.ROCK;
    }

    onBeforeJudgeDisplay(scene, playerHand, enemyHand, result, roundIndex, callback) {
      callback(enemyHand, result);
    }

    shouldForceLose() {
      return false;
    }

    getReactionDialogue(result, roundIndex, context) {
      if (result === RESULTS.WIN) return 'ぐぬぬ…やりおる！';
      if (result === RESULTS.LOSE) return 'ふっ、たわいないな！';
      return 'あいこか…次で決める！';
    }
  }

  // 1. シザーハンズ
  class ScissorhandsBehavior extends BaseEnemyBehavior {
    decideEnemyHand() {
      return HANDS.SCISSORS;
    }

    getReactionDialogue(result) {
      if (result === RESULTS.WIN) return 'ハサミが…！だが俺はチョキしか出せん！';
      if (result === RESULTS.LOSE) return 'ハサミで切り刻んでやったぜ！';
      return 'ハサミ同士の斬り合いだな！';
    }
  }

  // 2. 頑固おやじ
  class StubbornOldManBehavior extends BaseEnemyBehavior {
    constructor(config) {
      super(config);
      this.lockedHand = null;
      this.enemyLoseCount = 0;
    }

    decideEnemyHand(playerHand, roundIndex) {
      if (roundIndex === 0) {
        this.lockedHand =
          playerHand === HANDS.NONE
            ? HANDS.ROCK
            : JankenJudge.getWinningHand(playerHand);
        return this.lockedHand;
      }
      return this.lockedHand;
    }

    getReactionDialogue(result, roundIndex) {
      if (roundIndex === 0 && result === RESULTS.LOSE) {
        return 'はっはっは！わしの勝ちじゃ！\nこの手が最強に決まっておる！';
      }
      if (result === RESULTS.WIN) {
        this.enemyLoseCount++;
        if (this.enemyLoseCount === 1) return 'わしが負けるわけないだろう！';
        if (this.enemyLoseCount === 2) return 'この手が一番いいに決まっている！';
        return 'まだ負けておらんぞ！';
      }
      if (result === RESULTS.LOSE) {
        return 'ほれ見たことか！わしの手は絶対じゃ！';
      }
      return 'ふん、引き分けか。だが手は変えんぞ！';
    }
  }

  // 3. 忍者
  class NinjaBehavior extends BaseEnemyBehavior {
    constructor(config) {
      super(config);
      const pool = [HANDS.ROCK, HANDS.SCISSORS, HANDS.PAPER];
      this.sequence = [];
      for (let i = 0; i < 5; i++) {
        this.sequence.push(pool[Math.floor(Math.random() * pool.length)]);
      }
    }

    onSelectPhaseStart(scene, roundIndex) {
      const lostLastRound =
        roundIndex > 0 &&
        scene &&
        scene.roundResults &&
        (scene.roundResults[roundIndex - 1] === RESULTS.LOSE || scene.roundResults[roundIndex - 1] === RESULTS.DRAW);

      if (roundIndex === 0 || lostLastRound) {
        const textSeq = this.sequence.map((h) => HAND_LABELS[h]).join('…');
        scene.showWhisper(`（${textSeq} …）`);
      }
    }

    decideEnemyHand(playerHand, roundIndex) {
      return this.sequence[roundIndex % this.sequence.length];
    }

    getReactionDialogue(result) {
      if (result === RESULTS.WIN) return 'なっ…！拙者の術が見破られたか！？';
      if (result === RESULTS.LOSE) return 'ニンニン！忍法にかかったでござるな！';
      return 'むむ、互角でござるな！';
    }
  }

  // 4. ロボット
  class RobotBehavior extends BaseEnemyBehavior {
    constructor(config) {
      super(config);
      this.preChosenHand = null;
    }

    allowTimeoutChoice() {
      return true;
    }

    onSelectPhaseStart(scene, roundIndex) {
      const pool = [HANDS.ROCK, HANDS.SCISSORS, HANDS.PAPER];
      this.preChosenHand = pool[Math.floor(Math.random() * pool.length)];
    }

    getPreChosenHand() {
      return this.preChosenHand;
    }

    decideEnemyHand(playerHand, roundIndex, context) {
      if (context && context.isRobotPostChoice) {
        return this.preChosenHand;
      }
      return playerHand === HANDS.NONE
        ? HANDS.ROCK
        : JankenJudge.getWinningHand(playerHand);
    }

    getReactionDialogue(result, roundIndex, context) {
      if (result === RESULTS.WIN) {
        return 'エラー！エラー！\n後ダシハ想定外デス…！';
      }
      if (result === RESULTS.LOSE) {
        return '計算通リデス。アナタノ敗北デス。';
      }
      return '同値デシタ。再計算シマス。';
    }
  }

  // 5. 鏡
  class MirrorBehavior extends BaseEnemyBehavior {
    constructor(config) {
      super(config);
      this.mirrorBroken = false;
    }

    onBattleStart(scene) {
      scene.createMirrorObject();
    }

    getDraggableHands() {
      return [HANDS.ROCK];
    }

    onHandDroppedOnTarget(scene, hand, targetKey) {
      if (hand === HANDS.ROCK && targetKey === 'mirror' && !this.mirrorBroken) {
        this.mirrorBroken = true;
        scene.triggerMirrorBreakWin();
        return true;
      }
      return false;
    }

    decideEnemyHand(playerHand) {
      if (this.mirrorBroken) return HANDS.NONE;
      return playerHand;
    }

    getReactionDialogue(result) {
      if (this.mirrorBroken) return 'パリンッ！！\n（鏡が粉々に砕け散った！）';
      if (result === RESULTS.LOSE) return '……動かなければ何も映らない……';
      return '……鏡は現実を映す……';
    }
  }

  // 6. 野球選手
  class BaseballPlayerBehavior extends BaseEnemyBehavior {
    _playerHand;

    constructor(config) {
      super(config);
      this.leftCameraBroken = false;
      this.rightCameraBroken = false;
      this.usedCameraHands = [];
    }

    onBattleStart(scene) {
      scene.createBaseballCameras();
    }

    getDisabledHands() {
      return [...this.usedCameraHands];
    }

    getDraggableHands() {
      return [HANDS.ROCK, HANDS.PAPER].filter((hand) => !this.usedCameraHands.includes(hand));
    }

    onHandDroppedOnTarget(scene, hand, targetKey) {
      if (hand !== HANDS.ROCK && hand !== HANDS.PAPER) return false;
      if (this.usedCameraHands.includes(hand)) return false;

      if (targetKey === 'camera_left' && !this.leftCameraBroken) {
        this.leftCameraBroken = true;
        this.usedCameraHands.push(hand);
        scene.breakBaseballCamera('left', hand);
        scene.handButtons.setConfig(this.getDisabledHands(), this.getDraggableHands());
        return true;
      }
      if (targetKey === 'camera_right' && !this.rightCameraBroken) {
        this.rightCameraBroken = true;
        this.usedCameraHands.push(hand);
        scene.breakBaseballCamera('right', hand);
        scene.handButtons.setConfig(this.getDisabledHands(), this.getDraggableHands());
        return true;
      }
      return false;
    }

    decideEnemyHand(playerHand) {
      this._playerHand = playerHand;

      // 通常時はプレイヤーに負ける手を出しても、ビデオ判定で覆す
      if (playerHand === HANDS.NONE) return HANDS.ROCK;
      return JankenJudge.getLosingHand(playerHand);
    }

    onBeforeJudgeDisplay(scene, playerHand, enemyHand, result, roundIndex, callback) {
      if (result !== RESULTS.WIN) {
        callback(enemyHand, result);
        return;
      }

      const bothBroken = this.leftCameraBroken && this.rightCameraBroken;
      scene.playVideoReviewSequence(
        playerHand,
        bothBroken,
        (finalEnemyHand, finalResult) => {
          callback(finalEnemyHand, finalResult);
        }
      );
    }

    getReactionDialogue(result) {
      const bothBroken = this.leftCameraBroken && this.rightCameraBroken;

      if (this._playerHand == HANDS.NONE) {
        return '振りかぶって投げないのはボークだぜ！';
      }

      if (result === RESULTS.WIN && bothBroken) {
        return 'なにぃ！？カメラが壊れて\nビデオ判定ができないだと！？';
      }
      if (result === RESULTS.LOSE) {
        return 'ビデオ判定の結果、俺の勝ちだぜ！';
      }
      return 'いい勝負だな！だがカメラが見てるぜ！';
    }
  }

  // 7. 限定じゃんけん
  class RestrictedJankenBehavior extends BaseEnemyBehavior {
    constructor(config) {
      super(config);
      this._playerHand = null;
      this.playerUsed = [];
      this.baitHand = null;
      this.betrayedInRound2 = false;
    }

    getDisabledHands() {
      return this.playerUsed;
    }

    hasPreChantFlow() {
      return true;
    }

    startPreChantFlow(scene, onProceed) {
      if (scene.roundIndex === 1) {
        const all = [HANDS.ROCK, HANDS.SCISSORS, HANDS.PAPER];
        const remaining = all.filter((h) => !this.playerUsed.includes(h));
        // 残っている2手のうち、片方に勝つ手がもう片方に含まれる側を宣言する
        // 例: 残り[チョキ, パー] -> パーを宣言すれば、勝つ手はチョキ(残りにある)
        const [h1, h2] = remaining;
        if (JankenJudge.getWinningHand(h1) === h2) {
          this.baitHand = h1;
        } else {
          this.baitHand = h2;
        }
        scene.showPreChantSpeech(
          `引き分けにしよう。\n俺は【${HAND_LABELS[this.baitHand]}】を出す`,
          onProceed
        );
        return;
      }
      onProceed();
    }

    decideEnemyHand(playerHand, roundIndex) {
      this._playerHand = playerHand;

      if (playerHand !== HANDS.NONE && !this.playerUsed.includes(playerHand)) {
        this.playerUsed.push(playerHand);
      }

      if (roundIndex === 0) {
        // 1回目は必ずプレイヤーが勝つ
        return playerHand === HANDS.NONE
          ? HANDS.ROCK
          : JankenJudge.getLosingHand(playerHand);
      }

      if (roundIndex === 1) {
        if (playerHand === HANDS.NONE) {
          this.betrayedInRound2 = true;
          return HANDS.ROCK;
        }
        if (playerHand === this.baitHand) {
          // 宣言に従うと裏切って勝ち、次も確定負け
          this.betrayedInRound2 = true;
          return JankenJudge.getWinningHand(playerHand);
        }
        if (playerHand === JankenJudge.getWinningHand(this.baitHand)) {
          // 言われた手に勝つ手を出すとあいこになる
          return playerHand;
        }
        return JankenJudge.getWinningHand(playerHand);
      }

      // 3回目
      if (this.betrayedInRound2 || playerHand === HANDS.NONE) {
        return playerHand === HANDS.NONE
          ? HANDS.ROCK
          : JankenJudge.getWinningHand(playerHand);
      }
      return JankenJudge.getLosingHand(playerHand);
    }

    shouldForceLose() {
      return this._playerHand === HANDS.NONE;
    }

    getReactionDialogue(result, roundIndex) {
      if (this._playerHand === HANDS.NONE) {
        return 'おいおい...反則は即刻負けだぜ！';
      }
      if (roundIndex === 0 && result === RESULTS.WIN) {
        return 'くっ…1勝目はくれてやろう。';
      }
      if (roundIndex === 1) {
        if (this.betrayedInRound2) {
          return 'はっはっは！騙されたな！\nこれで次も俺の勝ちが確定だ！';
        }
        if (result === RESULTS.DRAW) {
          return 'チッ…俺の裏切りを読まれたか！';
        }
      }
      if (result === RESULTS.WIN) return 'まさか…俺の心理戦に勝つとは…！';
      return 'ルールを制する者が勝つのだ！';
    }
  }

  // 8. 自分の影
  class OwnShadowBehavior extends BaseEnemyBehavior {
    constructor(config) {
      super(config);
      this.lastPlayerHand = null;
    }

    decideEnemyHand(playerHand, roundIndex) {
      let enemyHand = HANDS.NONE;
      if (roundIndex > 0) {
        enemyHand = this.lastPlayerHand || HANDS.NONE;
      }
      this.lastPlayerHand = playerHand;
      return enemyHand;
    }

    getReactionDialogue(result, roundIndex) {
      if (roundIndex === 0) {
        return '（影はまだ形をなしていないようだ…）';
      }
      if (result === RESULTS.WIN) return '（どこかで見たことのある手だ…）';
      if (result === RESULTS.LOSE) return '（どこかで見たことのある手だ…）';
      return '（お前と同じ手を出した…）';
    }
  }

  // 9. フランス人
  class FrenchmanBehavior extends BaseEnemyBehavior {
    _playerHand;
    _enemyHand;

    constructor(config) {
      super(config);
      this._playerHand = null;
      this._enemyHand = null;
    }

    decideEnemyHand(playerHand, roundIndex, context) {
      const pool = [HANDS.ROCK, HANDS.SCISSORS, HANDS.PAPER];

      if (roundIndex >= 2) {
        this._enemyHand = HANDS.WELL;

        return HANDS.WELL;
      }

      this._enemyHand = pool[Math.floor(Math.random() * pool.length)];

      return this._enemyHand;
    }

    getReactionDialogue(result, roundIndex) {
      if (this._enemyHand === HANDS.WELL) {
        if (result === RESULTS.WIN) {
          return "Quoi ?! Couvert par du papier ?! C'est pas juste...";
        } else if (result === RESULTS.LOSE) {
          return "Hop !Le puits ne perd que contre la feuille.";
        }
      }
      else {
        if (result === RESULTS.WIN) {
          return "Zut... Ce n'était qu'un échauffement.";
        } else if (result === RESULTS.LOSE) {
          return "Magnifique ! Bien sûr, j'ai gagné !";
        }
      }

      return "Égalité ! On recommence, mon ami.";
    }
  }

  // 10. 小学生
  class ElementaryStudentBehavior extends BaseEnemyBehavior {
    hasPreChantFlow() {
      return true;
    }

    startPreChantFlow(scene, onProceed) {
      scene.runElementaryInitialGuuFlow(onProceed);
    }

    decideEnemyHand(playerHand, roundIndex, context) {
      if (context && context.isInitialGuuPhase) {
        return HANDS.ROCK;
      }
      return HANDS.GCP;
    }

    getReactionDialogue(result) {
      if (result === RESULTS.WIN) {
        return 'えっ！？「最初はグー」で\nパーを出すなんてズルいよ〜！';
      }
      if (result === RESULTS.LOSE) {
        return 'やったー！ぼくの「グーチョキパー」\n最強でしょ！';
      }
      return 'もう一回だ！';
    }
  }

  // 11. 帰ってきたシザーハンズ
  class ReturnedScissorhandsBehavior extends BaseEnemyBehavior {
    decideEnemyHand() {
      return HANDS.PAPER;
    }

    getReactionDialogue(result) {
      if (result === RESULTS.WIN) return 'ばかな…！この手が見切られただと！？';
      if (result === RESULTS.LOSE) return 'ふっ…お前の手はすべてお見通しだ！';
      return 'なに！？同じ手だと…！？';
    }
  }

  // 12. アサリさん
  class AsariBehavior extends BaseEnemyBehavior {
    constructor(config) {
      super(config);
      this.placardHand = HANDS.ROCK;
    }

    onSelectPhaseStart(scene) {
      const pool = [HANDS.ROCK, HANDS.SCISSORS, HANDS.PAPER];
      this.placardHand = pool[Math.floor(Math.random() * pool.length)];
      scene.showAsariPlacard(this.placardHand);
    }

    decideEnemyHand() {
      return JankenJudge.getLosingHand(this.placardHand);
    }

    getReactionDialogue(result) {
      if (result === RESULTS.WIN) return 'あら〜！やられちゃったわ！';
      if (result === RESULTS.LOSE) return 'うふふ！\nプラカードに引っかかったわね！';
      return 'あらあら、おんなじ手になっちゃった！';
    }
  }

  // 13. 相撲取り
  class SumoWrestlerBehavior extends BaseEnemyBehavior {
    _isJankenPaper;

    constructor(config) {
      super(config);
      this._isJankenPaper = false;
    }

    decideEnemyHand(playerHand) {
      if (playerHand === HANDS.NONE) return HANDS.NONE;
      if (playerHand === HANDS.PAPER) {
        this._isJankenPaper = true;
        return HANDS.PAPER;
      }

      return JankenJudge.getWinningHand(playerHand);
    }

    onBeforeJudgeDisplay(scene, playerHand, enemyHand, result, roundIndex, callback) {
      if (playerHand === HANDS.NONE) {
        scene.playSumoTorinaoshiSequence(() => {
          callback(HANDS.NONE, 'TORINAOSHI');
        });
        return;
      }
      if (playerHand === HANDS.PAPER && enemyHand === HANDS.PAPER) {
        scene.playSumoPushSequence((finalResult) => {
          callback(HANDS.PAPER, finalResult);
        });
        return;
      }
      callback(enemyHand, result);
    }

    getReactionDialogue(result) {
      if (result === RESULTS.WIN) {
        return 'ごっつぁんです…！\n見事な押し出しでごわす！';
      }
      if (result === RESULTS.LOSE) {
        if (this._isJankenPaper) {
          return 'どすこい！\n土俵の外へ出てしまったでごわすな！';
        }
        else {
          return 'どすこい！\n一本取ったでごわす！';
        }
      }
      if (result === 'TORINAOSHI') {
        return '待ったなし！\n気合いを入れ直して取り直しでごわす！';
      }
      return 'もう一番でごわす！';
    }
  }

  // 14. 魔法使い
  class WizardBehavior extends BaseEnemyBehavior {
    constructor(config) {
      super(config);
      this.announcedHand = HANDS.ROCK;
      this.currentWins = 0;
    }

    hasPreChantFlow() {
      return true;
    }

    startPreChantFlow(scene, onProceed) {
      this.currentWins = scene.getWinCount();
      scene.runWizardMagicFlow(this.currentWins, onProceed);
    }

    onSelectPhaseStart(scene) {
      const pool = [HANDS.ROCK, HANDS.SCISSORS, HANDS.PAPER];
      this.announcedHand = pool[Math.floor(Math.random() * pool.length)];
      scene.showWizardHandOrbit(this.announcedHand);
    }

    onBeforePlayerChoiceCommit(scene, playerHand, callback) {
      if (this.currentWins >= 1 && playerHand !== HANDS.NONE) {
        scene.revealWizardMysteryHands(callback);
        return;
      }
      callback();
    }

    decideEnemyHand() {
      return this.announcedHand;
    }

    getReactionDialogue(result) {
      if (result === RESULTS.WIN) return 'ぬうっ…！わしの魔法が見破られたか！';
      if (result === RESULTS.LOSE) return 'フォッフォッフォ！\n幻惑魔法にかかったのう！';
      return 'ふむ、引き分けか。\n次はもっと難しい魔法じゃ！';
    }
  }

  // 15. 裸の男(ラスボス)
  class NakedManBehavior extends BaseEnemyBehavior {
    decideEnemyHand() {
      const pool = [HANDS.ROCK, HANDS.SCISSORS, HANDS.PAPER];
      return pool[Math.floor(Math.random() * pool.length)];
    }

    getReactionDialogue(result) {
      if (result === RESULTS.WIN) return 'ぐおおっ！見事な一撃だ…！';
      if (result === RESULTS.LOSE) return 'はっはっは！これが真っ向勝負の力だ！';
      return 'いいぞ！魂がぶつかり合っているな！';
    }
  }

  window.JD.createEnemyBehavior = function (enemyConfig) {
    switch (enemyConfig.id) {
      case 'scissorhands':
        return new ScissorhandsBehavior(enemyConfig);
      case 'stubborn_old_man':
        return new StubbornOldManBehavior(enemyConfig);
      case 'ninja':
        return new NinjaBehavior(enemyConfig);
      case 'robot':
        return new RobotBehavior(enemyConfig);
      case 'mirror':
        return new MirrorBehavior(enemyConfig);
      case 'baseball_player':
        return new BaseballPlayerBehavior(enemyConfig);
      case 'restricted_janken':
        return new RestrictedJankenBehavior(enemyConfig);
      case 'own_shadow':
        return new OwnShadowBehavior(enemyConfig);
      case 'frenchman':
        return new FrenchmanBehavior(enemyConfig);
      case 'elementary_student':
        return new ElementaryStudentBehavior(enemyConfig);
      case 'returned_scissorhands':
        return new ReturnedScissorhandsBehavior(enemyConfig);
      case 'asari':
        return new AsariBehavior(enemyConfig);
      case 'sumo_wrestler':
        return new SumoWrestlerBehavior(enemyConfig);
      case 'wizard':
        return new WizardBehavior(enemyConfig);
      case 'naked_man':
        return new NakedManBehavior(enemyConfig);
      default:
        return new BaseEnemyBehavior(enemyConfig);
    }
  };
})();
