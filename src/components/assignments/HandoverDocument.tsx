'use client';

import { BrandMark, useBranding } from '@/components/layout/BrandingContext';

interface Asset {
  assetTag: string;
  name: string;
  category: string;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  specifications: string | null;
}

interface Employee {
  employeeCode: string;
  fullName: string;
  department: string;
  position: string;
  email: string;
}

interface Assignment {
  id: string;
  handoverDate: string;
  handoverNotes: string | null;
  returnNotes: string | null;
  asset: Asset;
  employee: Employee;
  handoverBy: { fullName: string; username: string };
}

interface HandoverDocumentProps {
  assignment: Assignment;
  onClose: () => void;
}

export default function HandoverDocument({ assignment, onClose }: HandoverDocumentProps) {
  const branding = useBranding();
  const { asset, employee, handoverBy } = assignment;
  const docNumber = `BG-${assignment.id.slice(-6).toUpperCase()}`;
  const handoverDate = new Date(assignment.handoverDate);

  return (
    <>
      {/* Print styles */}
      <style>{`
        @media print {
          body > * { display: none !important; }
          #handover-document { display: block !important; }
          #handover-document { position: fixed; top: 0; left: 0; width: 100%; }
          .no-print { display: none !important; }
        }
        @media screen {
          #handover-document-overlay {
            position: fixed; inset: 0; z-index: 9999;
            background: rgba(0,0,0,0.6);
            display: flex; align-items: flex-start; justify-content: center;
            overflow-y: auto; padding: 20px;
          }
        }
      `}</style>

      <div id="handover-document-overlay">
        {/* Action buttons (hidden on print) */}
        <div className="no-print fixed top-4 right-4 flex gap-2 z-50">
          <button
            onClick={() => window.print()}
            className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 shadow-lg"
          >
            🖨 In biên bản
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-600 text-white text-sm rounded-lg hover:bg-gray-700 shadow-lg"
          >
            ✕ Đóng
          </button>
        </div>

        {/* Document */}
        <div
          id="handover-document"
          className="bg-white w-full max-w-3xl mx-auto p-10 shadow-2xl"
          style={{ fontFamily: 'Times New Roman, serif', fontSize: '13px', lineHeight: '1.6' }}
        >
          {/* Header */}
          <div className="text-center mb-6">
            <div className="flex items-center gap-2"><BrandMark {...branding} /><p className="text-sm font-bold uppercase">{branding.name}</p></div>
            <p className="text-xs">123 Đường Nguyễn Văn Linh, Quận 7, TP.HCM</p>

            <hr className="my-3 border-gray-400" />
            <h1 className="text-xl font-bold uppercase tracking-wide">BIÊN BẢN BÀN GIAO THIẾT BỊ</h1>
            <p className="text-sm italic mt-1">Số: {docNumber}</p>
          </div>

          {/* Date and location */}
          <p className="text-right mb-4 italic text-sm">
            TP.HCM, ngày {handoverDate.getDate()} tháng {handoverDate.getMonth() + 1} năm {handoverDate.getFullYear()}
          </p>

          {/* Legal basis */}
          <p className="mb-4">
            Căn cứ nhu cầu sử dụng thiết bị CNTT phục vụ công việc, hai bên gồm:
          </p>

          {/* Handover party */}
          <div className="mb-4">
            <p className="font-bold">BÊN GIAO (Bên A): PHÒNG CÔNG NGHỆ THÔNG TIN</p>
            <div className="pl-4 mt-1 space-y-1">
              <p>Đại diện: {handoverBy.fullName}</p>
              <p>Bộ phận: Phòng Công nghệ Thông tin</p>
            </div>
          </div>

          {/* Receiving party */}
          <div className="mb-6">
            <p className="font-bold">BÊN NHẬN (Bên B):</p>
            <div className="pl-4 mt-1 space-y-1">
              <p>Họ và tên: <strong>{employee.fullName}</strong></p>
              <p>Mã nhân viên: {employee.employeeCode}</p>
              <p>Phòng ban: {employee.department}</p>
              <p>Chức vụ: {employee.position}</p>
              <p>Email: {employee.email}</p>
            </div>
          </div>

          {/* Agreement */}
          <p className="mb-4">
            Hai bên thống nhất bàn giao thiết bị CNTT như sau:
          </p>

          {/* Asset table */}
          <table className="w-full border-collapse mb-6 text-sm">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-400 px-3 py-2 text-center w-8">STT</th>
                <th className="border border-gray-400 px-3 py-2 text-left">Thông tin thiết bị</th>
                <th className="border border-gray-400 px-3 py-2 text-center">Tình trạng</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-400 px-3 py-2 text-center">1</td>
                <td className="border border-gray-400 px-3 py-2">
                  <p><strong>Tên thiết bị:</strong> {asset.name}</p>
                  <p><strong>Mã thiết bị:</strong> {asset.assetTag}</p>
                  <p><strong>Loại:</strong> {asset.category}</p>
                  {asset.brand && <p><strong>Hãng:</strong> {asset.brand}</p>}
                  {asset.model && <p><strong>Model:</strong> {asset.model}</p>}
                  {asset.serialNumber && <p><strong>Serial:</strong> {asset.serialNumber}</p>}
                  {asset.specifications && (
                    <p><strong>Cấu hình:</strong> {asset.specifications}</p>
                  )}
                </td>
                <td className="border border-gray-400 px-3 py-2 text-center align-top">
                  {assignment.returnNotes || 'Tốt'}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Notes */}
          <div className="mb-6">
            <p className="font-bold mb-1">Ghi chú:</p>
            <div className="border border-gray-300 rounded p-3 min-h-[60px]">
              <p>{assignment.handoverNotes || 'Không có ghi chú.'}</p>
            </div>
          </div>

          {/* Commitments */}
          <p className="mb-4">
            Bên nhận (Bên B) cam kết sử dụng thiết bị đúng mục đích, giữ gìn và bảo quản cẩn thận.
            Trong trường hợp thiết bị bị hư hỏng do lỗi của người dùng, Bên B chịu trách nhiệm sửa chữa hoặc
            đền bù theo quy định của Công ty.
          </p>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 mt-8">
            <div className="text-center">
              <p className="font-bold uppercase">Bên giao</p>
              <p className="text-sm italic mb-16">(Ký và ghi rõ họ tên)</p>
              <p className="font-semibold">{handoverBy.fullName}</p>
              <p className="text-xs text-gray-600">Phòng Công nghệ Thông tin</p>
            </div>
            <div className="text-center">
              <p className="font-bold uppercase">Bên nhận</p>
              <p className="text-sm italic mb-16">(Ký và ghi rõ họ tên)</p>
              <p className="font-semibold">{employee.fullName}</p>
              <p className="text-xs text-gray-600">{employee.department}</p>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-10 pt-4 border-t text-center text-xs text-gray-400">
            <p>Tài liệu này được tạo tự động bởi {branding.name} · {new Date().toLocaleDateString('vi-VN')}</p>
          </div>
        </div>
      </div>
    </>
  );
}
