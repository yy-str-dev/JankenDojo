(function () {
  window.JD = window.JD || {};
  const { HANDS, RESULTS } = window.JD;

  window.JD.JankenJudge = {
    /**
     * プレイヤー視点の勝敗を判定する
     * @param {string} playerHand
     * @param {string} enemyHand
     * @returns {'win'|'lose'|'draw'}
     */
    judge(playerHand, enemyHand) {
      if (playerHand === HANDS.NONE && enemyHand === HANDS.NONE) {
        return RESULTS.DRAW;
      }
      if (playerHand === HANDS.NONE) {
        return RESULTS.LOSE;
      }
      if (enemyHand === HANDS.NONE) {
        return RESULTS.WIN;
      }
      if (playerHand === enemyHand) {
        return RESULTS.DRAW;
      }

      // グーチョキパー（小学生専用）：どの手にも勝つ
      if (enemyHand === HANDS.GCP) {
        return RESULTS.LOSE;
      }
      if (playerHand === HANDS.GCP) {
        return RESULTS.WIN;
      }

      // 井戸（ピュイ）の特殊判定：グーとチョキに勝ち、パーに負ける
      if (enemyHand === HANDS.WELL) {
        return playerHand === HANDS.PAPER ? RESULTS.WIN : RESULTS.LOSE;
      }
      if (playerHand === HANDS.WELL) {
        return enemyHand === HANDS.PAPER ? RESULTS.LOSE : RESULTS.WIN;
      }

      // 通常のじゃんけん判定
      if (
        (playerHand === HANDS.ROCK && enemyHand === HANDS.SCISSORS) ||
        (playerHand === HANDS.SCISSORS && enemyHand === HANDS.PAPER) ||
        (playerHand === HANDS.PAPER && enemyHand === HANDS.ROCK)
      ) {
        return RESULTS.WIN;
      }

      return RESULTS.LOSE;
    },

    getWinningHand(hand) {
      switch (hand) {
        case HANDS.ROCK:
          return HANDS.PAPER;
        case HANDS.SCISSORS:
          return HANDS.ROCK;
        case HANDS.PAPER:
          return HANDS.SCISSORS;
        case HANDS.WELL:
          return HANDS.PAPER;
        default:
          return HANDS.ROCK;
      }
    },

    getLosingHand(hand) {
      switch (hand) {
        case HANDS.ROCK:
          return HANDS.SCISSORS;
        case HANDS.SCISSORS:
          return HANDS.PAPER;
        case HANDS.PAPER:
          return HANDS.ROCK;
        case HANDS.WELL:
          return HANDS.ROCK;
        default:
          return HANDS.SCISSORS;
      }
    }
  };
})();
