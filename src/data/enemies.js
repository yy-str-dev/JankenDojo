(function () {
  window.JD = window.JD || {};
  const { WIN_TYPES } = window.JD;

  window.JD.ENEMIES = [
    {
      id: 'scissorhands',
      name: 'シザーハンズ',
      totalRounds: 5,
      winType: WIN_TYPES.WIN_COUNT,
      targetCount: 3,
      objectiveText: '3回勝て！',
      introDialogue: 'お前の手をこのハサミで\n切り刻んでやろう...！',
      hintText: '両手がハサミだ。出せる手は1つしかないはず。',
      accentColor: 0x3b82f6
    },
    {
      id: 'stubborn_old_man',
      name: '頑固おやじ',
      totalRounds: 5,
      winType: WIN_TYPES.WIN_STREAK,
      targetCount: 3,
      objectiveText: '3回連続で勝て！',
      introDialogue: 'わしの拳は一度決めたら\n絶対に曲げんぞ！',
      hintText: '1回目に出した手をよく覚えておこう。',
      accentColor: 0xd97706
    },
    {
      id: 'ninja',
      name: '忍者',
      totalRounds: 5,
      winType: WIN_TYPES.WIN_STREAK,
      targetCount: 3,
      objectiveText: '3回連続で勝て！',
      introDialogue: '拙者の忍法、見切れるかな…？\n耳を澄ませておくでござる。',
      hintText: '1回目の「じゃんけん」中のつぶやきに注目！',
      accentColor: 0x374151
    },
    {
      id: 'robot',
      name: 'ロボット',
      totalRounds: 5,
      winType: WIN_TYPES.WIN_COUNT,
      targetCount: 1,
      objectiveText: '1回勝て！',
      introDialogue: 'ピピピ…アナタノ手ヲ\n完全予測シマス。勝率0%デス。',
      hintText: '時間内に手を出さずに待ってみると…？',
      accentColor: 0x06b6d4
    },
    {
      id: 'mirror',
      name: '鏡',
      totalRounds: 5,
      winType: WIN_TYPES.WIN_COUNT,
      targetCount: 1,
      objectiveText: '1回勝て！',
      introDialogue: '……私はお前自身。\nお前と同じ手しか映さない……',
      hintText: '手を選ぶだけでなく、グーをドラッグして鏡にぶつけられるかも？',
      accentColor: 0x60a5fa
    },
    {
      id: 'baseball_player',
      name: '野球選手',
      totalRounds: 5,
      winType: WIN_TYPES.WIN_COUNT,
      targetCount: 1,
      objectiveText: '1回勝て！',
      introDialogue: '俺の試合には最新鋭の\nビデオ判定がついてるんだぜ！',
      hintText: '左右の監視カメラをグーとパーでドラッグして壊そう！',
      accentColor: 0xef4444
    },
    {
      id: 'restricted_janken',
      name: '限定じゃんけん',
      totalRounds: 3,
      winType: WIN_TYPES.WIN_COUNT,
      targetCount: 2,
      objectiveText: '2回勝て！',
      introDialogue: 'ルールはシンプル。\nグー・チョキ・パーは各1回のみだ！',
      hintText: '2回目の甘い誘いに乗るな！言われた手に勝つ手を出せ。',
      accentColor: 0x8b5cf6
    },
    {
      id: 'own_shadow',
      name: '自分の影',
      totalRounds: 5,
      winType: WIN_TYPES.WIN_COUNT,
      targetCount: 3,
      objectiveText: '3回勝て！',
      introDialogue: '……お前の影はお前の動きを\nワンテンポ遅れて追いかける……',
      hintText: '前のラウンドで自分が出した手を覚えておこう。',
      accentColor: 0x1f2937
    },
    {
      id: 'frenchman',
      name: 'フランス人',
      totalRounds: 5,
      winType: WIN_TYPES.WIN_COUNT,
      targetCount: 3,
      objectiveText: '3回勝て！',
      introDialogue: 'ボンジュール！フランスのじゃんけんには\n「井戸（ピュイ）」があるのサ！',
      hintText: '井戸はグーとチョキを落とすが、パーには蓋をされる！',
      accentColor: 0x2563eb
    }
  ];
})();
