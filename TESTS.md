# Kiểm thử 12/12/2026

| Hạng mục | Kết quả |
|---|---|
| npm run build | Next.js xuất trang tĩnh và kiểm tra TypeScript thành công |
| Trình duyệt máy tính | 10 thẻ, lưu Fansipan, tìm sa pa còn một kết quả, lọc dưới 3.000 m trả về rỗng, đặt lại và xem hai báo giá đúng |
| python test_api.py | FastAPI trả 10 mục, ID 11 trả 404, thời tiết giả lập và thu thập thử đủ 10 mục |
| Thu thập thật | Open-Meteo trả dữ liệu cho 10 mục sau khi bổ sung socksio cho proxy môi trường kiểm thử. Chưa ghi Supabase |
| npm test | PostgreSQL PGlite với auth mô phỏng. Chặn trùng yêu thích, 6 sao, đọc nhật ký và yêu thích của người khác, xóa bài người khác |
| Chưa nghiệm thu | Thiết bị di động thật, đăng ký và xác nhận email, RLS Supabase thật, quyền quản trị, tải bản đồ và thời tiết trên miền triển khai, lưu lịch sử nhiều ngày, nguồn giá tự động, GitHub Actions trên máy chủ và tải đồng thời |

Trước phát hành công khai, chạy thử bằng hai tài khoản và một quản trị viên, xác minh các quyền ở trên, kiểm tra mạng chậm trên điện thoại và đối chiếu hai lần chạy khác ngày trong snapshots.

## Bổ sung kiểm thử bản công khai 12/12/2026

GitHub Actions lần 1 không tìm thấy artifact. Đã tách hai job và lần 2 thành công. Mở https://hienmaidinh2010-alt.github.io/trekking/ xác nhận 10 ảnh tải được, trang Fansipan hiển thị hai giá, khung OpenStreetMap và số liệu Open-Meteo. Trình duyệt lấy thời tiết trực tiếp. FastAPI chưa có máy chủ riêng.
