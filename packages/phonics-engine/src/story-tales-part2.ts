import type { StoryTale } from './types';

export const STORY_TALES_PART_2: readonly StoryTale[] = [
  {
    id: 'tr-13',
    storyNumber: 13,
    title: 'Em bé thông minh',
    subtitle: 'Câu đố khó của nhà vua và màn đối đáp cực kì nhanh trí',
    theme: 'tri_khon',
    themeLabel: 'Trí khôn & Chăm chỉ',
    audioKey: 'stories/tr-13',
    illustrationKey: 'story-tr-13',
    targetRimes: ['âu', 'anh', 'im'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Ngày xưa, có một ông vua ban cho làng nọ ba thúng gạo nếp với ba con trâu đực, ra lệnh phải nuôi làm sao cho ba con trâu ấy đẻ thành sáu nghé, hẹn hai năm sau phải nộp đủ, nếu không thì cả làng chịu tội.',
          'Dân làng nhận được lệnh vua, ai cũng sợ hãi lo lắng. Việc đó đến tai một em bé. Em liền bảo cha:',
          '- Chả mấy khi được lộc vua ban, bố cứ thưa với làng giết hai con trâu, đồ hai thúng xôi nếp. Còn một trâu và một thúng gạo nếp, bố con ta xin làng làm tiền phí tổn đi lên kinh đô lo liệu việc ấy.',
          'Cha nghe nói vậy thì bảo:',
          '- Con đừng có dại mà mất đầu đấy con ạ!',
          '- Bố cứ mặc con, thế nào cũng xong mọi việc.',
          'Người cha vội vàng ra trình cho làng biết. Cả làng không ai tin, bắt người cha phải làm giấy cam đoan.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Hôm sau, hai cha con khăn gói lên đường. Đến kinh đô, con bảo cha đứng đợi ở ngoài, còn nó thì nhè lúc mấy anh lính canh vô ý, chạy thẳng vào trong cung kêu khóc om sòm. Vua hỏi:',
          '- Thằng bé kia có việc gì? Sao lại đến đây mà khóc?',
          '- Tâu đức vua, - em bé đáp - mẹ con chết sớm mà bố con không chịu đẻ em bé cho con bế...',
          'Vua bật cười phán:',
          '- Bố mày là đàn ông làm sao đẻ được em!',
          'Em bé bỗng tươi tỉnh đáp:',
          '- Thế, sao làng chúng con lại có lệnh trên bắt nuôi ba con trâu đực cho nó đẻ thành sáu nghé để nộp đức vua?',
          'Vua cười bảo:',
          '- Ta thử đấy thôi mà!',
        ],
      },
      {
        number: 3,
        paragraphs: [
          'Vua biết em bé thông minh, nhưng muốn thử lần nữa. Hôm sau, khi hai cha con đang ăn cơm, bỗng nhà vua cho mang một con chim sẻ đến và ra lệnh bắt dọn thành ba cỗ thức ăn. Em bé bảo cha lấy cho mình một cái kim khâu rồi đưa cho sứ giả, nói:',
          '- Ông cầm cái này về tâu đức vua xin rèn cho tôi thành một con dao thật sắc để xẻ thịt chim.',
          'Vua nghe nói, phục tài em bé lắm.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Kinh đô',
        meaning: 'Nơi nhà vua ở và làm việc ngày xưa.',
      },
      {
        word: 'Cam đoan',
        meaning: 'Hứa chắc chắn sẽ làm đúng lời nói của mình.',
      },
      {
        word: 'Sứ giả',
        meaning: 'Người được nhà vua cử đi truyền lệnh hoặc mang tin.',
      },
    ],
    moral:
      'Bình tĩnh suy nghĩ và nhanh trí sẽ giúp chúng ta vượt qua cả những thử thách tưởng chừng không thể giải nổi.',
    questions: [
      {
        id: 'tr-13-q1',
        kind: 'comprehension',
        prompt: 'Em bé đã nói điều gì để nhà vua tự nhận ra trâu đực không thể đẻ nghé?',
        options: [
          {
            label: 'Khóc lóc thưa rằng bố mình không chịu đẻ em bé cho mình bế',
            correct: true,
            explanation:
              'Chính xác! Khi vua nói đàn ông không đẻ được em, em bé liền hỏi ngược lại chuyện trâu đực đẻ nghé.',
          },
          {
            label: 'Mang ba con trâu đực vào tận cung để xin đổi lấy trâu cái',
            correct: false,
            explanation:
              'Chưa đúng đâu, em bé đã vào cung khóc kể chuyện bố không chịu đẻ em để đố lại nhà vua đấy.',
          },
          {
            label: 'Xin nhà vua cho thêm năm năm nữa để dân làng nuôi trâu',
            correct: false,
            explanation:
              'Không phải đâu bé ơi, em bé dùng cách nói thật khéo để nhà vua tự thấy điều vô lí.',
          },
        ],
        hint: 'Bé nhớ lại xem khi chạy vào cung kêu khóc, em bé đã thưa gì với đức vua nhé!',
      },
      {
        id: 'tr-13-q2',
        kind: 'comprehension',
        prompt: 'Khi vua bắt dọn một con chim sẻ thành ba cỗ, em bé đã đưa gì cho sứ giả?',
        options: [
          {
            label: 'Một cái kim khâu để xin vua rèn thành con dao thật sắc',
            correct: true,
            explanation:
              'Đúng rồi! Em bé lấy một yêu cầu khó y hệt để đáp lại thử thách của nhà vua khiến vua rất khâm phục.',
          },
          {
            label: 'Một nắm gạo nếp để nấu xôi ăn kèm với chim sẻ',
            correct: false,
            explanation: 'Chưa đúng rồi, em bé nhờ cha lấy một vật rất nhỏ bé để đưa cho sứ giả cơ.',
          },
          {
            label: 'Một lá thư xin lỗi vì không biết nấu ba cỗ thức ăn',
            correct: false,
            explanation: 'Em bé rất thông minh, không hề chịu thua đâu bé ơi!',
          },
        ],
        hint: 'Vật nhỏ xíu đó bình thường dùng để khâu vá quần áo đấy bé!',
      },
    ],
  },
  {
    id: 'tr-14',
    storyNumber: 14,
    title: 'Văn hay nhưng chữ phải đẹp',
    subtitle: 'Chuyện danh nhân Cao Bá Quát kiên trì luyện viết từng nét chữ',
    theme: 'tri_khon',
    themeLabel: 'Trí khôn & Chăm chỉ',
    audioKey: 'stories/tr-14',
    illustrationKey: 'story-tr-14',
    targetRimes: ['ăn', 'ép', 'uyên'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Xưa kia, ở huyện Gia Lâm ngoại thành Hà Nội, có ông Cao Bá Quát. Ông là người nổi tiếng "văn hay chữ đẹp".',
          'Không phải từ khi mới đi học, chữ Cao Bá Quát đã đẹp ngay. Trái lại, chữ của ông rất xấu, "xấu như gà bới". Ông lại hay viết ngoáy, chính những đoạn văn ông viết ra, ông cũng không đọc được nữa. Có nhiều bài văn của ông rất hay nhưng vẫn bị điểm kém. Thầy dạy đã nhiều lần khuyên nhưng ông vẫn chưa sửa được. Một hôm, có bà cụ hàng xóm sang khẩn khoản nói với Cao Bá Quát:',
          '- Chẳng dám giấu gì thầy, gia đình già có một việc oan uổng muốn kêu quan, nhờ thầy viết giúp cho lá đơn...',
          'Cao Bá Quát vui vẻ trả lời:',
          '- Tưởng việc gì khó, chứ viết lá đơn đưa lên cửa công thì dễ thôi, tôi xin sẵn lòng.',
          'Lời lẽ trong đơn rõ ràng. Cao Bá Quát yên trí quan sẽ xét oan cho bà cụ. Nào ngờ chữ ông xấu quá, quan đọc không ra nên thét lính đuổi bà cụ ra khỏi huyện đường.',
          'Về nhà, bà cụ kể lại, Cao Bá Quát rất buồn và ân hận. Ông thấy rằng dù văn hay đến đâu mà chữ xấu không ai đọc được thì cũng chẳng ích gì. Từ đấy, ông ra sức luyện cách viết chữ cho đẹp.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Sáng sáng, ngay khi ngủ dậy, ông cầm chiếc que vạch lên cột một nét từ trên xuống dưới để luyện nét "sổ thẳng" cho thật cứng cáp. Mỗi một buổi tối, ông viết xong mười trang vở mới chịu đi ngủ. Chữ viết đã tiến bộ, ông còn mượn những cuốn sách viết chữ đẹp về làm mẫu để tập viết nhiều kiểu chữ khác nhau.',
          'Kiên nhẫn luyện tập như thế hàng mấy năm liền, dần dần chữ ông đẹp lên và ông trở thành người có tài viết đủ các kiểu chữ, kiểu chữ nào cũng đẹp đẽ, rõ ràng.',
          'Thế là do quyết tâm rèn luyện, Cao Bá Quát nổi danh khắp cả nước là một người "văn hay chữ đẹp".',
        ],
      },
    ],
    glossary: [
      {
        word: 'Khẩn khoản',
        meaning: 'Nói một cách thiết tha, tha thiết nhờ ai đó giúp mình một việc gì.',
      },
      {
        word: 'Cửa công',
        meaning: 'Nơi quan lại ngày xưa xét xử các công việc của dân.',
      },
      {
        word: 'Huyện đường',
        meaning: 'Nơi làm việc hằng ngày của quan huyện ngày xưa.',
      },
    ],
    moral:
      'Chữ viết rõ ràng, sạch đẹp giúp người khác hiểu đúng điều ta muốn nói. Chỉ cần chăm chỉ và quyết tâm rèn luyện mỗi ngày, việc khó mấy cũng sẽ thành công.',
    questions: [
      {
        id: 'tr-14-q1',
        kind: 'comprehension',
        prompt: 'Vì sao Cao Bá Quát quyết tâm luyện viết chữ đẹp?',
        options: [
          {
            label: 'Vì chữ ông xấu quá làm quan đọc không ra lá đơn và đuổi bà cụ hàng xóm về',
            correct: true,
            explanation:
              'Đúng rồi! Ông rất ân hận khi thấy văn hay mà chữ xấu không ai đọc được thì chẳng giúp ích được gì.',
          },
          {
            label: 'Vì ông muốn đi thi vẽ tranh ở kinh đô',
            correct: false,
            explanation: 'Chưa đúng đâu, ông luyện chữ sau khi viết đơn giúp bà cụ hàng xóm đấy.',
          },
          {
            label: 'Vì bạn bè trêu chọc khiến ông giận dỗi',
            correct: false,
            explanation:
              'Không phải đâu bé ơi, chính nỗi buồn khi không giúp được bà cụ hàng xóm đã làm ông thay đổi.',
          },
        ],
        hint: 'Bé nhớ lại chuyện lá đơn mà bà cụ hàng xóm sang nhờ Cao Bá Quát viết giúp nhé!',
      },
      {
        id: 'tr-14-q2',
        kind: 'comprehension',
        prompt: 'Mỗi buổi tối, Cao Bá Quát tự đặt ra quy định luyện chữ như thế nào?',
        options: [
          {
            label: 'Viết xong mười trang vở mới chịu đi ngủ',
            correct: true,
            explanation:
              'Tuyệt vời! Sáng ông luyện nét thẳng trên cột, tối ông kiên trì viết đủ mười trang vở rồi còn mượn sách mẫu về tập.',
          },
          {
            label: 'Chỉ viết một dòng ngắn rồi đi chơi',
            correct: false,
            explanation: 'Không đâu, ông luyện viết chăm chỉ suốt nhiều năm liền cơ mà!',
          },
          {
            label: 'Nhờ thầy giáo cầm tay viết hộ cả buổi tối',
            correct: false,
            explanation: 'Ông tự mình kiên trì tập viết từng nét một đấy bé ạ.',
          },
        ],
        hint: 'Bé xem lại phần 2 xem mỗi tối ông viết bao nhiêu trang vở nhé!',
      },
    ],
  },
  {
    id: 'tr-15',
    storyNumber: 15,
    title: 'Trâu đoàn kết giết hổ',
    subtitle: 'Khi cả đàn cùng kề vai sát cánh, hổ dữ cũng phải thua',
    theme: 'loai_vat',
    themeLabel: 'Thế giới Loài vật',
    audioKey: 'stories/tr-15',
    illustrationKey: 'story-tr-15',
    targetRimes: ['âu', 'ưng', 'an'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Đàn trâu đang ăn cỏ bên cánh rừng, bỗng thấy một con ngựa cắm cổ chạy đến, trông nó có vẻ sợ hãi lắm. Con trâu đầu đàn đang ăn cỏ ngẩng đầu lên hỏi:',
          '- Chú ngựa ơi, có việc gì thế?',
          'Ngựa vừa thở vừa trả lời:',
          '- Nguy quá, nguy quá...! Hổ ăn thịt mất Dê rồi. Các bạn chạy đi, không thì chết cả!',
          'Nói xong, Ngựa lại co cẳng định chạy. Trâu đầu đàn ngăn lại:',
          '- Đừng chạy nữa, ở lại đây ăn cỏ với chúng tôi. Chúng ta đông như thế này, việc gì mà sợ!',
          'Trâu sứt cũng hăng hái nói:',
          '- Nó mà đến, em sẽ húc cho nó lòi ruột để báo thù cho Dê!',
          'Chạy một mình cũng sợ, Ngựa đành ở lại với các bạn cho đỡ sợ.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Chẳng mấy chốc, mặt trời đã lặn sau núi. Đàn trâu ngừng ăn rủ nhau ra về. Bỗng nhiên con trâu đầu đàn đang đi, dừng lại, nghếch mõm lên đánh hơi và kêu:',
          '- Nghé ọ! Nghé ọ! Có Hổ! Có Hổ!',
          'Trâu đầu đàn vừa kêu xong, các con nghé con vội lẩn vào giữa, những trâu lớn đứng thành vòng ở ngoài, sừng chĩa ra, mắt đỏ ngầu, đợi Hổ đến là đánh. Ngựa thấy đàn trâu hăng quá cũng mạnh dạn đứng vào vòng.',
          '"Soạt!". Một con hổ xám rất to ở trong bụi rậm nhảy vọt ra định vồ Ngựa. Nhanh như cắt, Trâu đầu đàn xông lên húc trúng Hổ làm nó bật lại đằng sau mấy bước. Bị đánh bất ngờ, tức sùi bọt mép, Hổ nhảy xổ lại giơ chân định tát Trâu đầu đàn.',
          '- Nghé ọ! Nghé ọ! Xung phong! Xung phong!',
          'Đàn trâu ồ ạt xông lên. Chúng vây chặt lấy Hổ và húc túi bụi, con húc vào đầu, con húc vào sườn, vào bụng, làm Hổ tối tăm mặt mũi, chẳng biết đằng nào mà đỡ. Nó đang luống cuống thì bị Ngựa đá đánh bốp một cái vào giữa mặt làm nó choáng váng. Thấy yếu thế, Hổ quay mình định chạy. Trâu sứt liền lao tới, lấy sừng ghìm nó xuống đất. Hăng tiết, Hổ chồm lên và gầm một tiếng dữ dội:',
          '- Ra... oa... oa!',
          'Trong lúc cuống cuồng, nó bị Trâu đầu đàn húc trúng tim. Nó ngã bổ ngửa ra đất, một lúc sau thì chết.',
          'Đàn trâu thắng trận vui vẻ lên đường về. Ngựa chạy trước hí vang báo tin cho xóm làng: "Hổ xám đã bị húc chết!".',
        ],
      },
    ],
    glossary: [
      {
        word: 'Nhanh như cắt',
        meaning: 'Rất nhanh, thoăn thoắt như chim cắt lao xuống chộp mồi.',
      },
      {
        word: 'Ồ ạt',
        meaning: 'Cả đám đông cùng xông lên rất mạnh mẽ cùng một lúc.',
      },
    ],
    moral:
      'Một mình thì yếu ớt và dễ sợ hãi, nhưng khi biết đoàn kết, thương yêu và cùng nhau chung sức, chúng ta sẽ có sức mạnh to lớn để chiến thắng kẻ xấu.',
    questions: [
      {
        id: 'tr-15-q1',
        kind: 'comprehension',
        prompt: 'Khi phát hiện có Hổ, đàn trâu đã xếp đội hình như thế nào?',
        options: [
          {
            label: 'Nghé con lẩn vào giữa, trâu lớn đứng thành vòng ở ngoài chĩa sừng ra bảo vệ',
            correct: true,
            explanation:
              'Đúng rồi! Các chú trâu lớn rất dũng cảm, luôn che chở cho các em nghé nhỏ ở bên trong.',
          },
          {
            label: 'Mỗi con chạy trốn về một hướng khác nhau',
            correct: false,
            explanation: 'Không đâu, đàn trâu đứng sát bên nhau chứ không hề bỏ chạy!',
          },
          {
            label: 'Đẩy chú Ngựa đứng một mình ở phía trước',
            correct: false,
            explanation: 'Ngược lại đấy bé ơi, Trâu đầu đàn còn xông lên cứu Ngựa nữa cơ!',
          },
        ],
        hint: 'Bé xem lại lúc Trâu đầu đàn kêu "Có Hổ!" thì nghé con và trâu lớn đứng ở đâu nhé.',
      },
      {
        id: 'tr-15-q2',
        kind: 'comprehension',
        prompt: 'Nhờ đâu mà đàn trâu và Ngựa đánh thắng được con Hổ xám to lớn?',
        options: [
          {
            label: 'Nhờ biết đoàn kết, hỗ trợ nhau cùng xông lên chiến đấu',
            correct: true,
            explanation:
              'Chính xác! Trâu đầu đàn, Trâu sứt, cả đàn trâu và Ngựa đã hợp sức khiến Hổ dữ không kịp trở tay.',
          },
          {
            label: 'Nhờ con Hổ tự trượt chân ngã xuống sông',
            correct: false,
            explanation: 'Không phải đâu, Hổ xám bị đàn trâu vây húc và Ngựa đá choáng váng đấy.',
          },
          {
            label: 'Nhờ bác thợ săn đi ngang qua bắn giúp',
            correct: false,
            explanation: 'Trong truyện không có bác thợ săn, chính đàn trâu và Ngựa đã tự bảo vệ nhau.',
          },
        ],
        hint: 'Tên của câu chuyện cũng gợi ý cho bé sức mạnh lớn nhất của đàn trâu đấy!',
      },
    ],
  },
  {
    id: 'tr-16',
    storyNumber: 16,
    title: 'Tiếng trống Mê Linh',
    subtitle: 'Hai Bà Trưng nổi trống đồng kêu gọi toàn dân đánh đuổi giặc ngoại xâm',
    theme: 'truyen_thuyet',
    themeLabel: 'Truyền thuyết & Anh hùng',
    audioKey: 'stories/tr-16',
    illustrationKey: 'story-tr-16',
    targetRimes: ['ông', 'inh', 'ang'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Trưng Trắc là vợ Thi Sách, lạc tướng đất Mê Linh. Đã từ lâu, Mê Linh rộn rã tiếng trống. Đó là những chiếc trống lớn đúc toàn bằng đồng, rực rỡ sắc vàng, rền vang những âm thanh hùng tráng. Đó cũng là vật quý có từ thời các vua Hùng bắt đầu dựng nước.',
          'Bỗng giặc Hán tràn sang xâm lược nước ta. Đám quân mạnh nhất của chúng đóng ngay trên đất Mê Linh. Giáo sắt, gươm thép của giặc tua tủa khắp nơi. Tướng giặc là Tô Định, rất tham lam, tàn bạo. Quân lính của nó cầm gươm giáo lăm lăm trong tay để vơ vét sản vật đất Mê Linh, lùa ép dân Mê Linh vào rừng săn tê giác, đào núi tìm mỏ quý, khiến bao người chết mất xác. Thế là trên đất Mê Linh tắt lịm tiếng trống đồng.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Trưng Trắc đau lòng trước cảnh đất nước bị giày xéo, muôn dân lầm than. Bà bàn với chồng là Thi Sách mưu việc khởi nghĩa, đuổi giặc ra khỏi đất nước. Trưng Nhị cũng hăm hở cùng chị ngày đêm lo việc luyện rèn dân binh. Trống đồng Mê Linh sắp sửa rung lên những hiệu lệnh ra quân.',
          'Giữa lúc ấy, tướng giặc Tô Định nghe ngóng tình hình. Nó rắp tâm dập tắt cuộc nổi dậy ngay từ khi mới nhen nhóm. Nó cho người mời Thi Sách đến rồi trở mặt, thét quân lính bắt trói ông về tội chống lại chúng. Nó ra lệnh chém đầu ông ngay để đe dọa những người khác.',
          'Vừa nghe tin dữ, lòng người khắp nước Việt bừng bừng căm giận. Hai chị em Trưng Trắc, Trưng Nhị lại đã từ lâu nung nấu hận thù, quyết định ra lệnh khởi nghĩa. Trống đồng gầm lên như sấm. Những tiếng trống ầm ầm giục giã mọi người cầm vũ khí đứng lên giết giặc.',
          'Dân Mê Linh và cả nước ùn ùn kéo theo hai chị em Bà Trưng. Giáo đồng, rìu đồng vung lên sáng lóa. Giặc Hán cuống cuồng tháo chạy. Tướng giặc Tô Định vô cùng hoảng sợ phải cắt râu, thay áo, giả làm người dân thường để lẩn trốn. Tiếng trống đồng vang vang đuổi theo. Chẳng mấy chốc, đất nước sạch bóng quân thù.',
          'Thế là Hai Bà Trưng đã giành lại non sông, trả xong thù nhà. Quê hương xanh tươi trở lại. Tiếng trống đồng lại dõng dạc rền vang trên đất Mê Linh và trên khắp non sông hùng vĩ của nước Việt ta.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Mê Linh',
        meaning: 'Vùng đất cổ ở phía bắc thủ đô Hà Nội, xưa kia là kinh đô nước ta thời Hai Bà Trưng.',
      },
      {
        word: 'Lạc tướng',
        meaning: 'Vị quan đứng đầu một vùng đất giúp vua Hùng cai quản và bảo vệ đất nước.',
      },
      {
        word: 'Hùng tráng',
        meaning: 'Mạnh mẽ, vang dội và đầy oai nghiêm.',
      },
      {
        word: 'Nhen nhóm',
        meaning: 'Vừa mới bắt đầu nảy sinh, chuẩn bị lớn mạnh lên.',
      },
    ],
    moral:
      'Tiếng trống Mê Linh nhắc chúng ta luôn tự hào về lòng yêu nước, sự dũng cảm và tinh thần đoàn kết bảo vệ quê hương của ông cha ta từ ngàn xưa.',
    questions: [
      {
        id: 'tr-16-q1',
        kind: 'comprehension',
        prompt: 'Hai chị em anh hùng nào đã phất cờ khởi nghĩa trên đất Mê Linh?',
        options: [
          {
            label: 'Trưng Trắc và Trưng Nhị',
            correct: true,
            explanation:
              'Đúng rồi! Hai chị em Trưng Trắc, Trưng Nhị chính là Hai Bà Trưng anh hùng của dân tộc ta.',
          },
          {
            label: 'Sơn Tinh và Thủy Tinh',
            correct: false,
            explanation: 'Chưa đúng đâu, đây là câu chuyện về hai nữ anh hùng đất Mê Linh cơ!',
          },
          {
            label: 'Thánh Gióng và Mai An Tiêm',
            correct: false,
            explanation: 'Bé đọc lại tên hai chị em ở đầu câu chuyện nhé!',
          },
        ],
        hint: 'Hai bà đều mang họ Trưng đấy bé ạ!',
      },
      {
        id: 'tr-16-q2',
        kind: 'comprehension',
        prompt: 'Âm thanh nào đã vang lên như sấm, giục giã toàn dân đứng lên đánh giặc?',
        options: [
          {
            label: 'Tiếng trống đồng Mê Linh',
            correct: true,
            explanation:
              'Chính xác! Tiếng trống đồng hào hùng đã hiệu triệu nhân dân cả nước đánh đuổi giặc Hán, giành lại non sông.',
          },
          {
            label: 'Tiếng sáo diều trên cánh đồng',
            correct: false,
            explanation: 'Không phải tiếng sáo diều đâu, đó là âm thanh từ một báu vật đúc bằng đồng đấy.',
          },
          {
            label: 'Tiếng chuông gió trước hiên nhà',
            correct: false,
            explanation: 'Bé nhìn lại tựa đề của câu chuyện để tìm đáp án nhé!',
          },
        ],
        hint: 'Báu vật này đúc toàn bằng đồng, có từ thời các vua Hùng dựng nước.',
      },
    ],
  },
  {
    id: 'tr-17',
    storyNumber: 17,
    title: 'Quả táo',
    subtitle: 'Bác Gấu phân xử thật công bằng cho Thỏ, Quạ và Nhím',
    theme: 'gia_dinh',
    themeLabel: 'Gia đình & Yêu thương',
    audioKey: 'stories/tr-17',
    illustrationKey: 'story-tr-17',
    targetRimes: ['ao', 'âu', 'ân'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Trời cuối thu. Từ lâu cây đã rụng lá. Cây táo giữa rừng chỉ còn mỗi một quả.',
          'Vào một buổi sáng, chú Thỏ chạy chơi, chợt trông thấy quả táo treo lơ lửng trên cành.',
          'Nhưng làm sao hái được? Táo ở tít trên cành cao, Thỏ nhảy mãi không tới.',
          'Vừa lúc ấy, một chú Quạ đậu trên cây thông gần đấy kêu lên mấy tiếng: "Quạ... quạ... quạ...".',
          'Thỏ nhìn lên, gọi:',
          '- Anh Quạ ơi! Hái hộ tôi quả táo!',
          'Quạ rời cành thông, bay sang cây táo và vặt quả. Nhưng mỏ Quạ không giữ nổi quả táo. Quả táo rơi xuống trúng vào Nhím đang ngủ dưới gốc cây, cắm ngay vào lông Nhím. Nhím ù té chạy.',
          'Thỏ vội kêu lên:',
          '- Anh Nhím! Đứng lại! Đứng lại! Anh mang táo của tôi đi đâu thế?',
          'Nhím đứng lại cãi:',
          '- Táo của tôi chứ! Quả táo rụng, tôi bắt được kia mà!',
          'Quạ cũng bay đến, bảo:',
          '- Cãi nhau làm gì? Quả táo của tôi. Chính tôi hái!',
          'Cả ba tranh nhau. Chẳng ai chịu ai.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Vừa lúc đó, Gấu đi tới, giọng ồm ồm nói:',
          '- Có chuyện gì mà làm ầm ĩ lên thế?',
          'Cả ba kể đầu đuôi câu chuyện và nhờ Gấu phân xử.',
          'Gấu suy nghĩ một lát rồi hỏi:',
          '- Ai trông thấy táo?',
          '- Cháu, cháu thấy! - Thỏ nhanh nhẩu đáp.',
          '- Ai hái táo?',
          '- Cháu, cháu hái ạ! - Quạ vội kêu lên.',
          '- Được rồi! Thế ai bắt được táo?',
          '- Cháu, chính cháu bắt được! - Nhím nói.',
          'Gấu gật gật đầu, phân xử:',
          '- Cả ba đều đúng. Cả ba đều có công. Vậy thì cháu nào cũng được ăn táo.',
          '- Nhưng chỉ có một quả thôi, vậy ai ăn, ai đừng? - Nhím, Thỏ, Quạ đều nói.',
          '- Có gì khó đâu! - Gấu nói - Bổ ra làm ba phần bằng nhau, mỗi cháu lấy một phần.',
          'Tất cả đều thốt lên:',
          '- À, ra thế! Vậy mà trước đây bọn cháu không nghĩ ra!',
        ],
      },
      {
        number: 3,
        paragraphs: [
          'Nhím nhanh nhẩu đem quả táo bổ ra làm tư.',
          'Nhím đưa một miếng cho Thỏ:',
          '- Này, phần cậu. Cậu trông thấy táo trước tiên.',
          'Miếng thứ hai, Nhím đưa cho Quạ:',
          '- Đây, phần cậu. Công cậu hái táo.',
          'Miếng thứ ba, Nhím giữ cho mình:',
          '- Phần này của Nhím vì Nhím nhặt được.',
          'Còn miếng thứ tư, Nhím đưa Gấu:',
          '- Còn phần này dành để biếu bác.',
          '- Bác có công gì đâu? - Gấu ngạc nhiên hỏi.',
          'Quạ nhanh nhẩu đáp:',
          '- Bác phân xử công bằng và còn làm cho chúng cháu hiểu ra.',
          'Thế là cả bốn đều vui vẻ nhận phần táo của mình.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Phân xử',
        meaning: 'Giải quyết rõ ràng một chuyện tranh giành, cãi cọ để mọi người cùng đồng ý.',
      },
      {
        word: 'Công bằng',
        meaning: 'Đối xử với mọi người ai cũng như ai, không thiên vị riêng ai cả.',
      },
    ],
    moral:
      'Biết nhường nhịn, chia sẻ và đối xử công bằng với bạn bè thì ai cũng vui vẻ, hòa thuận và thêm yêu quý nhau.',
    questions: [
      {
        id: 'tr-17-q1',
        kind: 'comprehension',
        prompt: 'Vì sao Thỏ, Quạ và Nhím lại tranh cãi nhau về quả táo?',
        options: [
          {
            label: 'Vì Thỏ nhìn thấy, Quạ hái xuống còn Nhím bắt được, ai cũng cho là táo của mình',
            correct: true,
            explanation:
              'Đúng rồi! Cả ba bạn đều góp một phần công sức nên ban đầu bạn nào cũng tưởng quả táo là của riêng mình.',
          },
          {
            label: 'Vì không bạn nào chịu ăn quả táo chua',
            correct: false,
            explanation: 'Không đâu, quả táo ngon lắm nên bạn nào cũng muốn nhận về mình đấy!',
          },
          {
            label: 'Vì các bạn làm rơi quả táo xuống suối mất rồi',
            correct: false,
            explanation: 'Quả táo rơi cắm vào bộ lông nhọn của bạn Nhím cơ mà bé ơi!',
          },
        ],
        hint: 'Bé nhớ lại công việc của từng bạn Thỏ, Quạ và Nhím ở phần 1 nhé!',
      },
      {
        id: 'tr-17-q2',
        kind: 'comprehension',
        prompt: 'Vì sao Nhím lại bổ quả táo làm bốn phần thay vì ba phần?',
        options: [
          {
            label: 'Để biếu thêm một phần cho bác Gấu đã phân xử công bằng',
            correct: true,
            explanation:
              'Giỏi lắm! Các bạn nhỏ rất biết ơn bác Gấu vì bác đã giúp cả nhóm hiểu ra và hòa thuận với nhau.',
          },
          {
            label: 'Vì Nhím muốn ăn hai phần cho no bụng',
            correct: false,
            explanation: 'Nhím chỉ giữ đúng một phần cho mình thôi, thật tốt bụng phải không nào!',
          },
          {
            label: 'Vì Nhím đếm nhầm số người đang đứng ở đó',
            correct: false,
            explanation: 'Nhím cố ý chia làm tư để mời bác Gấu cùng ăn đấy bé ạ.',
          },
        ],
        hint: 'Bé xem lại miếng táo thứ tư Nhím đã đưa cho ai nhé!',
      },
    ],
  },
  {
    id: 'tr-18',
    storyNumber: 18,
    title: 'Thần sắt',
    subtitle: 'Người khách hiền lành mang lại ấm no cho anh nông dân nghèo',
    theme: 'truyen_thuyet',
    themeLabel: 'Truyền thuyết & Anh hùng',
    audioKey: 'stories/tr-18',
    illustrationKey: 'story-tr-18',
    targetRimes: ['ưa', 'ang', 'ao'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Ngày xưa, có anh nông dân sống một mình ở ven rừng. Anh làm ăn rất vất vả, chặt củi, đẽo cây bằng dao đá, đào hố, tra bắp bằng đầu gậy. Anh khổ quá nên người đen đủi, xấu xí.',
          'Một đêm, anh nằm mơ thấy Bụt hiện lên bảo:',
          '- Ngày mai con ra cửa, thấy ba người cưỡi ba con ngựa xin vào ngủ trọ thì chọn lấy một người mà con ưng ý mời vào, con đừng lo chuyện nhà chật chội.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Quả nhiên, chiều hôm sau, anh thấy một người cưỡi ngựa đi qua. Người đó mặc áo quần trắng tinh, con ngựa cũng trắng, hơi bạc tỏa ra lạnh toát, đứng trước lều, hoạnh họe:',
          '- Nhà ngươi có chỗ thì cho ta trọ. Hãy thu xếp chóng đi!',
          'Anh ngước nhìn khách và trả lời:',
          '- Lều rách của tôi không có chỗ xứng đáng để tiếp khách. Xin mời ông đi nơi khác.',
          'Lát sau, anh lại thấy một người toàn thân dát vàng chói lọi, cưỡi một con ngựa vàng, dáng bệ vệ. Hơi vàng ở người đó cũng tỏa ra lạnh buốt. Anh nông dân sợ quá, từ chối không cho vào.',
          'Đến lúc trăng gần lên, anh thấy một người toàn thân đen đủi, xấu xí nhưng khỏe mạnh, cưỡi con ngựa cũng đen, đến xin trọ. Người này trông cũng hiền lành như anh. Anh nông dân tự dưng thấy vui trong lòng bèn đồng ý cho trọ.',
        ],
      },
      {
        number: 3,
        paragraphs: [
          'Nhưng lạ quá, sáng hôm sau ngủ dậy, anh không thấy người đó và con ngựa đâu cả. Ở chỗ ngủ chỉ thấy một cục gì đen sì và cứng như đá.',
          'Anh liền đem cục ấy ra rèn cày, cuốc và dao để đốn cây, khai phá ruộng nương. Từ đó, đời sống của anh khá dần, anh hết khổ và sống cuộc đời ngày càng no ấm, đầy đủ. Thân hình anh trở nên vạm vỡ, da dẻ hồng hào. Sau này anh mới biết người khách mà anh bằng lòng cho ngủ trọ đó chính là Thần Sắt.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Ưng ý',
        meaning: 'Cảm thấy vừa ý, hợp với lòng mình.',
      },
      {
        word: 'Hoạnh họe',
        meaning: 'Lên mặt bắt bẻ, đòi hỏi hết điều này đến điều khác.',
      },
    ],
    moral:
      'Không phải thứ gì sáng lấp lánh cũng quý nhất. Biết trân trọng sự hiền lành, chân chất và chăm chỉ lao động sẽ mang đến cuộc sống ấm no, hạnh phúc.',
    questions: [
      {
        id: 'tr-18-q1',
        kind: 'comprehension',
        prompt: 'Trong ba vị khách cưỡi ngựa đi qua, anh nông dân đã chọn ai vào ngủ trọ?',
        options: [
          {
            label: 'Người khách đen đủi nhưng khỏe mạnh, hiền lành cưỡi ngựa đen',
            correct: true,
            explanation:
              'Đúng rồi! Anh nông dân không ham vẻ lộng lẫy lạnh lẽo mà chọn vị khách hiền lành gần gũi với mình.',
          },
          {
            label: 'Người khách mặc áo trắng tinh cưỡi ngựa trắng',
            correct: false,
            explanation: 'Người khách áo trắng rất kiêu căng, hay hoạnh họe nên anh nông dân đã từ chối.',
          },
          {
            label: 'Người khách toàn thân dát vàng chói lọi cưỡi ngựa vàng',
            correct: false,
            explanation: 'Hơi vàng tỏa ra lạnh buốt khiến anh nông dân sợ quá nên không dám mời vào.',
          },
        ],
        hint: 'Vị khách thứ ba đến lúc trăng gần lên, trông rất khỏe mạnh và hiền lành đấy bé!',
      },
      {
        id: 'tr-18-q2',
        kind: 'comprehension',
        prompt: 'Anh nông dân đã làm gì với cục sắt đen sì mà vị khách để lại?',
        options: [
          {
            label: 'Đem rèn cày, cuốc và dao để khai phá ruộng nương',
            correct: true,
            explanation:
              'Chính xác! Nhờ có công cụ bằng sắt chắc khỏe và chăm chỉ làm việc, cuộc sống của anh ngày càng no ấm.',
          },
          {
            label: 'Vứt bỏ ra ven rừng vì tưởng là hòn đá thường',
            correct: false,
            explanation: 'Anh đã khéo léo đem đi rèn thành dụng cụ làm ruộng đấy bé ơi!',
          },
          {
            label: 'Đem ra chợ đổi lấy quần áo mới',
            correct: false,
            explanation: 'Anh không bán đâu, anh dùng nó để tự tay làm nên cuộc sống ấm no.',
          },
        ],
        hint: 'Bé xem lại phần 3 xem anh đã rèn ra những món đồ gì để làm ruộng nhé!',
      },
    ],
  },
  {
    id: 'tr-19',
    storyNumber: 19,
    title: 'Ông Trạng thả diều',
    subtitle: 'Cậu bé chăn trâu ham học Nguyễn Hiền đỗ Trạng nguyên năm mười ba tuổi',
    theme: 'tri_khon',
    themeLabel: 'Trí khôn & Chăm chỉ',
    audioKey: 'stories/tr-19',
    illustrationKey: 'story-tr-19',
    targetRimes: ['iêu', 'ang', 'ao'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Ngày xưa, có một gia đình nghèo sinh ra một chú bé tên là Nguyễn Hiền.',
          'Từ bé, chú đã biết tự dán lấy diều để chơi. Chú thích chơi diều đến nỗi người làng bảo chú là sinh ra với cánh diều.',
          'Năm lên sáu tuổi, chú được bố mẹ cho theo học một ông thầy ở trong làng. Chú có một trí nhớ khác thường. Nghe giảng bài đến đâu, chú nhớ và thuộc ngay đến đấy.',
          'Một hôm, thầy kinh ngạc thấy chú học thuộc mỗi ngày những hai mươi trang sách mà chú vẫn có thì giờ thả diều.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Được ít lâu, gia đình quá túng thiếu, chú đành phải thôi học, ở nhà giúp đỡ bố mẹ.',
          'Từ đó, ngày nào chú cũng dậy sớm, làm hết công việc trong nhà rồi tranh thủ đi cắt cỏ, cho trâu ăn no, để kịp giờ đến lớp học ở trường làng nghe nhờ. Bất cứ trời mưa nắng thế nào, thầy giáo cũng thấy một chú bé chăn trâu đứng ngoài cửa lớp chăm chú nghe giảng sách.',
          'Ban ngày thì thế, tối đến dọn dẹp xong việc nhà, chú tìm đến nhà bạn, đợi bạn học thuộc bài rồi mượn sách để học. Những đêm không trăng, người ta thấy chú cầm đèn lần soi từng dòng chữ. Đèn của chú, chú tự làm lấy bằng chiếc vỏ trứng gà và mấy con đom đóm.',
          'Ngoài cuốn vở học bằng mảnh lá chuối phơi khô, chú còn rất nhiều vở tập viết khác, lúc là lưng trâu, lúc là nền đất, nền cát san bằng. Bút của chú cũng chỉ là ngón tay, chiếc que hay mảnh gạch vỡ...',
          'Mỗi lần có kì thi ở trường, chú cũng làm bài và nhờ bạn nộp xin thầy chấm. Bài của chú viết trên lá chuối khô, xem xong thầy rất sửng sốt thấy chữ chú viết đã đẹp, văn chú lại hay, vượt xa tất cả những học trò của thầy.',
          'Bận làm, bận học như thế, nhưng trên bầu trời quê hương chú, luôn có cánh diều của chú thả. Chú tìm nhựa cây, nhựa sung phết cánh diều rất khéo, luộc tre nối dây rất chắc, cho nên diều của chú vừa to, vừa bay cao. Đặc biệt chú khoét sáo rất khéo nên tiếng sáo diều của chú vừa trong trẻo vừa véo von trầm bổng.',
        ],
      },
      {
        number: 3,
        paragraphs: [
          'Tiếng tăm chú bé học giỏi được đồn đại ngày một xa. Tuy thế, mọi người vẫn rất ngạc nhiên khi được tin trong một khoa thi, chú đỗ Trạng nguyên.',
          'Năm đó, ông Trạng Nguyễn Hiền - chú bé nổi tiếng ham học và mê thả diều của chúng ta - mới vừa mười ba tuổi!',
        ],
      },
    ],
    glossary: [
      {
        word: 'Trạng nguyên',
        meaning: 'Người đỗ đứng đầu kì thi cao nhất ở kinh đô ngày xưa.',
      },
      {
        word: 'Kinh ngạc',
        meaning: 'Thấy rất lạ lùng, bất ngờ đến mức khó tin nổi.',
      },
      {
        word: 'Đồn đại',
        meaning: 'Tin tức lan truyền rộng rãi khắp mọi nơi ai cũng biết.',
      },
    ],
    moral:
      'Dù hoàn cảnh có khó khăn đến đâu, nếu biết yêu thích học hỏi, vượt khó và cân bằng giữa học tập với vui chơi lành mạnh, ta đều có thể vươn tới thành công rực rỡ.',
    questions: [
      {
        id: 'tr-19-q1',
        kind: 'comprehension',
        prompt: 'Khi phải nghỉ học ở nhà, Nguyễn Hiền đã dùng gì để làm đèn soi chữ vào những đêm không trăng?',
        options: [
          {
            label: 'Chiếc vỏ trứng gà đựng mấy con đom đóm',
            correct: true,
            explanation:
              'Đúng rồi! Cậu bé thật sáng tạo và ham học, biết tự làm chiếc đèn đom đóm nhỏ xinh để đọc sách.',
          },
          {
            label: 'Một ngọn nến lớn mua từ ngoài chợ',
            correct: false,
            explanation: 'Nhà cậu rất nghèo nên cậu tự chế đèn từ những thứ tìm được quanh nhà đấy.',
          },
          {
            label: 'Một chiếc đèn lồng giấy đỏ',
            correct: false,
            explanation: 'Chưa đúng rồi, bé thử nhớ lại loài côn trùng phát sáng trong đêm hè nhé!',
          },
        ],
        hint: 'Chiếc đèn đặc biệt đó làm từ vỏ trứng và một loài bọ nhỏ biết phát sáng.',
      },
      {
        id: 'tr-19-q2',
        kind: 'comprehension',
        prompt: 'Nguyễn Hiền đỗ Trạng nguyên khi mới bao nhiêu tuổi?',
        options: [
          {
            label: 'Mười ba tuổi',
            correct: true,
            explanation:
              'Tuyệt vời! Mới mười ba tuổi mà cậu bé ham học và mê thả diều ấy đã đỗ đầu cả nước khiến ai cũng ngưỡng mộ.',
          },
          {
            label: 'Sáu tuổi',
            correct: false,
            explanation: 'Sáu tuổi là năm cậu mới bắt đầu theo học thầy đồ trong làng bé ạ.',
          },
          {
            label: 'Hai mươi tuổi',
            correct: false,
            explanation: 'Cậu đỗ Trạng nguyên còn trẻ hơn thế nhiều lắm!',
          },
        ],
        hint: 'Bé xem lại câu cuối cùng của câu chuyện nhé!',
      },
    ],
  },
  {
    id: 'tr-20',
    storyNumber: 20,
    title: 'Ai ngoan sẽ được thưởng',
    subtitle: 'Lời nhận lỗi dũng cảm của bạn Tộ khi Bác Hồ đến thăm chia kẹo',
    theme: 'gia_dinh',
    themeLabel: 'Gia đình & Yêu thương',
    audioKey: 'stories/tr-20',
    illustrationKey: 'story-tr-20',
    targetRimes: ['oan', 'eo', 'au'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Một buổi sáng, Bác Hồ đến thăm trại nhi đồng. Vừa thấy Bác, các em nhỏ ùa ra đón Bác. Em nào cũng muốn đến thật gần Bác để nhìn Bác cho rõ. Có em cứ đi giật lùi phía trước Bác. Những em nhỏ nhất cũng cố chen vào để được gần Bác hơn. Những em lớn ở ngoài cùng, đã nhìn rõ Bác rồi, vẫn cứ kiễng chân lên để nhìn cho rõ hơn tí nữa.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Bác dắt tay hai em nhỏ nhất đi giữa đàn trẻ. Mắt Bác sáng hơn, vẻ mặt Bác hồng hào hơn lúc thường. Bác cùng các em vào phòng họp rồi đi xem phòng ăn, phòng ngủ, nhà bếp, chỗ tắm rửa. Khi trở lại phòng họp, Bác ngồi giữa các em hỏi:',
          '- Các cháu chơi có vui không?',
          'Những tiếng trả lời non nớt vang lên: "Thưa Bác, vui lắm ạ!". Bác lại hỏi:',
          '- Ăn có no không?',
          '- No ạ!',
          '- Các cô có mắng phạt các cháu không?',
          '- Không ạ!',
          'Bác khen:',
          '- Thế thì tốt lắm! Bây giờ, Bác chia kẹo cho các cháu. Các cháu có thích kẹo không?',
          'Từng ấy cánh tay giơ lên:',
          '- Có ạ! Có ạ!',
          'Một em bé giơ tay xin nói:',
          '- Thưa Bác, ai ngoan thì được ăn kẹo, ai không ngoan thì không được ăn ạ!',
          '- Các cháu có đồng ý không?',
          '- Đồng ý ạ! Đồng ý ạ!',
        ],
      },
      {
        number: 3,
        paragraphs: [
          'Các cháu đứng thành vòng rộng. Bác cầm gói kẹo đi chia khắp lượt, tự tay đưa cho từng em. Đến lượt em Tộ thì Tộ không giơ tay ra nhận, chỉ khẽ thưa:',
          '- Thưa Bác, hôm nay cháu không vâng lời cô. Cháu không ngoan, không được ăn kẹo của Bác!',
          'Bác cười trìu mến, xoa đầu đứa cháu nhỏ dũng cảm và khen:',
          '- Cháu biết nhận lỗi, thế là ngoan lắm đấy! Cháu vẫn được phần kẹo như các cháu khác.',
          'Tộ mừng rỡ, cầm lấy kẹo của Bác cho.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Trại nhi đồng',
        meaning: 'Ngôi nhà chung ấm áp nơi nhiều bạn nhỏ cùng ăn ở, học tập và vui chơi.',
      },
      {
        word: 'Kiễng chân',
        meaning: 'Nhón cao đầu mũi chân lên để đứng cao hơn và nhìn cho rõ.',
      },
      {
        word: 'Trìu mến',
        meaning: 'Ánh mắt, nụ cười hay cử chỉ rất hiền hòa, chan chứa yêu thương.',
      },
    ],
    moral:
      'Ai cũng có lúc lỡ mắc lỗi, nhưng biết thật thà và dũng cảm nhận lỗi để sửa sai mới chính là em bé ngoan đáng khen ngợi.',
    questions: [
      {
        id: 'tr-20-q1',
        kind: 'comprehension',
        prompt: 'Khi Bác Hồ chia kẹo đến lượt mình, vì sao bạn Tộ lại không giơ tay nhận?',
        options: [
          {
            label: 'Vì Tộ thật thà nhận lỗi hôm nay mình chưa vâng lời cô nên nghĩ mình không ngoan',
            correct: true,
            explanation:
              'Đúng rồi! Tộ rất trung thực, không giấu lỗi của mình dù rất thích kẹo của Bác.',
          },
          {
            label: 'Vì Tộ bị đau răng nên không thích ăn kẹo ngọt',
            correct: false,
            explanation: 'Tộ vẫn rất vui khi được Bác cho kẹo đấy, chỉ vì bạn ấy tự thấy mình mắc lỗi thôi.',
          },
          {
            label: 'Vì Tộ muốn nhường hết kẹo cho các bạn nhỏ hơn',
            correct: false,
            explanation: 'Bé đọc lại lời Tộ khẽ thưa với Bác Hồ ở phần 3 nhé!',
          },
        ],
        hint: 'Bạn Tộ đã thưa thật với Bác chuyện gì xảy ra với cô giáo hôm ấy nhỉ?',
      },
      {
        id: 'tr-20-q2',
        kind: 'comprehension',
        prompt: 'Bác Hồ đã nói gì và làm gì sau khi nghe Tộ nhận lỗi?',
        options: [
          {
            label: 'Bác khen Tộ biết nhận lỗi thế là ngoan lắm và vẫn tặng kẹo cho Tộ',
            correct: true,
            explanation:
              'Tuyệt vời! Bác Hồ vô cùng yêu thương thiếu nhi và rất quý đức tính thật thà, dũng cảm nhận lỗi.',
          },
          {
            label: 'Bác không cho Tộ ăn kẹo để phạt Tộ',
            correct: false,
            explanation: 'Không đâu, Bác cười trìu mến xoa đầu khen Tộ và vẫn chia phần kẹo cho bạn ấy.',
          },
          {
            label: 'Bác bảo Tộ đứng ra ngoài vòng tròn',
            correct: false,
            explanation: 'Bác rất thương các em nhỏ, Bác đã khen ngợi sự dũng cảm của Tộ cơ!',
          },
        ],
        hint: 'Bé xem lại nụ cười và lời khen trìu mến của Bác ở cuối truyện nhé!',
      },
    ],
  },
  {
    id: 'tr-21',
    storyNumber: 21,
    title: 'Hai anh em',
    subtitle: 'Tình anh em mồ côi thương yêu, vượt mọi hiểm nguy để cứu nhau',
    theme: 'gia_dinh',
    themeLabel: 'Gia đình & Yêu thương',
    audioKey: 'stories/tr-21',
    illustrationKey: 'story-tr-21',
    targetRimes: ['im', 'ương', 'ao'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Ngày xửa ngày xưa, có hai anh em mồ côi cha mẹ, nhà rất nghèo. Hai anh em rất thương yêu nhau. Hằng ngày, anh lên rừng kiếm củi bán lấy tiền nuôi em. Em gái ở nhà chăm sóc một mảnh vườn rau. Cô vui tươi như con chim non, tuy làm lụng vất vả nhưng miệng luôn luôn ca hát. Ngày ngày, một bầy chim nhỏ đến giúp cô bắt sâu, nhặt cỏ và nô đùa, ca hát với cô. Cô bé yêu chim lắm, cô lấy thóc, gạo cho chim ăn. Chim ăn rào rào rồi lại hót ríu rít. Thường thường, sau khi chăm sóc vườn rau, cô bé và bầy chim cùng nhau ca hát. Giọng cô bé hòa vào tiếng chim hót làm cho xóm làng thêm vui. Ai cũng yêu quý cô bé và đàn chim.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Tiếng hát của cô được gió mang đi khắp nơi. Một hôm, tiếng hát thanh tao ấy lọt vào tai một con quỷ dữ. Nó sục sạo khắp nơi và tìm bắt được bầy chim và cô bé. Quỷ ác mang lên núi cao, nhốt cô bé và bầy chim vào chiếc lồng sắt. Nó hí hửng chờ nghe tiếng hát của cô. Cô bé nhớ anh, nhớ xóm làng ngồi ủ rũ trong chiếc lồng không buồn cất tiếng hát. Bầy chim cũng lặng im. Quỷ ác thấy vậy tức lắm, nó làm phép lấy nước dãi của nó bôi vào từng chiếc nan lồng. Lập tức những chiếc nan lồng trở thành cứng như sắt xù xì, gai đâm tua tủa. Quỷ ác ngắm chiếc lồng có vẻ hài lòng lắm. Nó đem lồng treo lên một cành cây rất cao rồi bỏ đi. Nó tin rằng cô bé và bầy chim sẽ chết đói trong lồng.',
        ],
      },
      {
        number: 3,
        paragraphs: [
          'Người anh đi kiếm củi về, không thấy em đâu. Anh ta gọi khản cả cổ suốt ngày đêm mà không nghe tiếng em gái đáp lại. Tìm khắp nơi không thấy em đâu, anh bồn chồn thương em vô hạn.',
          'Trong lúc đó, cô bé đã tìm ra được chiếc nan lồng yếu nhất. Cô lấy hết sức mình uốn cong chiếc nan đó, cố nới rộng khe hở. Khe chỉ đủ cho một chú chim bé nhất chui ra ngoài. Cô bé nhờ chim bay về, báo tin cho anh cô biết. Chú chim bé nhỏ lượn quanh một vòng chào tạm biệt cô và các bạn rồi bay vút về nhà.',
          'Được tin em bị quỷ ác bắt, người anh vội vã lên đường đi cứu. Anh cùng chim vượt không biết bao nhiêu núi cao, băng qua không biết bao nhiêu suối sâu, rừng rậm. Cuối cùng, người anh đến nơi em gái bị quỷ ác nhốt. Không một phút nghỉ ngơi, anh bám dây leo lên cành cây cao, mặc cho gai đâm, gió quật. Mình anh ướt đẫm mồ hôi, tay chân anh bị gai cào rớm máu. Cô bé thấy anh đến cứu, vừa mừng, vừa thương anh. Nước mắt cô giàn giụa. Những giọt nước mắt trong như những hạt sương mai rơi xuống xoa dịu những vết gai đâm toạc máu và tăng thêm sức mạnh cho người anh. Người anh đã leo lên đến nơi. Anh rút dao, chặt đứt nan lồng, giải thoát cho bầy chim và em gái...',
          'Mùa xuân lại đến. Núi rừng, thôn xóm lại rộn ràng tiếng hát lời ca của cô gái và bầy chim.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Thanh tao',
        meaning: 'Trong sáng, nhẹ nhàng và đẹp đẽ.',
      },
      {
        word: 'Nước dãi',
        meaning: 'Nước bọt chảy ra bên ngoài miệng.',
      },
      {
        word: 'Hài lòng',
        meaning: 'Cảm thấy vui vẻ, thích thú vì đúng như ý mình muốn.',
      },
    ],
    moral:
      'Tình cảm anh em ruột thịt thật thiêng liêng. Khi biết yêu thương, đùm bọc và hết lòng vì nhau, tình thương ấy sẽ tiếp thêm sức mạnh để vượt qua mọi gian khó.',
    questions: [
      {
        id: 'tr-21-q1',
        kind: 'comprehension',
        prompt: 'Cô bé trong chiếc lồng sắt đã làm cách nào để báo tin cho anh trai biết?',
        options: [
          {
            label: 'Uốn cong chiếc nan lồng yếu nhất để chú chim bé nhất bay ra về báo tin cho anh',
            correct: true,
            explanation:
              'Đúng rồi! Nhờ sự nhanh trí của cô bé và sự giúp đỡ của chú chim nhỏ, người anh mới biết đường đến cứu.',
          },
          {
            label: 'Hát thật to để gió thổi tiếng hát về tận nhà',
            correct: false,
            explanation: 'Lúc bị nhốt, cô bé rất buồn nhớ anh nên không cất tiếng hát đâu bé ạ.',
          },
          {
            label: 'Chờ con quỷ ngủ say rồi lấy chìa khóa mở cửa lồng',
            correct: false,
            explanation: 'Quỷ ác treo lồng lên cành cây cao rồi bỏ đi, cô bé đã nhờ một người bạn nhỏ bay về nhà đấy.',
          },
        ],
        hint: 'Bé xem lại bạn nào đủ nhỏ để chui qua khe hở giữa nan lồng nhé!',
      },
      {
        id: 'tr-21-q2',
        kind: 'comprehension',
        prompt: 'Điều kì diệu gì đã giúp người anh giảm đau và có thêm sức mạnh khi leo lên cứu em?',
        options: [
          {
            label: 'Những giọt nước mắt yêu thương của cô em gái rơi xuống xoa dịu vết gai đâm',
            correct: true,
            explanation:
              'Thật cảm động! Chính tình thương sâu nặng giữa hai anh em đã tiếp thêm sức mạnh để người anh cứu được em gái và bầy chim.',
          },
          {
            label: 'Một ông Bụt hiện ra tặng cho anh đôi cánh biết bay',
            correct: false,
            explanation: 'Không có ông Bụt nào đâu, người anh tự mình bám dây leo vượt qua gai nhọn để cứu em đấy.',
          },
          {
            label: 'Cơn mưa rào bất chợt đổ xuống làm mềm những chiếc gai',
            correct: false,
            explanation: 'Không phải nước mưa mà là giọt nước mắt trong như sương mai của cô em gái cơ!',
          },
        ],
        hint: 'Khi thấy anh trai bị gai cào rớm máu, cô em gái đã xúc động khóc đấy bé ạ.',
      },
    ],
  },
  {
    id: 'tr-22',
    storyNumber: 22,
    title: 'Quả tim của Khỉ',
    subtitle: 'Chú Khỉ con thông minh thoát khỏi mưu lừa của Cá sấu giả dối',
    theme: 'loai_vat',
    themeLabel: 'Thế giới Loài vật',
    audioKey: 'stories/tr-22',
    illustrationKey: 'story-tr-22',
    targetRimes: ['ưa', 'âu', 'im'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Trên bờ biển xanh kia, có một hàng dừa sai trĩu quả. Cành lá rậm rạp, một nửa trùm lên mặt đất, nửa kia lòa xòa trên mặt biển. Một tàu lá dừa dài nhất vươn ra quệt xuống mặt nước. Nơi đó cũng là nhà ở của một chú Khỉ con.',
          'Hằng ngày, Khỉ con vào rừng kiếm trái cây đem về. Ngồi đu đưa trên cành dừa, vừa ăn, Khỉ con vừa lắng tai nghe tiếng sóng biển rì rào, những cành lá dừa lao xao trong gió. Khỉ con bổ những quả dừa tơ chứa đầy nước thơm mát ra uống. Cuộc sống thú vị biết bao! Nhưng rồi Khỉ con thấy cũng buồn vì không có bạn.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Một ngày thu nắng ấm, Khỉ con đang ăn chuối, bỗng nghe tiếng quẫy dưới nước. Chú nhìn xuống: một con vật to, da đen sì, mình dài thượt. Cái đuôi to tướng nhô lên cao khỏi mặt nước. Cái mõm há rộng trông như một cái càng cua khổng lồ. Một hàm răng trắng nhọn hoắt như một lưỡi cưa sắc... Khỉ con nghĩ bụng: "Chà! Con gì thế nhỉ? Trông chẳng giống cá, chẳng giống cua". Nó bơi đến chỗ Khỉ con ở, trườn lên một bãi cát nhỏ, nằm phơi mình dưới nắng. Nó nhìn Khỉ con bằng cặp mắt ti hí với hai hàng nước mắt chảy dài, chảy dài. Khỉ con ngạc nhiên hỏi:',
          '- Bạn là ai? Sao bạn lại khóc?',
          '- Tôi là Cá sấu.',
          '- À! Thì ra bạn là Cá sấu. Nhưng sao bạn lại khóc?',
          '- Tôi buồn, buồn lắm bạn ạ!',
          '- Vì sao bạn buồn?',
          '- Tôi buồn vì chẳng có ai chơi với tôi cả.',
          'Khỉ con vui vẻ nói:',
          '- Ồ! Thế bạn đến đây chơi với tôi nhé!',
          'Khỉ con và Cá sấu nhận nhau là bạn. Hằng ngày, Cá sấu bơi đến chỗ Khỉ con. Khỉ con cho Cá sấu ăn bao nhiêu là hoa quả. Cá sấu há miệng đớp ngay. Nó ăn rất ngon lành và quên cả việc cám ơn bạn. Khỉ con ngồi vắt vẻo trên cây nói chuyện với Cá sấu dưới nước.',
        ],
      },
      {
        number: 3,
        paragraphs: [
          'Một hôm, Cá sấu bảo Khỉ con:',
          '- Tôi muốn mời bạn về thăm nhà tôi.',
          '- Cám ơn bạn đã mời tôi! Nhưng tôi không muốn đi, tôi sợ nước lạnh và không biết bơi.',
          '- Ồ! Không, không! Bạn đừng sợ. Bạn cứ đi với tôi, tôi để bạn ngồi trên lưng rồi tôi sẽ đưa bạn về nhà.',
          'Khỉ con liền víu một tàu lá dừa đu xuống, loáng một cái, Khỉ con đã ngồi trên lưng Cá sấu. Hai bạn bắt đầu ra đi. Đi được một lúc, Cá sấu bảo Khỉ con:',
          '- Bây giờ tôi phải nói với bạn điều này. Ông vua của chúng tôi ốm nặng. Thầy thuốc bảo phải ăn một quả tim khỉ mới khỏi bệnh. Tôi đưa bạn đến gặp vua chúng tôi, bạn phải cho chúng tôi quả tim của bạn đấy!',
        ],
      },
      {
        number: 4,
        paragraphs: [
          'Khỉ con nghĩ thầm: "À! Thì ra Cá sấu lừa mình. Còn mình thì lại tin những lời nói ngọt ngào của nó". Khỉ con nghĩ đến dòng nước mắt giả dối của Cá sấu, rồi lại nghĩ đến quả tim của mình sắp mất. Mất tim sẽ chết, Khỉ con lo sợ, muốn khóc to lên nhưng nó lại thôi. Nó nghĩ cách tự cứu mình.',
          'Nó bèn giả vờ đập vào lưng Cá sấu kêu lên:',
          '- Chán quá! Sao bạn không bảo tôi trước? Tôi có đeo quả tim trong mình đâu. Tôi để tim ở nhà, trong đám cành dừa rậm rạp ấy. Hãy đưa tôi trở lại, tôi sẽ lấy quả tim của tôi đưa cho ông vua của bạn.',
          'Cá sấu tưởng thật, bơi trở về rất nhanh đến chỗ cây dừa Khỉ con ở. Khỉ con đu vút lên cành cây cao nhất rồi quay xuống mắng cho Cá sấu một trận:',
          '- Này Cá sấu ơi! Mày tưởng tao ngu ngốc à! Tao lại đưa tim cho lão vua độc ác của mày ăn à! Đồ Cá sấu giả dối kia, cút đi, cút đi, không ai làm bạn với mày cả!',
          'Nói rồi Khỉ con thông minh vứt bao nhiêu vỏ dừa xuống trúng đầu Cá sấu. Cá sấu vội lặn sâu xuống biển lủi mất.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Khổng lồ',
        meaning: 'To lớn lạ thường, to hơn rất nhiều so với bình thường.',
      },
      {
        word: 'Cá sấu',
        meaning: 'Một loài bò sát to lớn, có hàm răng sắc và rất dữ, sống ở sông lớn hoặc vùng nước ven biển.',
      },
    ],
    moral:
      'Tình bạn đẹp cần sự chân thành, tin cậy lẫn nhau. Khi gặp chuyện nguy hiểm, hãy giữ bình tĩnh và nhanh trí tìm cách tự bảo vệ mình, đồng thời biết chọn bạn tốt mà chơi.',
    questions: [
      {
        id: 'tr-22-q1',
        kind: 'comprehension',
        prompt: 'Cá sấu đã lừa Khỉ con ngồi lên lưng mình để làm gì?',
        options: [
          {
            label: 'Đưa Khỉ về lấy quả tim cho vua của Cá sấu đang bị ốm nặng',
            correct: true,
            explanation:
              'Đúng rồi! Cá sấu thật giả dối, ăn bao nhiêu hoa quả của Khỉ mà lại nỡ lừa hại bạn mình.',
          },
          {
            label: 'Đưa Khỉ sang đảo bên kia hái thêm chuối chín',
            correct: false,
            explanation: 'Cá sấu chỉ giả vờ mời Khỉ về thăm nhà để lừa lấy quả tim thôi đấy.',
          },
          {
            label: 'Dạy cho Khỉ con cách bơi dưới biển xanh',
            correct: false,
            explanation: 'Cá sấu không hề có ý tốt muốn dạy Khỉ bơi đâu bé ơi!',
          },
        ],
        hint: 'Bé xem lại lời thú nhận của Cá sấu khi cõng Khỉ đi được một lúc ở phần 3 nhé!',
      },
      {
        id: 'tr-22-q2',
        kind: 'comprehension',
        prompt: 'Khỉ con đã nghĩ ra mẹo gì để thoát khỏi Cá sấu?',
        options: [
          {
            label: 'Bảo rằng mình để quên quả tim trên cành dừa và nhờ Cá sấu bơi quay lại lấy',
            correct: true,
            explanation:
              'Thông minh quá! Nhờ bình tĩnh nghĩ ra kế hay, Khỉ con đã kịp đu vút lên ngọn dừa an toàn.',
          },
          {
            label: 'Nhảy thẳng xuống biển rồi tự bơi thật nhanh vào bờ',
            correct: false,
            explanation: 'Khỉ con không biết bơi nên chú đã dùng trí thông minh để lừa Cá sấu quay về bờ đấy.',
          },
          {
            label: 'Kêu cứu thật to để đàn cá heo đến đuổi Cá sấu đi',
            correct: false,
            explanation: 'Khỉ con đã tự mình nghĩ ra một lời nói dối rất khéo để Cá sấu tin sái cổ cơ!',
          },
        ],
        hint: 'Khỉ con nói rằng quả tim của mình đang để ở đâu nhỉ?',
      },
    ],
  },
  {
    id: 'tr-23',
    storyNumber: 23,
    title: 'Miệng nói ra hoa ra ngọc',
    subtitle: 'Phép màu dành cho cô gái hiền lành, tốt bụng và bài học cho kẻ ích kỉ',
    theme: 'gia_dinh',
    themeLabel: 'Gia đình & Yêu thương',
    audioKey: 'stories/tr-23',
    illustrationKey: 'story-tr-23',
    targetRimes: ['oa', 'oc', 'uôi'],
    chapters: [
      {
        number: 1,
        paragraphs: [
          'Ngày xưa, có một cô gái bố mẹ chết sớm, phải đi ở cho hai mẹ con nhà giàu nọ. Mẹ con nhà chủ tính tình hợm hĩnh, khắc nghiệt không ai chịu được. Còn cô gái nhà nghèo hiền lành, xinh đẹp thì chăm chỉ làm việc quần quật từ tờ mờ sáng đến tối mịt, nhưng vẫn bị mẹ con nhà chủ chửi mắng tàn tệ.',
          'Mỗi ngày cô gái phải hai buổi đi gánh nước xa chừng một dặm đường. Một hôm, ra đến suối, cô gặp một bà già rách rưới xin ngụm nước. Cô vội rửa sạch thùng, ra tận chỗ xa múc nước trong, rồi hai tay nâng thùng cho bà cụ uống.',
          'Uống xong, bà cụ bảo:',
          '- Con tốt bụng lắm. Con thật đáng khen. Ta ban phép lành cho con: từ rày hễ con mở miệng nói thì ra hoa, ra ngọc.',
          'Cô gái cúi đầu cảm ơn, lúc ngẩng lên thì bà cụ đã biến đâu mất.',
          'Cô gánh nước trở về. Chủ nhà thét mắng, hỏi vì sao về muộn, cô vội chắp tay xin:',
          '- Con xin bà, bà tha lỗi cho con!',
          'Vừa nói bấy nhiêu thì hai đóa hoa thơm nức và hai viên ngọc sáng ngời từ trong miệng cô bay ra.',
        ],
      },
      {
        number: 2,
        paragraphs: [
          'Mẹ con chủ nhà vô cùng kinh ngạc. Khi nghe cô kể lại sự việc, mụ chủ vội giục con gái ra suối. Cô ta mang bình bạc đi. Đến nơi, bỗng có một em bé rách rưới, ghẻ lở xin nước uống. Cô ta bĩu môi nói:',
          '- Khéo cái con bé này! Dễ tao đến đây để múc nước hầu mày à? Muốn uống thì xuống suối mà uống!',
          'Em bé lúc đó mới vụt hiện nguyên hình thành một bà tiên và bảo:',
          '- Mày xấu bụng lắm! Đã thế, ta sẽ khiến cho mày hễ mở miệng nói thì nhả ra rắn, ra cóc.',
          'Thấy con gái về, mụ mẹ đon đả săn đón từ ngoài cổng:',
          '- Thế nào con?',
          'Cô ta vừa đáp: "Mẹ ạ..." thì hai con rắn và hai con cóc từ miệng cô chồm ra! Mụ mẹ hốt hoảng, hét lên:',
          '- Trời ơi! Cái gì thế này? Con ranh tai ác kia đặt điều làm hại mẹ con ta đây thôi!',
          'Mụ ta bèn vác gậy đuổi đánh cô gái đi ở.',
        ],
      },
      {
        number: 3,
        paragraphs: [
          'Cô gái chạy trốn vào rừng. Oan ức và buồn tủi, cô đứng dưới một gốc cây to khóc ròng. Giữa lúc ấy thì hoàng tử đi săn về qua đấy. Hoàng tử thấy cô gái đẹp, dừng ngựa hỏi vì sao mà khóc. Cô gái thổn thức trả lời: "Bà chủ đuổi đánh...". Hoàng tử thấy từ miệng cô gái, hoa và ngọc bay ra, rất lấy làm lạ. Nghe rõ câu chuyện, hoàng tử đưa cô gái về cung, xin vua cha cho cưới nàng làm vợ.',
          'Còn ả con gái mụ chủ ngày càng khiếp sợ về mình. Ả lang thang khắp nơi, cuối cùng đi mất tích. Mụ chủ độc ác thui thủi sống một mình, chẳng bao lâu thì chết.',
        ],
      },
    ],
    glossary: [
      {
        word: 'Dặm',
        meaning: 'Đơn vị đo quãng đường ngày xưa, dài hơn nửa cây số.',
      },
      {
        word: 'Hợm hĩnh',
        meaning: 'Tỏ vẻ kiêu ngạo, tự cho mình là hơn người khác.',
      },
    ],
    moral:
      'Lòng nhân ái, lễ phép và sẵn lòng giúp đỡ người khó khăn luôn mang lại những điều tốt đẹp, còn sự ích kỉ và độc ác sẽ tự chuốc lấy hậu quả đáng buồn.',
    questions: [
      {
        id: 'tr-23-q1',
        kind: 'comprehension',
        prompt: 'Vì sao cô gái nhà nghèo được bà tiên ban phép nói ra hoa, ra ngọc?',
        options: [
          {
            label: 'Vì cô tốt bụng, lễ phép rửa sạch thùng múc nước trong nâng hai tay mời bà cụ uống',
            correct: true,
            explanation:
              'Đúng rồi! Tấm lòng nhân hậu và cử chỉ lễ phép của cô gái đã khiến bà tiên vô cùng cảm động.',
          },
          {
            label: 'Vì cô mang bình bạc thật đẹp ra suối tặng bà tiên',
            correct: false,
            explanation: 'Người mang bình bạc ra suối là con gái nhà giàu cơ, còn cô gái nghèo rất giản dị và hiền lành.',
          },
          {
            label: 'Vì cô hát rất hay ở bên bờ suối',
            correct: false,
            explanation: 'Cô gái được thưởng nhờ lòng tốt khi cho bà cụ rách rưới uống nước đấy bé ạ.',
          },
        ],
        hint: 'Bé nhớ lại cô gái đã làm gì khi gặp một bà già rách rưới xin nước ở suối nhé!',
      },
      {
        id: 'tr-23-q2',
        kind: 'comprehension',
        prompt: 'Vì sao con gái nhà giàu lại bị bà tiên phạt hễ mở miệng nói thì nhả ra rắn, ra cóc?',
        options: [
          {
            label: 'Vì cô ta kiêu ngạo, xấu bụng và quát mắng không cho em bé rách rưới uống nước',
            correct: true,
            explanation:
              'Chính xác! Cô ta chỉ mong được phép màu mà không hề có lòng thương người nên đã bị trừng phạt thích đáng.',
          },
          {
            label: 'Vì cô ta làm rơi vỡ chiếc bình bạc xuống suối',
            correct: false,
            explanation: 'Không phải làm vỡ bình đâu, chính thái độ xấu bụng và lời nói cay nghiệt của cô ta khiến bà tiên tức giận.',
          },
          {
            label: 'Vì cô ta đi nhầm sang con suối khác',
            correct: false,
            explanation: 'Cô ta cũng gặp bà tiên hóa trang thành em bé rách rưới, nhưng đã cư xử rất ích kỉ đấy bé ạ.',
          },
        ],
        hint: 'Bé xem lại thái độ của con gái mụ chủ khi có em bé rách rưới đến xin nước uống nhé!',
      },
    ],
  },
];
