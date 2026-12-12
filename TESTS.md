# Trek & Tales — kiểm thử ngày 12/12/2026

## Kết quả mới nhất

- Đã xác nhận một tài khoản chủ dự án được xác thực, cấp quyền admin và kiểm tra Tài khoản → Quản trị → Tải lại dữ liệu trên trang công khai. Chưa có bài công khai tại thời điểm thử. Không đăng đánh giá giả.
- GitHub Actions lần 3 của Daily trekking data và lần 12 của Publish Trek and Tales thành công. Đã chạy hàm nhập Supabase và đối chiếu hàng ngày 12/12 có 12 báo giá thuộc 10 cung. Putaleng chỉ hiện một mốc, không tính biến động giả. Tà Chì Nhù tách giá Trạm Tấu và Nậm Nghiệp.
- Chưa quan sát lượt tự chạy lúc 06:00 hoặc dữ liệu nhiều ngày. Chưa thử thao tác đăng bài và nhật ký bằng tài khoản thật. Đăng ký bên ngoài nhóm vẫn cần SMTP riêng. Các kết quả bên dưới phản ánh từng giai đoạn trước đó.

## Nhật ký kiểm thử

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

## Nghiệm thu kết nối Supabase ngày 12/12/2026

- PostgreSQL thật đã tạo bảng và bật RLS. Hai UUID thử trong giao dịch rollback. Người dùng thứ hai và khách không thấy nhật ký hoặc yêu thích, khách không có quyền ghi snapshots. Sau thử nghiệm còn 0 tài khoản và 0 bài.
- GitHub Actions Daily trekking data lần 2 thành công, tạo data/latest.json. Đã thực thi thủ công hàm nhập thật từ GitHub vào Supabase. Ngày 2026-12-12 có 10 mục thời tiết, 0 giá tự động. Lịch đã cấu hình, chưa quan sát lần chạy tự động lúc 06 giờ.
- Publish Trek and Tales lần 4 thành công, biểu mẫu đăng ký đã hiện trên GitHub Pages. Chưa kiểm thử email xác nhận, phiên đăng nhập thật, thao tác quản trị và điện thoại vật lý.

## Kiểm tra quyền trên Supabase thật, 12/12/2026

Trong giao dịch kết thúc bằng ROLLBACK, PostgreSQL đã chặn số sao 6 và mục yêu thích trùng. Tài khoản thứ hai đọc được bình luận, không xóa được bài của người khác. Khi mô phỏng app_metadata.role = admin ở tầng SQL, lệnh xóa chỉ tác động bình luận công khai của người thử, giữ nguyên nhật ký và yêu thích. Chưa thử giao diện với tài khoản quản trị thật.

Render hiển thị gói 0 USD nhưng yêu cầu xác minh thẻ với khoản tạm giữ 1 USD. Chưa triển khai API trên Render.

## Vercel Hobby

Đã phát hành FastAPI tại https://trek-tales-api.vercel.app. Kiểm tra HTTP từ bên ngoài với Origin của GitHub Pages cho kết quả /trails, /docs và /weather/1 trả 200, /weather/11 trả 404 đúng dự kiến. Header CORS khớp https://hienmaidinh2010-alt.github.io. Kiểm thử cục bộ cũng xác nhận không cấp CORS cho https://example.org.

## Kiểm tra API và độ rộng giao diện

Cả 10 yêu cầu /weather/1 đến /weather/10 trả 200 với các trường thời gian, nhiệt độ, tốc độ gió. Dữ liệu /trails trùng danh mục nguồn. Trình duyệt phát hiện bộ lọc tràn ngang ở khung 320 px và tiêu đề thẻ bị đẩy khỏi vùng xem do quy tắc flex. Đã chuyển thẻ sang xếp dọc và cho phép co bộ lọc.

## Kiểm tra sau phát hành 7f8bf17

GitHub Pages lần 9 thành công. Kiểm tra bản công khai với tham số phiên bản để tránh cache. Tại khung 390 và 320 px có thanh cuộn dọc, chiều rộng nội dung lần lượt 375 và 305 px, bằng chiều rộng khả dụng. Đủ 10 thẻ, tiêu đề thẻ đầu nằm dưới ảnh, mở được chi tiết Fansipan ở 320 px. Đây là kiểm tra trình duyệt thu hẹp, chưa thử điện thoại vật lý.

Đã xác nhận bản dựng chứa URL FastAPI, website hiển thị nhiệt độ và gió khớp API, không dùng bản lưu khi thử. Lịch sử giá Fansipan hiển thị ngày ghi nhận và chưa tính thay đổi vì chỉ có một mốc giá. Supabase Auth chưa có người dùng tại thời điểm kiểm tra. Chưa nghiệm thu email công khai, đăng nhập và quản trị bằng tài khoản thật.
