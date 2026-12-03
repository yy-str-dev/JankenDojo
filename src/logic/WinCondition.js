(function () {
  window.JD = window.JD || {};
  const { RESULTS, WIN_TYPES } = window.JD;

  window.JD.WinCondition = {
    /**
     * 現在のラウンド結果配列から、勝利・敗北・継続を判定する
     * @param {Object} enemyConfig
     * @param {Array<'win'|'lose'|'draw'>} roundResults
     * @returns {{ status: 'WIN'|'LOSE'|'CONTINUE', wins: number, loses: number, streak: number }}
     */
    evaluate(enemyConfig, roundResults) {
      const total = enemyConfig.totalRounds;
      const target = enemyConfig.targetCount;
      const played = roundResults.length;
      const remaining = Math.max(0, total - played);

      let wins = 0;
      let loses = 0;
      let currentStreak = 0;
      let maxStreak = 0;

      for (const res of roundResults) {
        if (res === RESULTS.WIN) {
          wins++;
          currentStreak++;
          if (currentStreak > maxStreak) maxStreak = currentStreak;
        } else if (res === RESULTS.LOSE) {
          loses++;
          currentStreak = 0;
        } else {
          // あいこで連勝リセット
          currentStreak = 0;
        }
      }

      let status = 'CONTINUE';

      switch (enemyConfig.winType) {
        case WIN_TYPES.WIN_COUNT:
          if (wins >= target) {
            status = 'WIN';
          } else if (wins + remaining < target) {
            status = 'LOSE';
          }
          break;

        case WIN_TYPES.WIN_STREAK:
          if (maxStreak >= target) {
            status = 'WIN';
          } else if (currentStreak + remaining < target) {
            status = 'LOSE';
          }
          break;

        case WIN_TYPES.LOSE_COUNT:
          if (loses >= target) {
            status = 'WIN';
          } else if (loses + remaining < target) {
            status = 'LOSE';
          }
          break;
      }

      return { status, wins, loses, streak: currentStreak };
    }
  };
})();
