import type { StoryTale } from './types.ts';

/**
 * Classic Vietnamese children's stories catalog — Part 1 (tr-01 to tr-12).
 * Carefully proofread with child-friendly glossaries, morals, and comprehension questions.
 */
export const STORY_TALES_PART_1: readonly StoryTale[] = [
  {
    id: 'tr-01',
    storyNumber: 1,
    title: 'Trăm trứng nở trăm con',
    subtitle: 'Truyền thuyết Lạc Long Quân và nàng Âu Cơ',
    theme: 'truyen_thuyet',
    themeLabel: 'Truyền thuyết & Anh hùng',
    audioKey: 'stories/tr-01',
    illustrationKey: 'story-tr-01',
    targetRimes: ['ưng', 'iên', 'ươc'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Cách đây rất lâu đời, có Lạc Long Quân thuộc dòng dõi rồng ở dưới biển, sức khỏe lạ kì. Lạc Long Quân đã từng trừ các loài thủy quái, hồ tinh hung dữ và dạy cho dân biết làm nhà, cày cấy. Dân cảm ơn công đức ấy, dựng cho Lạc Long Quân một tòa cung điện lộng lẫy dưới đáy biển.',
          'Một hôm, nhân một chuyến đi chơi xa thăm phong cảnh đất nước, Lạc Long Quân gặp nàng Âu Cơ, thuộc dòng dõi tiên ở trên trời, đẹp người, đẹp nết. Âu Cơ mến phục tài và đức của Lạc Long Quân. Thế là hai người kết duyên vợ chồng.',
          'Chẳng bao lâu, Âu Cơ có mang, đẻ ra một bọc trứng. Bảy ngày sau, cái bọc ấy nở ra một trăm người con xinh đẹp.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Năm tháng trôi qua, cả nhà sống đầm ấm. Nhưng Lạc Long Quân vẫn nhớ biển, bèn hóa thành rồng bay lên mây xuôi về phía đông. Âu Cơ và đàn con ở lại. Vợ nhớ chồng, con nhớ bố, họ bèn trèo lên đỉnh núi cao gọi Lạc Long Quân trở về.',
          'Lạc Long Quân lại từ biển lên núi, gặp Âu Cơ. Hai người bàn với nhau: “Rồng với Tiên là hai dòng dõi quen sống ở hai vùng khác nhau, ta nên chia đôi đàn con, một nửa theo mẹ lên núi, một nửa theo bố xuống biển. Khi nào gặp nguy biến thì báo cho nhau biết để cứu giúp nhau, chứ đừng quên nhau.”',
          'Thế là hai người cùng hai bầy con chia tay nhau. Kẻ lên rừng vỡ hoang trồng lúa, kẻ xuống biển đánh cá làm ăn. Cuộc sống mỗi ngày một ấm no hạnh phúc. Riêng người con trai cả ở lại đất Phong Châu, được lên làm vua nước Văn Lang. Ấy là vua Hùng thứ nhất. Rồi mười tám đời vua Hùng kế tiếp nhau trị vì, mở mang bờ cõi, dân càng giàu, nước càng mạnh.',
          'Đó là câu chuyện “Trăm trứng nở trăm con”. Do câu chuyện này mà dân tộc Việt Nam, từ miền ngược xuống miền xuôi, từ miền Bắc vào miền Nam đều tự cho mình là “Con Rồng cháu Tiên”, cùng được sinh ra từ một bọc trứng.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Thủy quái',
        meaning: 'Quái vật hung dữ sống ở dưới nước, theo trí tưởng tượng của người xưa.',
      },
      {
        word: 'Hồ tinh',
        meaning: 'Giống cáo sống rất lâu năm trở thành yêu quái hung ác trong truyện cổ.',
      },
    ],
    moral:
      'Người Việt Nam mình cùng chung nguồn gốc “Con Rồng cháu Tiên”, sinh ra từ một bọc trứng. Bé hãy luôn tự hào về quê hương, yêu thương và đoàn kết giúp đỡ mọi người nhé!',
    questions: [
      {
        id: 'q-tr01-1',
        kind: 'comprehension',
        prompt: 'Lạc Long Quân và nàng Âu Cơ đã chia đàn con đi những đâu?',
        options: [
          {
            label: 'Một nửa theo mẹ lên núi, một nửa theo bố xuống biển',
            correct: true,
            explanation: 'Chính xác! Rồng và Tiên quen sống ở hai vùng khác nhau nên hai người chia đôi đàn con để mở mang khắp đất nước.',
          },
          {
            label: 'Cả một trăm người con cùng ở lại dưới đáy biển',
            correct: false,
            explanation: 'Bé đọc lại đoạn hai nhé, hai vợ chồng đã bàn nhau chia đôi đàn con đấy!',
          },
          {
            label: 'Cả gia đình cùng bay lên sống ở trên trời',
            correct: false,
            explanation: 'Không phải trên trời đâu bé ơi, một nửa lên núi và một nửa xuống biển đó!',
          },
        ],
        hint: 'Xem lời bàn bạc của Lạc Long Quân và Âu Cơ ở phần 2 nhé!',
      },
      {
        id: 'q-tr01-2',
        kind: 'comprehension',
        prompt: 'Người con trai cả ở lại đất Phong Châu đã trở thành ai?',
        options: [
          {
            label: 'Vua Hùng thứ nhất của nước Văn Lang',
            correct: true,
            explanation: 'Giỏi lắm! Người con trai cả lên làm vua Hùng thứ nhất, mở đầu cho mười tám đời vua Hùng.',
          },
          {
            label: 'Người đánh cá giỏi nhất ngoài biển khơi',
            correct: false,
            explanation: 'Người con trai cả ở lại đất Phong Châu để làm vua đó bé ơi!',
          },
          {
            label: 'Sứ giả đi khắp các vùng núi cao',
            correct: false,
            explanation: 'Bé xem lại đoạn nói về đất Phong Châu và nước Văn Lang nhé!',
          },
        ],
        hint: 'Tìm câu nói về người con trai cả ở lại đất Phong Châu nhé!',
      },
    ],
  },
  {
    id: 'tr-02',
    storyNumber: 2,
    title: 'Dê con nghe lời mẹ',
    subtitle: 'Đàn dê con thông minh không mở cửa cho chó sói',
    theme: 'loai_vat',
    themeLabel: 'Thế giới Loài vật',
    audioKey: 'stories/tr-02',
    illustrationKey: 'story-tr-02',
    targetRimes: ['oan', 'ưa', 'ơi'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Dê mẹ có một đàn con. Sắp đi kiếm cỏ, Dê mẹ gọi các con đến dặn:',
          '– Các con ơi, mẹ đi vắng, các con phải đóng cửa cho cẩn thận. Nếu có ai lạ gọi cửa, các con không được mở nhé!',
          'Dê mẹ đi rồi, Dê con đóng chặt cửa, đợi mẹ. Một lát, Dê mẹ về, vừa gọi cửa vừa hát:',
          '“Các con ngoan ngoãn,\nMau mở cửa ra,\nMẹ đã về nhà,\nCho các con bú!”',
          'Dê con nghe tiếng mẹ, liền mở cửa để mẹ vào. Dê mẹ cho con bú xong, lại đi và dặn con đóng cửa chờ mẹ.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Một con chó sói nghe tiếng Dê mẹ hát. Đợi Dê mẹ đi rồi, nó rón rén đến trước cửa, vừa gõ cửa vừa hát:',
          '“Các con ngoan ngoãn,\nMau mở cửa ra,\nMẹ đã về nhà,\nCho các con bú!”',
          'Dê con trả lời:',
          '– Chúng ta nghe ra rồi, chúng ta nghe ra rồi, mày không phải là mẹ chúng ta. Mẹ chúng ta hát hay cơ, không ồm ồm như giọng mày đâu. Chúng ta không mở cửa đâu! Không mở cửa cho mày đâu!',
          'Sói ta đợi một lúc, lại gõ cửa lần nữa, nhưng cũng chẳng ăn thua gì, đành cúp đuôi lủi mất.',
        ],
      },
      {
        number: 3,
        paragraphs: [
          'Dê mẹ lại về và hát:',
          '“Các con ngoan ngoãn,\nMau mở cửa ra,\nMẹ đã về nhà,\nCho các con bú!”',
          'Nghe đúng tiếng mẹ, đàn Dê con tranh nhau mở cửa, rồi tíu ta tíu tít kể lại cho mẹ nghe:',
          '– Mẹ ơi, lúc mẹ đi vắng, chó sói đến đây, nhưng chúng con không mở cửa.',
          'Dê mẹ xoa đầu các con khen:',
          '– Các con biết vâng lời mẹ, thế là ngoan. Nếu các con mở cửa thì chó sói vào ăn thịt các con rồi.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Rón rén',
        meaning: 'Bước đi thật khẽ, nhẹ nhàng để không phát ra tiếng động.',
      },
      {
        word: 'Tíu ta tíu tít',
        meaning: 'Nói chuyện ríu rít, tranh nhau kể thật vui vẻ.',
      },
    ],
    moral:
      'Cha mẹ luôn yêu thương và căn dặn những điều tốt đẹp để bảo vệ chúng mình. Khi ở nhà, bé nhớ vâng lời cha mẹ và đừng mở cửa cho người lạ nhé!',
    questions: [
      {
        id: 'q-tr02-1',
        kind: 'comprehension',
        prompt: 'Vì sao đàn Dê con nhận ra con vật gọi cửa ở phần 2 là chó sói?',
        options: [
          {
            label: 'Vì giọng sói ồm ồm, không hát hay như giọng Dê mẹ',
            correct: true,
            explanation: 'Đúng rồi! Đàn Dê con lắng nghe rất tinh nên nhận ra ngay giọng ồm ồm của chó sói.',
          },
          {
            label: 'Vì chó sói quên mất lời bài hát của Dê mẹ',
            correct: false,
            explanation: 'Chó sói nhớ đúng lời bài hát đấy, nhưng giọng của nó nghe rất khác mẹ Dê!',
          },
          {
            label: 'Vì chó sói không biết gõ cửa',
            correct: false,
            explanation: 'Chó sói có gõ cửa, nhưng đàn Dê con nhận ra nhờ giọng hát cơ!',
          },
        ],
        hint: 'Đọc lại câu trả lời của đàn Dê con với chó sói ở phần 2 nhé!',
      },
      {
        id: 'q-tr02-2',
        kind: 'comprehension',
        prompt: 'Khi Dê mẹ về nghe kể chuyện, Dê mẹ đã khen đàn con điều gì?',
        options: [
          {
            label: 'Khen các con ngoan vì biết vâng lời mẹ, không mở cửa cho người lạ',
            correct: true,
            explanation: 'Tuyệt vời! Nhờ biết vâng lời mẹ, đàn Dê con đã an toàn trước chó sói.',
          },
          {
            label: 'Khen các con hát hay hơn cả chó sói',
            correct: false,
            explanation: 'Dê mẹ xoa đầu khen các con biết vâng lời mẹ đấy bé ạ!',
          },
          {
            label: 'Khen các con biết tự đi kiếm cỏ ngoài đồng',
            correct: false,
            explanation: 'Đàn Dê con ở nhà đợi mẹ chứ chưa đi kiếm cỏ đâu bé ơi!',
          },
        ],
        hint: 'Xem lời khen của Dê mẹ ở cuối phần 3 nhé!',
      },
    ],
  },
  {
    id: 'tr-03',
    storyNumber: 3,
    title: 'Từ hai bàn tay',
    subtitle: 'Sự tích quả dưa hấu của Mai An Tiêm',
    theme: 'truyen_thuyet',
    themeLabel: 'Truyền thuyết & Anh hùng',
    audioKey: 'stories/tr-03',
    illustrationKey: 'story-tr-03',
    targetRimes: ['ay', 'iên', 'ao'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Ngày xưa, có một người tên là Mai An Tiêm làm ăn chăm chỉ, lại biết nhiều nghề. An Tiêm được nhà vua yêu mến, nhận làm con nuôi.',
          'Một hôm, trong bữa tiệc thết khách, An Tiêm chỉ vào các thứ trong nhà, vui vẻ nói:',
          '– Tất cả những thứ này đều do tay tôi làm ra.',
          'Một viên quan trong triều vốn ghen ghét An Tiêm bèn về tâu với vua. Vua đùng đùng nổi giận nói: “Do bàn tay nó làm ra cả, vậy để xem nó sống ra sao với hai bàn tay ấy!”',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Sau đó, An Tiêm bị vua đày đến một đảo hoang. Thấy trước mặt là bãi cát mịt mù không một bóng người, núi rừng hoang vắng, vợ An Tiêm sợ hãi khóc nức nở:',
          '– Thế này thì vợ chồng ta chết đói mất thôi!',
          'An Tiêm bảo vợ:',
          '– Còn hai bàn tay, ta còn sống được.',
          'Nói rồi, An Tiêm bắt tay làm ngay mọi việc.',
          'An Tiêm uốn cung, vót tên để bắn chim làm thức ăn hằng ngày; dựng nhà đã có tre, gỗ, cỏ gianh trong rừng. An Tiêm lấy gỗ đóng cho vợ một cái khung cửi. Vợ An Tiêm tước cỏ cói phơi khô để dệt thành vải may quần áo.',
          'Một hôm, nghe tiếng chim kêu ngoài bãi, hai vợ chồng ra xem thì thấy một đàn chim đang nhả những hạt đen đen trên mặt cát. An Tiêm lấy hạt đem trồng trong vườn, bụng nghĩ thầm: “Thứ quả này chắc là lành, chim ăn được ắt người cũng ăn được.”',
          'Quả nhiên ít lâu sau, hạt mọc thành cây rồi đâm hoa kết quả. Quả có vỏ màu xanh thẫm nhưng khi chín, bổ ra thấy ruột đỏ, cùi trắng, hạt đen nhánh. Ăn thấy ngọt và mát. Đó là giống dưa đỏ ngày nay.',
          'Một hôm, nhân mùa hái quả, An Tiêm khắc tên mình vào quả dưa rồi thả xuống biển, nhờ sóng biển đưa vào đất liền. Một người dân nhặt được đem dâng vua. Vua biết An Tiêm vẫn còn sống trên đảo vắng, nghĩ thầm: “An Tiêm đã nói đúng: tất cả mọi của cải đều do hai bàn tay làm ra”. Vua cho phép vợ chồng Mai An Tiêm được trở về đất liền.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Đày',
        meaning: 'Đưa đến một nơi xa xôi, vắng vẻ và nhiều khó khăn để chịu phạt.',
      },
      {
        word: 'Đảo hoang',
        meaning: 'Hòn đảo nằm giữa biển chưa có người sinh sống.',
      },
    ],
    moral:
      'Nhờ đôi bàn tay chăm chỉ và không chịu đầu hàng khó khăn, vợ chồng Mai An Tiêm đã tạo nên cuộc sống ấm no ngay trên đảo hoang. Chỉ cần siêng năng lao động, chúng mình sẽ làm nên thật nhiều điều kì diệu!',
    questions: [
      {
        id: 'q-tr03-1',
        kind: 'comprehension',
        prompt: 'Trên đảo hoang, Mai An Tiêm đã tìm thấy hạt giống quả dưa đỏ bằng cách nào?',
        options: [
          {
            label: 'Nhặt những hạt đen do đàn chim nhả lại trên bãi cát đem về trồng',
            correct: true,
            explanation: 'Chuẩn luôn! An Tiêm thấy đàn chim ăn hạt nên tin rằng thứ quả ấy lành, bèn đem trồng và thu được quả dưa ruột đỏ ngọt mát.',
          },
          {
            label: 'Nhờ người dân từ đất liền chèo thuyền mang hạt giống ra tặng',
            correct: false,
            explanation: 'Trên đảo hoang không một bóng người đâu bé ơi, hãy xem đàn chim ngoài bãi cát nhé!',
          },
          {
            label: 'Mang sẵn hạt giống trong túi áo từ khi rời kinh thành',
            correct: false,
            explanation: 'Bé đọc lại đoạn nghe tiếng chim kêu ngoài bãi cát nhé!',
          },
        ],
        hint: 'Đoạn giữa phần 2 kể về một đàn chim ngoài bãi cát đó bé!',
      },
      {
        id: 'q-tr03-2',
        kind: 'comprehension',
        prompt: 'An Tiêm đã làm gì để tin tức của mình đến được với nhà vua?',
        options: [
          {
            label: 'Khắc tên mình vào quả dưa rồi thả xuống biển cho sóng đưa vào đất liền',
            correct: true,
            explanation: 'Chính xác! Nhờ quả dưa khắc tên trôi vào bờ, nhà vua biết An Tiêm vẫn sống tốt và đón hai vợ chồng trở về.',
          },
          {
            label: 'Đóng một chiếc thuyền thật lớn để tự chèo về cung điện',
            correct: false,
            explanation: 'An Tiêm không tự chèo về mà nhờ sóng biển mang quả dưa khắc tên vào đất liền đấy!',
          },
          {
            label: 'Nhờ đàn chim bay về báo tin cho nhà vua',
            correct: false,
            explanation: 'An Tiêm khắc tên lên quả dưa rồi thả xuống biển cơ bé ạ!',
          },
        ],
        hint: 'Xem đoạn cuối của câu chuyện nhé!',
      },
    ],
  },
  {
    id: 'tr-04',
    storyNumber: 4,
    title: 'Núi cười',
    subtitle: 'Người em chăm đọc sách và ngọn núi già biết cười',
    theme: 'tri_khon',
    themeLabel: 'Trí khôn & Chăm chỉ',
    audioKey: 'stories/tr-04',
    illustrationKey: 'story-tr-04',
    targetRimes: ['ươi', 'ang', 'ach'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Ngày xưa, ở một bản nọ có hai anh em. Anh thì ham chơi, em thì chăm học, chăm làm.',
          'Khi bố mẹ chết đi, người anh chia gia tài:',
          '– Nhà cửa ruộng đất phần anh. Sách vở phần em.',
          '– Vâng ạ!',
          '– Đàn trâu bò phải đi theo ruộng đất để cày bừa. Con chó và con mèo thì cho em.',
          '– Vâng ạ!',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Thế là người em ra chân núi làm nhà ở, vỡ đất hoang thành ruộng. Làm việc rất vất vả nhưng sáng nào người em cũng chăm chỉ đọc sách một lúc. Tiếng đọc sách làm núi già ngủ quên mấy nghìn năm cũng phải tỉnh dậy lắng nghe. Không có trâu bò, người em phải bắt chó và mèo kéo cày. Núi già thấy vậy bật cười và lóe ra những thỏi vàng. Người em thấy lạ bèn chạy lên nhặt vài thỏi. Từ đấy, người em rất giàu.',
        ],
      },
      {
        number: 3,
        paragraphs: [
          'Người anh vội vàng tìm đến hỏi. Người em kể lại chuyện núi cười. Người anh bảo:',
          '– Thôi, em lấy phần gia tài của anh, còn chó, mèo và quyển sách phần anh...',
          'Người anh không chịu đọc sách, chỉ mang chó và mèo ra cày. Núi già lại bật cười và lại lóe ra những thỏi vàng. Người anh vội đem túi to đã may sẵn leo lên núi xúc vàng, xúc mãi. Núi già lâu không nghe tiếng đọc sách quen thuộc nữa, buồn ngủ rũ rượi, bất thần ngậm miệng lại, ngậm luôn cả người anh. Còn người em thì dùng vàng nhặt được dựng bao nhiêu trường cho các em gần xa đến học.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Gia tài',
        meaning: 'Nhà cửa, ruộng vườn và của cải bố mẹ để lại cho con cái.',
      },
      {
        word: 'Bất thần',
        meaning: 'Xảy ra thật bất ngờ và nhanh chóng, khiến người ta không kịp đề phòng.',
      },
    ],
    moral:
      'Người em chăm học, chăm làm và biết sẻ chia nên có cuộc sống vui vẻ, còn người anh tham lam, lười đọc sách lại gặp chuyện không may. Bé hãy luôn siêng học, siêng làm và biết nhường nhịn anh chị em nhé!',
    questions: [
      {
        id: 'q-tr04-1',
        kind: 'comprehension',
        prompt: 'Điều gì đã làm ngọn núi già ngủ quên mấy nghìn năm tỉnh dậy lắng nghe?',
        options: [
          {
            label: 'Tiếng đọc sách chăm chỉ mỗi buổi sáng của người em',
            correct: true,
            explanation: 'Đúng rồi! Sáng nào người em cũng chăm chỉ đọc sách nên núi già thức giấc lắng nghe đấy.',
          },
          {
            label: 'Tiếng trống hội vang rộn khắp cả bản làng',
            correct: false,
            explanation: 'Không phải tiếng trống đâu, bé xem buổi sáng người em thường làm gì nhé!',
          },
          {
            label: 'Tiếng trâu bò cày ruộng ngoài đồng',
            correct: false,
            explanation: 'Người em không có trâu bò mà chỉ có sách vở, chó và mèo thôi bé ạ!',
          },
        ],
        hint: 'Đọc lại phần 2 khi người em ra chân núi dựng nhà nhé!',
      },
      {
        id: 'q-tr04-2',
        kind: 'comprehension',
        prompt: 'Người em đã dùng số vàng nhặt được để làm việc gì thật tốt đẹp?',
        options: [
          {
            label: 'Dựng thật nhiều trường học cho các em nhỏ gần xa đến học',
            correct: true,
            explanation: 'Tuyệt quá! Người em giàu lòng nhân hậu đã xây trường để trẻ em khắp nơi đều được học chữ.',
          },
          {
            label: 'Mua thật nhiều đồ chơi cho riêng mình',
            correct: false,
            explanation: 'Người em đã dùng vàng làm một việc rất có ích cho các bạn nhỏ đấy!',
          },
          {
            label: 'Cất hết vàng vào chiếc túi thật to rồi giấu kín',
            correct: false,
            explanation: 'Đem túi to xúc vàng là người anh tham lam cơ, còn người em thì dựng trường học đó!',
          },
        ],
        hint: 'Xem câu cuối cùng của câu chuyện nhé!',
      },
    ],
  },
  {
    id: 'tr-05',
    storyNumber: 5,
    title: 'Đi tìm bạn',
    subtitle: 'Tình bạn ấm áp giữa Thỏ xám và Nhím xù',
    theme: 'loai_vat',
    themeLabel: 'Thế giới Loài vật',
    audioKey: 'stories/tr-05',
    illustrationKey: 'story-tr-05',
    targetRimes: ['uôi', 'ăng', 'ông'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Thỏ xám và Nhím xù chơi với nhau rất thân. Những buổi sáng mùa hè, hai bạn thường rủ nhau ra bờ suối, hái hoa, đào củ. Những buổi tối mùa thu, hai bạn kéo nhau ra bãi cỏ, nô đùa dưới ánh trăng.',
          'Ngày lại ngày, tình bạn càng thêm thắm thiết. Cho đến một hôm, gió lạnh từ phương bắc ù ù thổi về, cây rừng xào xạc trút lá. Bỗng dưng Thỏ xám không thấy Nhím xù đâu nữa. Thỏ xám ra bãi cỏ ven suối, tìm cũng chẳng thấy. Đường vắng vẻ, im ắng, chỉ có gió thổi ào ào, lạnh thấu xương. Thiếu Nhím xù, Thỏ xám cảm thấy mình cô đơn.',
          'Thỏ xám đi tìm bạn suốt ngày này qua ngày khác. Mỗi đêm, nằm trong “căn phòng” ấm áp của mình, Thỏ xám lại lo cho bạn. Biết đâu bạn ấy đã chẳng bị Sói tha mất rồi. Nghĩ thế, Thỏ xám lại vùng dậy đi khắp mọi nơi tìm bạn. Thế mà vẫn chẳng thấy Nhím xù đâu. Chao ôi! Nhớ Nhím xù, thương Nhím xù quá đi thôi!',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Cho đến một ngày kia, mùa xuân đã tới. Mùa xuân xua tan cái giá rét của mùa đông. Cả khu rừng như bừng tỉnh dậy sau một giấc ngủ rất dài. Trên bãi cỏ xanh, mấy cô Bướm lại rập rờn trên cánh hoa. Các chị Họa mi, Sơn ca thi nhau hát. Thỏ xám dạo chơi quanh đó. Thỏ xám ước:',
          '– Ước gì ta gặp lại Nhím xù ở đây!',
          'Bỗng đôi mắt Thỏ xám mở tròn thao láo. Kìa, ai như bạn Nhím xù!',
          '– A! Đúng rồi, chào bạn Nhím xù!',
          '– A! Chào bạn Thỏ xám!',
          '– Ôi! Mình tìm bạn, mong bạn mỏi cả mắt!',
          '– Thỏ xám ơi! Tôi cũng nhớ bạn lắm lắm đi thôi.',
          'Nhím xù thỏ thẻ tâm tình với Thỏ xám: “Chả là họ hàng nhà tôi không chịu được rét. Cứ mùa đông về là chúng tôi phải tìm nơi kín đáo ngủ suốt mùa đông”.',
          '– À! Ra thế, tôi cứ tưởng bạn...',
          'Thỏ xám cười híp cả mắt, rung cả đôi tai dài ngất nghểu. Đôi bạn lại nắm tay nhau đùa vui, múa hát trên bãi cỏ non.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Thắm thiết',
        meaning: 'Gắn bó thân thương và rất mực yêu quý nhau.',
      },
      {
        word: 'Thỏ thẻ',
        meaning: 'Nói chuyện nhỏ nhẹ, dịu dàng và thân mật.',
      },
    ],
    moral:
      'Những người bạn thật sự luôn quan tâm, nhớ thương và lo lắng cho nhau. Qua câu chuyện, bé còn biết thêm một điều thú vị về tự nhiên: họ hàng nhà nhím thường ngủ suốt mùa đông đấy!',
    questions: [
      {
        id: 'q-tr05-1',
        kind: 'comprehension',
        prompt: 'Vì sao suốt mùa đông Thỏ xám đi tìm khắp nơi mà không thấy Nhím xù?',
        options: [
          {
            label: 'Vì họ hàng nhà Nhím không chịu được rét nên tìm nơi kín đáo ngủ suốt mùa đông',
            correct: true,
            explanation: 'Chính xác! Khi mùa xuân ấm áp tới, Nhím xù thức dậy và vui mừng gặp lại Thỏ xám.',
          },
          {
            label: 'Vì Nhím xù chuyển nhà sang khu rừng khác thật xa',
            correct: false,
            explanation: 'Nhím xù không đi đâu xa cả, bạn ấy chỉ đang ngủ tránh rét thôi bé ạ!',
          },
          {
            label: 'Vì Nhím xù giận Thỏ xám nên trốn không chịu ra chơi',
            correct: false,
            explanation: 'Hai bạn chơi với nhau rất thân, Nhím xù cũng nhớ Thỏ xám lắm đấy!',
          },
        ],
        hint: 'Đọc lời Nhím xù tâm tình với Thỏ xám ở gần cuối phần 2 nhé!',
      },
      {
        id: 'q-tr05-2',
        kind: 'comprehension',
        prompt: 'Khi mùa xuân đến và gặp lại nhau, Thỏ xám và Nhím xù đã làm gì?',
        options: [
          {
            label: 'Nắm tay nhau đùa vui, múa hát trên bãi cỏ non',
            correct: true,
            explanation: 'Đúng rồi! Thỏ xám cười híp mắt, rung đôi tai dài rồi cùng Nhím xù múa hát thật vui.',
          },
          {
            label: 'Rủ nhau đi tìm chó sói để hỏi thăm',
            correct: false,
            explanation: 'Thỏ xám chỉ lo cho bạn nên nghĩ đến sói thôi, gặp lại nhau rồi hai bạn vui lắm!',
          },
          {
            label: 'Cùng nhau quay về hang ngủ tiếp',
            correct: false,
            explanation: 'Mùa xuân ấm áp rồi, hai bạn cùng ra bãi cỏ non đùa vui cơ bé ơi!',
          },
        ],
        hint: 'Xem câu cuối cùng của câu chuyện nhé!',
      },
    ],
  },
  {
    id: 'tr-06',
    storyNumber: 6,
    title: 'Ông Gióng',
    subtitle: 'Cậu bé làng Gióng vươn vai đánh tan giặc ngoại xâm',
    theme: 'truyen_thuyet',
    themeLabel: 'Truyền thuyết & Anh hùng',
    audioKey: 'stories/tr-06',
    illustrationKey: 'story-tr-06',
    targetRimes: ['ăt', 'ươc', 'ươi'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Ngày xửa ngày xưa, nước ta bị giặc tràn vào xâm chiếm. Chúng vô cùng tàn ác, đi đến đâu là đốt phá, chém giết đến đấy. Vua phái người đi khắp đất nước tìm người tài giỏi ra đánh giặc cứu nước.',
          'Thuở ấy, có một bà mẹ sinh được một con trai, trông rất thông minh, kháu khỉnh. Bà đặt tên con là Gióng. Nhưng lạ thay! Em bé đã ba tuổi mà chẳng nói, chẳng cười, cứ đặt đâu nằm đấy, trơ trơ.',
          'Hôm sứ giả về đầu làng, bắc loa kêu gọi, Gióng bỗng ngồi dậy, gọi mẹ:',
          '– Mẹ ơi! Mẹ ra mời sứ giả vào đây cho con!',
          'Thấy con ngồi dậy được, nói được, mẹ Gióng mừng quá, chạy ngay ra đón người của nhà vua.',
          'Gióng nói:',
          '– Sứ giả hãy mau mau về xin nhà vua đúc cho ta một con ngựa sắt, một chiếc roi sắt, một áo giáp sắt, một nón sắt để ta đi đánh giặc.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Từ khi gặp sứ giả, Gióng lớn nhanh như thổi. Cơm ăn mấy cũng không no, áo may rộng bao nhiêu cũng chỉ mặc vài ngày đã chật. Mẹ Gióng vét hết thóc gạo trong nhà, hái hết cà ngoài vườn muối cho Gióng ăn cũng không đủ. Bà con xung quanh, rồi cả làng liền góp gạo nuôi Gióng.',
          'Nhà vua truyền lệnh xẻ núi lấy sắt, chọn một nghìn thợ rèn giỏi ngày đêm đúc ngựa, rèn roi, nón và áo giáp. Chẳng bao lâu, mọi thứ đã đúc xong. Hàng nghìn quân lính và thợ rèn hò nhau kéo ngựa sắt, khiêng roi, nón và áo giáp đến. Dân làng bày một bữa tiệc có bảy nong cơm, ba nong cà muối để tiễn Gióng ra trận. Gióng ăn loáng một cái đã xong, đứng dậy vươn vai, người bỗng cao lớn lạ thường.',
        ],
      },
      {
        number: 3,
        paragraphs: [
          'Gióng mặc áo giáp, đội nón sắt, cầm roi sắt, nhảy phốc lên lưng ngựa. Ngựa sắt chồm lên, hí một tiếng dài, phun ra lửa. Người và ngựa lao vút như bay ra mặt trận. Gióng thúc ngựa xông vào giữa đám giặc.',
          'Roi sắt vung lên như ánh chớp đánh xuống, giặc chết như rạ.',
          'Bọn sống sót bỏ chạy tán loạn. Gióng thúc ngựa đuổi theo, cầm roi sắt quật vào đám giặc. Chẳng may roi bị gãy. Gióng bèn nhổ luôn những bụi tre hai bên đường làm vũ khí. Bọn giặc sợ quá, giẫm đạp lên nhau mà chết. Giặc tan rã.',
          'Phá xong giặc, Gióng phi ngựa đến núi Sóc Sơn, ghìm cương, quay nhìn bốn phía quê hương đất nước, vái tạ mẹ già, rồi cả người lẫn ngựa từ từ bay lên trời.',
          'Nhân dân ta nhớ ơn Gióng có công đánh giặc giữ nước, lập đền thờ ông.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Sứ giả',
        meaning: 'Người được nhà vua cử đi truyền lệnh và kêu gọi trong nhân dân.',
      },
      {
        word: 'Áo giáp sắt',
        meaning: 'Chiếc áo đúc bằng sắt để người chiến sĩ mặc khi ra trận bảo vệ mình.',
      },
      {
        word: 'Lớn nhanh như thổi',
        meaning: 'Lớn lên thật nhanh khác thường chỉ trong thời gian ngắn.',
      },
      {
        word: 'Vái tạ',
        meaning: 'Cúi lạy lễ phép để cảm ơn mẹ đã sinh thành và nuôi mình khôn lớn.',
      },
    ],
    moral:
      'Cậu bé làng Gióng mang trái tim yêu quê hương nồng nàn, dũng cảm đứng lên bảo vệ đất nước. Lòng yêu nước và sự chung sức của bà con cả làng đã tạo nên sức mạnh kì diệu!',
    questions: [
      {
        id: 'q-tr06-1',
        kind: 'comprehension',
        prompt: 'Khi nghe tiếng loa của sứ giả, cậu bé Gióng đã nhờ xin nhà vua những gì?',
        options: [
          {
            label: 'Một con ngựa sắt, roi sắt, áo giáp sắt và nón sắt để đi đánh giặc',
            correct: true,
            explanation: 'Chính xác! Cậu bé Gióng cất tiếng nói đầu tiên là để xin vũ khí đi đánh giặc cứu nước.',
          },
          {
            label: 'Một chiếc thuyền gỗ thật to để ra khơi',
            correct: false,
            explanation: 'Gióng xin nhà vua đúc những đồ vật bằng sắt cơ bé ơi!',
          },
          {
            label: 'Một tòa cung điện thật đẹp cho mẹ ở',
            correct: false,
            explanation: 'Gióng không xin cung điện mà xin ngựa sắt, roi sắt, áo giáp sắt và nón sắt để đánh giặc đấy!',
          },
        ],
        hint: 'Đọc lời Gióng nói với sứ giả ở cuối phần 1 nhé!',
      },
      {
        id: 'q-tr06-2',
        kind: 'comprehension',
        prompt: 'Khi roi sắt bị gãy giữa trận đánh, ông Gióng đã dùng thứ gì làm vũ khí?',
        options: [
          {
            label: 'Nhổ luôn những bụi tre hai bên đường để đánh giặc',
            correct: true,
            explanation: 'Giỏi lắm! Ông Gióng nhổ bụi tre bên đường quật tan quân giặc, giữ yên bờ cõi.',
          },
          {
            label: 'Quay về làng nhờ thợ rèn đúc chiếc roi khác',
            correct: false,
            explanation: 'Ông Gióng rất nhanh trí, ông tận dụng ngay những bụi cây bên đường đấy!',
          },
          {
            label: 'Dừng lại nghỉ ngơi đợi quân lính đến giúp',
            correct: false,
            explanation: 'Ông Gióng không dừng lại mà nhổ ngay những bụi tre ven đường để đuổi giặc!',
          },
        ],
        hint: 'Xem phần 3 ngay sau câu “Chẳng may roi bị gãy” nhé!',
      },
    ],
  },
  {
    id: 'tr-07',
    storyNumber: 7,
    title: 'Bông hoa cúc trắng',
    subtitle: 'Tấm lòng hiếu thảo hóa thành trăm cánh hoa xinh',
    theme: 'gia_dinh',
    themeLabel: 'Gia đình & Yêu thương',
    audioKey: 'stories/tr-07',
    illustrationKey: 'story-tr-07',
    targetRimes: ['ăng', 'anh', 'ươi'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Ngày xưa, có hai mẹ con nhà nọ sống trong một túp lều nơi xóm vắng. Người chồng mất sớm, mẹ con làm lụng vất vả lắm mới đủ ăn. Hằng ngày, gà chưa gáy sáng, bà mẹ đã phải dậy làm việc cho đến đêm khuya.',
          'Một hôm, gà gáy lâu lắm rồi mà bà mẹ vẫn chưa dậy. Cô bé thức giấc vội đến bên mẹ, cô biết là mẹ đã ốm rồi! Làm thế nào bây giờ, giữa nơi hoang vắng và cảnh nghèo túng này? Cô chỉ còn biết đắp chiếc áo ấm độc nhất của mình cho mẹ, rồi ngồi đấy chăm sóc mẹ. Mẹ cô thỉnh thoảng hé đôi mắt khô héo nhìn con.',
          'Một buổi chiều, khi ánh nắng chiếu qua khe liếp, bà mẹ chợt tỉnh lại:',
          '– Con ơi! Con đi mời thầy thuốc về đây. Mẹ thấy trong người khó chịu lắm.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Cô bé vội vã ra đi, vừa đi cô vừa lo cho mẹ. Được một đoạn đường dài, cô gặp một cụ già tóc bạc phơ. Thấy cô bé đi một mình, cụ liền hỏi:',
          '– Cháu đi đâu mà vội thế?',
          '– Thưa cụ, cháu đi tìm thầy thuốc. Mẹ cháu ốm đã lâu, mà bệnh ngày một nặng.',
          'Tự nhận là thầy thuốc, cụ bảo em dẫn về nhà để xem bệnh giúp. Về đến nhà, xem mạch cho người ốm xong, cụ quay lại hỏi cô bé:',
          '– Chỉ có cháu và mẹ cháu ở đây thôi ư?',
          '– Thưa vâng!',
          '– Từ hôm mẹ ốm, cháu săn sóc thế nào?',
          '– Thưa cụ, cháu chỉ biết quanh quẩn bên giường làm vui lòng mẹ cháu.',
          '– Mẹ cháu bị bệnh nặng lắm. Ta sẽ cố chữa cho mẹ cháu khỏi. Cháu hãy đi đến gốc đa đầu rừng, hái cho ta một bông hoa trắng thật đẹp về đây.',
        ],
      },
      {
        number: 3,
        paragraphs: [
          'Bên ngoài trời rất lạnh. Cô bé chỉ có mỗi một chiếc áo mỏng trên mình. Cô lẳng lặng bước đều trong gió rét. Vừa đi cô vừa lo cho mẹ. Cô đi đã mỏi chân mới đến gốc đa đầu rừng. Quả nhiên, cô thấy trên bụi cây trước mặt có một bông hoa trắng rất đẹp. Cô ngắt bông hoa, tay nâng niu với tất cả tấm lòng tha thiết cầu mong cho mẹ tai qua nạn khỏi. Bỗng cô nghe như văng vẳng bên tai tiếng cụ già tóc bạc ban nãy lại khuyên nhủ cô:',
          '– Cháu hãy yên tâm, mỗi cánh hoa trên bông hoa sẽ là một ngày mẹ cháu được sống thêm.',
          'Cô bé cúi xuống nhìn hoa, cô đếm: “Một, hai, ba, bốn... hai mươi. Trời ơi! Còn có hai mươi ngày nữa thôi ư?...”',
          'Suy nghĩ một lát, cô rón rén chạy ra phía sau cây đa. Cô nhẹ tay xé mỗi cánh hoa ra thành nhiều sợi. Bông hoa trở nên kì lạ. Mỗi sợi nhỏ biến thành một cánh nhỏ dài và mượt, trắng bong như tấm lòng ngây thơ trong trắng của cô. Những cánh hoa mọc thêm ra nhiều không sao đếm được! Cô bé nâng niu trên tay bông hoa lạ đó. Trời ơi! Sung sướng quá! Cô vùng chạy. Về đến nhà, cụ già tóc bạc bước ra cửa tươi cười đón cô và nói:',
          '– Mẹ cháu đã khỏi bệnh! Phần thưởng cho tấm lòng hiếu thảo của cháu đấy!',
          'Từ đó hằng năm, về mùa thu, thường nở những bông hoa có nhiều cánh nhỏ dài mượt, trông rất đẹp. Đó chính là bông hoa cúc trắng.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Hoang vắng',
        meaning: 'Nơi xa xôi, không có người ở và ít có người qua lại.',
      },
      {
        word: 'Hiếu thảo',
        meaning: 'Có lòng kính yêu, biết ơn và hết lòng chăm sóc cha mẹ.',
      },
    ],
    moral:
      'Tấm lòng hiếu thảo của cô bé dành cho mẹ thật trong sáng và cảm động. Khi bé yêu thương, chăm sóc cha mẹ bằng cả trái tim, niềm vui và phép màu ấm áp sẽ luôn ở bên gia đình mình!',
    questions: [
      {
        id: 'q-tr07-1',
        kind: 'comprehension',
        prompt: 'Vì sao cô bé lại nhẹ tay xé mỗi cánh hoa trắng ra thành nhiều sợi nhỏ?',
        options: [
          {
            label: 'Vì mỗi cánh hoa là một ngày mẹ được sống thêm, cô muốn mẹ sống thật lâu bên mình',
            correct: true,
            explanation: 'Đúng rồi! Tấm lòng hiếu thảo của cô bé đã biến bông hoa thành trăm nghìn cánh nhỏ mượt mà và giúp mẹ khỏi bệnh.',
          },
          {
            label: 'Vì cô bé muốn làm nhiều bông hoa nhỏ để tặng bạn bè',
            correct: false,
            explanation: 'Cô bé chỉ nghĩ đến sức khỏe của mẹ thôi, bé đọc lại lời cụ già nói về số cánh hoa nhé!',
          },
          {
            label: 'Vì bông hoa ban đầu quá to nên cô khó cầm trên tay',
            correct: false,
            explanation: 'Cô bé muốn bông hoa có thật nhiều cánh để mẹ được sống thêm thật nhiều ngày bên cô đấy!',
          },
        ],
        hint: 'Xem điều cô bé nghe văng vẳng bên tai ở phần 3 nhé!',
      },
      {
        id: 'q-tr07-2',
        kind: 'comprehension',
        prompt: 'Bông hoa có vô vàn cánh nhỏ dài mượt trong câu chuyện là loài hoa nào?',
        options: [
          {
            label: 'Bông hoa cúc trắng',
            correct: true,
            explanation: 'Chính xác! Hoa cúc trắng nở vào mùa thu với rất nhiều cánh nhỏ xinh đẹp như tấm lòng hiếu thảo của cô bé.',
          },
          {
            label: 'Bông hoa hướng dương vàng',
            correct: false,
            explanation: 'Bông hoa trong truyện có màu trắng bong và nở vào mùa thu đó bé!',
          },
          {
            label: 'Bông hoa sen hồng',
            correct: false,
            explanation: 'Bé đọc lại câu kết của truyện để nhớ tên bông hoa trắng này nhé!',
          },
        ],
        hint: 'Nhìn tên câu chuyện và câu cuối cùng ở phần 3 nhé!',
      },
    ],
  },
  {
    id: 'tr-08',
    storyNumber: 8,
    title: 'Người nông dân và con quỷ',
    subtitle: 'Trí thông minh thắng con quỷ tham lam',
    theme: 'tri_khon',
    themeLabel: 'Trí khôn & Chăm chỉ',
    audioKey: 'stories/tr-08',
    illustrationKey: 'story-tr-08',
    targetRimes: ['ông', 'on', 'ưa'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Ngày xưa, đất đai đều bị loài quỷ chiếm hết. Một hôm, có người nông dân vào rừng trồng củ cải. Anh đang cuốc đất thì có một con quỷ chạy lại và quát:',
          '– Anh kia, ai cho vào rừng của ta?... Muốn chết à?',
          'Người nông dân bình tĩnh nói:',
          '– Quỷ ơi, đừng ăn thịt tôi. Quỷ để tôi gieo cải. Cây lớn lên, tôi chỉ lấy gốc thôi, còn ngọn xin nhường quỷ.',
          'Thấy không phải làm gì mà lại được ăn, quỷ bằng lòng, bèn nói:',
          '– Thế cũng được, nhưng phải giữ đúng lời hứa đấy. Nếu không, đừng có hòng vào rừng này nữa.',
          'Củ cải lớn, người nông dân dỡ lấy củ, để lại ngọn cho quỷ. Quỷ ăn thấy đắng, tức lắm nhưng không làm gì người được.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Sang mùa sau, người nông dân lại vào rừng tiếp tục trồng. Quỷ lại đòi chia. Người nông dân hỏi:',
          '– Thế quỷ định lấy gốc hay lấy ngọn?',
          'Bực tức vì lần trước đã không được ăn, nên lần này quỷ đòi lấy gốc. Nghe vậy, người nông dân trồng lúa. Lúa chín vàng, anh ta gặt lấy ngọn gánh về, để gốc lại cho quỷ.',
        ],
      },
      {
        number: 3,
        paragraphs: [
          'Gốc rạ không ăn được, quỷ tức giận, sùi bọt mép, đòi mùa sau ăn cả ngọn lẫn gốc. Quỷ nghĩ: “Cho người trồng gì đi nữa, thu hoạch lần này cũng về ta cả”. Nhưng không chịu thua quỷ, người nông dân trồng ngô. Bắp ngô rất to, mỗi cây có đến hai, ba bắp. Đến mùa, anh mang quang gánh, hối hả bẻ ngô, gánh về nhà, để lại cả ngọn lẫn gốc cho quỷ.',
          'Nhìn những thân cây ngô khô đét, không ăn được, quỷ đành hậm hực chạy về rừng mà không làm gì người được.',
          'Thế là cả ba lần, nhờ trí thông minh, người nông dân đã thắng quỷ tham lam và ngu xuẩn.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Ngô',
        meaning: 'Loài cây có bắp hạt vàng thơm ngon, ở miền Nam gọi là bắp.',
      },
      {
        word: 'Quang gánh',
        meaning: 'Đòn gánh và hai chiếc giỏ đan dùng để gánh lúa, gánh ngô từ đồng về nhà.',
      },
    ],
    moral:
      'Người nông dân chăm chỉ và thông minh đã chiến thắng con quỷ tham lam chỉ muốn hưởng mà không chịu làm việc. Siêng năng và chịu khó suy nghĩ sẽ giúp bé vượt qua mọi thử thách!',
    questions: [
      {
        id: 'q-tr08-1',
        kind: 'comprehension',
        prompt: 'Khi con quỷ đòi lấy gốc ở mùa thứ hai, người nông dân đã thông minh trồng cây gì?',
        options: [
          {
            label: 'Trồng lúa, để khi chín gặt lấy bông lúa ở ngọn còn gốc rạ để cho quỷ',
            correct: true,
            explanation: 'Chuẩn quá! Lúa cho hạt ở trên ngọn nên quỷ lấy gốc rạ đành chịu thua.',
          },
          {
            label: 'Tiếp tục trồng củ cải như mùa trước',
            correct: false,
            explanation: 'Nếu trồng củ cải thì củ nằm ở gốc, quỷ sẽ lấy hết mất bé ạ!',
          },
          {
            label: 'Trồng hoa cúc trắng khắp khu rừng',
            correct: false,
            explanation: 'Bé đọc lại phần 2 xem anh nông dân đã trồng loại cây gì chín vàng nhé!',
          },
        ],
        hint: 'Xem phần 2 khi quỷ bực tức đòi lấy gốc nhé!',
      },
      {
        id: 'q-tr08-2',
        kind: 'comprehension',
        prompt: 'Đến mùa thứ ba, quỷ tham lam đòi cả ngọn lẫn gốc, người nông dân đã trồng cây gì?',
        options: [
          {
            label: 'Trồng ngô, vì bắp ngô mọc ở giữa thân cây',
            correct: true,
            explanation: 'Quá thông minh! Anh nông dân bẻ bắp ngô gánh về, để lại cả ngọn lẫn gốc khô đét cho quỷ.',
          },
          {
            label: 'Trồng khoai lang dưới đất',
            correct: false,
            explanation: 'Khoai lang có củ ở gốc mất rồi, anh nông dân trồng một loại cây có bắp ở giữa thân cơ!',
          },
          {
            label: 'Trồng rau cải xanh',
            correct: false,
            explanation: 'Bé xem phần 3 xem mỗi cây có đến hai, ba bắp là cây gì nhé!',
          },
        ],
        hint: 'Đọc phần 3 để tìm loại cây có bắp to nhé!',
      },
    ],
  },
  {
    id: 'tr-09',
    storyNumber: 9,
    title: 'Món quà quý nhất',
    subtitle: 'Kho báu quý giá nhất trong tay nải của người anh cả',
    theme: 'gia_dinh',
    themeLabel: 'Gia đình & Yêu thương',
    audioKey: 'stories/tr-09',
    illustrationKey: 'story-tr-09',
    targetRimes: ['ach', 'ang', 'ơi'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Ngày xưa, ở một gia đình kia có ba anh em trai. Một hôm, người cha gọi đàn con lại bảo:',
          '– Các con, cha mẹ tuy chưa già nhưng cũng không thể sống mãi mà nuôi các con. Vậy, kể từ ngày mai, cha muốn các con hãy tự mình lo liệu lấy. Cũng ngày này sang năm, mỗi con sẽ mang đến cho cha một món quà mà mình cho là quý nhất.',
          'Ba anh em vâng lời và hăng hái ra đi.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Một năm sau, họ trở về.',
          'Người em út dâng cha mẹ một cái hộp bằng vàng trong đựng rất nhiều ngọc ngà, châu báu.',
          'Người em thứ hai chở hẳn về một xe toàn những thức ăn quý, nào chim rừng, cá biển, bánh trái thơm ngon, xưa nay không mấy ai có.',
          'Còn người anh cả khoác về một tay nải nặng không ai biết ở trong có những thứ gì.',
          'Cái hộp vàng của người em út được mở ra cho mọi người xem, ai nấy đều trầm trồ khen đẹp. Được một lúc, người em đành phải cất chiếc hộp đi, vì ai cũng đói bụng, chả nhẽ cứ ngồi ngắm cái hộp mãi.',
          'Người em thứ hai mang quà bánh, thức ngon vật lạ ra mời cha mẹ và mọi người cùng ăn. Ai cũng khen ngon. Ăn xong, mọi người đoán chỉ độ mười hôm, số thức ăn này rồi sẽ hết.',
        ],
      },
      {
        number: 3,
        paragraphs: [
          'Sau bữa cơm, ai cũng muốn xem món quà của người anh cả. Nhưng anh không vội mở cái tay nải đã cũ và bạc màu vì sương gió. Anh ngồi kể chuyện cho mọi người nghe. Anh nói những điều xưa nay chưa mấy ai biết. Nào tại sao trời lại mưa, tại sao lúa trồng một gốc có thể cho tới hàng mấy trăm hạt thóc. Anh còn nói là đã học được cách gieo trồng, chăm bón giống lúa đó.',
          'Chuyện anh kể hay quá, thú vị quá, khiến người nọ truyền người kia, cả xóm cùng đến nghe. Cuối cùng, người cha hỏi:',
          '– Thế, lâu nay con đi đâu, làm gì?',
          'Người con cả ngoan ngoãn trả lời:',
          '– Thưa cha, con đi tìm thầy để học những điều hay, lẽ phải và đem áp dụng vào công việc làm ăn hằng ngày.',
          'Nói rồi, anh xin phép mở tay nải. Mọi người sửng sốt và ngơ ngác nhìn. Sách, toàn sách là sách!',
          'Người cha sung sướng khen:',
          '– Con đã làm đúng. Người ta ai cũng cần phải học. Đừng vội lo tới chuyện ăn chơi. Quà con mang về đúng là món quà quý nhất.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Trầm trồ',
        meaning: 'Khen ngợi không ngớt một cách thích thú, vui sướng.',
      },
      {
        word: 'Sửng sốt',
        meaning: 'Hết sức ngạc nhiên trước điều bất ngờ vừa nhìn thấy.',
      },
    ],
    moral:
      'Vàng bạc hay thức ngon vật lạ rồi cũng có lúc dùng hết, chỉ có sách vở và kiến thức học được là kho báu quý giá theo mình suốt đời. Bé hãy chăm đọc sách và ham học hỏi mỗi ngày nhé!',
    questions: [
      {
        id: 'q-tr09-1',
        kind: 'comprehension',
        prompt: 'Trong chiếc tay nải nặng mà người anh cả mang về có gì?',
        options: [
          {
            label: 'Toàn là sách vở cùng bao kiến thức hay anh đã học được',
            correct: true,
            explanation: 'Đúng rồi! Người anh cả đi tìm thầy học điều hay lẽ phải và mang về tay nải đầy sách quý.',
          },
          {
            label: 'Rất nhiều ngọc ngà và châu báu lấp lánh',
            correct: false,
            explanation: 'Hộp vàng đựng ngọc ngà châu báu là món quà của người em út cơ bé ạ!',
          },
          {
            label: 'Một xe đầy bánh trái và thức ăn thơm ngon',
            correct: false,
            explanation: 'Xe thức ăn ngon là món quà của người em thứ hai đó bé ơi!',
          },
        ],
        hint: 'Xem lúc người anh cả mở chiếc tay nải cũ ở phần 3 nhé!',
      },
      {
        id: 'q-tr09-2',
        kind: 'comprehension',
        prompt: 'Vì sao người cha khen món quà của người anh cả là quý nhất?',
        options: [
          {
            label: 'Vì ai cũng cần phải học, sách vở và kiến thức giúp làm ăn tốt hơn và không bao giờ hết',
            correct: true,
            explanation: 'Giỏi quá! Kiến thức giúp mọi người hiểu biết và làm ra cuộc sống ấm no dài lâu.',
          },
          {
            label: 'Vì chiếc tay nải của anh nặng hơn hộp vàng của em út',
            correct: false,
            explanation: 'Không phải vì nặng đâu bé, mà vì giá trị của việc học và sách vở đấy!',
          },
          {
            label: 'Vì anh cả đi xa hơn hai người em',
            correct: false,
            explanation: 'Người cha khen vì con đã biết chăm chỉ tìm thầy học những điều hay lẽ phải!',
          },
        ],
        hint: 'Đọc lời khen của người cha ở cuối câu chuyện nhé!',
      },
    ],
  },
  {
    id: 'tr-10',
    storyNumber: 10,
    title: 'Quạ và Công',
    subtitle: 'Vì sao bộ lông Công rực rỡ còn Quạ lại đen thui',
    theme: 'loai_vat',
    themeLabel: 'Thế giới Loài vật',
    audioKey: 'stories/tr-10',
    illustrationKey: 'story-tr-10',
    targetRimes: ['anh', 'ang', 'ăng'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Ngày xửa ngày xưa, Quạ và Công lông đều trắng cả.',
          'Một hôm, hai bạn gặp nhau. Công bảo Quạ: “Bạn Quạ ạ, họ nhà chim chúng ta, nhiều người có áo đẹp. Chị Vàng Anh có chiếc áo vàng rực rỡ. Chú Vẹt có chiếc áo màu xanh tươi mát. Chú Trả có chiếc áo xanh lam. Có áo đẹp mà múa thì thích lắm. Chúng mình chỉ có chiếc áo trắng thành ra múa không ra gì. Tôi và bạn đi tìm thuốc vẽ đi”.',
          'Quạ bằng lòng.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Hôm sau, hai bạn lại gặp nhau. Chúng tìm được đủ màu: son đỏ, nghệ vàng, chàm xanh, phẩm lam tím.',
          'Quạ bảo Công: “Bạn ngồi xuống đây, tôi vẽ cho bạn trước”. Quạ vẽ khéo lắm. Mỗi chiếc lông của Công, Quạ đều vẽ một cái mặt trăng có tia sáng vàng. Trên mình, trên cổ Công, Quạ tô màu xanh óng ánh. Bộ áo của Công tuyệt đẹp, chú chim nào trông thấy cũng phải khen: “Chao ôi! Công có chiếc áo tuyệt vời!” Công thích lắm, xòe đôi cánh ra để khoe bộ áo xinh đẹp của mình.',
        ],
      },
      {
        number: 3,
        paragraphs: [
          'Đến lượt Công vẽ cho Quạ. Công định vẽ cổ Quạ màu đen có khoang trắng, hai cánh màu vàng, mình, lưng màu tía và thanh thiên. Công mới vẽ cái cổ đen có khoang trắng thì nghe thấy có tiếng lợn kêu eng éc. Quạ nghĩ bụng: “Chắc có đình đám chi đây, mau mau ta sang kiếm khúc ruột lợn”. Nó bèn bảo Công: “Thôi, vẽ mau lên! Không cần cầu kì lắm đâu!” Công vẫn bình tĩnh vẽ. Tiếng lợn kêu lại càng to. Quạ càng sốt ruột bảo: “Mau lên! Mau lên! Đổ tất cả các màu lên mình tôi cũng được!”.',
          'Công nói: “Bạn chịu khó đứng im, chiều nay tôi vẽ xong. Ngày mai chúng ta cùng có những chiếc áo hoa rực rỡ, cùng nhau múa, mừng đêm trăng đẹp”.',
          '“Nhanh lên! Nhanh lên!”, Quạ vừa nói, vừa nhảy vào chậu phẩm đen. Thế là từ đó, Quạ đành khoác trên mình bộ áo đen thui.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Màu tía',
        meaning: 'Màu tím pha đỏ rất nổi bật và đẹp mắt.',
      },
      {
        word: 'Thanh thiên',
        meaning: 'Màu xanh da trời nhạt và trong trẻo.',
      },
      {
        word: 'Đình đám',
        meaning: 'Dịp hội hè, giỗ tết có làm cỗ đông vui ở làng quê ngày xưa.',
      },
    ],
    moral:
      'Làm việc gì cũng cần kiên nhẫn, chịu khó thì mới đạt kết quả đẹp như ý. Nếu hấp tấp, vội vàng và tham ăn như Quạ thì sẽ dễ hỏng việc đấy bé ạ!',
    questions: [
      {
        id: 'q-tr10-1',
        kind: 'comprehension',
        prompt: 'Quạ đã vẽ bộ áo cho Công đẹp như thế nào?',
        options: [
          {
            label: 'Mỗi chiếc lông vẽ một mặt trăng có tia sáng vàng, mình và cổ tô màu xanh óng ánh',
            correct: true,
            explanation: 'Đúng rồi! Quạ vẽ khéo đến nỗi chú chim nào nhìn thấy cũng khen áo của Công tuyệt vời.',
          },
          {
            label: 'Tô toàn bộ lông của Công thành một màu đỏ rực',
            correct: false,
            explanation: 'Bé đọc lại phần 2 xem Quạ đã vẽ hình gì lên từng chiếc lông của Công nhé!',
          },
          {
            label: 'Để nguyên bộ áo trắng và chỉ chấm vài nốt đen',
            correct: false,
            explanation: 'Quạ đã vẽ cho Công bộ áo rực rỡ với mặt trăng vàng và màu xanh óng ánh cơ!',
          },
        ],
        hint: 'Xem phần 2 khi Quạ ngồi vẽ áo cho bạn Công nhé!',
      },
      {
        id: 'q-tr10-2',
        kind: 'comprehension',
        prompt: 'Vì sao Quạ phải khoác trên mình bộ áo đen thui từ đó về sau?',
        options: [
          {
            label: 'Vì Quạ nghe tiếng lợn kêu, tham ăn nên sốt ruột nhảy luôn vào chậu phẩm đen',
            correct: true,
            explanation: 'Chính xác! Chỉ vì thiếu kiên nhẫn và ham ăn mà Quạ không đợi Công vẽ xong bộ áo đẹp.',
          },
          {
            label: 'Vì Công hết màu vẽ nên chỉ còn mỗi màu đen',
            correct: false,
            explanation: 'Công định vẽ cho Quạ rất nhiều màu đẹp như vàng, tía và thanh thiên cơ bé ạ!',
          },
          {
            label: 'Vì Quạ thích màu đen hơn tất cả các màu khác',
            correct: false,
            explanation: 'Không phải Quạ thích màu đen đâu, tại Quạ vội đi kiếm ăn nên mới nhảy vào chậu phẩm đấy!',
          },
        ],
        hint: 'Đọc lại phần 3 khi Quạ nghe thấy tiếng lợn kêu nhé!',
      },
    ],
  },
  {
    id: 'tr-11',
    storyNumber: 11,
    title: 'Ông Yết Kiêu',
    subtitle: 'Người anh hùng lặn biển đục thuyền đánh lui quân giặc',
    theme: 'truyen_thuyet',
    themeLabel: 'Truyền thuyết & Anh hùng',
    audioKey: 'stories/tr-11',
    illustrationKey: 'story-tr-11',
    targetRimes: ['uyên', 'ươc', 'iên'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Ngày xửa ngày xưa, có một người tên là Yết Kiêu làm nghề đánh cá. Yết Kiêu có sức khỏe hơn người, không ai địch nổi. Đặc biệt, Yết Kiêu có tài lội nước. Mỗi lần xuống nước bắt cá, ông có thể ở dưới nước luôn sáu, bảy ngày mới lên.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Hồi ấy giặc ngoại xâm mang một trăm thuyền lớn theo đường biển vào cướp nước ta. Nhà vua rất lo sợ, cho sứ giả đi rao trong thiên hạ xem ai có tài đánh lui giặc, nhà vua sẽ ban thưởng.',
          'Yết Kiêu đến tâu vua rằng:',
          '– Tôi tuy tài hèn sức yếu nhưng xin quyết tâm đánh giặc cứu nước.',
          'Vua hỏi:',
          '– Nhà ngươi cần bao nhiêu người? Bao nhiêu thuyền bè?',
          '– Tâu bệ hạ, chỉ một mình tôi cũng đủ.',
        ],
      },
      {
        number: 3,
        paragraphs: [
          'Nhà vua cho một đội quân cùng đi với ông để đánh giặc. Ông bảo quân lính sắm cho ông một cái khoan, một cái búa rồi một mình lặn xuống đáy biển, tiến đến chỗ thuyền giặc, tìm đúng đáy thuyền, vừa khoan vừa đục. Ông làm rất nhanh, rất nhẹ nhàng, kín đáo, thuyền giặc đắm hết chiếc này đến chiếc khác. Thấy thế, quân giặc sợ lắm, chúng đành vội vã quay thuyền về, không dám sang cướp nước ta nữa.',
          'Nhà vua mừng quá, khen ngợi Yết Kiêu và phong ông làm Đại vương. Sau khi ông mất, mọi người nhớ ơn lập đền thờ ở cửa biển Vạn Ninh, nơi ông đánh giặc, và ở nhiều cửa biển khác.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Thiên hạ',
        meaning: 'Mọi người dân sống khắp nơi trong đất nước.',
      },
      {
        word: 'Tâu bệ hạ',
        meaning: 'Cách thưa gửi lễ phép của người xưa khi nói chuyện với nhà vua.',
      },
      {
        word: 'Đại vương',
        meaning: 'Danh hiệu cao quý mà nhà vua phong tặng cho người có công lớn với đất nước.',
      },
    ],
    moral:
      'Ông Yết Kiêu vừa dũng cảm vừa mưu trí, biết dùng tài năng đặc biệt của mình để bảo vệ quê hương đất nước. Nhân dân ta mãi mãi biết ơn những người anh hùng giữ nước!',
    questions: [
      {
        id: 'q-tr11-1',
        kind: 'comprehension',
        prompt: 'Ông Yết Kiêu có tài năng đặc biệt nào hơn người?',
        options: [
          {
            label: 'Có tài lội nước, có thể lặn ở dưới nước sáu, bảy ngày liền',
            correct: true,
            explanation: 'Đúng rồi! Chính tài lặn biển phi thường đã giúp ông lập công lớn đánh tan thuyền giặc.',
          },
          {
            label: 'Có tài rèn áo giáp sắt và ngựa sắt thật nhanh',
            correct: false,
            explanation: 'Ngựa sắt là chuyện của ông Gióng, còn ông Yết Kiêu làm nghề đánh cá và có tài lội nước đó bé!',
          },
          {
            label: 'Có tài bắn cung xa hàng trăm dặm',
            correct: false,
            explanation: 'Bé đọc lại phần 1 xem mỗi lần xuống nước bắt cá, ông Yết Kiêu làm được điều gì nhé!',
          },
        ],
        hint: 'Xem phần 1 giới thiệu về ông Yết Kiêu nhé!',
      },
      {
        id: 'q-tr11-2',
        kind: 'comprehension',
        prompt: 'Ông Yết Kiêu đã dùng cách nào để đánh lui một trăm thuyền lớn của giặc?',
        options: [
          {
            label: 'Mang khoan và búa lặn xuống đáy biển, kín đáo đục thủng từng chiếc thuyền giặc',
            correct: true,
            explanation: 'Tuyệt vời! Thuyền giặc cứ thế đắm hết chiếc này đến chiếc khác khiến quân giặc hoảng sợ rút chạy.',
          },
          {
            label: 'Dùng hàng trăm chiếc thuyền lớn lao thẳng vào thuyền giặc',
            correct: false,
            explanation: 'Ông Yết Kiêu tâu với vua rằng chỉ một mình ông lặn xuống biển cũng đủ đấy!',
          },
          {
            label: 'Chờ bão biển nổi lên để đánh chìm thuyền giặc',
            correct: false,
            explanation: 'Ông tự mình mang khoan và búa lặn xuống đục đáy thuyền giặc cơ bé ạ!',
          },
        ],
        hint: 'Đọc phần 3 xem ông Yết Kiêu bảo quân lính sắm cho những đồ vật gì nhé!',
      },
    ],
  },
  {
    id: 'tr-12',
    storyNumber: 12,
    title: 'Ba cô gái',
    subtitle: 'Chú Sóc Nâu và tấm lòng hiếu thảo của cô gái út',
    theme: 'gia_dinh',
    themeLabel: 'Gia đình & Yêu thương',
    audioKey: 'stories/tr-12',
    illustrationKey: 'story-tr-12',
    targetRimes: ['âu', 'ơi', 'ông'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Ngày xưa, có một bà mẹ sinh được ba người con gái xinh đẹp như mặt trăng. Bà phải làm lụng vất vả mới nuôi nổi con. Lớn lên các cô đều đi lấy chồng xa.',
          'Năm đó, bà mẹ ốm nặng. Bà nhờ Sóc Nâu đến báo tin cho các con bà biết. Bà dặn: “Bảo chúng nó về ngay nhé!”.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Biết tin mẹ ốm, người con cả thở dài, nói:',
          '– Ôi! Chị cũng muốn về ngay, nhưng chị còn phải cọ sạch hai cái chậu này đã!',
          '– Cọ hai cái chậu này đã! – Sóc Nâu giận dữ kêu lên. – Vậy thì chị cứ ở trong hai cái chậu ấy mà cọ suốt đời nhé!',
          'Sóc Nâu vừa dứt lời thì hai cái chậu đã úp chụp lấy cô ta. Cô ta hóa thành con rùa.',
          'Sóc Nâu lại đến nhà người con gái thứ hai. Cô này nói:',
          '– Chị còn phải dệt vải để đem đi chợ bán!',
          '– Vậy thì chị sẽ dệt vải suốt đời nhé!',
          'Sóc Nâu dứt lời thì cô kia đã biến thành con nhện.',
          'Khi Sóc Nâu đến nhà người con gái út thì cô này đang nhào bột. Không kịp nói một lời, không kịp rửa tay, cô vội vàng về thăm mẹ. Sóc Nâu âu yếm nói:',
          '– Chị và con cháu chị sẽ được mọi người yêu mến!',
          'Đúng như lời chúc, cô gái út sống rất lâu, được mọi người yêu mến và khi chết cô biến thành con ong. Suốt mùa hè, ong đi hút mật. Đến mùa đông lạnh giá, ong yên tâm ở trong tổ ấm áp, đầy mật thơm ngon.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Làm lụng',
        meaning: 'Làm việc chăm chỉ, vất vả hằng ngày để nuôi sống gia đình.',
      },
      {
        word: 'Âu yếm',
        meaning: 'Thể hiện sự dịu dàng, trìu mến và yêu thương.',
      },
    ],
    moral:
      'Cha mẹ đã vất vả nuôi nấng và dạy dỗ chúng mình khôn lớn từng ngày. Bé hãy luôn yêu thương, quan tâm và hết lòng chăm sóc cha mẹ giống như cô gái út hiếu thảo nhé!',
    questions: [
      {
        id: 'q-tr12-1',
        kind: 'comprehension',
        prompt: 'Khi nghe Sóc Nâu báo tin mẹ ốm nặng, cô gái út đã làm gì?',
        options: [
          {
            label: 'Không kịp nói một lời, không kịp rửa tay, vội vàng chạy về thăm mẹ ngay',
            correct: true,
            explanation: 'Chính xác! Cô gái út đặt mẹ lên trên hết mọi việc nên được Sóc Nâu yêu quý chúc phúc.',
          },
          {
            label: 'Nói phải nhào xong mẻ bột rồi ngày mai mới về thăm mẹ',
            correct: false,
            explanation: 'Không đâu bé ơi, cô gái út thương mẹ lắm nên bỏ dở việc nhào bột để về ngay đấy!',
          },
          {
            label: 'Nhờ Sóc Nâu mang bánh về biếu mẹ hộ mình',
            correct: false,
            explanation: 'Cô gái út đã tự mình vội vàng chạy về thăm mẹ ngay lập tức!',
          },
        ],
        hint: 'Đọc đoạn Sóc Nâu đến nhà người con gái út ở phần 2 nhé!',
      },
      {
        id: 'q-tr12-2',
        kind: 'comprehension',
        prompt: 'Vì thương mẹ và hiếu thảo, cô gái út đã nhận được điều tốt đẹp gì?',
        options: [
          {
            label: 'Sống rất lâu, được mọi người yêu mến và hóa thành con ong sống trong tổ ấm đầy mật ngọt',
            correct: true,
            explanation: 'Đúng rồi! Lòng hiếu thảo của cô gái út đã mang lại cuộc sống thật ấm áp và hạnh phúc.',
          },
          {
            label: 'Biến thành con rùa mang hai chiếc chậu trên lưng',
            correct: false,
            explanation: 'Đó là hình phạt dành cho cô chị cả mải cọ chậu không về thăm mẹ cơ bé ạ!',
          },
          {
            label: 'Biến thành con nhện suốt ngày giăng tơ dệt vải',
            correct: false,
            explanation: 'Cô chị thứ hai mải dệt vải mới biến thành nhện, còn cô út hiếu thảo thì được chúc phúc đấy!',
          },
        ],
        hint: 'Xem hai câu cuối của câu chuyện nhé!',
      },
    ],
  },
];
