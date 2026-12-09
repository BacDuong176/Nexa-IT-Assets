# Nexa-IT-Assets · 1.1.2

Trong **Phần mềm & giấy phép**, chọn **Sửa** hoặc **Thêm giấy phép**, rồi đánh dấu **Vô thời hạn** ở mục **Ngày hết hạn**. Các giấy phép này vẫn được theo dõi mức sử dụng và được loại khỏi cảnh báo gia hạn.

## NexaPilot Launcher

Giải nén toàn bộ ZIP và mở **NexaPilot-Launcher.exe**. Cửa sổ hiển thị trạng thái dịch vụ, chế độ khởi động, tình trạng ứng dụng, phiên bản và địa chỉ đăng nhập. Nút **Dừng dịch vụ** đổi thành **Khởi động dịch vụ** khi NexaPilot đã dừng. Bạn cũng có thể chọn **Cài đặt LAN**, **Xuất bản sao**, **Khôi phục** hoặc **Gỡ cài đặt**. Windows sẽ hỏi quyền Administrator cho các thao tác cần nâng quyền.

Máy đã cài Nexa có thể mở launcher ngay từ thư mục bộ cài để xem trạng thái hoặc dùng các công cụ. Khi cài mới bằng gói này, launcher cũng có mặt trong Start Menu và trình cài đã kèm thư viện Python/Tk. Giữ thư mục **NexaLauncherRuntime** cạnh tệp EXE nếu di chuyển launcher.

## Cài qua IP LAN trên Windows

1. Giải nén toàn bộ ZIP trên máy chủ Windows x64. Bộ cài dùng được cho Windows Home, Pro và Windows Server với Windows PowerShell 5.1, Windows Firewall và quyền Administrator.
2. Nhấp phải **Install-Nexa-LAN.cmd**, chọn **Run as administrator**, chọn IPv4 của card Ethernet hoặc Wi-Fi dùng cho LAN rồi nhập **Y**. Khi cài mới, đặt mật khẩu cho tài khoản **admin** của Nexa, tối thiểu 12 ký tự và tối đa 72 byte UTF-8. Cửa sổ giữ kết quả đến khi nhấn phím.
3. Từ máy khác trong cùng mạng con, mở URL mà bộ cài in ra, ví dụ **http://192.168.1.20:3001/login**. Nexa lắng nghe trực tiếp trên IP đã chọn và tạo quy tắc Windows Firewall cho mạng con đó. Không cần IIS, tên miền hay cài Node.js riêng.
4. Mở **Open-NexaPilot-Status.cmd** để xem trạng thái trên máy chủ có giao diện Windows. Có thể kiểm tra bằng PowerShell với lệnh **Get-Service NexaPilot** và gọi **/api/health** trên đúng IP, cổng đã chọn.

Nên dùng IP cố định hoặc đặt DHCP reservation cho máy chủ. Nếu cần cổng khác khi cài mới, chạy **Install-Nexa-LAN.cmd -Port 3101** từ terminal quản trị. Nếu đã cài Nexa, bộ cài giữ cơ sở dữ liệu, mật khẩu, cổng và kho sao lưu hiện tại. Chạy lại **Install-Nexa-LAN.cmd** để cập nhật IP cho bản 1.1.1. Dùng HTTP trong LAN tin cậy vì mật khẩu và phiên đăng nhập đi qua mạng không mã hóa.

## Cài cho máy cục bộ hoặc HTTPS qua reverse proxy

1. Giải nén bộ cài đầy đủ vào thư mục cục bộ trên máy Windows x64.
2. Nhấp phải **Install-Nexa.cmd** và chọn **Run as administrator**. Cửa sổ giữ kết quả cho đến khi nhấn phím. Nhập mật khẩu quản trị ban đầu. Tên mặc định là `admin`. Khi cần đổi tên hoặc truyền tham số khác, chạy `Install-Nexa.cmd` từ terminal quản trị với tham số tương ứng, ví dụ `-AdminName`. Bản cài không nạp nhân viên hay tài sản mẫu.
3. Mở `http://127.0.0.1:3001`. Máy chủ dịch vụ tên `NexaPilot` dùng tài khoản Windows LocalService. Dữ liệu và nhật ký ở `%ProgramData%\NexaPilot`, mã chạy ở `%ProgramFiles%\NexaPilot\releases`. Bản thử đang dùng cổng 3001 thì chọn `-Port 3101` cho pilot.
4. Trong **Cài đặt → Nhận diện thương hiệu**, chỉnh tên, logo và màu của khách hàng. Tạo tài khoản kỹ thuật viên trong **Cài đặt → Tài khoản**.

Nếu triển khai bằng HTTPS, dùng reverse proxy trên cùng máy với chứng chỉ mà máy khách tin cậy. Chạy bộ cài ban đầu với **Install-Nexa.cmd -PublicOrigin https://ten-may.khach-hang.vn**, sau đó trỏ proxy về cổng loopback tương ứng. Chế độ này lắng nghe trên loopback. Không chia sẻ thư mục dữ liệu bằng web server.

## Kiểm tra trạng thái bằng giao diện

Sau khi cài, mở **NexaPilot - Trang thai** từ Start Menu hoặc chạy **Open-NexaPilot-Status.cmd** trong bộ cài đã giải nén. Cửa sổ hiển thị trạng thái dịch vụ, kiểu khởi động, tình trạng ứng dụng web và phiên bản. Khi địa chỉ đăng nhập đã sẵn sàng, chọn **Mở trang đăng nhập** để dùng đúng địa chỉ đã cấu hình. Có thể mở công cụ này khi dịch vụ đã dừng và không cần quyền Administrator để xem.

Khi nâng cấp từ bản pilot, chọn tệp **Install-Nexa.cmd** hoặc **Install-Nexa-LAN.cmd** theo chế độ truy cập. Bộ cài giữ SQLite và cấu hình cổng, sao lưu trước khi nâng cấp rồi kiểm tra dịch vụ. Hãy dùng một máy Windows riêng cho mỗi khách hàng.

## Sao lưu và phục hồi

Để dừng máy chủ trong phiên Windows hiện tại, chạy **Stop-NexaPilot.cmd** bằng quyền Administrator. Tệp giữ nguyên chế độ tự khởi động của dịch vụ NexaPilot cho lần bật máy tiếp theo.

Để gỡ chương trình và đăng ký tự khởi động, chạy **Uninstall-NexaPilot.cmd** bằng quyền Administrator. Dữ liệu trong `%ProgramData%\NexaPilot` và các bản sao lưu được giữ lại. Chạy `Uninstall-NexaPilot.cmd -WhatIf` từ terminal quản trị để xem trước. **Restore-Nexa.cmd** và **Export-NexaBackups.cmd** cũng giữ cửa sổ sau khi hoàn tất. Để chạy tác vụ tự động, gọi các tệp `.ps1` trực tiếp.

- **Cài đặt → Quản lý cơ sở dữ liệu** hiển thị các bản sao đã hoàn tất, có nút **Tạo bản sao ngay** và **Tải xuống**.
- Dịch vụ tự chụp SQLite khi khởi động nếu đến hạn, sau đó kiểm tra mỗi 15 phút. Giữ 14 bản tự động hằng ngày. Bản thủ công và trước lên phiên bản/khôi phục có vòng đời riêng. Logo và cấu hình thương hiệu nằm trong SQLite nên đi cùng bản sao.
- Dùng `-BackupDirectory "D:\Nexa-Backups"` khi cài để tách đích sao lưu sang ổ đĩa khác. Để phục hồi khi cả máy chủ mất, cấu hình IT chạy **Export-NexaBackups.ps1** định kỳ bằng tài khoản có quyền đọc kho nguồn và ghi kho ngoài máy. Ví dụ `-Source "D:\Nexa-Backups" -Destination "\\backup-server\Nexa\KhachHangA"`. Script chỉ chuyển bản hoàn tất, xác minh SHA-256 và giữ các bản sẵn có tại kho đích. Hạn chế quyền đọc kho vì các bản sao chứa dữ liệu khách hàng.
- **Khôi phục tại máy đang chạy.** Tải tệp lên mục **Chuẩn bị khôi phục**. Ứng dụng kiểm tra toàn vẹn SQLite, khoá ngoại, cấu trúc phiên bản và tài khoản quản trị. Chạy **Restore-Nexa.ps1** với quyền Administrator trong giờ bảo trì. Script dừng dịch vụ, bảo toàn bản cũ, áp dụng bản đã duyệt và mở lại dịch vụ. Sau khôi phục, kiểm tra đăng nhập, dữ liệu và nhận diện.
- **Thay máy chủ.** Dùng bộ cài trên máy mới với `-ImportDatabase "E:\Nexa\ban-sao.db"`. Dùng tài khoản quản trị lưu trong bản sao để đăng nhập. Bộ cài sinh bí mật phiên mới. Cập nhật DNS và cấu hình reverse proxy nếu khách truy cập qua LAN.
- **Nâng cấp.** Chạy bộ cài phiên bản mới trên máy đã cài pilot. Bộ cài dừng dịch vụ, tạo bản sao trước khi nâng cấp, xác minh cấu trúc, chạy migration và kiểm tra điểm cuối sức khỏe. Giữ thư mục phiên bản cũ và bản sao để phục hồi nếu bản mới không khởi động.

Kho & vị trí và Báo cáo chưa được đưa vào menu pilot. Cấp phát hiện tại dùng thao tác bàn giao và thu hồi. Duyệt yêu cầu theo bộ phận được triển khai sau pilot.

