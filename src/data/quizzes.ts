import { QuizQuestion } from '../types';

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    grade: 6,
    topic: 'Trạng thái của chất',
    question: 'Ở điều kiện phòng (khoảng 25°C), nước tinh khiết (H₂O) tồn tại ở thể nào?',
    options: ['Thể rắn', 'Thể lỏng', 'Thể khí', 'Thể plasma'],
    correctIndex: 1,
    explanation: 'Nước đông đặc ở 0°C và sôi ở 100°C, nên ở 25°C nước ở thể lỏng.'
  },
  {
    id: 'q2',
    grade: 6,
    topic: 'Không khí và Oxi',
    question: 'Khí nào chiếm tỉ lệ thể tích lớn nhất (khoảng 78%) trong không khí?',
    options: ['Khí Oxi (O₂)', 'Khí Nitơ (N₂)', 'Khí Cacbon đioxit (CO₂)', 'Khí Hiđrô (H₂)'],
    correctIndex: 1,
    explanation: 'Không khí gồm khoảng 78% khí Nitơ, 21% khí Oxi và 1% các khí khác.'
  },
  {
    id: 'q3',
    grade: 6,
    topic: 'Không khí và Oxi',
    question: 'Khí nào cần thiết cho sự hô hấp của người, động vật và duy trì sự cháy?',
    options: ['Khí Oxi (O₂)', 'Khí Hêli (He)', 'Khí Nitơ (N₂)', 'Khí Nêon (Ne)'],
    correctIndex: 0,
    explanation: 'Khí Oxi (O₂) duy trì sự sống (hô hấp) và duy trì sự cháy.'
  },
  {
    id: 'q4',
    grade: 6,
    topic: 'Chuyển thể',
    question: 'Quá trình chuyển từ thể rắn sang thể lỏng khi đun nóng gọi là gì?',
    options: ['Sự đông đặc', 'Sự ngưng tụ', 'Sự nóng chảy', 'Sự bay hơi'],
    correctIndex: 2,
    explanation: 'Khi nhiệt độ tăng vượt điểm nóng chảy, chất rắn chuyển sang thể lỏng gọi là sự nóng chảy.'
  },
  {
    id: 'q5',
    grade: 7,
    topic: 'Kí hiệu hóa học',
    question: 'Kí hiệu hóa học của nguyên tố Sắt là gì?',
    options: ['S', 'Sa', 'Fe', 'Cu'],
    correctIndex: 2,
    explanation: 'Kí hiệu hóa học của Sắt là Fe (xuất phát từ tiếng Latinh Ferrum).'
  },
  {
    id: 'q6',
    grade: 7,
    topic: 'Kí hiệu hóa học',
    question: 'Kí hiệu hóa học "Au" là của nguyên tố kim loại quý nào?',
    options: ['Bạc', 'Vàng', 'Nhôm', 'Đồng'],
    correctIndex: 1,
    explanation: 'Au là kí hiệu của Vàng (Aurum); còn Nhôm là Al và Đồng là Cu.'
  },
  {
    id: 'q7',
    grade: 7,
    topic: 'Kí hiệu hóa học',
    question: 'Nguyên tố nào có kí hiệu hóa học là Na?',
    options: ['Nitơ', 'Nêon', 'Natri', 'Nhôm'],
    correctIndex: 2,
    explanation: 'Na là kí hiệu hóa học của Natri (Natrium), một kim loại kiềm hoạt động mạnh.'
  },
  {
    id: 'q8',
    grade: 7,
    topic: 'Đơn chất và Hợp chất',
    question: 'Chất nào sau đây là hợp chất (tạo nên từ 2 nguyên tố hóa học trở lên)?',
    options: ['Khí Oxi (O₂)', 'Kim loại Đồng (Cu)', 'Muối ăn (NaCl)', 'Khí Hêli (He)'],
    correctIndex: 2,
    explanation: 'Muối ăn (NaCl) được tạo thành từ hai nguyên tố là Natri (Na) và Clo (Cl) nên là hợp chất.'
  },
  {
    id: 'q9',
    grade: 7,
    topic: 'Đơn chất và Hợp chất',
    question: 'Công thức hóa học của nước là gì?',
    options: ['HO₂', 'H₂O', 'CO₂', 'NaCl'],
    correctIndex: 1,
    explanation: 'Mỗi phân tử nước gồm 2 nguyên tử Hiđrô và 1 nguyên tử Oxi: H₂O.'
  },
  {
    id: 'q10',
    grade: 7,
    topic: 'Bảng tuần hoàn',
    question: 'Nguyên tố nhẹ nhất và đứng ở ô số 1 trong bảng tuần hoàn là gì?',
    options: ['Hêli (He)', 'Liti (Li)', 'Hiđrô (H)', 'Cacbon (C)'],
    correctIndex: 2,
    explanation: 'Hiđrô (H) có số hiệu nguyên tử là 1 và là nguyên tố nhẹ nhất vũ trụ.'
  },
  {
    id: 'q11',
    grade: 7,
    topic: 'Tính chất kim loại',
    question: 'Kim loại duy nhất tồn tại ở thể lỏng ở nhiệt độ phòng (25°C) là gì?',
    options: ['Vonfram (W)', 'Thủy ngân (Hg)', 'Đồng (Cu)', 'Sắt (Fe)'],
    correctIndex: 1,
    explanation: 'Thủy ngân (Hg) nóng chảy ở -39°C nên ở nhiệt độ phòng nó là chất lỏng màu trắng bạc.'
  },
  {
    id: 'q12',
    grade: 7,
    topic: 'Tính chất phi kim',
    question: 'Phi kim duy nhất tồn tại ở thể lỏng ở điều kiện phòng là nguyên tố nào?',
    options: ['Lưu huỳnh (S)', 'Brom (Br)', 'Clo (Cl)', 'Cacbon (C)'],
    correctIndex: 1,
    explanation: 'Brom (Br) là phi kim duy nhất ở thể lỏng màu đỏ nâu tại nhiệt độ phòng.'
  },
  {
    id: 'q13',
    grade: 7,
    topic: 'Tính chất kim loại',
    question: 'Kim loại nào có nhiệt độ nóng chảy cao nhất (3422°C), thường dùng làm dây tóc bóng đèn?',
    options: ['Vàng (Au)', 'Nhôm (Al)', 'Vonfram (W)', 'Natri (Na)'],
    correctIndex: 2,
    explanation: 'Vonfram (Tungsten - W) rất cứng và chịu nhiệt tốt nhất trong các kim loại.'
  },
  {
    id: 'q14',
    grade: 8,
    topic: 'Biến đổi hóa học',
    question: 'Hiện tượng nào sau đây là biến đổi hóa học (có tạo ra chất mới)?',
    options: [
      'Nước đá tan thành nước lỏng',
      'Đinh sắt để lâu ngoài không khí ẩm bị gỉ nâu đỏ',
      'Hòa tan muối ăn vào nước',
      'Uốn cong một sợi dây đồng'
    ],
    correctIndex: 1,
    explanation: 'Sắt bị gỉ là do sắt tác dụng với oxi và hơi ẩm tạo thành chất mới (oxit sắt nâu đỏ).'
  },
  {
    id: 'q15',
    grade: 8,
    topic: 'Phản ứng hóa học',
    question: 'Khi cho Natri (Na) tác dụng với khí Clo (Cl₂), sản phẩm quen thuộc tạo thành là gì?',
    options: ['Nước (H₂O)', 'Muối ăn (NaCl)', 'Vôi sống (CaO)', 'Khí CO₂'],
    correctIndex: 1,
    explanation: '2Na + Cl₂ → 2NaCl: hai nguyên tố mạnh kết hợp tạo ra tinh thể muối ăn quen thuộc.'
  },
  {
    id: 'q16',
    grade: 8,
    topic: 'Tính chất kim loại kiềm',
    question: 'Vì sao Mèo Natri (Na) và Kali (K) phải NHẢY qua vũng nước khi làm nhiệm vụ?',
    options: [
      'Vì chúng quá nặng nên dễ chìm',
      'Vì kim loại kiềm phản ứng mãnh liệt với nước',
      'Vì nước làm chúng đóng băng',
      'Vì chúng không thích màu xanh của nước'
    ],
    correctIndex: 1,
    explanation: 'Kim loại kiềm (Li, Na, K) tác dụng rất mạnh với nước, tỏa nhiệt và giải phóng khí H₂ dễ bốc cháy!'
  },
  {
    id: 'q17',
    grade: 8,
    topic: 'Kim loại quý',
    question: 'Mèo Vàng (Au) có thể đi qua vũng nước và vũng axit loãng an toàn vì sao?',
    options: [
      'Vì Vàng rất nhẹ và biết bay',
      'Vì Vàng là kim loại rất bền, khó phản ứng hóa học',
      'Vì Vàng hút hết nước vào người',
      'Vì Vàng hòa tan nhanh thành khí'
    ],
    correctIndex: 1,
    explanation: 'Vàng (Au) hoạt động hóa học cực yếu, không bị oxi hóa bởi nước hay axit loãng thông thường.'
  },
  {
    id: 'q18',
    grade: 8,
    topic: 'Phản ứng với axit',
    question: 'Kim loại nào dưới đây KHÔNG phản ứng với dung dịch axit clohiđric (HCl) loãng?',
    options: ['Sắt (Fe)', 'Magiê (Mg)', 'Đồng (Cu)', 'Nhôm (Al)'],
    correctIndex: 2,
    explanation: 'Đồng (Cu) và Vàng (Au) đứng sau Hiđrô nên không phản ứng với axit HCl loãng.'
  },
  {
    id: 'q19',
    grade: 8,
    topic: 'Phản ứng hóa học',
    question: 'Khi đun nóng hỗn hợp bột Sắt (Fe) và Lưu huỳnh (S), chất mới tạo thành là gì?',
    options: ['Fe₂O₃', 'FeS (Sắt(II) sunfua)', 'SO₂', 'H₂S'],
    correctIndex: 1,
    explanation: 'Fe + S → FeS (có đun nóng). Chất rắn FeS màu xám đen không còn bị nam châm hút.'
  },
  {
    id: 'q20',
    grade: 8,
    topic: 'Khí hiếm',
    question: 'Vì sao khí Hêli (He) và Nêon (Ne) được gọi là "khí hiếm" hay "khí trơ"?',
    options: [
      'Vì chúng rất dễ cháy nổ',
      'Vì chúng hầu như không tham gia phản ứng hóa học',
      'Vì chúng có màu xanh lục',
      'Vì chúng nặng hơn sắt'
    ],
    correctIndex: 1,
    explanation: 'Khí hiếm có lớp vỏ electron ngoài cùng bền vững nên rất khó phản ứng với các chất khác.'
  },
  {
    id: 'q21',
    grade: 7,
    topic: 'Ứng dụng nguyên tố',
    question: 'Thành phần chính của cát trắng và thạch anh là hợp chất nào của Silic?',
    options: ['CO₂', 'SiO₂', 'SO₂', 'MgO'],
    correctIndex: 1,
    explanation: 'Silic đioxit (SiO₂) là thành phần chủ yếu của cát và tinh thể thạch anh.'
  },
  {
    id: 'q22',
    grade: 8,
    topic: 'Phản ứng cháy',
    question: 'Đốt cháy dây Magiê (Mg) trong khí Oxi tạo ra ngọn lửa trắng chói và chất bột trắng nào?',
    options: ['MgO (Magiê oxit)', 'MgCl₂', 'CO₂', 'H₂O'],
    correctIndex: 0,
    explanation: '2Mg + O₂ → 2MgO (đốt nóng), tạo ra chất rắn màu trắng là Magiê oxit.'
  },
  {
    id: 'q23',
    grade: 8,
    topic: 'Nhận biết khí',
    question: 'Khí nào làm đục nước vôi trong và được dùng trong bình chữa cháy?',
    options: ['Khí Oxi (O₂)', 'Khí Hiđrô (H₂)', 'Khí Cacbon đioxit (CO₂)', 'Khí Hêli (He)'],
    correctIndex: 2,
    explanation: 'CO₂ không duy trì sự cháy, nặng hơn không khí và phản ứng với nước vôi trong tạo kết tủa trắng.'
  },
  {
    id: 'q24',
    grade: 6,
    topic: 'An toàn phòng thí nghiệm',
    question: 'Khi làm thí nghiệm hóa học ở trường, hành động nào là ĐÚNG và an toàn?',
    options: [
      'Nếm thử hóa chất xem có vị gì',
      'Ngửi trực tiếp sát miệng lọ hóa chất',
      'Đọc kỹ nhãn hóa chất và làm theo hướng dẫn của giáo viên',
      'Đổ tất cả các lọ hóa chất trộn chung một lúc'
    ],
    correctIndex: 2,
    explanation: 'Luôn đọc kỹ nhãn, không nếm hóa chất và tuân thủ hướng dẫn an toàn phòng thí nghiệm.'
  },
  {
    id: 'q25',
    grade: 7,
    topic: 'Trạng thái vật lý',
    question: 'Điều gì xảy ra nếu bạn hạ nhiệt độ phòng Lab xuống dưới -40°C với Mèo Thủy ngân (Hg)?',
    options: [
      'Mèo Thủy ngân bay hơi thành khí',
      'Mèo Thủy ngân đông đặc thành thể rắn',
      'Mèo Thủy ngân biến thành Vàng',
      'Không có gì thay đổi'
    ],
    correctIndex: 1,
    explanation: 'Điểm nóng chảy/đông đặc của Thủy ngân là -39°C, nên dưới -40°C nó chuyển sang thể rắn!'
  },
  {
    id: 'q26',
    grade: 8,
    topic: 'Ứng dụng hợp chất',
    question: 'Hợp chất nào của Natri và Flo thường được dùng với lượng rất nhỏ trong kem đánh răng?',
    options: ['NaCl', 'NaF (Natri florua)', 'NaBr', 'CaO'],
    correctIndex: 1,
    explanation: 'Natri florua (NaF) giúp men răng chắc khỏe và phòng ngừa sâu răng.'
  },
  {
    id: 'q27',
    grade: 8,
    topic: 'Tốc độ phản ứng',
    question: 'Khi tăng nhiệt độ trong phòng thí nghiệm, tốc độ của hầu hết các phản ứng hóa học sẽ thế nào?',
    options: [
      'Giảm đi một nửa',
      'Tăng lên nhanh hơn',
      'Dừng hẳn lại',
      'Không bao giờ thay đổi'
    ],
    correctIndex: 1,
    explanation: 'Tăng nhiệt độ làm các hạt chuyển động nhanh và va chạm mạnh hơn, nên phản ứng xảy ra nhanh hơn.'
  },
  {
    id: 'q28',
    grade: 7,
    topic: 'Tính chất kim loại',
    question: 'Kim loại nào nhẹ, phổ biến nhất trong vỏ Trái Đất và thường dùng làm vỏ máy bay, vỏ lon?',
    options: ['Nhôm (Al)', 'Thủy ngân (Hg)', 'Vàng (Au)', 'Kali (K)'],
    correctIndex: 0,
    explanation: 'Nhôm (Al) rất nhẹ, bền nhờ lớp màng oxit bảo vệ và là kim loại dồi dào nhất trong vỏ Trái Đất.'
  }
];
