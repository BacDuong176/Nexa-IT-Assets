"""Read-only desktop status window for the NexaPilot Windows service."""

from __future__ import annotations

import ctypes as ct
from ctypes import wintypes as wt
from dataclasses import dataclass
from datetime import datetime
from ipaddress import IPv4Address, IPv4Network
import json
import os
from pathlib import Path
from queue import Empty, SimpleQueue
import sys
from threading import Thread
from time import monotonic
import tkinter as tk
from tkinter import filedialog, messagebox
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, build_opener

PROGRAM = Path(os.environ.get("ProgramFiles", r"C:\Program Files")) / "NexaPilot"
HERE = Path(sys.executable if getattr(sys, "frozen", False) else __file__).resolve().parent
PRIVATE_NETWORKS = tuple(map(IPv4Network, ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")))
DEFAULT_ADDRESS = "http://127.0.0.1:3001"

BG, WHITE, INK, MUTED = "#F1F5FB", "#FFFFFF", "#172B4D", "#4D617E"
BORDER, BLUE, BLUE_DARK = "#DDE5F0", "#1857D2", "#1147B3"
TILES = {"good": ("#E7F6EF", "#08654D"), "bad": ("#FCF0E9", "#8E3823"), "idle": ("#EAF0FC", "#365888")}
FONT = "Segoe UI"
ACTIONS = (
    ("Cài đặt LAN", "Install-Nexa-LAN.cmd", True),
    ("Dừng dịch vụ", "Stop-NexaPilot.cmd", True),
    ("Xuất bản sao", "Export-NexaBackups.cmd", False),
    ("Khôi phục", "Restore-Nexa.cmd", True),
    ("Gỡ cài đặt", "Uninstall-NexaPilot.cmd", True),
)
SERVICE_ACTIONS = {
    "Đang chạy": ("Dừng dịch vụ", "Stop-NexaPilot.cmd", "Đã dừng", "Đang dừng…"),
    "Đã dừng": ("Khởi động dịch vụ", "Start-NexaPilot.cmd", "Đang chạy", "Đang khởi động…"),
}


def action_script(filename: str, roots: tuple[Path, ...] = (HERE, PROGRAM)) -> Path | None:
    for folder in roots:
        candidate = folder / filename
        if not candidate.is_file():
            continue
        if filename == "Install-Nexa-LAN.cmd" and not all(
            (folder / item).is_file() for item in ("Install-Nexa.ps1", "app/package.json", "runtime/node.exe")
        ):
            continue
        return candidate
    return None


def run_script(script: Path, elevated: bool) -> None:
    shell_execute = ct.windll.shell32.ShellExecuteW
    shell_execute.argtypes = (wt.HWND, wt.LPCWSTR, wt.LPCWSTR, wt.LPCWSTR, wt.LPCWSTR, ct.c_int)
    shell_execute.restype = ct.c_ssize_t
    result = shell_execute(None, "runas" if elevated else "open", str(script), None, str(script.parent), 1)
    if result <= 32:
        raise OSError(f"Windows không mở được tệp hoặc thao tác đã bị hủy (mã {result}).")


@dataclass(frozen=True)
class Endpoint:
    probe: str
    login: str
    config_error: bool = False


@dataclass(frozen=True)
class Status:
    endpoint: Endpoint
    service: str
    startup: str
    healthy: bool
    detail: str
    version: str


def read_endpoint(filename: Path = PROGRAM / "status.json") -> Endpoint:
    try:
        config = json.loads(filename.read_text(encoding="utf-8-sig"))
        port = int(config["port"])
        address = IPv4Address(config.get("bindIP") or "127.0.0.1")
        if not 1024 <= port <= 65535 or (
            str(address) != "127.0.0.1" and not any(address in net for net in PRIVATE_NETWORKS)
        ):
            raise ValueError("Invalid endpoint")
        raw_web = config["web"]
        if not isinstance(raw_web, str) or any(char.isspace() or char == "\\" for char in raw_web):
            raise ValueError("Invalid web address")
        public = urlsplit(raw_web)
        if not public.hostname or public.username is not None or public.password is not None or (
            public.path not in ("", "/") or public.query or public.fragment
        ):
            raise ValueError("Invalid web address")
        if public.scheme == "http":
            hosts = {str(address)}
            if str(address) == "127.0.0.1":
                hosts.update(("localhost", "::1"))
            if public.hostname not in hosts or public.port != port:
                raise ValueError("HTTP address differs from configured local address")
        elif public.scheme != "https":
            raise ValueError("Unsupported address scheme")
        _ = public.port
        return Endpoint(f"http://{address}:{port}/api/health", public.geturl().rstrip("/") + "/login")
    except FileNotFoundError:
        return Endpoint(DEFAULT_ADDRESS + "/api/health", DEFAULT_ADDRESS + "/login")
    except (OSError, ValueError, KeyError, TypeError):
        return Endpoint(DEFAULT_ADDRESS + "/api/health", DEFAULT_ADDRESS + "/login", True)


class ServiceStatus(ct.Structure):
    _fields_ = [(name, wt.DWORD) for name in (
        "service_type", "current_state", "accepted_controls", "win32_exit",
        "specific_exit", "checkpoint", "wait_hint",
    )]


def windows_service() -> tuple[str, str]:
    api = ct.WinDLL("advapi32", use_last_error=True)
    api.OpenSCManagerW.argtypes = (wt.LPCWSTR, wt.LPCWSTR, wt.DWORD)
    api.OpenSCManagerW.restype = wt.HANDLE
    api.OpenServiceW.argtypes = (wt.HANDLE, wt.LPCWSTR, wt.DWORD)
    api.OpenServiceW.restype = wt.HANDLE
    api.CloseServiceHandle.argtypes = (wt.HANDLE,)
    api.QueryServiceStatus.argtypes = (wt.HANDLE, ct.POINTER(ServiceStatus))
    api.QueryServiceConfigW.argtypes = (wt.HANDLE, ct.c_void_p, wt.DWORD, ct.POINTER(wt.DWORD))

    manager = api.OpenSCManagerW(None, None, 1)
    if not manager:
        return "Không đọc được", "—"
    try:
        service = api.OpenServiceW(manager, "NexaPilot", 0x0001 | 0x0004)
        if not service:
            return ("Chưa cài đặt" if ct.get_last_error() == 1060 else "Không đọc được"), "—"
        try:
            status = ServiceStatus()
            state = "Không đọc được"
            if api.QueryServiceStatus(service, ct.byref(status)):
                state = {1: "Đã dừng", 2: "Đang khởi động", 3: "Đang dừng",
                         4: "Đang chạy", 5: "Đang tiếp tục", 6: "Đang tạm dừng",
                         7: "Tạm dừng"}.get(status.current_state, "Không xác định")
            required = wt.DWORD()
            api.QueryServiceConfigW(service, None, 0, ct.byref(required))
            startup = "Không xác định"
            if required.value:
                buffer = ct.create_string_buffer(required.value)
                if api.QueryServiceConfigW(service, buffer, required, ct.byref(required)):
                    start_type = ct.cast(buffer, ct.POINTER(wt.DWORD))[1]
                    startup = {2: "Tự động cùng Windows", 3: "Thủ công", 4: "Đã tắt"}.get(start_type, startup)
            return state, startup
        finally:
            api.CloseServiceHandle(service)
    finally:
        api.CloseServiceHandle(manager)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def probe(endpoint: Endpoint) -> tuple[bool, str, str]:
    try:
        opener = build_opener(ProxyHandler({}), NoRedirect())
        with opener.open(endpoint.probe, timeout=2.5) as response:
            payload = json.loads(response.read(16_384))
        if not isinstance(payload, dict) or payload.get("service") != "NexaPilot":
            return False, "Địa chỉ này đang trả về phản hồi của ứng dụng khác.", "—"
        if payload.get("status") == "ok":
            version = payload.get("version")
            return True, "Ứng dụng web đã sẵn sàng để đăng nhập.", version if isinstance(version, str) else "—"
        return False, "NexaPilot đang phản hồi nhưng chưa sẵn sàng.", "—"
    except HTTPError as error:
        error.close()
        return False, f"Ứng dụng trả về lỗi HTTP {error.code}.", "—"
    except (ValueError, UnicodeError):
        return False, "Không nhận diện được NexaPilot ở địa chỉ này.", "—"
    except (OSError, URLError):
        return False, "Chưa kết nối được đến ứng dụng web.", "—"


def collect_status() -> Status:
    endpoint = read_endpoint()
    service, startup = windows_service()
    healthy, detail, version = probe(endpoint)
    return Status(endpoint, service, startup, healthy, detail, version)


class StatusWindow:
    def __init__(self, root: tk.Tk):
        self.root = root
        self.results = SimpleQueue()
        self.next_refresh = None
        self.current = None
        self.pending_service = None
        root.title("NexaPilot Launcher")
        root.configure(bg=BG)
        root.minsize(650, 490)

        body = tk.Frame(root, bg=BG, padx=26, pady=22)
        body.pack(fill="both", expand=True)

        header = tk.Frame(body, bg=BG)
        header.pack(fill="x", pady=(0, 15))
        heading = tk.Frame(header, bg=BG)
        heading.pack(side="left", fill="x", expand=True)
        self.label(heading, "NexaPilot", 21, bold=True, bg=BG).pack(anchor="w")
        self.label(heading, "Trạng thái máy chủ", 10, color=MUTED, bg=BG).pack(anchor="w")
        self.version = self.label(header, "—", 10, bold=True, bg="#E3ECFA", color="#284D87", padx=11, pady=5)
        self.version.pack(side="right", anchor="n")

        self.banner = tk.Frame(body, bg=TILES["idle"][0], padx=17, pady=12)
        self.banner.pack(fill="x", pady=(0, 13))
        self.banner_title = self.label(self.banner, "", 15, bold=True)
        self.banner_title.pack(anchor="w")
        self.banner_detail = self.label(self.banner, "", 10, pady=3, justify="left")
        self.banner_detail.pack(anchor="w")
        self.set_banner("idle", "Đang kiểm tra…", "Đang đọc trạng thái dịch vụ và ứng dụng web.")

        tiles = tk.Frame(body, bg=BG)
        tiles.pack(fill="x", pady=(0, 13))
        tiles.columnconfigure((0, 1), weight=1, uniform="status")
        self.service = self.tile(tiles, 0, "Dịch vụ Windows")
        self.startup = self.tile(tiles, 1, "Kiểu khởi động")

        access = tk.Frame(body, bg=WHITE, highlightbackground=BORDER, highlightthickness=1, padx=15, pady=11)
        access.pack(fill="x")
        self.label(access, "Địa chỉ đăng nhập", 10, bold=True, color=MUTED).pack(anchor="w", pady=(0, 5))
        address_row = tk.Frame(access, bg=WHITE)
        address_row.pack(fill="x")
        self.url = tk.StringVar()
        line = tk.Entry(address_row, textvariable=self.url, state="readonly", readonlybackground="#F1F5FC",
                        fg=INK, font=(FONT, 11), relief="flat", bd=7, highlightthickness=1,
                        highlightbackground=BORDER, highlightcolor=BLUE)
        line.pack(side="left", fill="x", expand=True)
        self.copy_button = self.button(address_row, "Sao chép", self.copy_url)
        self.copy_button.pack(side="right", padx=(8, 0))
        self.copy_button.configure(state="disabled")

        management = tk.Frame(body, bg=BG)
        management.pack(fill="x", pady=(14, 0))
        self.label(management, "Quản lý máy chủ", 10, bold=True, bg=BG).pack(anchor="w", pady=(0, 4))
        actions = tk.Frame(management, bg=BG)
        actions.pack(fill="x")
        for column, (text, filename, elevated) in enumerate(ACTIONS):
            if filename == "Stop-NexaPilot.cmd":
                action = self.button(actions, "Khởi động dịch vụ", self.toggle_service)
                action.configure(state="disabled")
                self.service_button = action
            else:
                action = self.button(actions, text, lambda name=filename, admin=elevated: self.open_action(name, admin))
            action.grid(row=0, column=column, sticky="ew", padx=(0, 5) if column < len(ACTIONS) - 1 else 0)
            actions.columnconfigure(column, weight=1)

        footer = tk.Frame(body, bg=BG)
        footer.pack(side="bottom", fill="x", pady=(14, 0))
        self.timestamp = self.label(footer, "Đang kiểm tra…", 9, color=MUTED, bg=BG)
        self.timestamp.pack(side="left")
        self.open_button = self.button(footer, "Mở trang đăng nhập", self.open_login, primary=True)
        self.open_button.pack(side="right")
        self.open_button.configure(state="disabled")
        self.refresh_button = self.button(footer, "Làm mới", self.refresh)
        self.refresh_button.pack(side="right", padx=(0, 8))

        root.bind("<F5>", lambda _event: self.refresh())
        root.after(25, self.refresh)
        root.update_idletasks()
        width, height = max(root.winfo_reqwidth(), 710), max(root.winfo_reqheight(), 510)
        root.minsize(width, height)
        x, y = (root.winfo_screenwidth() - width) // 2, (root.winfo_screenheight() - height) // 2
        root.geometry(f"{width}x{height}+{max(x, 0)}+{max(y, 0)}")

    @staticmethod
    def label(parent, text, size, *, bold=False, color=INK, bg=WHITE, **kwargs):
        return tk.Label(parent, text=text, font=(FONT, size, "bold" if bold else "normal"),
                        fg=color, bg=bg, anchor="w", **kwargs)

    def tile(self, parent, column, title):
        box = tk.Frame(parent, bg=WHITE, highlightbackground=BORDER, highlightthickness=1, padx=15, pady=10)
        box.grid(row=0, column=column, sticky="nsew", padx=(0, 5) if column == 0 else (5, 0))
        self.label(box, title, 10, color=MUTED).pack(anchor="w")
        value = self.label(box, "—", 12, bold=True)
        value.pack(anchor="w", pady=(3, 0))
        return value

    @staticmethod
    def button(parent, text, command, *, primary=False):
        button = tk.Button(parent, text=text, command=command, font=(FONT, 10, "bold"),
                           padx=13, pady=7, relief="flat", bd=0, takefocus=True,
                           bg=BLUE if primary else "#E6EDF8", fg=WHITE if primary else INK,
                           activebackground=BLUE_DARK if primary else "#D5E2F5",
                           activeforeground=WHITE if primary else INK, disabledforeground="#547195",
                           highlightbackground=BG, highlightcolor=BLUE, highlightthickness=2)
        button.bind("<Return>", lambda _event: button.invoke())
        return button

    def set_banner(self, tone, title, detail):
        surface, color = TILES[tone]
        self.banner.configure(bg=surface)
        self.banner_title.configure(text="●  " + title, fg=color, bg=surface)
        self.banner_detail.configure(text=detail, fg=color, bg=surface)

    def refresh(self):
        if self.refresh_button.cget("state") == "disabled":
            return
        if self.next_refresh:
            self.root.after_cancel(self.next_refresh)
            self.next_refresh = None
        self.refresh_button.configure(state="disabled")
        self.timestamp.configure(text="Đang kiểm tra…")
        Thread(target=self.load_status, daemon=True).start()
        self.root.after(75, self.receive)

    def load_status(self):
        try:
            self.results.put(collect_status())
        except (OSError, ValueError, ct.ArgumentError):
            fallback = read_endpoint()
            self.results.put(Status(fallback, "Không đọc được", "—", False, "Không thể kiểm tra trạng thái.", "—"))

    def receive(self):
        try:
            status = self.results.get_nowait()
        except Empty:
            self.root.after(75, self.receive)
            return
        self.current = status
        if status.endpoint.config_error:
            self.set_banner("bad", "Cấu hình cần kiểm tra", "Địa chỉ đăng nhập trong status.json không hợp lệ.")
        elif status.healthy:
            self.set_banner("good", "Ứng dụng sẵn sàng", status.detail)
        else:
            self.set_banner("bad", "Ứng dụng chưa sẵn sàng", status.detail)
        self.service.configure(text=status.service, fg=TILES["good"][1] if status.service == "Đang chạy" else INK)
        self.update_service_button(status.service)
        self.startup.configure(text=status.startup)
        self.version.configure(text=f"Phiên bản {status.version}" if status.version != "—" else "Chưa rõ phiên bản")
        self.url.set("" if status.endpoint.config_error else status.endpoint.login)
        self.open_button.configure(state="normal" if status.healthy and not status.endpoint.config_error else "disabled")
        self.copy_button.configure(state="disabled" if status.endpoint.config_error else "normal")
        self.timestamp.configure(text="Kiểm tra lúc " + datetime.now().strftime("%H:%M:%S"))
        self.refresh_button.configure(state="normal")
        self.next_refresh = self.root.after(1_000 if self.pending_service else 15_000, self.refresh)

    def update_service_button(self, state):
        if self.pending_service:
            target, label, deadline = self.pending_service
            if state != target and monotonic() < deadline:
                self.service_button.configure(text=label, state="disabled")
                return
            self.pending_service = None
        action = SERVICE_ACTIONS.get(state)
        self.service_button.configure(text=action[0] if action else "Dịch vụ",
                                      state="normal" if action else "disabled")

    def toggle_service(self):
        if self.current is None or self.pending_service:
            return
        action = SERVICE_ACTIONS.get(self.current.service)
        if action is None:
            return
        _, filename, target, label = action
        if self.open_action(filename, True):
            self.pending_service = (target, label, monotonic() + 35)
            self.update_service_button(self.current.service)
            self.root.after(250, self.refresh)

    def copy_url(self):
        if self.current and not self.current.endpoint.config_error:
            self.root.clipboard_clear()
            self.root.clipboard_append(self.current.endpoint.login)
            self.timestamp.configure(text="Đã sao chép địa chỉ")

    def open_login(self):
        if self.current and self.current.healthy and not self.current.endpoint.config_error:
            try:
                os.startfile(self.current.endpoint.login)
            except OSError:
                self.timestamp.configure(text="Không mở được trình duyệt mặc định.")

    def open_action(self, filename, elevated):
        script = action_script(filename)
        is_install = filename == "Install-Nexa-LAN.cmd"
        if not script and is_install:
            folder = filedialog.askdirectory(parent=self.root, title="Chọn thư mục bộ cài Nexa đã giải nén")
            if not folder:
                return
            script = action_script(filename, (Path(folder),))
        if not script:
            messagebox.showerror("Thiếu tệp Nexa", "Hãy mở launcher từ thư mục bộ cài đã giải nén đầy đủ.", parent=self.root)
            return
        prompts = {
            "Restore-Nexa.cmd": ("Khôi phục cơ sở dữ liệu",
                                 "Bản sao cần được chuẩn bị trước trong Cài đặt → Quản lý cơ sở dữ liệu. "
                                 "Khôi phục sẽ tạm dừng dịch vụ và thay dữ liệu hiện tại. Tiếp tục?"),
            "Uninstall-NexaPilot.cmd": ("Gỡ NexaPilot",
                                        "Dịch vụ và chương trình sẽ được gỡ. Cơ sở dữ liệu và bản sao lưu được giữ lại. Tiếp tục?"),
        }
        if filename in prompts and not messagebox.askyesno(*prompts[filename], parent=self.root):
            return
        try:
            run_script(script, elevated)
        except OSError as error:
            messagebox.showerror("Không mở được thao tác", str(error), parent=self.root)
            return
        if is_install or filename == "Uninstall-NexaPilot.cmd":
            self.root.destroy()
        else:
            self.timestamp.configure(text="Đã mở cửa sổ thao tác")
        return True


def main():
    try:
        ct.windll.shcore.SetProcessDpiAwareness(1)
    except (AttributeError, OSError):
        pass
    root = tk.Tk()
    icon = Path(__file__).with_name("nexa-launcher.ico")
    if icon.is_file():
        root.iconbitmap(str(icon))
    StatusWindow(root)
    root.mainloop()


if __name__ == "__main__":
    main()
