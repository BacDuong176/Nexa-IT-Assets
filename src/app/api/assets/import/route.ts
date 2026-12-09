import { audited } from '@/lib/audit';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import * as XLSX from 'xlsx';

export const dynamic = 'force-dynamic';

// Bảng ánh xạ tiêu đề cột (tiếng Việt có dấu, không dấu, viết tắt, tiếng Anh)
const HEADER_MAP: Record<string, string> = {
  // Mã tài sản
  'mã ts': 'assetTag',
  'mã tài sản': 'assetTag',
  'ma ts': 'assetTag',
  'ma tai san': 'assetTag',
  'mã thiết bị': 'assetTag',
  'ma thiet bi': 'assetTag',
  'mã tb': 'assetTag',
  'ma tb': 'assetTag',
  'mã định danh': 'assetTag',
  'mã': 'assetTag',
  'ma': 'assetTag',
  'asset tag': 'assetTag',
  'assettag': 'assetTag',
  'tag': 'assetTag',
  'asset id': 'assetTag',
  'asset code': 'assetTag',
  'hardware id': 'assetTag',
  'device id': 'assetTag',
  'device code': 'assetTag',
  'id': 'assetTag',

  // Tên thiết bị
  'tên thiết bị': 'name',
  'ten thiet bi': 'name',
  'tên tài sản': 'name',
  'ten tai san': 'name',
  'tên máy': 'name',
  'ten may': 'name',
  'tên': 'name',
  'ten': 'name',
  'device name': 'name',
  'asset name': 'name',
  'name': 'name',
  'item name': 'name',
  'description': 'name',
  'tiêu đề': 'name',

  // Danh mục / Phân loại
  'danh mục': 'category',
  'danh muc': 'category',
  'phân loại': 'category',
  'phan loai': 'category',
  'loại thiết bị': 'category',
  'loai thiet bi': 'category',
  'loại tài sản': 'category',
  'loai tai san': 'category',
  'nhóm thiết bị': 'category',
  'nhom thiet bi': 'category',
  'nhóm tài sản': 'category',
  'category': 'category',
  'type': 'category',
  'asset type': 'category',
  'device type': 'category',

  // Thương hiệu / Hãng
  'thương hiệu': 'brand',
  'thuong hieu': 'brand',
  'hãng': 'brand',
  'hang': 'brand',
  'hãng sản xuất': 'brand',
  'hang san xuat': 'brand',
  'nhà sản xuất': 'brand',
  'nha san xuat': 'brand',
  'brand': 'brand',
  'manufacturer': 'brand',
  'vendor': 'brand',
  'make': 'brand',

  // Model
  'model': 'model',
  'dòng máy': 'model',
  'dong may': 'model',
  'mẫu mã': 'model',
  'model number': 'model',
  'model no': 'model',

  // Số Serial
  'số serial': 'serialNumber',
  'so serial': 'serialNumber',
  'serial': 'serialNumber',
  'serial number': 'serialNumber',
  'serialnumber': 'serialNumber',
  's/n': 'serialNumber',
  'sn': 'serialNumber',
  'số s/n': 'serialNumber',
  'so sn': 'serialNumber',
  'số seri': 'serialNumber',
  'so seri': 'serialNumber',

  // Thông số kỹ thuật / Cấu hình
  'thông số kỹ thuật': 'specifications',
  'thong so ky thuat': 'specifications',
  'thông số': 'specifications',
  'thong so': 'specifications',
  'cấu hình': 'specifications',
  'cau hinh': 'specifications',
  'specifications': 'specifications',
  'specs': 'specifications',
  'configuration': 'specifications',

  // Ngày mua
  'ngày mua': 'purchaseDate',
  'ngay mua': 'purchaseDate',
  'purchase date': 'purchaseDate',
  'purchasedate': 'purchaseDate',
  'ngày mua hàng': 'purchaseDate',
  'ngày cấp': 'purchaseDate',
  'ngay cap': 'purchaseDate',
  'ngày trang cấp': 'purchaseDate',
  'ngày bắt đầu sử dụng': 'purchaseDate',

  // Hạn bảo hành / Hết bảo hành
  'hết bảo hành': 'warrantyExpiry',
  'het bao hanh': 'warrantyExpiry',
  'hạn bảo hành': 'warrantyExpiry',
  'han bao hanh': 'warrantyExpiry',
  'bảo hành đến': 'warrantyExpiry',
  'bao hanh den': 'warrantyExpiry',
  'ngày hết bảo hành': 'warrantyExpiry',
  'warranty': 'warrantyExpiry',
  'warranty expiry': 'warrantyExpiry',
  'warrantyexpiry': 'warrantyExpiry',
  'warranty date': 'warrantyExpiry',

  // Trạng thái
  'trạng thái': 'status',
  'trang thai': 'status',
  'tình trạng': 'status',
  'tinh trang': 'status',
  'tình trạng thiết bị': 'status',
  'status': 'status',
  'condition': 'status',

  // Ghi chú
  'ghi chú': 'notes',
  'ghi chu': 'notes',
  'note': 'notes',
  'notes': 'notes',
  'mô tả': 'notes',
  'mo ta': 'notes',
};

// Từ khóa để nhận diện dòng tiêu đề (kể cả các cột phụ không lưu như STT, Giá tiền, Vị trí...)
const HEADER_KEYWORD_INDICATORS = new Set([
  ...Object.keys(HEADER_MAP),
  'stt', 'số thứ tự', 'so thu tu', 'no', 'no.', 'giá tiền', 'gia tien', 'nguyên giá', 'nguyen gia',
  'giá trị', 'hóa đơn', 'nơi mua', 'vị trí', 'vi tri', 'phòng ban', 'người dùng', 'người sử dụng'
]);

const STATUS_REVERSE_MAP: Record<string, string> = {
  'sẵn có': 'AVAILABLE',
  'san co': 'AVAILABLE',
  'available': 'AVAILABLE',
  'đang sử dụng': 'IN_USE',
  'dang su dung': 'IN_USE',
  'đang dùng': 'IN_USE',
  'in_use': 'IN_USE',
  'in use': 'IN_USE',
  'đang bảo trì': 'UNDER_MAINTENANCE',
  'dang bao tri': 'UNDER_MAINTENANCE',
  'bảo trì': 'UNDER_MAINTENANCE',
  'under_maintenance': 'UNDER_MAINTENANCE',
  'hỏng': 'BROKEN',
  'hong': 'BROKEN',
  'broken': 'BROKEN',
  'hư hỏng': 'BROKEN',
  'đã thanh lý': 'LIQUIDATED',
  'da thanh ly': 'LIQUIDATED',
  'thanh lý': 'LIQUIDATED',
  'liquidated': 'LIQUIDATED',
};

function normalizeHeader(header: unknown): string {
  if (!header) return '';
  return String(header).toLowerCase().trim().replace(/[\t\r\n\s]+/g, ' ');
}

// Hàm nhận diện trường thông minh (kết hợp exact match và partial match)
function resolveAssetField(headerText: unknown): string | null {
  const norm = normalizeHeader(headerText);
  if (!norm) return null;

  // 1. Khớp chính xác
  if (HEADER_MAP[norm]) return HEADER_MAP[norm];

  // 2. Khớp từng phần linh hoạt
  if (norm.includes('mã ts') || norm.includes('mã tài sản') || norm.includes('mã thiết bị') || norm.includes('asset tag') || norm.includes('asset id')) {
    return 'assetTag';
  }
  if (norm.includes('tên thiết bị') || norm.includes('tên tài sản') || norm.includes('tên máy') || norm.includes('device name')) {
    return 'name';
  }
  if (norm.includes('danh mục') || norm.includes('loại thiết bị') || norm.includes('nhóm thiết bị') || norm.includes('phân loại') || norm.includes('category')) {
    return 'category';
  }
  if (norm.includes('serial') || norm.includes('s/n') || norm.includes('seri')) {
    return 'serialNumber';
  }
  if (norm.includes('thương hiệu') || norm.includes('hãng') || norm.includes('brand') || norm.includes('nhà sản xuất')) {
    return 'brand';
  }
  if (norm.includes('model') || norm.includes('dòng máy')) {
    return 'model';
  }
  if (norm.includes('thông số') || norm.includes('cấu hình') || norm.includes('spec')) {
    return 'specifications';
  }
  if (norm.includes('hạn bảo hành') || norm.includes('hết bảo hành') || norm.includes('bảo hành') || norm.includes('warranty')) {
    return 'warrantyExpiry';
  }
  if (norm.includes('ngày mua') || norm.includes('ngày cấp') || norm.includes('purchase')) {
    return 'purchaseDate';
  }
  if (norm.includes('trạng thái') || norm.includes('tình trạng') || norm.includes('status')) {
    return 'status';
  }
  if (norm.includes('ghi chú') || norm.includes('note')) {
    return 'notes';
  }

  return null;
}

function parseDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number') {
    const date = XLSX.SSF.parse_date_code(value);
    if (date) {
      return new Date(date.y, date.m - 1, date.d);
    }
  }
  const str = String(value).trim();
  if (!str) return null;

  // Hỗ trợ dạng DD/MM/YYYY hoặc DD-MM-YYYY
  const dmyMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const d = parseInt(dmyMatch[1], 10);
    const m = parseInt(dmyMatch[2], 10) - 1;
    const y = parseInt(dmyMatch[3], 10);
    const date = new Date(y, m, d);
    return isNaN(date.getTime()) ? null : date;
  }

  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * GET: Tải file Excel mẫu để nhập danh sách thiết bị phần cứng
 */
export async function GET() {
  try {
    const sampleRows = [
      {
        'Mã tài sản': 'TS001',
        'Tên thiết bị': 'Laptop Dell Latitude 5530',
        'Danh mục': 'Laptop',
        'Thương hiệu': 'Dell',
        'Model': 'Latitude 5530',
        'Số Serial': '8X92K12',
        'Thông số kỹ thuật': 'Core i7-1265U, 16GB RAM, 512GB SSD PCIe NVMe, 15.6 inch FHD',
        'Ngày mua': '2024-01-15',
        'Hạn bảo hành': '2027-01-15',
        'Trạng thái': 'Sẵn có',
        'Ghi chú': 'Máy tính kỹ thuật viên IT',
      },
      {
        'Mã tài sản': 'TS002',
        'Tên thiết bị': 'Màn hình LG 27 inch 4K',
        'Danh mục': 'Màn hình',
        'Thương hiệu': 'LG',
        'Model': '27UP850N-W',
        'Số Serial': '304NDTG54321',
        'Thông số kỹ thuật': '27 inch IPS 4K (3840x2160), HDR400, Type-C 90W PD',
        'Ngày mua': '2024-02-20',
        'Hạn bảo hành': '2026-02-20',
        'Trạng thái': 'Đang sử dụng',
        'Ghi chú': 'Màn hình đồ họa truyền thông',
      },
      {
        'Mã tài sản': 'TS003',
        'Tên thiết bị': 'Máy in đa năng HP LaserJet Pro',
        'Danh mục': 'Máy in',
        'Thương hiệu': 'HP',
        'Model': 'LaserJet Pro MFP M428fdw',
        'Số Serial': 'VNB3K98214',
        'Thông số kỹ thuật': 'In laser 2 mặt tự động, Scan, Copy, Fax, Mạng LAN Gigabit & Wi-Fi',
        'Ngày mua': '2024-03-10',
        'Hạn bảo hành': '2025-03-10',
        'Trạng thái': 'Sẵn có',
        'Ghi chú': 'Đặt tại phòng Hành chính tầng 3',
      },
      {
        'Mã tài sản': 'TS004',
        'Tên thiết bị': 'Máy chủ Dell PowerEdge R740',
        'Danh mục': 'Máy chủ (Server)',
        'Thương hiệu': 'Dell',
        'Model': 'PowerEdge R740 2U Rack',
        'Số Serial': 'CN0987654321',
        'Thông số kỹ thuật': '2x Intel Xeon Silver 4210R, 64GB ECC DDR4, 4x 1.2TB SAS 10K RAID-5',
        'Ngày mua': '2023-11-05',
        'Hạn bảo hành': '2026-11-05',
        'Trạng thái': 'Đang sử dụng',
        'Ghi chú': 'Máy chủ chạy hệ thống nội bộ ITAM',
      },
    ];

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(sampleRows);

    worksheet['!cols'] = [
      { wch: 14 }, // Mã tài sản
      { wch: 32 }, // Tên thiết bị
      { wch: 18 }, // Danh mục
      { wch: 16 }, // Thương hiệu
      { wch: 18 }, // Model
      { wch: 20 }, // Số Serial
      { wch: 45 }, // Thông số kỹ thuật
      { wch: 14 }, // Ngày mua
      { wch: 14 }, // Hạn bảo hành
      { wch: 18 }, // Trạng thái
      { wch: 30 }, // Ghi chú
    ];

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Mẫu nhập thiết bị');
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="mau-nhap-thiet-bi-phan-cung.xlsx"',
        'Content-Length': buffer.length.toString(),
      },
    });
  } catch (err) {
    console.error('Error generating asset template:', err);
    return NextResponse.json({ error: 'Lỗi khi tạo file mẫu' }, { status: 500 });
  }
}

/**
 * POST: Nhập danh sách thiết bị từ file Excel (Tự động ghi đè thông tin khi đã tồn tại)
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
    const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });

    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return NextResponse.json(
        { error: 'File Excel không có sheet nào' },
        { status: 400 }
      );
    }

    const worksheet = workbook.Sheets[sheetName];

    // Chuyển sheet sang dạng mảng 2 chiều (bỏ qua dòng trống hoàn toàn)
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

    // Thuật toán dò tìm dòng tiêu đề tốt nhất trong các dòng đầu tiên (bỏ qua banner nếu có)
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
        const field = resolveAssetField(cell);
        if (field) {
          targetFields.add(field);
          colToField[idx] = field;
        }
      });

      const hasTag = targetFields.has('assetTag');
      const hasName = targetFields.has('name');
      const hasCategory = targetFields.has('category');
      const score = matchCount + (hasTag ? 10 : 0) + (hasName ? 8 : 0) + (hasCategory ? 5 : 0);

      if (score > maxScore) {
        maxScore = score;
        bestHeaderRowIndex = r;
        bestColumnIndexToField = colToField;
      }
    }

    const detectedFields = new Set(Object.values(bestColumnIndexToField));
    const hasNameOrTag = detectedFields.has('name') || detectedFields.has('assetTag');
    if (!hasNameOrTag) {
      return NextResponse.json(
        {
          error:
            'File Excel không tìm thấy cột "Mã tài sản" hoặc "Tên thiết bị". Vui lòng kiểm tra lại tiêu đề bảng.',
        },
        { status: 400 }
      );
    }

    const errors: { row: number; message: string }[] = [];

    // Lấy toàn bộ tài sản hiện có từ database để đối soát nhanh
    const allExistingAssets = await prisma.hardwareAsset.findMany({
      select: {
        id: true,
        assetTag: true,
        serialNumber: true,
        name: true,
        category: true,
        brand: true,
        model: true,
        specifications: true,
        purchaseDate: true,
        warrantyExpiry: true,
        status: true,
        notes: true,
      },
    });

    const existingByTag = new Map(allExistingAssets.map((a) => [a.assetTag.toLowerCase(), a]));
    const existingBySerial = new Map<string, typeof allExistingAssets[0]>();
    allExistingAssets.forEach((a) => {
      if (a.serialNumber && a.serialNumber.trim()) {
        existingBySerial.set(a.serialNumber.trim().toLowerCase(), a);
      }
    });

    const usedTags = new Set(allExistingAssets.map((a) => a.assetTag.toLowerCase()));
    let fallbackTagCounter = allExistingAssets.length + 1;

    let createdCount = 0;
    let updatedCount = 0;

    // Duyệt qua các dòng dữ liệu (từ dòng sau dòng tiêu đề)
    const dataRows = rawMatrix.slice(bestHeaderRowIndex + 1);

    for (let i = 0; i < dataRows.length; i++) {
      const row = (dataRows[i] || []) as unknown[];
      const excelRowNum = bestHeaderRowIndex + i + 2;

      // Trích xuất dữ liệu theo các cột đã nhận diện
      const mapped: Record<string, string> = {};
      for (const [colIdxStr, targetField] of Object.entries(bestColumnIndexToField)) {
        const cellVal = row[Number(colIdxStr)];
        if (cellVal !== undefined && cellVal !== null) {
          mapped[targetField] = String(cellVal).trim();
        }
      }

      const inputTag = (mapped.assetTag || '').trim();
      const inputSerial = (mapped.serialNumber || '').trim();
      let inputName = (mapped.name || '').trim();
      const inputBrand = (mapped.brand || '').trim();
      const inputModel = (mapped.model || '').trim();
      const inputCategory = (mapped.category || '').trim();
      const inputSpecs = (mapped.specifications || '').trim();
      const inputNotes = (mapped.notes || '').trim();

      // Bỏ qua dòng trống hoàn toàn
      if (!inputTag && !inputName && !inputSerial && !inputCategory) {
        continue;
      }

      // Nếu thiếu tên nhưng có thương hiệu / model thì tự ghép tên
      if (!inputName) {
        if (inputBrand || inputModel) {
          inputName = `${inputBrand} ${inputModel}`.trim();
        } else {
          inputName = 'Thiết bị phần cứng';
        }
      }

      // Xử lý trạng thái
      const rawStatus = (mapped.status || '').toLowerCase().trim();
      const mappedStatus = STATUS_REVERSE_MAP[rawStatus];

      // Xử lý ngày tháng
      const parsedPurchase = mapped.purchaseDate ? parseDate(mapped.purchaseDate) : null;
      const parsedWarranty = mapped.warrantyExpiry ? parseDate(mapped.warrantyExpiry) : null;

      // Tìm tài sản đã tồn tại: Ưu tiên mã tài sản -> sau đó đến số serial
      let targetExisting = null;
      if (inputTag && existingByTag.has(inputTag.toLowerCase())) {
        targetExisting = existingByTag.get(inputTag.toLowerCase());
      } else if (inputSerial && existingBySerial.has(inputSerial.toLowerCase())) {
        targetExisting = existingBySerial.get(inputSerial.toLowerCase());
      }

      try {
        if (targetExisting) {
          // ==================== GHI ĐÈ THÔNG TIN (UPDATE / OVERWRITE) ====================
          const newTag = inputTag || targetExisting.assetTag;
          let newSerial = targetExisting.serialNumber;

          if (inputSerial && (!targetExisting.serialNumber || inputSerial.toLowerCase() !== targetExisting.serialNumber.toLowerCase())) {
            const serialHolder = existingBySerial.get(inputSerial.toLowerCase());
            if (serialHolder && serialHolder.id !== targetExisting.id) {
              errors.push({
                row: excelRowNum,
                message: `Số Serial "${inputSerial}" đã được gán cho thiết bị khác (${serialHolder.name} - ${serialHolder.assetTag})`,
              });
              continue;
            }
            newSerial = inputSerial;
          }

          const updatedName = inputName || targetExisting.name;
          const updatedCategory = inputCategory || targetExisting.category;
          const updatedBrand = inputBrand || targetExisting.brand;
          const updatedModel = inputModel || targetExisting.model;
          const updatedSpecs = inputSpecs || targetExisting.specifications;
          const updatedPurchase = parsedPurchase || targetExisting.purchaseDate;
          const updatedWarranty = parsedWarranty || targetExisting.warrantyExpiry;
          const updatedStatus = mappedStatus || targetExisting.status;
          const updatedNotes = inputNotes || targetExisting.notes;

          const updatedRecord = await prisma.hardwareAsset.update({
            where: { id: targetExisting.id },
            data: {
              assetTag: newTag,
              name: updatedName,
              category: updatedCategory,
              brand: updatedBrand || null,
              model: updatedModel || null,
              serialNumber: newSerial || null,
              specifications: updatedSpecs || null,
              purchaseDate: updatedPurchase,
              warrantyExpiry: updatedWarranty,
              status: updatedStatus,
              notes: updatedNotes || null,
            },
          });

          existingByTag.set(newTag.toLowerCase(), updatedRecord);
          if (newSerial) existingBySerial.set(newSerial.toLowerCase(), updatedRecord);
          usedTags.add(newTag.toLowerCase());

          updatedCount++;
        } else {
          // ==================== THÊM MỚI TÀI SẢN (CREATE) ====================
          let finalTag = inputTag;
          if (!finalTag) {
            do {
              finalTag = `TS${String(fallbackTagCounter++).padStart(4, '0')}`;
            } while (usedTags.has(finalTag.toLowerCase()));
          }

          if (inputSerial && existingBySerial.has(inputSerial.toLowerCase())) {
            errors.push({
              row: excelRowNum,
              message: `Số Serial "${inputSerial}" đã tồn tại trên hệ thống`,
            });
            continue;
          }

          const finalCategory = inputCategory || 'Khác';
          const finalStatus = mappedStatus || 'AVAILABLE';

          const createdRecord = await prisma.hardwareAsset.create({
            data: {
              assetTag: finalTag,
              name: inputName,
              category: finalCategory,
              brand: inputBrand || null,
              model: inputModel || null,
              serialNumber: inputSerial || null,
              specifications: inputSpecs || null,
              purchaseDate: parsedPurchase,
              warrantyExpiry: parsedWarranty,
              status: finalStatus,
              notes: inputNotes || null,
            },
          });

          existingByTag.set(finalTag.toLowerCase(), createdRecord);
          if (inputSerial) existingBySerial.set(inputSerial.toLowerCase(), createdRecord);
          usedTags.add(finalTag.toLowerCase());

          createdCount++;
        }
      } catch (err: unknown) {
        errors.push({
          row: excelRowNum,
          message: `Lỗi lưu thiết bị "${inputName}": ${err instanceof Error ? err.message : 'Lỗi không xác định'}`,
        });
      }
    }

    const totalSuccess = createdCount + updatedCount;

    return NextResponse.json({
      success: totalSuccess,
      created: createdCount,
      updated: updatedCount,
      errors,
      message: `Đã xử lý xong: Ghi đè cập nhật ${updatedCount} tài sản, Thêm mới ${createdCount} tài sản${
        errors.length > 0 ? `, Có ${errors.length} dòng lỗi` : ''
      }`,
    });
  } catch (error) {
    console.error('Import assets error:', error);
    return NextResponse.json(
      { error: 'Lỗi trong quá trình đọc và lưu file Excel thiết bị' },
      { status: 500 }
    );
  }
}

export const POST = audited(handlePOST);
