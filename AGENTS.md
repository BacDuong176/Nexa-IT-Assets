# Nexa-IT-Assets

Ứng dụng nội bộ quản lý vòng đời thiết bị IT, phần mềm và giấy phép. Giao diện, thông báo trạng thái và nội dung hướng dẫn người dùng dùng tiếng Việt.

## Nguồn dự án

- [Repository Nexa-IT-Assets](https://github.com/BacDuong176/Nexa-IT-Assets)
- Tài liệu kiến trúc và thiết kế Figma được quản lý trong không gian dự án nội bộ. Tài nguyên giao diện đang dùng nằm trong mã nguồn và thư mục public/figma.

Tài liệu kiến trúc 1.0 ngày 07/12/2026 ghi trạng thái đề xuất chờ duyệt. Dùng làm mục tiêu khi đối chiếu với mã nguồn. Ghi rõ các quyết định đã xác nhận và các điểm cần xác nhận như phạm vi dữ liệu, nguồn nhân viên, quy trình duyệt và ngoại lệ license.

## Làm việc trong repository

Mã nguồn khởi điểm được lấy từ `itam-app` ở commit `7149c5d`. Stack hiện tại gồm Next.js 16 App Router, React 19, TypeScript, Tailwind CSS, Prisma 5 và SQLite. Electron phục vụ bản đóng gói client/agent. Route nghiệp vụ nằm trong `src/app/(app)`, API trong `src/app/api` và App Shell trong `src/components/layout`. Chuyển hướng URL cũ được khai báo trong `next.config.js`.

Cài dependency bằng `npm ci`. Khi phát triển, cấu hình `DATABASE_URL` trỏ đến SQLite dành riêng cho môi trường phát triển và thiết lập `NEXTAUTH_SECRET`. Dùng `npx prisma generate`, `npm run dev`, `npx tsc --noEmit` và `npm run build` để kiểm tra. Dùng `npx prisma db push` để khởi tạo schema trên cơ sở dữ liệu kiểm thử mới. Sau khi build, `Start-Nexa.cmd` mở biểu tượng khay hệ thống Windows bằng PowerShell và chạy Next.js ở cổng 3001. Chế độ này khởi động mặc định ở địa chỉ loopback.

- Khi bắt đầu phiên, kiểm tra nhánh, `git status`, hướng dẫn trong repository, cấu trúc thư mục và lệnh build/test thực tế. Giữ stack hiện tại và bảo toàn thay đổi đã có của người dùng.
- Khi đổi route, kiểm tra link nội bộ, URL cũ, tham số truy vấn, truy cập trực tiếp, tải lại và nút Quay lại. Giữ tương thích với các URL cũ còn được sử dụng.
- Bảo toàn chức năng đang vận hành. Dùng dữ liệu kiểm thử cô lập cho các thao tác nhập, sửa, cấp phát, thu hồi và xóa.
- Ghi lại lệnh đã chạy, kết quả, lỗi đã xác minh và phần chưa kiểm thử khi bàn giao.

## App Shell và điều hướng

Mọi trang nghiệp vụ dùng một App Shell với một sidebar dùng chung. Nhãn nhóm chỉ dùng để phân nhóm. Breadcrumb nằm trong header, route con giữ mục cha đang chọn. Sidebar cuộn độc lập, có trạng thái thu gọn trên desktop và drawer trên thiết bị nhỏ.

| Nhóm | Mục | Route chuẩn theo tài liệu |
| --- | --- | --- |
| Tổng quan | Tổng quan | `/dashboard` |
| Quản lý tài sản | Thiết bị IT | `/assets` |
| Quản lý tài sản | Phần mềm & giấy phép | `/software` |
| Quản lý tài sản | Cấp phát & thu hồi | `/assignments` |
| Quản lý tài sản | Bảo trì & sửa chữa | `/maintenance` |
| Tổ chức | Nhân viên | `/employees` |
| Tổ chức | Kho & vị trí | `/locations` |
| Hệ thống | Báo cáo | `/reports` |
| Hệ thống | Cài đặt | `/settings` |

Đối chiếu tiêu đề, KPI, toolbar và bảng trên cùng trục nội dung. Mốc thiết kế desktop là lề trái 30 px và vùng nội dung 1.140 px tại frame gốc. Kiểm tra 1440, 1280, 1024 và 390 px. Bảng rộng cuộn ngang trong vùng bảng. Dùng lại token và component cho header trang, bảng, trạng thái, form, modal và drawer. Kiểm tra focus, bàn phím và nhãn điều khiển.

## Phân quyền và nhật ký

Mã nguồn khởi điểm triển khai `ADMIN` và `TECHNICIAN`. Cài đặt chỉ mở cho `ADMIN`. Kho và Báo cáo có route nhưng đang chờ triển khai nghiệp vụ.

- Năm vai trò mục tiêu gồm IT Admin, IT vận hành, quản lý bộ phận, nhân viên và kiểm toán. Dùng nguồn quyền thống nhất để lọc menu và thao tác ở frontend. Backend kiểm tra độc lập quyền hành động và phạm vi bản ghi trên mọi điểm truy cập dữ liệu.
- Kiểm thử phạm vi hệ thống, đơn vị/kho, bộ phận, bản ghi của chính người dùng và phạm vi được ủy quyền. Xử lý truy cập trái quyền khi mở URL trực tiếp và khi gọi API.
- Tách quyền duyệt, xuất dữ liệu, thanh lý và sửa vai trò. Chặn tự duyệt theo quy tắc nghiệp vụ đã xác nhận. Che khóa license và dữ liệu nhạy cảm trong bảng, tệp xuất mặc định và nhật ký.
- Ghi audit log cho các thay đổi và thao tác nhạy cảm, gồm người thực hiện, hành động, đối tượng, thời điểm và kết quả. Dùng dữ liệu kiểm thử riêng cho các kịch bản phân quyền và audit.

## Ưu tiên

- **P0** — App Shell và routing, RBAC và audit, Tổng quan, thiết bị, giấy phép và gia hạn, yêu cầu cấp phát/thu hồi, nhân viên, kho/tồn kho cơ bản, báo cáo cơ bản, cài đặt, đăng nhập/hồ sơ, tìm kiếm/thông báo và trang lỗi 403/404. Nghiệm thu ba luồng tra cứu thiết bị, cấp phát/thu hồi, phân bổ/gia hạn giấy phép.
- **P1** — Hoàn thiện phiếu và lịch bảo trì, điều chuyển kho, nhập hàng loạt với phản hồi lỗi, báo cáo chi phí và xuất nâng cao. Chuẩn hóa thêm component và đối chiếu giao diện với dữ liệu thực đã ẩn danh.

## Bản pilot Windows

Dùng Node 24. Chạy migrate và kiểm tra database bằng ops/control.cjs. Bản đóng gói dùng Install-Nexa.ps1, Windows service và thư mục dữ liệu tách riêng. Hướng dẫn sao lưu, xuất sang kho ngoài máy và khôi phục nằm trong README-PILOT.md. Mã nguồn demo và commit GitHub gốc được giữ riêng.
