/* Bài tập của trang. Mọi bài và giai điệu ở đây đều tự soạn cho trang này theo thang năm âm, không chép của ai,
 * dùng tự do (CC0). Cách viết nốt: xem đầu tệp lib.js.
 *   only: 'tranh' | 'bau'   chỉ hiện cho một đàn
 *   holdByBeats: true        nốt nhiều phách phải giữ lâu hơn mới tính đúng */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TapDanBai = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  return [
    { id: 'len', group: 'Làm quen năm dây', title: 'Đi lên', bpm: 60,
      about: 'Đánh lần lượt hò, xự, xang, xê, cống rồi lên hò cao.',
      notes: "ho xu xang xe cong ho':2" },
    { id: 'xuong', group: 'Làm quen năm dây', title: 'Đi xuống', bpm: 60,
      about: 'Từ hò cao đi xuống từng dây về hò.',
      notes: "ho' cong xe xang xu ho:2" },
    { id: 'len-xuong', group: 'Làm quen năm dây', title: 'Lên rồi xuống', bpm: 72,
      about: 'Đi lên rồi quay về không nghỉ, giữ tay đều.',
      notes: "ho xu xang xe cong ho' cong xe xang xu ho:2" },
    { id: 'hai-quang', group: 'Làm quen năm dây', title: 'Qua hai quãng tám', bpm: 72, only: 'tranh',
      about: 'Từ hò thấp đi lên hò cao qua mười dây, rồi trở về.',
      notes: "ho, xu, xang, xe, cong, ho xu xang xe cong ho' cong xe xang xu ho cong, xe, xang, xu, ho,:2" },

    { id: 'cach-day', group: 'Nhảy quãng', title: 'Cách một dây', bpm: 60,
      about: 'Bỏ qua một dây ở giữa: hò lên xang, xự lên xê, rồi đi ngược lại.',
      notes: "ho xang xu xe xang cong xe ho' cong xang xe xu xang ho:2" },
    { id: 'ba-not', group: 'Nhảy quãng', title: 'Từng nhóm ba nốt', bpm: 66,
      about: 'Mỗi nhóm ba nốt bắt đầu cao hơn nhóm trước một dây.',
      notes: "ho xu xang xu xang xe xang xe cong xe cong ho' cong ho' xu' ho':2" },
    { id: 'quang-tam', group: 'Nhảy quãng', title: 'Quãng tám', bpm: 56,
      about: 'Mỗi dây đánh rồi đánh lại cao hơn một quãng tám. Để kiểm quãng tám, tắt ô "Lệch quãng tám vẫn tính".',
      notes: "ho ho' xu xu' xang xang' xe xe' cong cong' ho':2" },

    { id: 'nhan-mi', group: 'Nhấn dây', title: 'Nhấn xự lên một cung', bpm: 50, only: 'tranh',
      about: 'Ở hơi Bắc, nhấn dây xự lên một cung để có nốt nằm giữa xự và xang, rồi nhả về xự. Mũi tên là nốt phải nhấn.',
      notes: 'xu xu^2 xu xang xang^2 xang xe:2' },
    { id: 'nhan-nua', group: 'Nhấn dây', title: 'Nhấn nửa cung', bpm: 50,
      about: 'Nhấn hoặc đẩy cần lên nửa cung rồi trả về. Nốt nhấn phải lên vừa đủ, không quá tay.',
      notes: 'xe xe^1 xe cong cong^1 cong xang:2' },
    { id: 'giu-not', group: 'Nhấn dây', title: 'Giữ nốt dài', bpm: 60, only: 'bau', holdByBeats: true,
      about: 'Kéo dài từng nốt cho đều, không chênh lên xuống. Rung nhẹ vẫn được tính.',
      notes: "ho:3 xang:3 xe:3 ho':4" },

    { id: 'chieu-de', group: 'Giai điệu tự soạn', title: 'Chiều trên đê', bpm: 76,
      about: 'Giai điệu ngắn đi bước liền, hợp để tập nối nốt.',
      notes: "ho xu xang:2 xe xang xu:2 xu xang xe:2 cong xe xang:2 xe cong ho':2 cong xe xang xu ho:4" },
    { id: 'gio-dong', group: 'Giai điệu tự soạn', title: 'Gió đồng', bpm: 84,
      about: 'Bắt đầu ở giữa đàn, xuống tới cống thấp rồi về hò.',
      notes: "xang xe cong:2 ho' cong xe:2 xang xe xang xu ho:2 xu ho cong,:2 ho:4" },
    { id: 'ru-em', group: 'Giai điệu tự soạn', title: 'Ru em', bpm: 58,
      about: 'Chậm và mềm, có hai nốt lặp liền nhau: ngắt tiếng rồi đánh lại thì trang mới tính nốt sau.',
      notes: "xe xe cong xe xang:2 xang xe xang xu ho:2 xu xang xu ho cong,:2 ho:4" },
  ];
});
