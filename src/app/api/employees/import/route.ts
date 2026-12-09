import { audited } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import * as XLSX from 'xlsx';

export const dynamic = 'force-dynamic';

// Bảng ánh xạ tiêu đề cột (hỗ trợ chính xác các biến thể tiếng Việt có dấu, không dấu, viết tắt, tiếng Anh)
const HEADER_MAP: Record<string, string> = {
  // Mã nhân viên
  'mã nhân viên': 'employeeCode',
  'mã nv': 'employeeCode',
  'manv': 'employeeCode',
  'ma nv': 'employeeCode',
  'ma nhan vien': 'employeeCode',
  'mã_nv': 'employeeCode',
  'ma_nv': 'employeeCode',
  'mnv': 'employeeCode',
  'mã số': 'employeeCode',
  'ma so': 'employeeCode',
  'mã số nv': 'employeeCode',
  'ma so nv': 'employeeCode',
  'mã số nhân viên': 'employeeCode',
  'ma so nhan vien': 'employeeCode',
  'mã cán bộ': 'employeeCode',
  'ma can bo': 'employeeCode',
  'mcb': 'employeeCode',
  'mã công nhân': 'employeeCode',
  'mã định danh': 'employeeCode',
  'mã ns': 'employeeCode',
  'employee code': 'employeeCode',
  'employeecode': 'employeeCode',
  'emp code': 'employeeCode',
  'emp_code': 'employeeCode',
  'employee id': 'employeeCode',
  'employeeid': 'employeeCode',
  'empid': 'employeeCode',
  'emp id': 'employeeCode',
  'emp_id': 'employeeCode',
  'staff id': 'employeeCode',
  'staffid': 'employeeCode',
  'staff code': 'employeeCode',
  'staffcode': 'employeeCode',
  'staff no': 'employeeCode',
  'staffno': 'employeeCode',
  'id nv': 'employeeCode',
  'code': 'employeeCode',

  // Họ và tên (Cả họ lẫn tên)
  'họ và tên': 'fullName',
  'họ tên': 'fullName',
  'ho va ten': 'fullName',
  'ho ten': 'fullName',
  'họ và tên nhân viên': 'fullName',
  'ho va ten nhan vien': 'fullName',
  'họ tên nhân viên': 'fullName',
  'ho ten nhan vien': 'fullName',
  'họ tên nv': 'fullName',
  'ho ten nv': 'fullName',
  'họ và tên cán bộ': 'fullName',
  'họ tên cán bộ': 'fullName',
  'cán bộ nhân viên': 'fullName',
  'cbcnv': 'fullName',
  'tên nhân viên': 'fullName',
  'ten nhan vien': 'fullName',
  'full name': 'fullName',
  'fullname': 'fullName',
  'full_name': 'fullName',
  'employee name': 'fullName',
  'employeename': 'fullName',
  'staff name': 'fullName',
  'staffname': 'fullName',
  'name': 'fullName',

  // Tách riêng: Họ / Họ đệm & Tên
  'họ': 'lastName',
  'ho': 'lastName',
  'họ đệm': 'lastName',
  'ho dem': 'lastName',
  'họ và tên đệm': 'lastName',
  'ho va ten dem': 'lastName',
  'họ và chữ lót': 'lastName',
  'ho va chu lot': 'lastName',
  'họ lót': 'lastName',
  'ho lot': 'lastName',
  'last name': 'lastName',
  'lastname': 'lastName',
  'surname': 'lastName',

  'tên': 'firstName',
  'ten': 'firstName',
  'tên gọi': 'firstName',
  'ten goi': 'firstName',
  'first name': 'firstName',
  'firstname': 'firstName',

  // Email
  'email': 'email',
  'e-mail': 'email',
  'mail': 'email',
  'thư điện tử': 'email',
  'thu dien tu': 'email',
  'hòm thư': 'email',
  'hom thu': 'email',
  'địa chỉ email': 'email',
  'dia chi email': 'email',
  'địa chỉ mail': 'email',
  'dia chi mail': 'email',
  'email công ty': 'email',
  'email cty': 'email',
  'mail công ty': 'email',
  'work email': 'email',
  'company email': 'email',
  'corporate email': 'email',

  // Phòng ban / Bộ phận
  'phòng ban': 'department',
  'phong ban': 'department',
  'bộ phận': 'department',
  'bo phan': 'department',
  'phòng': 'department',
  'phong': 'department',
  'ban': 'department',
  'khối': 'department',
  'khoi': 'department',
  'khoa': 'department',
  'đơn vị': 'department',
  'don vi': 'department',
  'trung tâm': 'department',
  'trung tam': 'department',
  'tổ': 'department',
  'to': 'department',
  'nhóm': 'department',
  'chi nhánh': 'department',
  'chi nhanh': 'department',
  'văn phòng': 'department',
  'van phong': 'department',
  'phân xưởng': 'department',
  'xưởng': 'department',
  'tên phòng ban': 'department',
  'tên bộ phận': 'department',
  'department': 'department',
  'dept': 'department',
  'dept.': 'department',
  'division': 'department',
  'div': 'department',
  'unit': 'department',
  'section': 'department',
  'team': 'department',
  'branch': 'department',

  // Chức vụ / Vị trí
  'chức vụ': 'position',
  'chuc vu': 'position',
  'chức danh': 'position',
  'chuc danh': 'position',
  'vị trí': 'position',
  'vi tri': 'position',
  'vị trí công việc': 'position',
  'vi tri cong viec': 'position',
  'công việc': 'position',
  'cong viec': 'position',
  'cấp bậc': 'position',
  'cap bac': 'position',
  'nhiệm vụ': 'position',
  'nhiem vu': 'position',
  'position': 'position',
  'pos': 'position',
  'job title': 'position',
  'jobtitle': 'position',
  'job_title': 'position',
  'title': 'position',
  'role': 'position',
  'designation': 'position',

  // Trạng thái
  'trạng thái': 'status',
  'trang thai': 'status',
  'tình trạng': 'status',
  'tinh trang': 'status',
  'tình trạng làm việc': 'status',
  'tinh trang lam viec': 'status',
  'tình trạng công tác': 'status',
  'tinh trang cong tac': 'status',
  'status': 'status',
  'state': 'status',
};

// Từ khóa phụ để nhận diện dòng tiêu đề (ví dụ STT, Giới tính, CCCD...)
const HEADER_KEYWORD_INDICATORS = new Set([
  ...Object.keys(HEADER_MAP),
  'stt', 'số thứ tự', 'so thu tu', 'no', 'no.', 'giới tính', 'gioi tinh', 'gender',
  'ngày sinh', 'ngay sinh', 'dob', 'số điện thoại', 'so dien thoai', 'sđt', 'sdt', 'phone',
  'địa chỉ', 'dia chi', 'cccd', 'cmnd', 'ghi chú', 'ghi chu', 'notes', 'lương', 'ngày vào'
]);

const STATUS_REVERSE_MAP: Record<string, string> = {
  'đang làm việc': 'ACTIVE',
  'dang lam viec': 'ACTIVE',
  'hoạt động': 'ACTIVE',
  'active': 'ACTIVE',
  'đang công tác': 'ACTIVE',
  'thử việc': 'ACTIVE',
  'chính thức': 'ACTIVE',
  'đã nghỉ việc': 'INACTIVE',
  'da nghi viec': 'INACTIVE',
  'đã nghỉ': 'INACTIVE',
  'nghỉ việc': 'INACTIVE',
  'thôi việc': 'INACTIVE',
  'inactive': 'INACTIVE',
  'đang nghỉ phép': 'ON_LEAVE',
  'dang nghi phep': 'ON_LEAVE',
  'nghỉ phép': 'ON_LEAVE',
  'tạm nghỉ': 'ON_LEAVE',
  'thai sản': 'ON_LEAVE',
  'on leave': 'ON_LEAVE',
  'on_leave': 'ON_LEAVE',
};

function normalizeHeader(header: unknown): string {
  if (!header) return '';
  return String(header).toLowerCase().trim().replace(/[\t\r\n\s]+/g, ' ');
}

// Hàm nhận diện trường thông minh (kết hợp exact match và partial match)
function resolveField(headerText: unknown): string | null {
  const norm = normalizeHeader(headerText);
  if (!norm) return null;

  // 1. Khớp chính xác
  if (HEADER_MAP[norm]) return HEADER_MAP[norm];

  // 2. Khớp từng phần thông minh (cho các tiêu đề dạng "Phòng ban / Bộ phận", "Họ và tên NV (tiếng Việt)", ...)
  if (norm.includes('họ và tên') || norm.includes('họ tên') || norm.includes('full name') || norm.includes('tên nv') || norm.includes('tên nhân viên')) {
    return 'fullName';
  }
  if (norm.includes('họ đệm') || norm.includes('họ và tên đệm') || norm.includes('họ lót') || norm.includes('last name')) {
    return 'lastName';
  }
  if (norm === 'tên' || norm === 'ten' || norm.includes('tên gọi') || norm.includes('first name')) {
    return 'firstName';
  }
  if (norm.includes('mã nv') || norm.includes('mã nhân viên') || norm.includes('employee code') || norm.includes('staff id') || norm.includes('mã định danh')) {
    return 'employeeCode';
  }
  if (norm.includes('email') || norm.includes('e-mail') || norm.includes('thư điện tử') || norm.includes('hòm thư')) {
    return 'email';
  }
  if (norm.includes('phòng ban') || norm.includes('bộ phận') || norm.includes('đơn vị') || norm.includes('department')) {
    return 'department';
  }
  if (norm.includes('chức vụ') || norm.includes('chức danh') || norm.includes('vị trí công việc') || norm.includes('position')) {
    return 'position';
  }
  if (norm.includes('trạng thái') || norm.includes('tình trạng') || norm.includes('status')) {
    return 'status';
  }

  return null;
}

/**
 * GET: Tải file Excel mẫu để nhập danh sách nhân viên
 */
export async function GET() {
  try {
    const sampleRows = [
      {
        'Mã nhân viên': 'NV001',
        'Họ và tên': 'Nguyễn Văn An',
        'Email': 'an.nguyen@company.com',
        'Phòng ban': 'Phòng IT',
        'Chức vụ': 'Kỹ sư phần mềm',
        'Trạng thái': 'Đang làm việc',
      },
      {
        'Mã nhân viên': 'NV002',
        'Họ và tên': 'Trần Thị Bình',
        'Email': 'binh.tran@company.com',
        'Phòng ban': 'Phòng Kế toán',
        'Chức vụ': 'Kế toán tổng hợp',
        'Trạng thái': 'Đang làm việc',
      },
      {
        'Mã nhân viên': 'NV003',
        'Họ và tên': 'Lê Hoàng Cường',
        'Email': 'cuong.le@company.com',
        'Phòng ban': 'Phòng Kinh doanh',
        'Chức vụ': 'Trưởng nhóm kinh doanh',
        'Trạng thái': 'Đang làm việc',
      },
      {
        'Mã nhân viên': 'NV004',
        'Họ và tên': 'Phạm Thu Dung',
        'Email': 'dung.pham@company.com',
        'Phòng ban': 'Phòng Nhân sự',
        'Chức vụ': 'Chuyên viên tuyển dụng',
        'Trạng thái': 'Đang làm việc',
      },
    ];

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(sampleRows);

    worksheet['!cols'] = [
      { wch: 16 }, // Mã nhân viên
      { wch: 26 }, // Họ và tên
      { wch: 30 }, // Email
      { wch: 22 }, // Phòng ban
      { wch: 24 }, // Chức vụ
      { wch: 18 }, // Trạng thái
    ];

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Mẫu nhập nhân viên');
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="mau-nhap-nhan-vien.xlsx"',
        'Content-Length': buffer.length.toString(),
      },
    });
  } catch (err) {
    console.error('Error generating employee template:', err);
    return NextResponse.json({ error: 'Lỗi khi tạo file mẫu' }, { status: 500 });
  }
}

/**
 * POST: Nhập danh sách nhân viên từ file Excel (Tự động ghi đè thông tin khi đã tồn tại)
 */
async function handlePOST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { error: 'Vui lòng chọn file Excel để import' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const workbook = XLSX.read(buffer, { type: 'buffer' });

    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return NextResponse.json(
        { error: 'File Excel không có sheet nào' },
        { status: 400 }
      );
    }

    const worksheet = workbook.Sheets[sheetName];

    // Chuyển sheet sang dạng ma trận mảng 2 chiều (bỏ qua các dòng trống hoàn toàn)
    const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
      header: 1,
      defval: '',
      blankrows: false,
    });

    if (rawMatrix.length === 0) {
      return NextResponse.json(
        { error: 'File Excel không có dữ liệu để import' },
        { status: 400 }
      );
    }

    // Thuật toán dò tìm dòng tiêu đề tốt nhất trong các dòng đầu tiên
    let bestHeaderRowIndex = 0;
    let maxScore = -1;
    let bestColumnIndexToField: Record<number, string> = {};

    const maxCheckRows = Math.min(rawMatrix.length, 25);
    for (let r = 0; r < maxCheckRows; r++) {
      const row = rawMatrix[r] || [];
      let matchCount = 0;
      const targetFields = new Set<string>();
      const colToField: Record<number, string> = {};

      row.forEach((cell, idx) => {
        const norm = normalizeHeader(cell);
        if (norm && HEADER_KEYWORD_INDICATORS.has(norm)) {
          matchCount++;
        }
        const field = resolveField(cell);
        if (field) {
          targetFields.add(field);
          colToField[idx] = field;
        }
      });

      const hasName = targetFields.has('fullName') || targetFields.has('firstName');
      const hasCode = targetFields.has('employeeCode');
      const score = matchCount + (hasName ? 10 : 0) + (hasCode ? 5 : 0);

      if (score > maxScore) {
        maxScore = score;
        bestHeaderRowIndex = r;
        bestColumnIndexToField = colToField;
      }
    }

    // Kiểm tra có tìm thấy trường họ tên không
    const detectedFields = new Set(Object.values(bestColumnIndexToField));
    const hasFullName = detectedFields.has('fullName') || detectedFields.has('firstName');
    if (!hasFullName) {
      return NextResponse.json(
        {
          error:
            'File Excel không tìm thấy cột "Họ và tên" (hoặc cột "Tên"). Vui lòng kiểm tra lại tiêu đề bảng.',
        },
        { status: 400 }
      );
    }

    const errors: { row: number; message: string }[] = [];

    // Lấy toàn bộ nhân viên hiện có từ database
    const allExistingEmployees = await prisma.employee.findMany({
      select: {
        id: true,
        employeeCode: true,
        email: true,
        department: true,
        position: true,
        status: true,
        fullName: true,
      },
    });

    const existingByCode = new Map(allExistingEmployees.map((e) => [e.employeeCode.toLowerCase(), e]));
    const existingByEmail = new Map(allExistingEmployees.map((e) => [e.email.toLowerCase(), e]));

    const usedCodes = new Set(allExistingEmployees.map((e) => e.employeeCode.toLowerCase()));
    const usedEmails = new Set(allExistingEmployees.map((e) => e.email.toLowerCase()));

    let fallbackCodeCounter = allExistingEmployees.length + 1;
    let createdCount = 0;
    let updatedCount = 0;

    // Duyệt qua các dòng dữ liệu (từ dòng ngay sau dòng tiêu đề)
    const dataRows = rawMatrix.slice(bestHeaderRowIndex + 1);

    for (let i = 0; i < dataRows.length; i++) {
      const row = (dataRows[i] || []) as unknown[];
      const excelRowNum = bestHeaderRowIndex + i + 2; // Số thứ tự dòng trên Excel thực tế

      // Lấy dữ liệu theo vị trí cột đã nhận diện
      const mapped: Record<string, string> = {};
      for (const [colIdxStr, targetField] of Object.entries(bestColumnIndexToField)) {
        const cellVal = row[Number(colIdxStr)];
        if (cellVal !== undefined && cellVal !== null) {
          mapped[targetField] = String(cellVal).trim();
        }
      }

      // Xử lý họ tên: nếu có tách "Họ đệm" và "Tên" thì ghép lại
      let fullName = mapped.fullName || '';
      if (!fullName && (mapped.lastName || mapped.firstName)) {
        fullName = `${mapped.lastName || ''} ${mapped.firstName || ''}`.trim();
      }

      // Bỏ qua dòng trống hoàn toàn (dòng trắng cuối bảng)
      if (!fullName && !mapped.employeeCode && !mapped.email) {
        continue;
      }

      if (!fullName) {
        errors.push({
          row: excelRowNum,
          message: 'Tên nhân viên không được để trống',
        });
        continue;
      }

      const inputCode = (mapped.employeeCode || '').trim();
      const inputEmail = (mapped.email || '').trim();
      const rawStatus = (mapped.status || '').toLowerCase().trim();
      const mappedStatus = STATUS_REVERSE_MAP[rawStatus];

      // Tìm nhân viên đã tồn tại: Ưu tiên mã nhân viên -> sau đó đến email
      let targetExisting = null;
      if (inputCode && existingByCode.has(inputCode.toLowerCase())) {
        targetExisting = existingByCode.get(inputCode.toLowerCase());
      } else if (inputEmail && existingByEmail.has(inputEmail.toLowerCase())) {
        targetExisting = existingByEmail.get(inputEmail.toLowerCase());
      }

      try {
        if (targetExisting) {
          // ==================== GHI ĐÈ THÔNG TIN (UPDATE / OVERWRITE) ====================
          const newCode = inputCode || targetExisting.employeeCode;
          let newEmail = targetExisting.email;

          if (inputEmail && inputEmail.toLowerCase() !== targetExisting.email.toLowerCase()) {
            const emailHolder = existingByEmail.get(inputEmail.toLowerCase());
            if (emailHolder && emailHolder.id !== targetExisting.id) {
              errors.push({
                row: excelRowNum,
                message: `Email "${inputEmail}" đã được sử dụng bởi nhân viên khác (${emailHolder.fullName})`,
              });
              continue;
            }
            newEmail = inputEmail;
          }

          // Cập nhật các trường: chỉ ghi đè khi cột đó có dữ liệu trong dòng Excel
          const updatedDepartment = mapped.department || targetExisting.department;
          const updatedPosition = mapped.position || targetExisting.position;
          const updatedStatus = mappedStatus || targetExisting.status;

          const updatedRecord = await prisma.employee.update({
            where: { id: targetExisting.id },
            data: {
              employeeCode: newCode,
              fullName: fullName,
              email: newEmail,
              department: updatedDepartment,
              position: updatedPosition,
              status: updatedStatus,
            },
          });

          existingByCode.set(newCode.toLowerCase(), updatedRecord);
          existingByEmail.set(newEmail.toLowerCase(), updatedRecord);
          usedCodes.add(newCode.toLowerCase());
          usedEmails.add(newEmail.toLowerCase());

          updatedCount++;
        } else {
          // ==================== THÊM MỚI NHÂN VIÊN (CREATE) ====================
          let finalCode = inputCode;
          if (!finalCode) {
            do {
              finalCode = `NV${String(fallbackCodeCounter++).padStart(4, '0')}`;
            } while (usedCodes.has(finalCode.toLowerCase()));
          }

          let finalEmail = inputEmail;
          if (!finalEmail) {
            let emailAttempt = `${finalCode.toLowerCase()}@company.local`;
            let emailIdx = 1;
            while (usedEmails.has(emailAttempt.toLowerCase())) {
              emailAttempt = `${finalCode.toLowerCase()}_${emailIdx++}@company.local`;
            }
            finalEmail = emailAttempt;
          } else if (usedEmails.has(finalEmail.toLowerCase())) {
            errors.push({
              row: excelRowNum,
              message: `Email "${finalEmail}" đã tồn tại trên hệ thống`,
            });
            continue;
          }

          const department = mapped.department || 'Chưa phân loại';
          const position = mapped.position || 'Nhân viên';
          const status = mappedStatus || 'ACTIVE';

          const createdRecord = await prisma.employee.create({
            data: {
              employeeCode: finalCode,
              fullName,
              email: finalEmail,
              department,
              position,
              status,
            },
          });

          existingByCode.set(finalCode.toLowerCase(), createdRecord);
          existingByEmail.set(finalEmail.toLowerCase(), createdRecord);
          usedCodes.add(finalCode.toLowerCase());
          usedEmails.add(finalEmail.toLowerCase());

          createdCount++;
        }
      } catch (err: unknown) {
        errors.push({
          row: excelRowNum,
          message: `Lỗi lưu nhân viên "${fullName}": ${err instanceof Error ? err.message : 'Lỗi không xác định'}`,
        });
      }
    }

    const totalSuccess = createdCount + updatedCount;

    return NextResponse.json({
      success: totalSuccess,
      created: createdCount,
      updated: updatedCount,
      errors,
      message: `Đã xử lý xong: Ghi đè cập nhật ${updatedCount} nhân viên, Thêm mới ${createdCount} nhân viên${
        errors.length > 0 ? `, Có ${errors.length} dòng lỗi` : ''
      }`,
    });
  } catch (error) {
    console.error('Import employees error:', error);
    return NextResponse.json(
      { error: 'Lỗi trong quá trình đọc và lưu file Excel' },
      { status: 500 }
    );
  }
}

export const POST = audited(handlePOST);
