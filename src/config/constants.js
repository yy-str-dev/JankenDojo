(function () {
  window.JD = window.JD || {};

  window.JD.CONFIG = {
    WIDTH: 540,
    HEIGHT: 960,
    BG_COLOR: '#fffbeb',
    FONT_FAMILY: '"Hiragino Maru Gothic ProN", "Rounded Mplus 1c", "Yu Gothic UI", "Meiryo", sans-serif',
    SELECT_TIME_LIMIT_MS: 3200, // 「けん！」の後の入力猶予
    ROBOT_POST_TIME_MS: 2000,    // ロボット戦・勝負フェーズでの後出し猶予
    COYOTE_TIME_MS: 500, // バーが終わってからの遊び時間
    PON_WAIT_TIME_MS: 1000
  };

  window.JD.HANDS = {
    ROCK: 'rock',
    SCISSORS: 'scissors',
    PAPER: 'paper',
    WELL: 'well',     // フランス人専用：井戸（ピュイ）
    GCP: 'gcp',       // 小学生専用：グーチョキパー
    NONE: 'none'      // 時間切れ・鏡割れなど手が出せない状態
  };

  window.JD.HAND_LABELS = {
    rock: 'グー',
    scissors: 'チョキ',
    paper: 'パー',
    well: '井戸',
    gcp: 'グーチョキパー',
    none: 'なし'
  };

  window.JD.RESULTS = {
    WIN: 'win',
    LOSE: 'lose',
    DRAW: 'draw'
  };

  window.JD.WIN_TYPES = {
    WIN_COUNT: 'WIN_COUNT',
    WIN_STREAK: 'WIN_STREAK',
    LOSE_COUNT: 'LOSE_COUNT'
  };

  window.JD.PHASES = {
    INTRO: 'INTRO',
    OBJECTIVE: 'OBJECTIVE',
    SELECT: 'SELECT',
    SHOWDOWN: 'SHOWDOWN',
    REACTION: 'REACTION',
    JUDGE: 'JUDGE',
    GAME_OVER: 'GAME_OVER'
  };
})();
