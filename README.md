# Nexa-IT-Assets

[Hướng dẫn triển khai Windows, sao lưu và phục hồi](README-PILOT.md) · [Dựng bộ cài Windows từ mã nguồn](#dựng-bộ-cài-windows)

## Khởi động nền trên Windows

Tạo cấu hình cho bản app mới trong tệp `.env` ở thư mục dự án. Đường dẫn SQLite tương đối được tính từ thư mục chứa `prisma/schema.prisma`.

```dotenv
DATABASE_URL="file:./nexa.db"
NEXTAUTH_SECRET="<giá trị ngẫu nhiên riêng của lần cài đặt>"
```

Chuẩn bị ứng dụng sau khi giải nén mã nguồn.

```powershell
npm ci
npx prisma generate
npx prisma db push
npm run build
```

Lệnh `npx prisma db push` ở trên áp dụng cho cơ sở dữ liệu mới. Khi thử trên máy cá nhân, có thể tạo dữ liệu và tài khoản mẫu từ PowerShell bằng lệnh sau.

```powershell
node node_modules/ts-node/dist/bin.js --compiler-options '{"module":"CommonJS","moduleResolution":"node"}' prisma/seed.ts
```

Đổi mật khẩu mẫu trước khi mở ứng dụng cho người khác.

Mở **Start-Nexa.cmd**. Server chạy ở địa chỉ **http://127.0.0.1:3001**. Biểu tượng Nexa xuất hiện trong khay hệ thống Windows, có thể nằm dưới dấu **^**. Nhấp phải để mở web, mở nhật ký hoặc chọn **Thoát và dừng máy chủ**. Launcher dùng PowerShell và khay hệ thống Windows. Khi cần cung cấp quyền truy cập qua LAN, đặt biến môi trường `NEXA_ALLOW_LAN=1` cho tiến trình khởi động.

## Chức năng hiện có

Ứng dụng Web nội bộ (Local) hoàn chỉnh dành cho bộ phận IT quản lý vòng đời thiết bị phần cứng, cấp phát/thu hồi, bảo hành/bảo trì và quản trị bản quyền phần mềm doanh nghiệp.

## Dựng bộ cài Windows

Dùng Node.js 24 x64 và Python 3.12 x64 kèm Tcl/Tk. Chuẩn bị thư mục runtime với node.exe, Node-LICENSE.txt, WinSW-x64.exe và WinSW-LICENSE.txt. Lấy runtime tương ứng từ [Node.js](https://nodejs.org/en/download) và [WinSW](https://github.com/winsw/winsw/releases).

~~~powershell
npm ci
npx prisma generate
npm run build
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install pyinstaller==6.22.3
.\ops\build-launcher.ps1 -Python .\.venv\Scripts\python.exe
New-Item -ItemType Directory -Path 'dist-windows' -Force | Out-Null
node .\ops\pack.cjs 'dist-windows\Nexa' 'C:\Build\NexaRuntime'
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::CreateFromDirectory(
    (Resolve-Path 'dist-windows\Nexa').Path,
    (Join-Path (Get-Location).Path 'dist-windows\Nexa-IT-Assets-Windows-x64.zip')
)
~~~

Chọn thư mục đích mới mỗi lần dựng và thay C:\Build\NexaRuntime bằng thư mục runtime đã chuẩn bị. Giải nén ZIP trước khi mở NexaPilot-Launcher.exe. Xem các bước cài qua LAN và nâng cấp trong [hướng dẫn triển khai](README-PILOT.md).

---

## 🌟 Tính Năng Nổi Bật

1. **Xác thực & Phân quyền bảo mật:**
   - Đăng nhập bảo mật qua cookie HTTP-Only mã hóa JWT (HMAC-SHA256) và mật khẩu băm bcryptjs (salt 12 vòng).
   - Phân quyền: **ADMIN** (toàn quyền, quản lý tài khoản người dùng) và **TECHNICIAN** (kỹ thuật viên tác nghiệp).
   - Bộ cài Windows yêu cầu đặt mật khẩu quản trị. Tài khoản trong bảng dữ liệu mẫu chỉ dành cho môi trường phát triển.

2. **Dashboard Thống kê tổng quan:**
   - Chỉ số KPI thời gian thực: Tổng thiết bị, Đang cấp phát, Sẵn sàng trong kho, Đang bảo trì, Hỏng hóc.
   - Cảnh báo bản quyền phần mềm sắp hết hạn trong 30 ngày (badge cảnh báo màu vàng).
   - Lịch sử 5 lượt cấp phát gần nhất.
   - Biểu đồ phân bổ tài sản theo từng danh mục thiết bị (Recharts PieChart).

3. **Quản lý Tài sản Phần cứng (Hardware Assets):**
   - Tìm kiếm tức thì theo mã định danh (`assetTag`), số serial, tên máy, người đang giữ.
   - Bộ lọc theo danh mục (Laptop, PC, Monitor, Server, Network, Phụ kiện) và trạng thái.
   - Chi tiết cấu hình phần cứng (CPU, RAM, Ổ cứng), ngày mua, hạn bảo hành.
   - Tự động sinh mã QR Code sắc nét theo mã định danh để in nhãn dán dán lên thiết bị.
   - **Quét mã QR Code trực tiếp qua camera máy tính/điện thoại** (`html5-qrcode`) để tra cứu thông tin nhanh.
   - **Xuất dữ liệu Excel (.xlsx)** có áp dụng bộ lọc.
   - **Nhập dữ liệu hàng loạt từ Excel (.xlsx)** hỗ trợ khởi tạo nhanh hàng trăm - hàng nghìn thiết bị với mapping cột linh hoạt.

4. **Quản lý Bản quyền Phần mềm (Software Licenses):**
   - Quản lý khóa giấy phép, nhà cung cấp, ngày mua, thời hạn và giấy phép vô thời hạn.
   - Quản lý số chỗ (Seats): Tổng số ghế, số lượng đã cấp, thanh tiến độ trực quan theo tỷ lệ lấp đầy.
   - Gán license cho nhân viên hoặc gán trực tiếp cho phần cứng.

5. **Quy trình Cấp phát & Thu hồi (Check-in / Check-out):**
   - **Bàn giao (Check-out):** Chọn thiết bị đang sẵn sàng -> Chọn nhân viên -> Ghi chú tình trạng thiết bị -> Hệ thống tự động chuyển trạng thái máy sang "Đang sử dụng" (`IN_USE`).
   - **Thu hồi (Check-in):** Ghi chú tình trạng hoàn trả -> Tự động đưa máy về "Sẵn sàng" (`AVAILABLE`).
   - Lưu trữ toàn bộ nhật ký lịch sử luân chuyển của từng thiết bị.

6. **In Biên bản Bàn giao Chuẩn văn phòng (PDF Printable):**
   - Biên bản bàn giao thiết bị song ngữ/chuẩn hành chính (thông tin bên giao, bên nhận, thông số chi tiết của máy móc, cam kết trách nhiệm, chữ ký 2 bên).
   - Định dạng chuẩn A4 tối ưu cho chế độ in trình duyệt (`Ctrl + P` hoặc nút "In biên bản") tự động ẩn giao diện web.

7. **Bảo hành & Sửa chữa (Maintenance Logs):**
   - Theo dõi lỗi phát sinh, đơn vị dịch vụ sửa chữa, chi phí sửa chữa (VND), ngày bắt đầu và ngày hoàn thành.
   - Tự động đồng bộ trạng thái thiết bị sang "Đang bảo trì" (`UNDER_MAINTENANCE`) và khôi phục khi hoàn tất.

8. **Quản trị Nhân viên & Người dùng hệ thống:**
   - Quản lý danh sách nhân sự công ty, phòng ban, chức vụ, trạng thái làm việc và đếm số thiết bị đang sở hữu.
   - Trang quản lý tài khoản ITAM (dành riêng cho Admin): Tạo tài khoản, sửa vai trò, đặt lại mật khẩu, xóa tài khoản.

---

## 🛠 Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router, React 19, TypeScript)
- **Database:** SQLite (file cục bộ tại `prisma/dev.db`)
- **ORM:** [Prisma ORM 5](https://www.prisma.io/)
- **Giao diện:** [Tailwind CSS](https://tailwindcss.com/), [Lucide React Icons](https://lucide.dev/)
- **Xác thực:** Session Cookie với [jose](https://github.com/panva/jose) (JWT) & [bcryptjs](https://github.com/dcodeIO/bcrypt.js)
- **QR Code:** [qrcode](https://www.npmjs.com/package/qrcode) & [html5-qrcode](https://github.com/mebjas/html5-qrcode)
- **Excel:** [xlsx (SheetJS)](https://sheetjs.com/)
- **Biểu đồ:** [Recharts](https://recharts.org/)

---

## 🚀 Hướng Dẫn Cài Đặt & Khởi Chạy

### Yêu cầu môi trường
- **Node.js 24 x64** và **npm**

### Các bước thực hiện:

#### Bước 1: Di chuyển vào thư mục dự án và cài đặt dependencies
```bash
cd Nexa-IT-Assets
npm ci
```

#### Bước 2: Khởi tạo Database SQLite và Migration Prisma
```bash
npx prisma db push
```
*Lệnh này sẽ tạo file database cục bộ tại `prisma/dev.db` và sinh Prisma Client.*

#### Bước 3: Nạp dữ liệu mẫu ban đầu (Seed Data)
```bash
npx prisma db seed
```
*Dữ liệu mẫu nạp vào bao gồm:*
- *2 Tài khoản người dùng IT (admin & kỹ thuật viên)*
- *5 Nhân viên thuộc 5 phòng ban khác nhau (IT, Finance, Marketing, HR, Operations)*
- *10 Thiết bị phần cứng đa dạng (Laptop Dell XPS, ThinkPad, MacBook Pro, PC, Màn hình Dell UltraSharp, Switch Cisco, Router UniFi...)*
- *2 Bản quyền phần mềm doanh nghiệp (Microsoft 365, Windows 11 Pro)*
- *5 Lượt bàn giao thiết bị mẫu*
- *1 Lịch sử bảo trì mẫu*

#### Bước 4: Khởi chạy máy chủ phát triển
```bash
npx next dev -H 127.0.0.1 -p 3001
```

Mở trình duyệt và truy cập: **[http://localhost:3001](http://localhost:3001)**

---

## 🔐 Tài khoản dữ liệu mẫu

Các tài khoản dưới đây chỉ xuất hiện sau khi chạy lệnh seed trong môi trường phát triển.

| Tài khoản | Tên đăng nhập | Mật khẩu | Quyền hạn |
|:---|:---|:---|:---|
| **Quản trị viên (Admin)** | `admin` | `Admin@123` | Toàn quyền hệ thống + Quản lý người dùng |
| **Kỹ thuật viên (Technician)** | `it01` | `IT@123456` | Tác nghiệp tài sản, cấp phát, bảo trì |

---

## 📁 Cấu Trúc Dự Án

```
itam-app/
├── prisma/
│   ├── schema.prisma        # Cấu trúc CSDL SQLite với Prisma
│   ├── seed.ts              # Script nạp dữ liệu mẫu phong phú
│   └── dev.db               # File CSDL SQLite (tự sinh khi migrate)
├── src/
│   ├── app/
│   │   ├── (auth)/login/    # Giao diện Đăng nhập
│   │   ├── api/             # RESTful API Endpoints
│   │   │   ├── assets/      # CRUD tài sản, export Excel, import Excel
│   │   │   ├── assignments/ # Nghiệp vụ cấp phát, thu hồi
│   │   │   ├── auth/        # Đăng nhập, đăng xuất, lấy user hiện tại
│   │   │   ├── dashboard/   # Thống kê KPI tổng quan
│   │   │   ├── employees/   # Quản lý nhân viên
│   │   │   ├── licenses/    # Quản lý bản quyền phần mềm
│   │   │   ├── maintenance/ # Nhật ký bảo hành, bảo trì
│   │   │   └── users/       # Quản trị tài khoản người dùng
│   │   ├── dashboard/       # Giao diện các trang quản trị
│   │   │   ├── assets/      # Danh sách, chi tiết, mã QR tài sản
│   │   │   ├── assignments/ # Giao diện cấp phát, thu hồi, in biên bản
│   │   │   ├── employees/   # Danh sách nhân sự
│   │   │   ├── licenses/    # Danh sách license key
│   │   │   ├── maintenance/ # Danh sách sự cố bảo trì
│   │   │   └── users/       # Quản lý người dùng (Admin)
│   │   ├── globals.css      # CSS tùy chỉnh, print layout @media print
│   │   ├── layout.tsx       # Root Layout
│   │   └── page.tsx         # Trang chủ (redirect vào /dashboard)
│   ├── components/
│   │   ├── assets/          # Modal thêm/sửa tài sản, Quét mã QR camera
│   │   ├── assignments/     # Modal cấp phát nhiều bước, Biên bản in A4
│   │   ├── employees/       # Modal nhân viên
│   │   ├── layout/          # Sidebar, TopBar điều hướng
│   │   ├── licenses/        # Modal bản quyền
│   │   └── users/           # Modal người dùng
│   ├── lib/
│   │   ├── auth.ts          # Tiện ích JWT & mã hóa bcryptjs
│   │   ├── prisma.ts        # Prisma Client singleton
│   │   └── utils.ts         # Tiện ích định dạng ngày, tiền tệ VND, nhãn tiếng Việt
│   └── middleware.ts        # Bảo vệ routes và kiểm tra phiên đăng nhập
├── .env                     # Biến môi trường
├── package.json
├── tailwind.config.js
└── tsconfig.json
```

---

## 🖨 Hướng Dẫn In Biên Bản Bàn Giao
1. Truy cập mục **Cấp phát & Thu hồi** (`/dashboard/assignments`).
2. Tại hàng của thiết bị đã bàn giao, bấm nút **"In biên bản"**.
3. Cửa sổ biên bản mẫu A4 hiện ra -> Bấm nút **"🖨 In biên bản"** hoặc nhấn phím `Ctrl + P`.
4. Trình duyệt tự động ẩn toàn bộ giao diện website và giữ lại chuẩn văn bản hành chính để xuất file PDF hoặc in trực tiếp ra máy in.

## 📷 Hướng Dẫn Quét Mã QR Tra Cứu Tài Sản
1. Truy cập mục **Tài sản phần cứng** (`/dashboard/assets`).
2. Bấm nút **"Quét mã QR"**.
3. Cho phép trình duyệt truy cập Camera thiết bị.
4. Hướng camera vào tem mã QR của tài sản -> Hệ thống sẽ tự động nhận diện và chuyển hướng ngay đến trang chi tiết của thiết bị đó.

