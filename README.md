# tap-dan

Trang tập đàn bầu và đàn tranh theo từng nốt: https://tuongphanbase.github.io/tap-dan/

Chọn đàn, chọn nốt hò và hơi (Bắc hoặc Nam), chọn một bài tập. Bấm **Nghe mẫu** để nghe trước, rồi **Bắt đầu tập**: trang nghe qua micro, chờ bạn đánh đúng từng nốt rồi mới sang nốt sau, và báo nốt cao hay thấp bao nhiêu cent. Khung "Trang đang nghe" cũng dùng để lên dây.

Mọi việc chạy trong trình duyệt. Tiếng từ micro chỉ được tính ngay trên máy, không ghi lại, không gửi đi đâu. Micro chỉ mở được khi trang chạy qua https hoặc localhost.

## Chạy thử trên máy

```
python3 -m http.server 8000
```

Rồi mở http://localhost:8000. Kiểm thử: `node --test test/*.test.js` (Node 20 trở lên, không cần cài gói nào).

## GitHub Pages

Không có bước build. Settings > Pages, chọn nhánh `main`, thư mục `/ (root)`.

## Các tệp

| Tệp | Việc |
| --- | --- |
| `index.html`, `style.css`, `app.js` | Giao diện |
| `lib.js` | Phần tính toán: đọc cách viết nốt, đổi nốt theo hò và hơi, nghe cao độ (YIN), tiếng dây gảy mẫu (Karplus-Strong), chấm từng nốt |
| `audio.js` | Phát nốt mẫu bằng Web Audio, mở micro |
| `data.js` | Các bài tập |
| `test/` | Kiểm thử chạy bằng `node --test` |

## Viết thêm bài

Thêm một mục vào `data.js`. Nốt viết bằng tên bậc, cách nhau bởi dấu cách:

| Viết | Nghĩa |
| --- | --- |
| `ho xu xang xe cong` | hò, xự, xang, xê, cống |
| `ho'` `ho''` `cong,` | cao một, hai quãng tám; thấp một quãng tám |
| `xu^2` | gảy dây xự, nhấn lên 2 nửa cung (một cung) |
| `xang:2` | giữ 2 phách (mặc định 1) |

`only: 'tranh'` hoặc `'bau'` để bài chỉ hiện cho một đàn. `holdByBeats: true` để nốt dài phải giữ lâu hơn mới tính đúng. `node --test test/*.test.js` kiểm cả việc mọi nốt nằm trong tầm đàn.

Chỉ thêm bài tự soạn hoặc làn điệu dân gian, không chép bài có bản quyền.

## Nguồn

- Mọi bài tập và giai điệu trong `data.js` đều tự soạn cho trang này, dùng tự do (CC0).
- Tên năm dây hò, xự, xang, xê, cống, hai hơi Bắc và Nam, cách gọi tên nốt nhấn lấy theo khung "Nốt đàn tranh" (`tap-dan-tranh.js`) của [tuongphanbase/instrument-visualizer](https://github.com/tuongphanbase/instrument-visualizer). Bảng màu lấy từ `giao-dien.css` của repo đó.
- Cách nghe cao độ theo bài báo YIN của A. de Cheveigné và H. Kawahara (2002). Tiếng dây gảy theo cách Karplus-Strong (1983). Cả hai viết lại từ đầu trong `lib.js`.
- Trang không dùng bản thu nào: tiếng mẫu đều do trình duyệt tự tạo.

## Chưa làm, chưa đo

- Chưa thử với đàn thật thu qua micro điện thoại. Đàn bầu rung và luyến nhiều, nếu trang báo sai thì chọn độ chặt "Dễ".
- Bộ chấm chỉ xem cao độ từng nốt, chưa chấm nhịp.
- Tiếng mẫu là tiếng tổng hợp, không giống hẳn đàn thật.
