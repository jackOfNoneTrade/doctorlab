import type { Deck } from '../types/quiz';

export const GEMINI_PROMPT = `Bạn là chuyên gia biên soạn đề thi trắc nghiệm. Hãy đọc tài liệu/đề thi tôi cung cấp, giải chính xác từng câu hỏi và chuyển đổi toàn bộ thành định dạng JSON chuẩn để nạp vào ứng dụng ôn tập của tôi.

QUY TẮC BẮT BUỘC:
1. Chỉ trả về DUY NHẤT một khối mã JSON hợp lệ (nằm trong \`\`\`json ... \`\`\`), không thêm lời giải thích thừa bên ngoài.
2. Không ghi các tiền tố "Câu 1.", "A.", "B.", "C.", "D." vào nội dung câu hỏi và đáp án (ứng dụng sẽ tự đánh số và gán nhãn A, B, C, D).
3. Xác định đúng loại câu hỏi:
   - Nếu chỉ có 1 đáp án đúng: "type": "single"
   - Nếu có từ 2 đáp án đúng trở lên: "type": "multiple"
4. Mảng "correct" chứa chỉ số (index) của các đáp án đúng, BẮT ĐẦU TỪ 0 (A = 0, B = 1, C = 2, D = 3...). Ví dụ: đáp án B là [1]; đáp án A và D là [0, 3].
5. Thêm phần "explanation" giải thích ngắn gọn vì sao chọn đáp án đó (1-2 câu) để tôi dễ học thuộc. Nếu đề đã có sẵn đáp án đúng thì ưu tiên giữ đúng đáp án của đề.
6. Loại bỏ các câu hỏi bị trùng lặp hoàn toàn (nếu có), hoặc giữ nguyên nếu đề yêu cầu.

CẤU TRÚC JSON MẪU:
{
  "title": "Tên bộ đề (VD: Quiz Online 1 - Tư tưởng Hồ Chí Minh)",
  "subject": "Tên môn học (VD: Tư tưởng Hồ Chí Minh)",
  "description": "Mô tả ngắn (VD: Chương 1 & 2 - Đã chuẩn hóa)",
  "questions": [
    {
      "question": "Nội dung câu hỏi 1?",
      "type": "single",
      "options": [
        "Nội dung đáp án thứ nhất",
        "Nội dung đáp án thứ hai",
        "Nội dung đáp án thứ ba",
        "Nội dung đáp án thứ tư"
      ],
      "correct": [1],
      "explanation": "Giải thích ngắn gọn lý do chọn đáp án này."
    },
    {
      "question": "Nội dung câu hỏi chọn nhiều đáp án?",
      "type": "multiple",
      "options": [
        "Phương án 1",
        "Phương án 2",
        "Phương án 3",
        "Phương án 4"
      ],
      "correct": [0, 3],
      "explanation": "Cả phương án 1 và 4 đều đúng vì..."
    }
  ]
}`;

export const SAMPLE_DECK: Deck = {
  id: 'sample_tthcm_quiz1',
  subjectId: 'tthcm',
  title: 'Quiz Online 1 – Tư tưởng Hồ Chí Minh',
  subject: 'Tư tưởng Hồ Chí Minh',
  tags: ['TTHCM', 'Chương 1-2', 'Trắc nghiệm'],
  description: 'Phạm vi: Chương 1 & Chương 2 · Giảng viên: TS. Hà Thị Dáng Hương (31 câu chuẩn theo đề gốc)',
  createdAt: 1732800000000,
  bestScore: null,
  questions: [
    {
      question: 'Nguyễn Ái Quốc gửi bản “Yêu sách của nhân dân An Nam” tới Hội nghị Véc-xây vào ngày tháng năm nào?',
      type: 'single',
      options: ['18/6/1917', '18/6/1919', '18/6/1920', '18/6/1921'],
      correct: [1],
      explanation: 'Ngày 18/6/1919, thay mặt Hội những người An Nam yêu nước tại Pháp, Nguyễn Ái Quốc gửi bản Yêu sách 8 điểm tới Hội nghị Véc-xây.',
    },
    {
      question: 'Nguyễn Ái Quốc gửi bản “Yêu sách của nhân dân An Nam” tới Hội nghị Véc-xây vào ngày tháng năm nào? (Câu trùng trong đề gốc)',
      type: 'single',
      options: ['18/6/1917', '18/6/1919', '18/6/1920', '18/6/1921'],
      correct: [1],
      explanation: 'Ngày 18/6/1919 là mốc thời gian Nguyễn Ái Quốc gửi bản Yêu sách của nhân dân An Nam.',
    },
    {
      question: 'Câu "...Chủ trương làm tư sản dân quyền cách mạng và thổ địa cách mạng để đi tới xã hội cộng sản" được trích từ tác phẩm nào của Hồ Chí Minh?',
      type: 'single',
      options: ['Đường Cách mệnh', 'Chính cương vắn tắt của Đảng', 'Chương trình tóm tắt của Đảng', 'Cương lĩnh chính trị'],
      correct: [1],
      explanation: 'Luận điểm xác định phương hướng chiến lược của cách mạng Việt Nam này trích trong Chính cương vắn tắt của Đảng (tháng 2/1930).',
    },
    {
      question: 'Nguyễn Tất Thành ra đi tìm đường cứu nước tại bến cảng Nhà Rồng Sài Gòn vào thời gian nào?',
      type: 'single',
      options: ['6/5/1911', '5/6/1911', '2/6/1911', '3/6/1911'],
      correct: [1],
      explanation: 'Ngày 5/6/1911, Nguyễn Tất Thành (tên Văn Ba) xuống tàu Amiral Latouche-Tréville tại bến cảng Nhà Rồng ra đi tìm đường cứu nước.',
    },
    {
      question: 'Chọn phương án trả lời đúng nhất theo tư tưởng Hồ Chí Minh?',
      type: 'single',
      options: [
        'Chủ nghĩa Mác - Lênin là nền tảng tư tưởng, kim chỉ nam cho hành động của Đảng ta.',
        'Tư tưởng Hồ Chí Minh là nền tảng tư tưởng, kim chỉ nam cho hành động của Đảng ta',
        'Cùng với chủ nghĩa Mác – Lênin, tư tưởng Hồ Chí Minh là nền tảng tư tưởng và kim chỉ nam cho hành động của Đảng ta',
        'Tư tưởng Hồ Chí Minh là tư tưởng toàn diện',
      ],
      correct: [0],
      explanation: 'Theo tư tưởng Hồ Chí Minh, Người luôn khẳng định Chủ nghĩa Mác - Lênin là nền tảng tư tưởng, kim chỉ nam cho hành động của Đảng.',
    },
    {
      question: 'Chọn phương án trả lời đúng nhất theo tư tưởng Hồ Chí Minh? (Câu trùng trong đề gốc)',
      type: 'single',
      options: [
        'Chủ nghĩa Mác - Lênin là nền tảng tư tưởng, kim chỉ nam cho hành động của Đảng ta.',
        'Tư tưởng Hồ Chí Minh là nền tảng tư tưởng, kim chỉ nam cho hành động của Đảng ta',
        'Cùng với chủ nghĩa Mác – Lênin, tư tưởng Hồ Chí Minh là nền tảng tư tưởng và kim chỉ nam cho hành động của Đảng ta',
        'Tư tưởng Hồ Chí Minh là tư tưởng toàn diện',
      ],
      correct: [0],
      explanation: 'Lưu ý phân biệt: Theo tư tưởng Hồ Chí Minh là Chủ nghĩa Mác - Lênin; còn theo quan điểm của Đảng ta (từ Đại hội VII) là cả Chủ nghĩa Mác - Lênin và Tư tưởng Hồ Chí Minh.',
    },
    {
      question: 'Chọn phương án trả lời đúng nhất theo quan điểm của Đảng ta?',
      type: 'single',
      options: [
        'Chủ nghĩa Mác - Lênin là nền tảng tư tưởng, kim chỉ nam cho hành động của Đảng ta.',
        'Tư tưởng Hồ Chí Minh là nền tảng tư tưởng, kim chỉ nam cho hành động của Đảng ta',
        'Chủ nghĩa Mác – Lênin và tư tưởng Hồ Chí Minh là nền tảng tư tưởng và kim chỉ nam cho hành động của Đảng ta',
        'Tư tưởng Hồ Chí Minh là tư tưởng toàn diện',
      ],
      correct: [2],
      explanation: 'Từ Đại hội VII (1991), Đảng ta khẳng định lấy Chủ nghĩa Mác - Lênin và Tư tưởng Hồ Chí Minh làm nền tảng tư tưởng, kim chỉ nam cho hành động.',
    },
    {
      question: 'Hồ Chí Minh đã vạch trần thực chất của sự khai hóa văn minh thực dân Pháp trong tác phẩm nào?',
      type: 'single',
      options: ['Bản án chế độ thực dân Pháp', 'Đường Kách Mệnh', 'Cương lĩnh chính trị đầu tiên của Đảng', 'Cả 3 phương án trên'],
      correct: [0],
      explanation: "Tác phẩm 'Bản án chế độ thực dân Pháp' (1925) đã tố cáo đanh thép tội ác và bản chất giả dối của 'công cuộc khai hóa văn minh' của thực dân Pháp.",
    },
    {
      question: 'Sự phát triển của chủ nghĩa tư bản từ tự do cạnh tranh sang giai đoạn đế quốc chủ nghĩa đã làm gia tăng mâu thuẫn nào sau đây?',
      type: 'single',
      options: [
        'Giữa giai cấp tư sản với giai cấp vô sản',
        'Giữa các nước đế quốc với nhau',
        'Giữa các dân tộc thuộc địa, phụ thuộc với chủ nghĩa đế quốc',
        'Cả 3 phương án trên',
      ],
      correct: [3],
      explanation: 'Giai đoạn đế quốc chủ nghĩa làm gay gắt đồng thời cả 3 mâu thuẫn cơ bản của thời đại nêu trên.',
    },
    {
      question: 'Trong thời gian ở nước ngoài, Nguyễn Tất Thành đã làm những công việc gì?',
      type: 'single',
      options: ['Phụ bếp, cào tuyết', 'Thợ ảnh, làm bánh', 'Đốt lò, bán báo', 'Tất cả các công việc trên'],
      correct: [3],
      explanation: 'Trong hành trình tìm đường cứu nước, Người đã làm rất nhiều nghề lao động để kiếm sống và hòa mình vào phong trào công nhân.',
    },
    {
      question: 'Theo Hồ Chí Minh, học chủ nghĩa Mác - Lênin nghĩa là gì?',
      type: 'single',
      options: [
        'Học thuộc các luận điểm lý luận',
        'Để sống với nhau có tình, có nghĩa',
        'Để chứng tỏ trình độ lý luận',
        'Để làm kinh tế',
      ],
      correct: [1],
      explanation: "Hồ Chí Minh dạy: 'Hiểu chủ nghĩa Mác - Lênin là phải sống với nhau có tình, có nghĩa. Nếu thuộc bao nhiêu sách mà sống không có tình có nghĩa thì sao gọi là hiểu chủ nghĩa Mác - Lênin được'.",
    },
    {
      question: 'Hồ Chí Minh đã tiếp thu những yếu tố nào của Phật giáo?',
      type: 'single',
      options: ['Lòng thương người', 'Tinh thần cứu khổ, cứu nạn', 'Tinh thần từ bi, bác ái', 'Cả a, b, c'],
      correct: [3],
      explanation: 'Hồ Chí Minh tiếp thu các giá trị nhân văn tích cực của Phật giáo như lòng thương người, từ bi, bác ái, cứu khổ cứu nạn, nếp sống giản dị.',
    },
    {
      question: 'Truyền thống quý báu nhất của dân tộc Việt Nam được Hồ Chí Minh kế thừa và phát triển là gì?',
      type: 'single',
      options: ['Tinh thần nhân ái, hiếu học', 'Chủ nghĩa yêu nước', 'Cần cù lao động', 'Tất cả các truyền thống nêu trên'],
      correct: [1],
      explanation: 'Chủ nghĩa yêu nước là giá trị xuyên suốt, đứng đầu và quý báu nhất trong bảng giá trị truyền thống của dân tộc Việt Nam.',
    },
    {
      question: 'Ham muốn tột bậc của Hồ Chí Minh là gì?',
      type: 'single',
      options: [
        'Nước ta được hoàn toàn độc lập',
        'Dân được hoàn toàn tự do',
        'Đồng bào ta, ai cũng có cơm ăn, áo mặc, được học hành',
        'Cả a, b, c',
      ],
      correct: [3],
      explanation: 'Trả lời các nhà báo nước ngoài tháng 1/1946, Người nêu rõ ham muốn tột bậc gồm cả 3 nội dung: độc lập, tự do và hạnh phúc cho nhân dân.',
    },
    {
      question: 'Chọn đáp án sai. Hồ Chí Minh tiếp thu những giá trị tư tưởng nào?',
      type: 'single',
      options: [
        'Những mặt tích cực của Nho giáo',
        'Tư tưởng vị tha của Phật giáo',
        'Tinh hoa văn hóa nhân loại',
        'Tư tưởng của Khổng Tử về "một xã hội bình yên không bao giờ thay đổi..."',
      ],
      correct: [3],
      explanation: 'Hồ Chí Minh tiếp thu có chọn lọc, phê phán tính bảo thủ, duy tâm, không tiếp thu tư tưởng xã hội bất biến, đẳng cấp phong kiến của Khổng Tử.',
    },
    {
      question: 'Sức mạnh dân tộc bao gồm những yếu tố chủ yếu nào?',
      type: 'single',
      options: ['Chủ nghĩa yêu nước', 'Ý thức tự lực, tự cường', 'Tinh thần đoàn kết', 'Cả ba phương án trên'],
      correct: [3],
      explanation: 'Sức mạnh dân tộc là sự tổng hợp của chủ nghĩa yêu nước, tinh thần đoàn kết và ý chí tự lực, tự cường.',
    },
    {
      question: 'Hồ Chí Minh ví tuổi trẻ như mùa nào trong năm?',
      type: 'single',
      options: ['Mùa xuân', 'Mùa hạ', 'Mùa đông', 'Mùa thu'],
      correct: [0],
      explanation: "Hồ Chí Minh viết: 'Một năm khởi đầu từ mùa xuân. Một đời khởi đầu từ tuổi trẻ. Tuổi trẻ là mùa xuân của xã hội'.",
    },
    {
      question: 'Cách mạng tháng Mười Nga đã đánh đổ điều gì?',
      type: 'single',
      options: ['Giai cấp tư sản', 'Giai cấp địa chủ phong kiến', 'Không đánh đổ giai cấp tư sản và phong kiến', 'Cả a & b'],
      correct: [3],
      explanation: 'Cách mạng tháng Mười Nga (1917) đánh đổ cả giai cấp tư sản và địa chủ phong kiến, lập nên nhà nước công nông đầu tiên trên thế giới.',
    },
    {
      question: 'Hồ Chí Minh đã từng dạy học ở ngôi trường nào?',
      type: 'single',
      options: [
        'Trường tiểu học Pháp – Việt ở Vinh',
        'Trường tiểu học Đông Ba ở Huế',
        'Trường Quốc học Huế',
        'Trường Dục Thanh ở Phan Thiết',
      ],
      correct: [3],
      explanation: 'Từ tháng 9/1910 đến đầu năm 1911, thầy giáo Nguyễn Tất Thành đã dạy học tại trường Dục Thanh (Phan Thiết, Bình Thuận).',
    },
    {
      question: 'Thời kỳ nào hình thành những nội dung tư tưởng cơ bản về cách mạng Việt Nam?',
      type: 'single',
      options: ['Thời kỳ 1920-1930', 'Thời kỳ 1930-1945', 'Thời kỳ 1911-1920', 'Thời kỳ 1945-1969'],
      correct: [0],
      explanation: 'Thời kỳ 1920-1930 là giai đoạn hình thành cơ bản tư tưởng về cách mạng Việt Nam, đánh dấu bằng các tác phẩm lớn và Cương lĩnh chính trị đầu tiên.',
    },
    {
      question: 'Tác phẩm nào sau đây không phải là của Hồ Chí Minh? (Chọn nhiều đáp án)',
      type: 'multiple',
      options: [
        'Luận cương về vấn đề dân tộc và thuộc địa (của V.I. Lênin)',
        'Đường Cách mệnh',
        'Tuyên ngôn độc lập',
        'Tuyên ngôn Đảng Cộng sản (của C. Mác và Ph. Ăngghen)',
      ],
      correct: [0, 3],
      explanation: 'Luận cương về vấn đề dân tộc và thuộc địa do V.I. Lênin viết; Tuyên ngôn Đảng Cộng sản do C. Mác và Ph. Ăngghen viết.',
    },
    {
      question: 'Theo Hồ Chí Minh: "[....] mở ra con đường giải phóng cho các dân tộc và cả loài người, mở đầu một thời đại mới trong lịch sử”. Hãy điền vào chỗ trống:',
      type: 'single',
      options: ['Cách mạng tư sản Pháp', 'Cách mạng Tân Hợi', 'Cách mạng Tháng Mười', 'Cách mạng Tháng Tám'],
      correct: [2],
      explanation: 'Hồ Chí Minh đánh giá cao ý nghĩa thời đại của Cách mạng Tháng Mười Nga năm 1917 đối với sự nghiệp giải phóng các dân tộc thuộc địa.',
    },
    {
      question: 'Tư tưởng Hồ Chí Minh được hình thành từ những cơ sở lý luận nào?',
      type: 'single',
      options: [
        'Truyền thống tốt đẹp của dân tộc Việt Nam',
        'Tinh hoa văn hóa nhân loại',
        'Chủ nghĩa Mác - Lênin',
        'Cả a, b, c đều đúng',
      ],
      correct: [3],
      explanation: 'Cơ sở lý luận hình thành tư tưởng Hồ Chí Minh gồm 3 nguồn gốc lớn: Giá trị truyền thống dân tộc, Tinh hoa văn hóa nhân loại và Chủ nghĩa Mác - Lênin.',
    },
    {
      question: 'UNESCO ra Nghị quyết công nhận Chủ tịch Hồ Chí Minh là Anh hùng giải phóng dân tộc Việt Nam và danh nhân văn hoá kiệt xuất vào năm nào?',
      type: 'single',
      options: ['Năm 1969', 'Năm 1975', 'Năm 1987', 'Năm 1990'],
      correct: [2],
      explanation: 'Tại khóa họp lần thứ 24 năm 1987, UNESCO đã ra Nghị quyết 24C/18.6.5 về kỷ niệm 100 năm ngày sinh Chủ tịch Hồ Chí Minh (vào năm 1990).',
    },
    {
      question: '"Dân tộc ta, nhân dân ta, non sông đất nước ta đã sinh ra Hồ Chủ tịch, Người anh hùng dân tộc vĩ đại, và chính Người đã làm rạng rỡ dân tộc ta, nhân dân ta và non sông đất nước ta." Đó là khẳng định của:',
      type: 'single',
      options: ['Võ Nguyên Giáp', 'Trường Chinh', 'Phạm Văn Đồng', 'BCHTW Đảng Lao động Việt Nam'],
      correct: [3],
      explanation: 'Câu này trích trong Điếu văn của Ban Chấp hành Trung ương Đảng Lao động Việt Nam tại lễ truy điệu Chủ tịch Hồ Chí Minh (9/9/1969).',
    },
    {
      question: 'Nguồn gốc quan trọng nhất, quyết định bản chất và sự hình thành tư tưởng Hồ Chí Minh là:',
      type: 'single',
      options: [
        'Giá trị truyền thống dân tộc',
        'Chủ nghĩa Mác-Lênin',
        'Tinh hoa văn hóa nhân loại',
        'Phẩm chất cá nhân Hồ Chí Minh',
      ],
      correct: [1],
      explanation: 'Chủ nghĩa Mác - Lênin là cơ sở thế giới quan, phương pháp luận khoa học, quyết định trực tiếp bản chất cách mạng của tư tưởng Hồ Chí Minh.',
    },
    {
      question: 'Một trong những nội dung cơ bản trong bản Yêu sách của nhân dân An Nam gửi đến Hội nghị Véc-xây (Pháp) là:',
      type: 'single',
      options: [
        'Đòi quyền tự do dân chủ tối thiểu cho nhân dân An Nam',
        'Đòi quyền độc lập dân tộc',
        'Đòi quyền tự trị của dân tộc',
        'Cả 3 phương án',
      ],
      correct: [0],
      explanation: 'Bản Yêu sách 8 điểm tập trung đòi các quyền tự do, dân chủ, bình đẳng cơ bản tối thiểu cho nhân dân An Nam.',
    },
    {
      question: 'Hồ Chí Minh là người đấu tranh đòi quyền độc lập cho:',
      type: 'single',
      options: [
        'Dân tộc Việt Nam',
        'Các dân tộc thuộc địa ở phương Đông',
        'Dân tộc Việt Nam và tất cả các dân tộc bị áp bức trên thế giới',
        'Dân tộc Đông Dương',
      ],
      correct: [2],
      explanation: 'Tư tưởng giải phóng dân tộc của Hồ Chí Minh mang tầm vóc quốc tế, đấu tranh cho dân tộc Việt Nam và mọi dân tộc bị áp bức trên thế giới.',
    },
    {
      question: '"Đảng có vững cách mạng mới thành công, cũng như người cầm lái có vững thuyền mới chạy". Đó là khẳng định của Hồ Chí Minh trong:',
      type: 'single',
      options: [
        'Đường Kách Mệnh',
        'Tuyên Ngôn độc lập',
        'Lời kêu gọi Toàn quốc kháng chiến 19/12/1946',
        'Lời kêu gọi kháng chiến chống Mĩ cứu nước 17/7/1966',
      ],
      correct: [0],
      explanation: "Câu khẳng định nổi tiếng về vai trò của Đảng cách mạng này trích trong tác phẩm 'Đường Kách Mệnh' (1927).",
    },
    {
      question: 'Khi xuống con tàu Latouche-Tréville đi tìm đường cứu nước, Bác Hồ lấy tên gọi là:',
      type: 'single',
      options: ['Nguyễn Sinh Cung', 'Nguyễn Tất Thành', 'Nguyễn Ái Quốc', 'Nguyễn Văn Ba'],
      correct: [3],
      explanation: 'Khi xin làm phụ bếp trên tàu Amiral Latouche-Tréville ngày 5/6/1911, Người lấy tên là Văn Ba (Nguyễn Văn Ba).',
    },
    {
      question: 'Khẳng định: "Tư tưởng Hồ Chí Minh đã trở thành một tài sản tinh thần quý báu của Đảng và của cả dân tộc" lần đầu tiên được đưa ra trong đại hội nào của Đảng?',
      type: 'single',
      options: ['Đại hội VI', 'Đại hội VII', 'Đại hội VIII', 'Đại hội IX'],
      correct: [1],
      explanation: 'Đại hội VII (1991) lần đầu tiên khẳng định lấy Chủ nghĩa Mác - Lênin và Tư tưởng Hồ Chí Minh làm nền tảng tư tưởng, tài sản tinh thần quý báu của Đảng và dân tộc.',
    },
  ],
};
