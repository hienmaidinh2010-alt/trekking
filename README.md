# Trek & Tales | Sổ tay vận hành

Bản web tĩnh phục vụ tra cứu 10 điểm đến Tây Bắc. Tọa độ đại diện khu vực từ liên kết trong trails.json, không phải bản đồ đường đi. Ảnh Unsplash minh họa, số thứ tự tính từ 0 trong images.txt. Tên và độ cao theo https://52hz.vn/top-10-dinh-nui-cao-nhat-viet-nam/. Hai giá khởi điểm Fansipan theo https://www.fansipanvietnam.com/tour-fansipan/ tra cứu 12/12/2026, không đảm bảo còn hiệu lực.

## Chạy và triển khai

1. Node 22+, Python 3.12. Chạy npm ci, npm run local. Chạy pip install -r requirements.txt và uvicorn api.index:app ở cửa sổ khác. Mở http://localhost:3000 và http://localhost:8000/docs.
2. Supabase mới, chạy schema.sql một lần trong SQL Editor. Bật xác minh email, khai báo Site URL và redirect URL đúng tên miền HTTPS. Đặt NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY trong .env.local hoặc biến môi trường build. Chỉ dùng publishable key cho trình duyệt.
3. Máy chủ Python chạy uvicorn api.index:app --host 0.0.0.0 --port $PORT với FRONTEND_ORIGIN là origin web không có dấu / cuối. Đặt NEXT_PUBLIC_API là origin API trước khi npm run build. Phát hành thư mục out. Khi chưa có API, trình duyệt gọi Open-Meteo trực tiếp. Kiểm tra điều kiện sử dụng phi thương mại tại https://open-meteo.com/en/terms trước khi kinh doanh.
4. Chạy sync.sql một lần sau schema.sql khi tạo dự án mới. Dự án trek-and-tales đã có cả hai. GitHub không cần khóa quản trị. Kho công khai chỉ chứa dữ liệu công khai. Kiểm tra kỹ quyền tái phân phối và bỏ mọi token khỏi URL báo giá trước khi dùng feed. GitHub Actions Secret PRICE_FEEDS tùy chọn chứa các URL HTTPS cách nhau bằng khoảng trắng, chỉ dùng nguồn đã cấp phép, trả về mảng JSON theo mẫu prices.json. Tên tour cần phân biệt nhà cung cấp và gói. Ngày do hệ thống gán.
5. Actions → Daily trekking data → Run workflow trên nhánh mặc định. Kiểm tra dấu xanh và data/latest.json. Supabase lấy dữ liệu lúc 06:15, 06:45, 07:15, 07:45, 08:15 và 08:45 giờ Việt Nam. Nếu GitHub hoàn tất muộn hơn, chạy SELECT trek_private.import_snapshot(); trong SQL Editor. Đối chiếu ngày trong snapshots và data/latest.json. Kiểm tra cron.job_run_details nếu có lỗi. Cron 23 giờ UTC ngày trước tương ứng 06 giờ Việt Nam, có thể bị trễ. Lỗi nguồn làm dừng ghi, giữ các ngày trước. Chạy lại cùng ngày thay thế dữ liệu ngày đó. Mỗi ngày kiểm tra robots.txt của UpTrail và Fansipan Vietnam, đọc giá công khai nếu được phép và bỏ qua nguồn lỗi. PRICE_FEEDS là tùy chọn bổ sung.
6. Đăng ký và xác nhận email. Quản trị viên hệ thống đối chiếu UUID trong Authentication → Users rồi chạy SQL sau với UUID đúng và đăng nhập lại.

```sql
update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data,'{}'::jsonb) || '{"role":"admin"}'::jsonb
where id = 'UUID_CUA_QUAN_TRI_VIEN'::uuid;
```

Chọn Tài khoản → Quản trị để kiểm duyệt, xem và xóa bài công khai. Xóa là vĩnh viễn. Nhật ký và yêu thích thuộc từng người dùng. Khách lưu trên máy riêng, chưa tự chuyển vào tài khoản. Cập nhật danh mục trong trails.json, giữ nguyên ID và thứ tự, cập nhật nguồn, kiểm thử, dựng lại cả hai dịch vụ. Thay đổi giới hạn ID trong SQL và Python khi thêm cung.

## Chi phí

Chưa mua dịch vụ. Mục tiêu 0 đồng với hạn mức miễn phí, không cam kết cho lưu lượng thực. Kiểm tra hạn mức Supabase, phút GitHub Actions, hosting API và điều kiện dữ liệu trước phát hành. Chưa có tên miền riêng.

## GitHub Pages

Website https://hienmaidinh2010-alt.github.io/trekking/ triển khai từ main qua pages.yml. Cấu hình Actions Variables gồm SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY và API_ORIGIN khi có máy chủ. Sau khi thay đổi, chạy lại Publish Trek and Tales. Daily trekking data cũng lưu snapshot.json vào Artifacts trong 30 ngày. Không đưa khóa đặc quyền vào Variables.

## Máy chủ đang sử dụng

FastAPI chạy trên Vercel Hobby tại https://trek-tales-api.vercel.app/docs với thư mục gốc api, preset FastAPI. Render chưa được sử dụng. Đặt API_ORIGIN trong GitHub Actions Variables bằng https://trek-tales-api.vercel.app không có dấu / cuối. Khi thay đổi danh mục, sao chép trails.json sang api/trails.json trước khi commit và chạy python test_api.py. Nếu API chậm hoặc gián đoạn, website lấy bản ghi gần nhất trong Supabase và hiển thị thời gian ghi nhận.

## Xác nhận tài khoản và quyền quản trị

Supabase đang dùng email mặc định chỉ gửi đến địa chỉ thuộc nhóm dự án. Dùng địa chỉ của chủ dự án để tạo tài khoản đầu tiên và xác nhận qua email. Tài khoản đầu tiên không tự động được cấp quyền quản trị. Chỉ cấp quyền sau khi đối chiếu UUID và địa chỉ đã xác nhận. Để mở đăng ký bên ngoài, cần cấu hình dịch vụ gửi email tại Authentication → Emails → SMTP Settings, xác thực tên miền gửi và thử với hộp thư ngoài nhóm. Giữ thông tin SMTP trong Supabase, tuyệt đối không ghi vào kho GitHub. Xem https://supabase.com/docs/guides/auth/auth-smtp.

## Nguồn giá và giới hạn sử dụng

Dự án cá nhân phi thương mại. UpTrail cung cấp giá gốc theo người, không áp dụng mã giảm giá. Fansipan Vietnam công bố giá từ. Các tour có thời lượng, điểm đón và dịch vụ khác nhau. Mở từng gói để đối chiếu nguồn và ngày ghi nhận. Không tính biến động khi mới có một ngày. Khi nguồn lỗi, giá cũ giữ nguyên ngày cũ. Xem https://uptrail.vn/tours/, https://uptrail.vn/dieu-khoan-su-dung/ và https://www.fansipanvietnam.com/tour-fansipan/. Xin phép nhà cung cấp trước khi khai thác thương mại.
