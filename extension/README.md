# Tiếng Trung — Hán-Việt popup (browser extension)

Cho thấy chú thích (pinyin, nghĩa tiếng Việt, Hán-Việt) cho chữ Hán trên
bất kỳ trang web nào. Di chuột (hoặc chạm) vào chữ có gạch chấm để xem.

Nguồn dữ liệu là `data/words.json` ở thư mục gốc, được đóng gói thành
`extension/dict.json` (xem lệnh bên dưới).

## Cài đặt (Chrome / Edge / Brave)

1. Mở `chrome://extensions`.
2. Bật **Developer mode** (góc trên bên phải).
3. Bấm **Load unpacked**.
4. Chọn thư mục `extension/`.

## Cài đặt (Firefox)

1. Mở `about:debugging#/runtime/this-firefox`.
2. Bấm **Load Temporary Add-on…**.
3. Chọn `extension/manifest.json`.

## Cập nhật từ điển

Sau khi thêm từ vào `data/words.json`:

```sh
python3 scripts/build_extension_dict.py
```

rồi tải lại extension (bấm nút reload ở trang quản lý extension).

## Popup (bấm vào biểu tượng)

- **Tra nhanh:** gõ hoặc dán chữ Hán để xem pinyin, Hán-Việt và nghĩa.
- **Bật/tắt chú thích** trên trang (lưu lại lựa chọn; tắt để ẩn gạch chấm).

## Cách hoạt động

- Tìm các đoạn chữ Hán trên trang.
- Tách từ theo từ điển (khớp từ dài nhất trước).
- Bọc mỗi từ/cụm vào một thẻ có gạch chân chấm.
- Hiện popup khi di chuột, hoặc bấm/chạm (cho thiết bị cảm ứng).
