(function () {
  window.JD = window.JD || {};

  class BootScene extends Phaser.Scene {
    constructor() {
      super({ key: 'BootScene' });
    }

    create() {
      this.scene.start('TitleScene');
    }
  }

  window.JD.BootScene = BootScene;
})();
