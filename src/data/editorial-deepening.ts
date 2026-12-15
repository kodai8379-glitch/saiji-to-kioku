import type { CustomSeed, DeclineReason } from '@/types/custom';

export interface DeepeningEntry {
  declineReasons?: DeclineReason[];
  howItWasDone?: string;
  scoreRationale?: string;
  months: number[];
}

export const EDITORIAL_DEEPENING: Record<string, DeepeningEntry> = {
  hatsumode: {
    months: [1],
    howItWasDone:
      '大晦日の夜から神社に籠もり、元旦の朝を迎える「年籠り」が原形。家族や地域で恵方に当たる社寺へ徒歩で参拝し、お神札や破魔矢を授かって帰った。',
    scoreRationale:
      '生活定点調査や初詣人出推計でも依然として日本最大の参加率を維持。12月末〜1月のWikipedia閲覧も極めて高く、隆盛定着（盛行）と判定。',
  },
  'christmas-jp': {
    months: [12],
    howItWasDone:
      '本来はキリスト降誕祭だが、日本では洋菓子店のデコレーションケーキ・フライドチキン・家庭や恋人同士での贈答とイルミネーション鑑賞として独自に定着した。',
    scoreRationale:
      '宗教的背景を離れて商業・家庭文化として全世代に浸透しており、年末の購買・実施率ともに極めて高い。',
  },
  'halloween-jp': {
    months: [10],
    howItWasDone:
      '10月31日を中心にテーマパークや商店街・保育施設で仮装や菓子配り（「トリック・オア・トリート」）を楽しむ。日本では「秋の収穫・祖霊送り」より娯楽・SNSイベント性が強い。',
    scoreRationale:
      '生活定点調査および10月の検索・Wikipedia閲覧急増から、近年の新規イベントとして日本社会へ急速に定着した代表例（盛行）。',
  },
  ehomaki: {
    months: [2],
    howItWasDone:
      '節分の夜、その年の歳徳神がいる方角（恵方）を向き、七福神にちなんだ7種の具材を巻いた太巻きを「縁を切らないよう」切らずに無言で丸かぶりする。',
    scoreRationale:
      '1998年以降の全国コンビニ展開により短期間で全国行事化。フードロス配慮の予約制へ移行しつつも定着率は非常に高い。',
  },
  'toshikoshi-soba': {
    months: [12],
    howItWasDone:
      '大晦日の晩、年を越す前に温かいかけそばやざるそばを食べる。「細く長く」「切れやすさから旧年の厄を断つ」と唱え、年明けまで残すと縁起が悪いとも言われた。',
    scoreRationale:
      '生活定点等の意識・行動調査で一貫して最高水準の実施率を保ち、世代差もほとんど見られない。',
  },
  'osechi-ryori': {
    months: [1],
    howItWasDone:
      '年末から黒豆・田作り・数の子・昆布巻き・伊達巻を自宅の台所で炊き、重箱に詰めて正月の三が日は火を使わずに歳神様とともに食した。',
    scoreRationale:
      '手作り比率は減少しているが購入おせちの需要は堅調で、正月の食卓儀礼としての実施度・認知度は高水準。',
  },
  hanami: {
    months: [3, 4],
    howItWasDone:
      '江戸期には桜並木の下に毛氈やござを敷き、重箱の弁当と酒を持ち寄って唄や踊りを楽しんだ。農村では山から下りる田の神をもてなす意味もあった。',
    scoreRationale:
      '春季の全国的な屋外レジャーかつ季節文化として全世代で高い実践率を維持。',
  },
  shichigosan: {
    months: [11],
    howItWasDone:
      '数え年で3歳（男女）・5歳（男児）・7歳（女児）の11月15日に晴れ着で氏神へ参拝し、「千歳（ちとせ）まで長生きするように」と紅白の千歳飴を親族・近所へ配った。',
    scoreRationale:
      '少子化の中でも一世帯あたりの実施熱度・写真館文化の定着が強く、11月のWikipedia実測PVも極めて高い。',
  },
  'valentines-day-jp': {
    months: [2],
    howItWasDone:
      '1960〜80年代に「女性から男性へ愛の告白にチョコを贈る」形式として定着し、その後「義理チョコ」「友チョコ」「自分へのご褒美チョコ」へ姿を変えた。',
    scoreRationale:
      '義理チョコ慣習は縮小しているものの、百貨店催事や友チョコ・嗜好品消費として実施と認知は依然高い。',
  },
  'joya-no-kane': {
    months: [12],
    howItWasDone:
      '大晦日の深夜11時過ぎから、寺院の梵鐘を107回撞き、年が明けてから最後の1回を撞いて計108回の煩悩を払う。',
    scoreRationale:
      '騒音配慮から昼間開催へ移す寺院もあるが、テレビ中継や参拝を含め年末の国民的習慣として安定定着。',
  },
  setsubun: {
    months: [2],
    howItWasDone:
      '玄関にイワシの頭を刺したヒイラギ（柊鰯）を飾り、家長や年男が「鬼は外、福は内」と唱えて炒った福豆をまき、自分の年齢（または数え年＋1）の豆を食べた。',
    scoreRationale:
      '豆まき単体の家庭実施はやや緩やかだが、保育・寺社行事や恵方巻と併せて全国で安定継承。',
  },
  hinamatsuri: {
    months: [3],
    howItWasDone:
      '立春後から3月3日にかけて雛段飾りや親王飾りを据え、菱餅・白酒・桃の花・はまぐりのお吸い物を供えて災厄を人形へ移し、3月4日頃までに素早く片付けた。',
    scoreRationale:
      '住宅事情から七段飾りは減少する一方、コンパクト雛や地域の「雛めぐり」等で安定して継承されている。',
  },
  'tango-no-sekku': {
    months: [5],
    howItWasDone:
      '5月4日の宵に軒先へ菖蒲とヨモギを差し（「菖蒲葺き」）、5日は菖蒲を浮かべた風呂に入り、ちまきや柏餅を食べて邪気を祓った。',
    scoreRationale:
      '祝日「こどもの日」として定着しており、柏餅・菖蒲湯の家庭実施や各地の鯉のぼり掲揚が安定して続く。',
  },
  tanabata: {
    months: [7, 8],
    howItWasDone:
      '7月6日〜7日に里芋の葉に溜まった朝露を集めて墨をすり、5色の短冊に歌や習字の上達願いを書いて笹竹に結び、翌日川へ流した。',
    scoreRationale:
      '笹流しは環境規制で廃れたが、保育・学校・商店街の七夕飾りとして広く安定継承。',
  },
  obon: {
    months: [7, 8],
    howItWasDone:
      '13日夕方に門前でオガラ（麻幹）を焚いて迎え火を上げ、茄子と胡瓜で作った精霊馬（牛馬）と盆提灯を精霊棚へ飾り、16日に送り火で送り返した。',
    declineReasons: ['simplification', 'urbanization_fire_rules'],
    scoreRationale:
      '帰省・墓参の実施率は非常に高い一方、自宅での精霊棚や迎え火の簡略化が進みつつある。',
  },
  higan: {
    months: [3, 9],
    howItWasDone:
      '春分・秋分を中日とする7日間、仏壇や墓を清めて寺へ参り、春は牡丹の花に見立てた「ぼたもち」、秋は萩の花に見立てた「おはぎ」を供えた。',
    declineReasons: ['simplification', 'depopulation_aging'],
    scoreRationale:
      '国民の祝日と連動して維持されているが、生活定点調査などでも若年層の墓参頻度にやや低下が見られる。',
  },
  jugoya: {
    months: [9, 10],
    howItWasDone:
      '縁側や窓辺に月見台を出し、15個（または12個）の白い団子・里芋・ススキ・秋の七草を供え、子どもたちが「月見泥棒」として団子をこっそり貰う地域もあった。',
    declineReasons: ['simplification', 'commercial_replacement'],
    scoreRationale:
      'Wikipedia PVや「月見商戦」による知名度は極めて高いが、自宅でススキや団子を飾る家庭実施は減少。',
  },
  'toji-yuzuyu': {
    months: [12],
    howItWasDone:
      '一年で最も日が短い冬至の夜、柚子を丸ごと浮かべた風呂で身体を温め、長期保存できた冬至かぼちゃ（なんきん）や小豆粥を食べて冬の無病息災を祈った。',
    scoreRationale:
      '銭湯・温浴施設やスーパーの季節企画と結びつき、無理のない生活養生として安定継続。',
  },
  susuharai: {
    months: [12],
    howItWasDone:
      '12月13日の「正月事始め」に、葉のついた長い竹竿で天井や囲炉裏の煤を払い、その竹は神棚のそばに立ててから正月飾りの準備に入った。',
    declineReasons: ['simplification', 'westernization'],
    scoreRationale:
      '「年末の大掃除」としては7割以上が実施するものの、歳神様を迎える神事「煤払い」の意識は薄れつつある。',
  },
  'nanakusa-gayu': {
    months: [1],
    howItWasDone:
      '1月6日の夜から7日の朝にかけて、まな板の上で七草をすりこぎや包丁の背で叩きながら「七草なずな、唐土の鳥が日本の土地へ渡らぬ先に…」と囃し立てて粥を炊いた。',
    declineReasons: ['simplification', 'westernization'],
    scoreRationale:
      '名前は9割以上が知るが、単身・若年世帯での調理実施は低下しており知名度と実施度に開きが出始めている。',
  },
  kagamibiraki: {
    months: [1],
    howItWasDone:
      '床の間に供えた丸い鏡餅を1月11日に下げ、「切る（切腹を連想）」を避けて木槌や手で割り（＝開き）、お汁粉や雑煮にして一家で食べた。',
    declineReasons: ['simplification', 'commercial_replacement'],
    scoreRationale:
      '個包装の切り餅入りプラスチック鏡餅が主流となり、木槌で割る作法そのものの継承は減少している。',
  },
  jusanya: {
    months: [10],
    howItWasDone:
      '旧暦9月13日、十五夜とセットで月を愛で（「片見月は縁起が悪い」とされた）、十三夜には里芋に代えて旬の栗や枝豆を供えたため「栗名月・豆名月」と呼ばれた。',
    declineReasons: ['calendar_shift', 'commercial_replacement', 'simplification'],
    scoreRationale:
      '認知度は中程度あるものの、9〜10月の関心がハロウィンや運動会へ移り、家庭での実施率は大幅に減少（減少）。',
  },
  'choyo-no-sekku': {
    months: [9],
    howItWasDone:
      '9月8日の夜に菊の花に真綿をかぶせて夜露と香りを移し、9日の朝その綿で顔や体を拭って長寿を祈る「菊の被綿（きせわた）」や、菊の花びらを浮かべた菊酒を飲んだ。',
    declineReasons: ['calendar_shift', 'commercial_replacement', 'simplification'],
    scoreRationale:
      '五節句の一つとして名前・Wikipedia閲覧は多い一方、新暦9月9日は菊の開花前で祝う家庭が極めて少なく、知名度と実態のギャップが大きい（減少・希少境界）。',
  },
  'nagoshi-no-harae': {
    months: [6],
    howItWasDone:
      '6月30日に神社の鳥居などに設えられた大きな茅の輪を「水無月の夏越の祓する人は千歳の命延ぶといふなり」と唱えながら左・右・左と8の字に3度くぐり、紙の人形で体を撫でて納めた。',
    scoreRationale:
      '近年「夏詣」や御朱印ブームで若年層の参加がやや持ち直しており、減少傾向から安定への回復基調にある。',
  },
  'jinjitsu-no-sekku': {
    months: [1],
    howItWasDone:
      '五節句の最初の日（1月7日）に、7種の若菜の吸い物を食べて一年の無病と立身出世を祈った。現代では料理名「七草がゆ」のみが残り節句名は忘れられがち。',
    declineReasons: ['simplification', 'calendar_shift'],
    scoreRationale:
      '七草がゆの実施に比べ「人日の節句」という節句そのものの認知・意識は大きく低下している（減少）。',
  },
  'koshogatsu-dondoyaki': {
    months: [1],
    howItWasDone:
      '1月14〜15日の小正月に、竹や藁で大きなやぐらを組んで門松・しめ縄・書初めを一斉に燃やし、その残り火で餅花や三色団子を焼いて食べ、無病息災や字の上達を願った。',
    declineReasons: ['urbanization_fire_rules', 'depopulation_aging', 'community_decline'],
    scoreRationale:
      '農村部では残るものの、都市部の防火規制・空き地減少・町内会高齢化により年々開催場所が減少している（減少）。',
  },
  'kanbutsue-hanamatsuri': {
    months: [4],
    howItWasDone:
      '4月8日に寺院の境内に春の花で飾った小さな御堂（花御堂）を設け、中央に立つ誕生仏に柄杓で甘茶を掛け、もらった甘茶で墨をすって魔除けの札を書いた。',
    declineReasons: ['simplification', 'westernization'],
    scoreRationale:
      '仏教系幼稚園・寺院での行事は続くが、新年度と重なることもあり一般家庭での参加は減少（減少）。',
  },
  mushiboshi: {
    months: [7, 8, 10],
    howItWasDone:
      '梅雨明けのカラリと晴れた土用の日、蔵や箪笥から着物・掛軸・書物をすべて取り出して室内に紐を渡し、数日間陰干しして虫食いとカビを防いだ。',
    declineReasons: ['westernization', 'urbanization_fire_rules'],
    scoreRationale:
      '和装の減少と住環境の気密・空調化に伴い、家庭生活の習慣としては急速に姿を消しつつある（減少・希少傾向）。',
  },
  nengajo: {
    months: [1],
    howItWasDone:
      '12月中旬までに筆や版画で賀詞と干支の図柄を仕上げて投函し、元日の朝に郵便受けへ一斉に届く年賀状を読み合って遠方の縁を確かめた。',
    declineReasons: ['simplification', 'commercial_replacement'],
    scoreRationale:
      '日本郵便の公式統計でも発行枚数がピーク時の4分の1以下へ減少しており、まさに現代の目の前で急速に縮退中の風習（減少）。',
  },
  'ochugen-oseibo': {
    months: [7, 12],
    howItWasDone:
      '7月と12月に、親戚・媒酌人・職場の上司宅へ風呂敷包みや熨斗付きの素麺・塩鮭・海苔などを直接持参し、日頃の感謝を伝えた。',
    declineReasons: ['simplification', 'community_decline'],
    scoreRationale:
      '生活定点調査で長期減少が最も顕著な項目の一つ。企業コンプライアンスや儀礼離れで儀礼贈答は減少している。',
  },
  inoko: {
    months: [11],
    howItWasDone:
      '旧暦10月の亥の日、子どもたちが藁を縄で巻いた「亥の子槌（藁鉄砲）」や石に縄をつけた「亥の子石」を持ち、「亥の子さん、亥の子さん、亥の子の晩に餅つかん者は…」と唱えて各家の庭先をドンと突いて回り、亥の子餅や小銭をもらった。',
    declineReasons: ['calendar_shift', 'depopulation_aging', 'community_decline', 'commercial_replacement'],
    scoreRationale:
      '『延喜式』『枕草子』にも載る千年以上前の古俗で西日本全域に広がっていたが、戦後は大部分の地域で消滅し一部の保存会と茶道の「亥の子餅」のみが残る典型的消滅危惧風習（希少）。',
  },
  harikuyo: {
    months: [2, 12],
    howItWasDone:
      '2月8日または12月8日の事八日に一切の針仕事を休み、一年間に折れたり曲がったりした縫い針を「長い間ありがとう」と柔らかい豆腐やこんにゃくに刺して供養し、川へ流したり神社の針塚へ納めたりした。',
    declineReasons: ['westernization', 'simplification'],
    scoreRationale:
      '和裁・既製服以前には全国家庭の当たり前だったが、現在は一部寺院と服飾専門学校以外ではほとんど行われない（希少）。',
  },
  kotoyoka: {
    months: [2, 12],
    howItWasDone:
      '2月8日と12月8日の夜、一つ目小僧などの厄神が家へ入るのを防ぐため、目の数が多い竹製の「目籠（めかご）」を長い竿の先に掲げて軒先に立てかけ、里芋・こんにゃく・小豆等を入れた「お事汁」を食べて早く戸を閉めた。',
    declineReasons: ['westernization', 'urbanization_fire_rules', 'depopulation_aging'],
    scoreRationale:
      '日本人の妖怪観・物忌みの原点を示す極めて重要な古俗だが、実際に軒先に目籠を掲げる家庭は保存地区以外ではほぼ消滅（希少）。',
  },
  'koshin-machi': {
    months: [1, 3, 5, 7, 9, 11],
    howItWasDone:
      '60日に一度巡る庚申の夜、村の「庚申講」の仲間が当番の家に集まって青面金剛の掛軸を拝み、精進料理や蕎麦を食べ、囲碁や雑談をして「眠ると体内の三尸の虫が天帝に悪事を告げる」ため朝まで起き明かした。',
    declineReasons: ['community_decline', 'depopulation_aging', 'westernization'],
    scoreRationale:
      '全国に残る無数の庚申塔とは裏腹に、講としての夜明かし行事はほぼ途絶え、一部の寺院縁日のみが記憶を留めている（希少）。',
  },
  'mushi-okuri': {
    months: [6, 7],
    howItWasDone:
      '田植え後の夏の夕暮れ、村人たちが実盛（さねもり）の藁人形を先頭に、松明を灯し太鼓と鐘を打ち鳴らしながら田んぼの畦道を練り歩き、「送った、送った、稲の虫送った」と叫んで村境の川や山まで害虫を追い払った。',
    declineReasons: ['westernization', 'depopulation_aging'],
    scoreRationale:
      '農薬の普及と農業形態の変化により実用行事としては役割を終え、文化財指定されたごく一部の地区にのみ残存（希少）。',
  },
  hassaku: {
    months: [8, 9],
    howItWasDone:
      '旧暦8月1日（八朔）、白い小袖を着て挨拶回りをする武家・町人の風習や、米粉で作った団子の馬・人形を贈って五穀豊穣を祝う風習があった。別名「田の実（たのみ）の節句」。',
    declineReasons: ['calendar_shift', 'commercial_replacement', 'simplification'],
    scoreRationale:
      '江戸では正月級の大祝日だったにもかかわらず、現在では京都花街や讃岐・瀬戸内の一部地区以外では完全に忘れられている（希少）。',
  },
  kawabitarimochi: {
    months: [12],
    howItWasDone:
      '12月1日（乙子の朔日）の朝、川へ出て水難（河童に尻子玉を抜かれる等）に遭わないよう、起きたらすぐに小豆餅やあんころ餅を食べてから仕事に出かけた。',
    declineReasons: ['westernization', 'calendar_shift', 'simplification'],
    scoreRationale:
      'かつて東日本〜山陰に広く見られた水神信仰の歳時食だが、現在では名称・実践ともにほぼ消滅状態（希少）。',
  },
  'fuigo-matsuri': {
    months: [11],
    howItWasDone:
      '11月8日の朝、鍛冶場や鋳物工場を清めて仕事道具の鞴（ふいご）にしめ縄と御神酒・赤飯・山盛りの蜜柑を供え、仕事終わりに近所の子どもたちが「ふいご祭り！」と集まると蜜柑を投げ与えて火の用心を祈った。',
    declineReasons: ['westernization', 'community_decline'],
    scoreRationale:
      '町の鍛冶屋の激減により一般家庭・子どもたちから記憶が失われ、現在は伝統刃物産地や一部工房のみで継承（希少）。',
  },
  'uzukiyoka-tentobana': {
    months: [4, 5],
    howItWasDone:
      '旧暦4月8日（現在の5月頃）に家族で近くの山へ登ってツツジや藤・卯の花を摘み（「山遊び」）、その花束を長い竹竿の先に結んで庭先へ高く掲げ、田の神・祖霊を村へ迎え入れた。',
    declineReasons: ['calendar_shift', 'depopulation_aging', 'simplification'],
    scoreRationale:
      '灌仏会（花まつり）以前の日本固有の春山迎えだが、現代ではごく一部の山村を除きほとんど忘却されている（希少）。',
  },
  'tsujigiri-yakubarai': {
    months: [1, 2, 12],
    howItWasDone:
      '厄年の節分や大晦日の夜、自分の年齢と同じ数の小銭や炒り豆、あるいは身につけた手ぬぐいを白い紙に包み、人に見られないよう家の近くの四つ辻へ落として「決して後ろを振り返らず」家へ駆け戻った。',
    declineReasons: ['westernization', 'simplification'],
    scoreRationale:
      '神社の厄除け祈祷へ一本化され、路上へ物を落とす民間呪術そのものは現代の都市倫理とも合わず消滅（希少）。',
  },
  namahage: {
    months: [12],
    howItWasDone:
      '大晦日の夜、藁蓑（ケデ）と木彫り面をつけた若者が「ウオー！」と叫んで家に入り、「泣く子はいねが、怠け者はいねが」と家の中を歩き回ったあと、主人が礼を尽くして膳と酒を振る舞って和解し福を授かる。',
    declineReasons: ['depopulation_aging'],
    scoreRationale:
      '全国的知名度は非常に高いが、実施する男鹿市内各集落の少子高齢化により担い手確保が継続課題となっている。',
  },
  aenokoto: {
    months: [2, 12],
    howItWasDone:
      '12月5日の夕方、家の主人が紋付袴の正装で田んぼへ出向き、目に見えない田の神様の手を引くように自宅の座敷へ案内し、温かい風呂へ入れ、二股大根や鯛・赤飯を供えた膳に向かって料理を一つずつ説明しながらもてなした。',
    declineReasons: ['depopulation_aging', 'disaster_isolation'],
    scoreRationale:
      '日本最古層の農耕神迎えだが、奥能登の過疎化に加えて2024年能登半島地震による家屋被害も重なり継承が危機的状況（希少・減少傾向）。',
  },
  'tokan-ya': {
    months: [11],
    howItWasDone:
      '旧暦10月10日の夕暮れ、子どもたちが藁を束ねて作った「藁鉄砲」を手に「とおかんや、とおかんや、とおかんやの藁鉄砲…」と唱えて地面をバンバン叩いて回り、田畑を荒らすモグラを追い払って大根や餅を供えた。',
    declineReasons: ['calendar_shift', 'depopulation_aging', 'community_decline'],
    scoreRationale:
      '西日本の「亥の子」と対をなす東日本の秋の子ども行事だが、保存団体や学校の体験授業以外ではほぼ消滅（希少）。',
  },
  obisha: {
    months: [1, 2],
    howItWasDone:
      '正月から2月にかけ、村の鎮守に鬼の文字や的を描いた大的を立て、当番（トウヤ）の男たちが弓矢を射てその年の豊凶と厄払いを占い、終了後に御神酒と煮しめで直会を行った。',
    declineReasons: ['depopulation_aging', 'community_decline'],
    scoreRationale:
      '利根川下流域の村落に広く存在したが、当番宅の負担や混住化・高齢化により休止・廃止する集落が増加（希少）。',
  },
  'okinawa-shimi': {
    months: [4],
    howItWasDone:
      '二十四節気「清明」の期間、親族（門中）が総出で先祖の墓の前を草刈り・清掃し、豚の三枚肉やかまぼこ等を詰めた豪華な重箱（ウサンミ）と泡盛を供え、ウチカビ（あの世のお金）を焚いて墓前で皆で賑やかに食事をする。',
    scoreRationale:
      '沖縄本島周辺ではスーパーに行事用重箱が山積みされるほど全世代で極めて現役（地域基準でLC級の実施率）。',
  },
  'sanuki-hassaku-dango-uma': {
    months: [8, 9],
    howItWasDone:
      '旧暦8月1日に上新粉を練って白馬・黒馬の形に作り、木製の台や飾りに乗せて床の間へ飾り、男児の初八朔には親族へ配って健やかな成長と豊作を祈った。',
    declineReasons: ['calendar_shift', 'depopulation_aging', 'simplification'],
    scoreRationale:
      '全国から消えた八朔の古俗を伝える貴重な地域習慣だが、家庭で団子馬を作る家は激減している（希少）。',
  },
};

export function inferMonthsFromSeed(seed: CustomSeed): number[] {
  const custom = EDITORIAL_DEEPENING[seed.slug];
  if (custom?.months) return custom.months;

  const text = `${seed.typicalDate} ${seed.name} ${seed.summary}`;
  const months = new Set<number>();
  const matches = text.matchAll(/(\d{1,2})月/g);
  for (const m of matches) {
    const num = Number(m[1]);
    if (num >= 1 && num <= 12) months.add(num);
  }
  if (months.size > 0) return Array.from(months).sort((a, b) => a - b);

  if (seed.season === 'spring') return [3, 4];
  if (seed.season === 'summer') return [7, 8];
  if (seed.season === 'autumn') return [10, 11];
  if (seed.season === 'winter') return [1, 12];
  return [1, 4, 7, 10];
}

export function buildDefaultScoreRationale(seed: CustomSeed): string {
  const custom = EDITORIAL_DEEPENING[seed.slug];
  if (custom?.scoreRationale) return custom.scoreRationale;

  if (seed.practiceScore >= 75) {
    return `${seed.originEra}に起源を持ち、地域・家庭での実施状況（実施度 ${seed.practiceScore}）と保存体制が現在も堅調に維持されている。`;
  }
  if (seed.practiceScore < 30) {
    return `深い歴史的背景を持つ一方、生活様式の変化や担い手不足により現在の実実施（実施度 ${seed.practiceScore}）が極めて限定的となっている。`;
  }
  if (seed.awarenessScore - seed.practiceScore >= 18) {
    return `メディアや観光文脈での知名度（${seed.awarenessScore}）に比べ、実際の参加・家庭での継承（${seed.practiceScore}）は縮小傾向にある。`;
  }
  return `地域や季節の催事として受け継がれており、保存会・関係者の継続努力と現代の関心を統合して算出した。`;
}
