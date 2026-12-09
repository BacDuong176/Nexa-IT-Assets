# HƯỚNG DẪN MÔ HÌNH MÁY CHỦ (SERVER) & MÁY KHÁCH (CLIENT) TRONG MẠNG LAN

Các bước dưới đây mô tả bộ lệnh ITAM cũ. Với bộ cài Windows NexaPilot hiện tại, dùng [hướng dẫn triển khai LAN](README-PILOT.md).

Tài liệu này hướng dẫn cách chạy ứng dụng ITAM trên máy tính của bạn (đóng vai trò **Máy chủ**) và cho phép các máy tính khác trong công ty (**Máy khách - Client**) truy cập và sử dụng cùng một hệ cơ sở dữ liệu.

---

## 🖥 PHẦN 1: CẤU HÌNH TRÊN MÁY BẠN (MÁY CHỦ - SERVER)

### Bước 1: Mở cổng Tường lửa (Windows Firewall)
Để các máy tính khác trong mạng nội bộ có thể gửi yêu cầu đến máy bạn, cổng `3001` cần được mở:
1. Nhấp chuột phải vào file **`allow-firewall-port.bat`** trong thư mục dự án.
2. Chọn **"Run as administrator"** (Chạy với quyền Quản trị viên).
3. Màn hình báo *`[THANH CONG] Da mo cong 3001 tren Windows Firewall!`* là xong.

### Bước 2: Khởi động Máy chủ ITAM
1. Nhấp đúp chuột vào file **`start-server.bat`**.
2. Cửa sổ dòng lệnh sẽ hiển thị địa chỉ IP mạng nội bộ của bạn, ví dụ:
   ```text
   ======================================================================
            HE THONG QUAN TRI THIET BI IT (IT ASSET MANAGEMENT)
   ======================================================================

   [OK] May chu dang khoi chay tren cong 3001...

   ----------------------------------------------------------------------
    DIA CHI TRUY CAP:

     * Tai may chu nay:           http://localhost:3001
     * May khac trong mang LAN:    http://192.168.1.50:3001

    TAI KHOAN DANG NHAP MAC DINH:
     * Quan tri vien (Admin):     admin     /  Admin@123
     * Ky thuat vien (Tech):      it01      /  IT@123456
   ----------------------------------------------------------------------
   ```
3. Giữ cửa sổ này luôn mở trong suốt quá trình làm việc.

---

## 💻 PHẦN 2: TRUY CẬP TỪ CÁC MÁY KHÁCH (CLIENT)

Các máy tính khác (máy nhân viên, máy kỹ thuật viên) **KHÔNG CẦN** cài đặt Node.js hay code gì cả!

### Cách 1: Truy cập bằng trình duyệt web thông thường
1. Đảm bảo máy khách đang kết nối cùng mạng WiFi hoặc mạng dây (LAN) với máy chủ.
2. Mở trình duyệt bất kỳ (Google Chrome, Microsoft Edge, Cốc Cốc, Firefox...).
3. Nhập đường dẫn hiển thị ở Bước 2 của máy chủ (ví dụ: `http://192.168.1.50:3001`).
4. Đăng nhập và sử dụng bình thường!

### Cách 2: Sử dụng file tiện ích `open-client.bat`
1. Copy file **`open-client.bat`** gửi sang máy khách (hoặc đặt ra Desktop).
2. Nhấp đúp vào file `open-client.bat`.
3. Nhập địa chỉ IP của máy chủ (chỉ cần nhập lần đầu, file sẽ tự nhớ cho các lần sau).
4. Trình duyệt sẽ tự động mở trang web ITAM.

---

## 📷 LƯU Ý VỀ TÍNH NĂNG QUÉT MÃ QR BẰNG CAMERA TRÊN MÁY KHÁCH (HTTP vs HTTPS)

Theo tiêu chuẩn bảo mật của các trình duyệt web hiện đại (Google Chrome, Microsoft Edge):
- **Tại máy chủ (`http://localhost:3001`):** Camera được phép bật bình thường.
- **Tại máy khách truy cập qua IP HTTP (`http://192.168.x.x:3001`):** Trình duyệt Chrome/Edge có thể chặn quyền truy cập Camera của các trang web không dùng giao thức HTTPS.

### Cách bật Camera cho máy khách trên Google Chrome / Edge:
Nếu kỹ thuật viên muốn dùng Camera trên máy khách để quét tem mã QR:
1. Trên trình duyệt Chrome của máy khách, mở tab mới và gõ:
   `chrome://flags/#unsafely-treat-insecure-origin-as-secure`
2. Tại mục **Insecure origins treated as secure**, dán địa chỉ máy chủ vào:
   `http://192.168.1.50:3001` *(thay bằng IP thực tế của máy chủ)*
3. Chuyển trạng thái từ **Disabled** sang **Enabled**.
4. Bấm nút **Relaunch** ở góc dưới cùng để khởi động lại Chrome.
5. Từ lúc này, tính năng quét QR qua Camera sẽ hoạt động bình thường trên máy khách!

*(Lưu ý: Bạn luôn có thể tìm kiếm thiết bị tức thì bằng thanh tìm kiếm `Mã TS` hoặc số Serial mà không bắt buộc phải có Camera).*

