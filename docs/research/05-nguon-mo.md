# Nghiên cứu 05 — Nguồn dữ liệu mở để mở rộng ngân hàng từ vựng và câu hỏi (BL-2)

Đối chiếu ngày 2026-12-13. Mỗi dữ kiện ghi nguồn trong ngoặc vuông. Điều gì **chưa xác minh** được ghi rõ; không được
đưa các điều đó lên trang như sự thật. Đây là tài liệu nghiên cứu, **không phải tư vấn pháp lý**.

Quyết định của người dùng (BL-2) mà tài liệu này phục vụ: chỉ lấy dữ liệu từ nguồn có giấy phép mở (JMdict, Tatoeba,
văn bản của cơ quan nhà nước Nhật), thêm tiếng Việt; đề thi thử có bản quyền chỉ dùng để phân tích dạng câu/chủ đề/độ khó;
AI viết câu hỏi **mới**, mỗi câu qua 2 reviewer; đề mẫu chính thức chỉ đặt link. Phần lấy từ JMdict phát hành CC BY-SA 4.0,
phần còn lại CC BY 4.0; LICENSE phải ghi rõ điều này.

Nguồn:
- [ED-L] Giấy phép EDRDG: https://www.edrdg.org/edrdg/licence.html
- [ED-J] Trang tải JMdict: https://www.edrdg.org/jmdict/j_jmdict.html
- [ED-W] JMdict-EDICT Dictionary Project (bản lưu wiki): https://www.edrdg.org/wiki/JMdict-EDICT_Dictionary_Project.html
- [ED-K] KANJIDIC Project (bản lưu wiki): https://www.edrdg.org/wiki/KANJIDIC_Project.html
- [ED-T] Tanaka Corpus (bản lưu wiki): https://www.edrdg.org/wiki/Tanaka_Corpus.html
- [JS] jmdict-simplified: https://github.com/scriptin/jmdict-simplified ; [JS-R] bản phát hành mới nhất: https://github.com/scriptin/jmdict-simplified/releases/latest
- [ENT] Bảng mã entity của JMdict (bản trích trong crate jmdict-enums): https://docs.rs/crate/jmdict-enums/1.0.0/source/data/entities.json
- [JF] JmdictFurigana: https://github.com/Doublevil/JmdictFurigana
- [TT-T] Điều khoản Tatoeba: https://tatoeba.org/en/terms_of_use
- [TT-D] Trang tải Tatoeba: https://tatoeba.org/en/downloads
- [TT-S] Thống kê câu theo ngôn ngữ: https://tatoeba.org/en/stats/sentences_by_language
- [TT-V] Tìm câu Nhật có bản dịch Việt: https://tatoeba.org/en/sentences/search?from=jpn&to=vie&query=
- [TT-E] Tìm câu Nhật có bản dịch Anh: https://tatoeba.org/en/sentences/search?from=jpn&to=eng&query=
- [TT-F] Diễn đàn Tatoeba về thẻ "OK": https://tatoeba.org/jpn/wall/show_message/15743 ; cảnh báo chất lượng: https://www.manythings.org/corpus/warningtatoeba.html
- [PDL] 公共データ利用規約（第1.0版）: https://www.digital.go.jp/resources/open_data/public_data_license_v1.0
- [DG] Trang open data của デジタル庁: https://www.digital.go.jp/resources/open_data
- [MHLW] 厚生労働省 著作権・利用規約: https://www.mhlw.go.jp/chosakuken/index.html
- [MEXT] 文部科学省ウェブサイト利用規約: https://www.mext.go.jp/b_menu/1351168.htm
- [BUN] Trang giới thiệu website 文化庁: https://www.bunka.go.jp/bunkacho_homepage/index.html
- [SOKAI] Danh sách 答申 của 文化審議会: https://www.bunka.go.jp/seisaku/bunkashingikai/sokai/
- [KEIGO] 敬語の指針（答申）PDF: https://www.bunka.go.jp/seisaku/bunkashingikai/sokai/sokai_6/pdf/keigo_tousin.pdf
- [KOYO] 公用文作成の考え方（建議）PDF: https://www.bunka.go.jp/seisaku/bunkashingikai/kokugo/hokoku/pdf/93731901_01.pdf ; thông cáo: https://www.bunka.go.jp/koho_hodo_oshirase/hodohappyo/93650001.html
- [ENE] 資源エネルギー庁（経済産業省）サイト利用: https://www.enecho.meti.go.jp/about/linksto_thissite/
- [AICHI] 愛知労働局 – tài liệu cho lao động nước ngoài: https://jsite.mhlw.go.jp/aichi-roudoukyoku/pamphlet_form/roudu_00185.html
- [JETRO] Điều khoản JETRO: https://www.jetro.go.jp/legal.html ; quy định dùng bài viết: https://www.jetro.go.jp/biznews/faq/article_use.html
- [WMF] Terms of Use của Wikimedia: https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use
- [TAN] Danh sách JLPT của Jonathan Waller: https://www.tanos.co.uk/jlpt/ (không truy cập được ngày 2026-12-13); bản chuyển đổi: https://github.com/Bluskyo/JLPT_Vocabulary
- [MAZ] Điều khoản Mazii: https://mazii.net/terms-of-user.html
- [JVC] JaViCorpus: https://www.github.com/ngovinhtn/JaViCorpus ; [ISLRN] https://islrn.org/resources/719-247-130-680-9
- [CC-FAQ] Creative Commons FAQ: https://creativecommons.org/faq/
- [CC-COMP] Bảng tương thích giấy phép CC: https://creativecommons.org/share-your-work/licensing-considerations/compatible-licenses/

## 1. JMdict / EDRDG

### 1.1 Giấy phép
- JMdict và KANJIDIC2 phát hành theo **CC BY-SA 4.0** (trang giấy phép chỉ nêu bản 4.0) [ED-L]. Một số công cụ bên thứ ba còn ghi
  "CC BY-SA 3.0" — đó là thông tin cũ; căn cứ trang EDRDG [ED-L].
- Phạm vi: phần tiếng Nhật và tiếng Anh của JMdict; bản dịch sang ngôn ngữ khác (Đức, Pháp, Hà Lan…) có chủ sở hữu riêng [ED-L].
- Không giới hạn dùng thương mại nếu tuân điều kiện [ED-L].
- Sản phẩm phái sinh (thay đổi, biến đổi, xây dựng tiếp) chỉ được phát hành dưới giấy phép giống, tương tự hoặc tương thích;
  file dữ liệu phái sinh chịu cùng điều khoản; không được tuyên bố bản quyền với phần đã thêm [ED-L].
  → **Kết luận cho dự án**: file gồm các mục chọn từ JMdict + nghĩa tiếng Việt ta viết thêm là sản phẩm phái sinh → phải phát
  hành **CC BY-SA 4.0** (đúng như quyết định BL-2). Bản dịch cũng được CC coi là adaptation [CC-FAQ].
- **Yêu cầu cập nhật**: phần mềm/web/app dùng file phải có quy trình cập nhật đều đặn từ bản mới nhất; ví dụ cho web từ điển là
  ít nhất mỗi tháng một lần; không cập nhật bị coi là vi phạm giấy phép [ED-L]. Đây là rủi ro thật với site tĩnh (xem mục 8).

### 1.2 Cách ghi công (attribution)
- Trang giấy phép không đưa câu chữ bắt buộc, chỉ dẫn tới trang mẫu ghi công [ED-L].
- Web/app phải ghi nhận việc dùng và nguồn trong tài liệu, tài liệu quảng bá và trên website [ED-L].
- Chức năng từ điển trên web: ghi nhận trên mỗi màn hình (ví dụ footer); nếu dữ liệu trộn với nguồn khác thì ghi nhận chung là đủ [ED-L].
- Có thể dẫn link tới trang JMdict-EDICT Dictionary Project và trang giấy phép [ED-L].
- Đề xuất câu ghi công (do dự án soạn, không phải câu bắt buộc): "Từ vựng dựa trên JMdict của Electronic Dictionary Research and
  Development Group (EDRDG), CC BY-SA 4.0; đã chọn lọc và thêm nghĩa tiếng Việt." + link [ED-L] + link giấy phép.

### 1.3 Tải về, định dạng, kích thước, nhịp cập nhật
- Bản gốc XML: `JMdict.gz` (đầy đủ, mọi ngôn ngữ) và `JMdict_e.gz` (chỉ tiếng Anh), UTF-8, kèm DTD [ED-J].
- File được sinh hằng ngày từ cơ sở dữ liệu (từ giữa 2006); link luôn là bản mới nhất [ED-J].
- JSON: jmdict-simplified, có bản đầy đủ, bản "common" (nhỏ hơn nhiều) và bản kèm câu ví dụ; theo mã ngôn ngữ `eng`, `all`… [JS].
  Phát hành tự động mỗi thứ Hai; bản 3.6.2 dữ liệu ngày 2026-12-07 [JS][JS-R].
- Kích thước ghi trên trang phát hành: JMdict 115MB, JMdict kèm ví dụ 70MB, JMnedict 146MB, Kanjidic 15MB [JS-R]
  (chưa xác minh đây là bản nén hay giải nén, bản `all` hay `eng`).
- Ngôn ngữ của JMdict trong jmdict-simplified: all, eng, ger, rus, hun, dut, spa, fre, swe, slv — **không có tiếng Việt** [JS-R].
- Giấy phép jmdict-simplified: mã nguồn CC BY-SA 4.0; file JMdict phái sinh theo giấy phép EDRDG; gói npm MIT [JS].
- Số mục (entries) của JMdict: **chưa xác minh** từ trang chính (trang wiki chỉ nêu số gloss theo từng ngôn ngữ) [ED-W].

### 1.4 Thẻ ưu tiên/tần suất và thẻ lĩnh vực (để chọn từ kinh doanh)
- `news1`/`news2`: 12.000 mục đầu / 12.000 mục tiếp theo trong danh sách tần suất báo Mainichi [ED-W].
- `ichi1`/`ichi2`: có trong danh sách từ vựng năm 1998; `ichi2` là bị hạ do ít gặp trên web/báo [ED-W].
- `spec1`/`spec2`: số ít từ được xác định là thông dụng nhưng không có trong các danh sách khác [ED-W].
- `gai1`/`gai2`: từ ngoại lai thông dụng (cũng dựa trên tần suất Mainichi) [ED-W].
- `nfxx`: hạng tần suất theo nhóm 500 từ (`nf01` = 500 từ đầu…) [ED-W].
- `news1`, `ichi1`, `spec1/2`, `gai1` tương ứng dấu "(P)" (common); trang tự cảnh báo đây chỉ là chỉ báo thô [ED-W].
- Thẻ lĩnh vực hữu ích: `bus` (business), `econ` (economics), `finc` (finance), `law` (law), `comp` (computing),
  `telec` (telecommunications), `tradem` (trademark); không có mã riêng cho "văn phòng"/"quản trị" [ENT].
  Lưu ý: rất nhiều từ văn phòng thông dụng (会議, 資料, 打ち合わせ) **không** có thẻ `bus` → không thể chọn chỉ theo thẻ lĩnh vực
  (suy luận của dự án, cần kiểm khi chạy pipeline).

## 2. Tatoeba

### 2.1 Giấy phép
- Câu văn: mặc định **CC BY 2.0 FR**; một phần nhỏ CC0 1.0 [TT-T][TT-D]. Nếu một câu có nhiều giấy phép, người dùng chọn cái phù hợp [TT-T].
- Ghi công theo CC BY nghĩa là ghi tên tác giả câu [TT-T].
- Âm thanh: giấy phép do người đóng góp chọn; có thể có điều kiện phi thương mại (NC); nếu trường giấy phép trống thì không được
  dùng ngoài Tatoeba [TT-T][TT-D]. → Dự án **không dùng audio Tatoeba** trừ khi kiểm từng file.
- Tanaka Corpus (nguồn của phần lớn cặp Nhật–Anh): ban đầu public domain; cuối 2009 Tatoeba chuyển sang CC BY [ED-T].
  Trang tải của Tatoeba lại mô tả Tanaka Corpus là public domain [TT-D] → cứ áp CC BY cho an toàn.

### 2.2 File tải về
- Xuất hàng tuần (thứ Bảy, 6:30 UTC) [TT-D]. Các file chính [TT-D]:
  - Sentences (toàn bộ hoặc theo ngôn ngữ): `id`, `lang` (ISO 639-3), `text`.
  - Detailed sentences: thêm `username`, ngày thêm, ngày sửa → cần để ghi công tác giả.
  - `links.tar.bz2`: cặp `sentence id` – `translation id` (hai chiều).
  - `tags.tar.bz2`, `sentences_base.tar.bz2` (câu gốc hay câu dịch), `jpn_indices.tar.bz2` (chỉ mục từ cho câu Nhật, dựa trên "B lines" của Tanaka Corpus).
  - `sentences_with_audio.tar.bz2`: có cột License và Attribution URL; `users_sentences.csv` (đánh giá -1/0/1, thử nghiệm).
  - Transcriptions: có cho tiếng Nhật (furigana của người dùng).
  - Có xuất cặp câu theo yêu cầu (custom pair export).

### 2.3 Số lượng (ngày 2026-12-13)
- Câu tiếng Nhật 249.300; tiếng Anh 2.051.739; tiếng Việt 33.343; tổng 13.709.769 [TT-S].
- Câu Nhật có bản dịch tiếng Anh: khoảng 137.371 [TT-E]. Câu Nhật có bản dịch tiếng Việt: khoảng 11.261 [TT-V]
  (số "occurrences" của trang tìm kiếm; có thể đếm cả câu dịch gián tiếp — chưa xác minh).

### 2.4 Cảnh báo chất lượng
- Tanaka Corpus do sinh viên soạn, có nhiều lỗi chính tả, ngữ pháp, dịch lệch; nhiều câu lấy từ sách giáo khoa, gượng ép hoặc cũ;
  vẫn còn lỗi và trùng lặp [ED-T]. Nhiều câu Nhật là dịch từ tiếng Anh nên thiếu tự nhiên [ED-T][TT-F].
- Thẻ "OK" được dùng thay cho đánh giá đúng/sai, nhưng ý nghĩa chưa bao giờ được định nghĩa rõ [TT-F].
- Câu không có chủ (unowned/unadopted) chưa được người bản ngữ xác nhận [TT-F].
- Rất ít câu thuộc bối cảnh công sở, kính ngữ kinh doanh (suy luận; chưa đo).
- → Chỉ dùng câu Tatoeba làm **câu ví dụ** cho từ vựng, sau khi lọc (mục 7) và qua 2 reviewer; **không** dùng làm câu hỏi thi.

## 3. Văn bản của cơ quan nhà nước Nhật

### 3.1 Điều khoản sử dụng
- 政府標準利用規約（第2.0版）đã được sửa thành **公共データ利用規約（第1.0版）(PDL1.0)** ngày 2024-07-05; デジタル庁 khuyến nghị dùng PDL1.0,
  bản 2.0 chỉ còn để tham khảo [DG][PDL]. Người đã dùng theo bản cũ tiếp tục theo điều khoản cũ [PDL].
- PDL1.0 tương thích **CC BY 4.0** (được phép dùng theo CC BY) [PDL][MEXT]. Cho phép sao chép, chỉnh sửa (翻案), thương mại [PDL].
- Mẫu ghi nguồn: "出典：D庁ウェブサイト（URL）、PDL1.0（URL）" [PDL]; MHLW: "出典：厚生労働省ホームページ（URL）" [MHLW].
- Nếu đã chỉnh sửa: ghi riêng việc đã chỉnh sửa (vd "…を加工して作成"), không được trình bày như thể nhà nước tạo ra [MHLW][MEXT].
- Ngoại lệ [PDL][MHLW][MEXT]: nội dung của bên thứ ba (cần xin phép trừ khi ghi rõ đã giải phóng quyền); logo, biểu tượng,
  nhân vật; nội dung ghi giấy phép khác (liệt kê trong 別紙 của từng bộ); nội dung từ API/CSDL ngoài; hạn chế theo luật riêng.
  Số liệu đơn giản, bảng/biểu đồ đơn giản không được bảo hộ [MEXT].
- Từng bộ: MHLW áp PDL1.0 [MHLW]; MEXT áp PDL1.0 và tương thích CC BY 4.0 [MEXT]; 文化庁 dẫn theo điều khoản của MEXT [BUN];
  資源エネルギー庁 (thuộc METI) áp PDL1.0 [ENE]. Trang điều khoản của chính 経済産業省 trả lỗi 403 khi truy cập → **chưa xác minh**.
- Điều 13 Luật Bản quyền Nhật (luật, thông tư… không được bảo hộ): **chưa xác minh** trong lần này (trang e-Gov không đọc được).

### 3.2 Tài liệu hữu ích cho tiếng Nhật thương mại
- 文化庁『敬語の指針』(答申 2007-02-02, PDF 632KB) [SOKAI][KEIGO]: chia kính ngữ thành 5 loại 尊敬語・謙譲語Ⅰ・謙譲語Ⅱ（丁重語）・
  丁寧語・美化語, có phần "問い" theo tình huống [KEIGO]. Dùng để **đối chiếu khái niệm và kiểm tra** câu kính ngữ do AI viết; không chép nguyên văn ví dụ.
- 文化庁『公用文作成の考え方』(建議 2022-01-07) [KOYO]: quy tắc viết văn bản hành chính (cách dùng chữ Hán, câu ngắn) → tham khảo cho dạng email/văn bản.
- MHLW/労働局: "Sổ tay điều kiện lao động" cho người nước ngoài (12 ngôn ngữ, có tiếng Nhật và tiếng Việt) và mẫu thông báo điều kiện
  lao động đa ngôn ngữ (có tiếng Việt) [AICHI]. Hữu ích cho từ vựng nhân sự (賃金, 労働時間, 有給休暇…), có sẵn đối chiếu Nhật–Việt.
  Phải kiểm từng PDF xem có ghi giấy phép riêng/ bên thứ ba không; bản mới nhất **chưa xác minh**.
- **JETRO không phải bộ**: là 独立行政法人; điều khoản ghi quyền sở hữu trí tuệ thuộc JETRO và cần xin phép trước khi dùng, trừ trích dẫn
  theo luật [JETRO]. → Không crawl JETRO; chỉ được đặt link hoặc tham khảo chủ đề.

## 4. Nguồn mở khác

- **Wiktionary / Wikipedia**: văn bản theo CC BY-SA 4.0 (và GFDL); ghi công bằng link tới trang (lịch sử trang liệt kê tác giả);
  chỉnh sửa phải ghi rõ và phát hành CC BY-SA 4.0; dữ kiện (fact) có thể dùng tự do không cần ghi công, nhưng câu chữ diễn đạt thì phải theo giấy phép [WMF].
  Lưu ý: Wikipedia tiếng Nhật là văn phong bách khoa, không phải hội thoại công sở; bất kỳ câu nào lấy về làm cả file thành BY-SA →
  nếu dùng, đặt chung file với JMdict. Dữ liệu tiếng Nhật trên vi.wiktionary: số lượng/chất lượng **chưa xác minh**.
- **Danh sách JLPT của Jonathan Waller (tanos.co.uk)**: các bản chuyển đổi ghi là CC "BY" của Jonathan Waller [TAN]; trang gốc không truy cập
  được ngày 2026-12-13 nên **phiên bản CC và câu ghi công chưa xác minh** từ nguồn gốc. Danh sách không chính thức: JLPT không công bố danh sách
  từ/chữ Hán từ 2010 [ED-K]. Chỉ nên dùng như **tín hiệu cấp độ**, không chép nghĩa tiếng Anh.
- **KANJIDIC2**: CC BY-SA 4.0; 13.108 chữ Hán; có trường cấp JLPT cũ (1–4, trước 2010), lớp học (G1–G6 = 1.026 chữ tiểu học, G8 = 1.110 chữ thêm),
  hạng tần suất (2.501 chữ thông dụng nhất, nguồn báo Mainichi) [ED-K]. **Ngoại lệ**: mã SKIP của Jack Halpern là CC BY-NC-SA 4.0 (phi thương mại)
  → **không lấy trường SKIP** [ED-K].
- **JmdictFurigana**: README ghi cùng giấy phép với JMdict (CC BY-SA), dù thanh bên repo hiện link MIT — mâu thuẫn chưa giải quyết → coi là CC BY-SA [JF].
  Định dạng JSON (`text`, `reading`, `furigana`) và TXT `kanji|kana|furigana`; phát hành tự động ngày 25 hằng tháng [JF].
  Rất hợp để sinh cú pháp `{漢字|かんじ}` của dự án cho **từ** (dạng từ điển); không giải quyết furigana cho cả câu.
- Furigana cho câu (vd từ Tatoeba): cần bộ phân tích hình thái (MeCab/Sudachi…); giấy phép từng công cụ/từ điển **chưa xác minh** trong lần này,
  và kết quả phải được người kiểm (cách đọc theo nghĩa, vd 一日).

## 5. Từ điển Nhật–Việt

- JMdict **không có** tiếng Việt [JS-R].
- **Mazii**: điều khoản ghi nội dung là tài sản của công ty, cấm sao chép, phân phối và **cấm scraping/data mining**; nội dung người dùng đóng góp
  thuộc về công ty [MAZ]. → **Không mở, không được dùng.**
- **JaViDic**: không tìm thấy trang giấy phép/ tải dữ liệu → coi là **không mở**.
- Các app JVDict, DictViet, CJKI: ứng dụng/sản phẩm thương mại, không có giấy phép mở (theo trang bán) → không dùng.
- JaViCorpus: kho câu song ngữ Nhật–Việt (TED, QED…) gom từ nguồn công khai, không ghi giấy phép rõ [JVC]; một từ điển Việt–Nhật 59.369 mục trên
  ISLRN không ghi giấy phép [ISLRN]. → Không dùng khi chưa có giấy phép bằng văn bản.
- **Kết luận**: hiện **không có** từ điển Nhật–Việt mở đáng tin cậy. Nghĩa tiếng Việt phải do dự án tự viết (AI soạn từ JMdict tiếng Anh + reviewer),
  và vì là bản dịch/phái sinh của gloss JMdict nên thuộc CC BY-SA 4.0 [ED-L][CC-FAQ].

## 6. Quy tắc trộn giấy phép

- CC BY có thể đưa vào tác phẩm CC BY-SA (giữ ghi công) [CC-FAQ]. Ngược lại, phần BY-SA **không** thể phát hành lại dưới CC BY [CC-COMP][ED-L].
- ShareAlike chỉ áp khi **chỉnh sửa/phái sinh**; một tập hợp (collection) gồm tác phẩm SA để nguyên cạnh tác phẩm khác không buộc cả tập hợp thành SA [CC-FAQ].
  Với giấy phép 4.0, CSDL chia sẻ công khai chứa phần SA phải dùng cùng giấy phép hoặc tương thích [CC-FAQ].
- Dịch sang ngôn ngữ khác là adaptation [CC-FAQ] → nghĩa Việt của gloss JMdict = BY-SA; dịch Việt câu Tatoeba = phái sinh của CC BY 2.0 FR,
  được phát hành CC BY 4.0 miễn giữ ghi công tác giả và ghi rõ đã dịch [TT-T].
- PDL1.0 tương thích CC BY 4.0 [PDL][MEXT] → nội dung có nguồn chính phủ để trong phần CC BY 4.0, ghi "出典… を加工して作成".
- Những gì làm **cả file** thành BY-SA: nghĩa/ ví dụ/ furigana lấy từ JMdict, KANJIDIC2, JmdictFurigana, Wiktionary, Wikipedia.
- Không bao giờ dùng: NC (SKIP codes, audio Tatoeba có NC), nguồn đóng (Mazii, JETRO, sách luyện thi, đề mẫu chính thức).

Cách tách (đề xuất cho dự án):
1. File riêng cho phần BY-SA, ví dụ `src/content/vocab-jmdict/<level>.json` (CC BY-SA 4.0); câu hỏi và nội dung tự soạn giữ ở
   `src/content/levels/<level>.json` (CC BY 4.0). Câu hỏi chỉ **tham chiếu id** từ vựng, không chép nghĩa từ file BY-SA (để site là collection).
2. Mỗi mục có trường nguồn, ví dụ:
   `"source": {"name": "JMdict", "id": "<ent_seq>", "license": "CC BY-SA 4.0", "url": "https://www.edrdg.org/jmdict/j_jmdict.html", "version": "2026-12-07", "modified": "chọn lọc, thêm nghĩa tiếng Việt"}`;
   câu Tatoeba: `{"name": "Tatoeba", "id": <sentence id>, "author": "<username>", "license": "CC BY 2.0 FR", "url": "https://tatoeba.org/sentences/show/<id>", "modified": "dịch tiếng Việt, thêm furigana"}`;
   văn bản nhà nước: `{"name": "厚生労働省", "url": "...", "license": "PDL1.0", "modified": "加工して作成"}`.
3. Trang web: footer mỗi trang từ vựng ghi công JMdict/EDRDG + link giấy phép; trang "Nguồn & giấy phép" liệt kê đầy đủ [ED-L].
4. LICENSE: thêm khối thứ tư "Dữ liệu từ JMdict/EDRDG — CC BY-SA 4.0" chỉ rõ đường dẫn file; nêu câu Tatoeba (CC BY 2.0 FR, ghi tác giả từng câu)
   và nội dung nhà nước (PDL1.0, tương thích CC BY 4.0).

## 7. Pipeline đề xuất

1. **Từ vựng (khung)**: jmdict-simplified bản `eng` (JSON) [JS], ghi lại phiên bản ngày.
   Chọn ứng viên: (a) mục có thẻ `bus`/`econ`/`finc`/`law`/`comp` [ENT]; (b) danh sách hạt giống từ công sở do dự án tự lập (chủ đề rút ra từ
   phân tích đề thi thử: điện thoại, lịch hẹn, email, cuộc họp, nhân sự, bán hàng…) đối chiếu với JMdict; (c) lọc tần suất bằng `news1/ichi1/nfxx` [ED-W].
2. **Gán cấp J5..J1+** (giả định của dự án, BJT không có danh sách từ chính thức — chưa thấy nguồn): kết hợp hạng `nfxx`, cấp JLPT không chính thức [TAN]
   và lớp chữ Hán/ tần suất KANJIDIC2 [ED-K]. Gợi ý: J5–J4 = từ common, chữ Hán tiểu học, thường gặp hằng ngày ở công sở; J3 = kính ngữ thông dụng,
   điện thoại/ email; J2 = từ `bus`/`finc` phổ biến, văn bản báo cáo; J1–J1+ = thuật ngữ `econ`/`law`/`finc` ít gặp hơn, văn viết trang trọng.
   Reviewer chốt cấp cuối cùng.
3. **Nghĩa tiếng Việt**: AI dịch từ gloss tiếng Anh JMdict, 2 reviewer kiểm → lưu ở file BY-SA.
4. **Furigana cho từ**: JmdictFurigana → `{漢字|かんじ}` [JF] (BY-SA, cùng file).
5. **Câu ví dụ**: ưu tiên câu Tatoeba có chủ là người bản ngữ, ưu tiên câu đã có bản dịch Việt (≈11 nghìn) hoặc Anh [TT-V][TT-E]; lọc theo
   từ khoá (`jpn_indices`), bỏ câu unowned, câu dài/ cũ/ không tự nhiên; ghi `author` + id; AI/ người dịch Việt, thêm furigana, 2 reviewer.
   Nếu không có câu phù hợp: AI viết câu ví dụ mới (CC BY 4.0).
6. **Câu hỏi**: luôn do AI viết mới theo `docs/content-guide.md`, kiểm kính ngữ đối chiếu [KEIGO], 2 reviewer; không lấy câu Tatoeba nguyên văn làm stem.
7. **Cập nhật**: job định kỳ (vd hằng tháng) tải bản JMdict mới, so `ent_seq`, báo mục đã đổi/ bị xoá để reviewer xem — để đáp ứng yêu cầu cập nhật [ED-L].

**Không bao giờ chép**: câu hỏi, bài đọc, audio, hình của đề mẫu chính thức, 公式模擬テスト, sách luyện thi (chỉ phân tích dạng/chủ đề/độ khó);
nội dung Mazii, JaViDic, app từ điển, JETRO; audio Tatoeba; mã SKIP; ví dụ nguyên văn trong 敬語の指針 (chỉ tham khảo khái niệm, trích ≤15 chữ có ghi nguồn).

## 8. Rủi ro còn mở

1. **Yêu cầu cập nhật của EDRDG** với site tĩnh: phải có quy trình cập nhật thật; nếu bỏ bê là vi phạm giấy phép [ED-L].
2. **Ranh giới collection/ adaptation**: nếu câu hỏi (CC BY) chép nghĩa/ ví dụ từ file BY-SA thì phần đó trở thành phái sinh → cần quy tắc "chỉ tham chiếu id".
3. **Ghi công từng câu Tatoeba**: cần lưu username lúc tải; câu có thể đổi chủ/ bị sửa sau đó.
4. **Chất lượng Tatoeba/ Tanaka**: lỗi và câu thiếu tự nhiên [ED-T][TT-F]; ít câu bối cảnh công sở.
5. **Thiếu từ điển Nhật–Việt mở**: toàn bộ nghĩa Việt do AI + reviewer → tốn công, rủi ro sai nghĩa.
6. **Gán cấp J5..J1+** là giả định của dự án, không có nguồn chính thức; không được ghi trên trang như cấp "chính thức".
7. **Danh sách tanos**: phiên bản CC và câu ghi công chưa xác minh từ trang gốc [TAN].
8. **JmdictFurigana**: mâu thuẫn README (CC BY-SA) và link MIT [JF] — coi là BY-SA.
9. **Tài liệu nhà nước**: từng PDF có thể chứa nội dung bên thứ ba/ giấy phép riêng (別紙) [PDL][MHLW]; điều khoản riêng của 経済産業省 chưa đọc được.
10. **Số liệu Tatoeba** (11.261 / 137.371) là con số trang tìm kiếm, chưa kiểm bằng file `links`.
11. Đây không phải ý kiến pháp lý; trước khi phát hành phần BY-SA nên đọc lại toàn văn CC BY-SA 4.0 legal code.
