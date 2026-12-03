(function () {
  window.JD = window.JD || {};
  const { CONFIG, BootScene, TitleScene, StageSelectScene, BattleScene } = window.JD;

  const gameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: CONFIG.WIDTH,
    height: CONFIG.HEIGHT,
    backgroundColor: CONFIG.BG_COLOR,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [BootScene, TitleScene, StageSelectScene, BattleScene]
  };

  window.addEventListener('load', () => {
    window.JD.game = new Phaser.Game(gameConfig);
  });
})();
