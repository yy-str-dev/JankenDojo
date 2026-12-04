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
      introDialogue: 'おぬしはわしに勝つことはできん！',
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
      introDialogue: '拙者の忍法、見切れるかな…？',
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
      introDialogue: '……私はお前を映す鏡なり...',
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
      introDialogue: 'じゃんけんの勝率は50-50',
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
      introDialogue: '……。…… …… ……。',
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
      introDialogue: 'Bonjour ! Pour les trois premières fois,\n je tendrai la main vers le puits.',
      hintText: '井戸はグーとチョキを落とすが、パーには蓋をされる！',
      accentColor: 0x2563eb
    },
    {
      id: 'elementary_student',
      name: '小学生',
      totalRounds: 5,
      winType: WIN_TYPES.WIN_COUNT,
      targetCount: 1,
      objectiveText: '1回勝て！',
      introDialogue: 'ぼく、最強の「グーチョキパー」を\n編み出したんだ！絶対負けないよ！',
      hintText: '「じゃんけん」の前の「最初はグー」に注目！\nそのタイミングでパーを出してみよう！',
      accentColor: 0xf59e0b
    },
    {
      id: 'returned_scissorhands',
      name: '帰ってきたシザーハンズ',
      totalRounds: 5,
      winType: WIN_TYPES.WIN_STREAK,
      targetCount: 3,
      objectiveText: '3回連続で勝て！',
      introDialogue: 'お前が何を出すかはお見通しだ。',
      hintText: '両手がハサミではなくなっている…！\nよく見れば何を出してくるか分かるはず。',
      accentColor: 0xec4899
    },
    {
      id: 'asari',
      name: 'アサリさん',
      totalRounds: 5,
      winType: WIN_TYPES.WIN_COUNT,
      targetCount: 3,
      objectiveText: '3回勝て！',
      introDialogue: 'さあて、今日のじゃんけんは〜？\nこのプラカードに注目よ！',
      hintText: 'プラカードの手に「負ける手」を出してくるぞ。\n見せている手と同じ手を出せば勝てる！',
      accentColor: 0x10b981
    },
    {
      id: 'sumo_wrestler',
      name: '相撲取り',
      totalRounds: 5,
      winType: WIN_TYPES.WIN_COUNT,
      targetCount: 1,
      objectiveText: '1回勝て！',
      introDialogue: 'どすこい！土俵の上では\n力と技がすべてでごわす！',
      hintText: 'パーを出して相撲の立ち合いに持ち込め！\n押し出される前に画面を連打だ！',
      accentColor: 0xb45309
    },
    {
      id: 'wizard',
      name: '魔法使い',
      totalRounds: 5,
      winType: WIN_TYPES.WIN_COUNT,
      targetCount: 3,
      objectiveText: '3回勝て！',
      introDialogue: 'フォッフォッフォ…\nわしの幻惑魔法を見破れるかのう？',
      hintText: 'シャッフルや「？」に惑わされるな！\n魔法使いの予告をよく見て勝つ手を選べ！',
      accentColor: 0x7c3aed
    },
    {
      id: 'naked_man',
      name: '裸の男(ラスボス)',
      totalRounds: 5,
      winType: WIN_TYPES.WIN_COUNT,
      targetCount: 3,
      objectiveText: '3回勝て！',
      introDialogue: 'ついにここまで来たか…！\n余計な小細工はなしだ！真っ向勝負！',
      hintText: '特別なギミックは何もない！\n正々堂々じゃんけんで3回勝とう！',
      accentColor: 0xf97316
    }
  ];
})();
