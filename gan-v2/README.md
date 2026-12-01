# Video gân v2 (Tendoactive)

Có 2 bản, dùng chung code:
- **GanV2**: bản có chèn người chạy ở đầu.
- **GanV2Plain**: bản bình thường, mở đầu bằng cảnh chân giải phẫu.

## Xuất video trên GitHub (không cần máy tính)

Mỗi lần bạn lưu (commit) một thay đổi trong thư mục `gan-v2/`, GitHub tự dựng lại **cả 2 bản**, mất khoảng 40–80 phút (video xuất ở 60 fps).

1. Mở tab **Actions** của repo, chọn lần chạy **Xuat video gan v2** mới nhất.
2. Khi lần chạy có dấu ✓ xanh, kéo xuống mục **Artifacts** và tải `gan-v2-nguoi-chay` hoặc `gan-v2-binh-thuong`.
3. Mỗi file tải về là một file zip, bên trong có 2 video:
   - bản gốc `.mp4` (gửi khách);
   - bản nhẹ `-nhe.mp4` (xem trên điện thoại).

Muốn xuất lại mà không sửa gì: vào **Actions → Xuat video gan v2 → Run workflow**, rồi chọn bản cần xuất.

## Sửa chữ

Trên web GitHub, mở file, bấm biểu tượng ✏️ để sửa, rồi bấm **Commit changes**.

### 1. Tiêu đề trong thẻ xanh navy

File cần sửa: `src/scenes/GanV2.tsx`, tìm `const TITLES`. Mỗi tiêu đề là một dòng, ví dụ:

```
lines: [[['Gân = ', false], ['sợi cáp', true]], [['truyền lực', false]]]
```

- Mỗi cặp `['chữ', false]` là chữ trắng; đổi `false` thành `true` để chữ thành màu xanh chanh.
- `[[...], [...]]` nghĩa là 2 dòng. Mỗi thẻ tối đa 2 dòng, mỗi dòng nên ngắn (dưới khoảng 18 ký tự).
- Chỉ sửa phần chữ trong dấu `'...'`. Giữ nguyên dấu ngoặc và dấu phẩy.

### 2. Phụ đề (chữ chạy dưới màn hình)

File cần sửa: `src/data/ganV2Voice.json`, tìm các dòng `"text": "..."`.

- Có thể **sửa chính tả** hoặc **đổi một chữ bằng một chữ khác**.
- **Không thêm hay bớt chữ.** Mỗi chữ (tách bằng dấu cách) gắn với một mốc thời gian trong danh sách `"words"` ngay bên dưới. Nếu số chữ lệch, chữ vàng sẽ tô sai chỗ.

### 3. Dòng chữ dưới hộp sản phẩm

File cần sửa: `src/scenes/GanV2.tsx`, tìm dòng `Bổ sung dưỡng chất, hỗ trợ nuôi dưỡng…`. Đây là nội dung công bố, phải giữ đúng nguyên văn.

## Đổi giọng đọc mới

Phần này không sửa tay được. Thời điểm từng chữ, phụ đề và cảnh 3D đều căn theo giọng đang dùng.

1. Tải file giọng mới lên repo, đặt cạnh file cũ, ví dụ `public/voice/gan_v2_moi.mp3`.
2. Nhờ Claude chép lời giọng mới và căn lại thời gian (Claude Code trên máy, hoặc claude.ai/code mở repo này). Việc căn lại gồm:
   - tạo lại file `src/data/ganV2Voice.json`;
   - kiểm tra ánh xạ cảnh 3D `toOld()` trong `GanV2.tsx`.
3. Sau khi lưu, GitHub tự xuất lại video.

Giọng mới nên đọc **đúng kịch bản hiện tại**, chỉ khác cách phát âm hoặc tốc độ. Như vậy căn lại sẽ nhanh, không phải dựng lại cảnh.

## Chạy trên máy

```
cd gan-v2
npm install
npm run studio          # xem và sửa trực tiếp trong trình duyệt
npm run render:chay     # xuất bản người chạy
npm run render:thuong   # xuất bản bình thường
```

Giọng đọc đang dùng: `public/voice/gan_v2_sua.wav` = giọng `gan_v2_moi.mp3` (thu lại 01/12), trong đó câu "với mục tiêu bổ sung dưỡng chất…" đã được cắt ra và thay bằng câu đọc lại đúng nội dung công bố (`gan_sua_cau_goal.mp3`). Câu này là nội dung công bố: **không sửa chữ** trong phụ đề và hộp sản phẩm.

Video xuất ở **60 fps**. Khung hình Blender được render ở 30 fps, nên giữa hai khung liền nhau sẽ trộn thêm một khung (`BlendSeq` trong `src/common/BlenderFrames.tsx`). Chữ, nhãn và hiệu ứng chạy đủ 60 fps.

Khung hình 3D (đã render sẵn bằng Blender) nằm trong `public/blender/`:
- `gan`: cảnh giải phẫu;
- `gan_leg`: cảnh chân;
- `gan_run`: người chạy.
