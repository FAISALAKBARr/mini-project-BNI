import {useCallback, useEffect, useRef, useState, useSyncExternalStore} from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
    SidebarProvider,
    SidebarHeader,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarGroupContent,
    SidebarMenu,
    SidebarMenuItem,
    SidebarMenuButton,
    useSidebar,
} from "@/components/ui/sidebar";
import {
    ArrowLeftRightIcon,
    CalendarDaysIcon,
    ClipboardListIcon,
    FileTextIcon,
    LayoutDashboardIcon,
    LoaderIcon,
    LogOutIcon,
    MapPinIcon,
    PanelLeftIcon,
    ShieldCheckIcon,
    UsersIcon,
} from "lucide-react";
import { cn } from "cn";

// Nama dan logo aplikasi (ubah di sini kalau perlu)
const APP_NAME = "Mini Project BNI";
const LOGO_SRC = "/bank-bni.png";

// Menu yang sedang dibuka memakai abu-abu lembut bawaan tema sidebar. Untuk gaya hitam pekat seperti sebelumnya, ganti dengan:
// "rounded-lg data-active:bg-primary data-active:text-primary-foreground"
const MENU_BUTTON_CLASS = "rounded-lg data-active:bg-primary data-active:text-primary-foreground";

function Spinner({ className, ...props }) {
    return (
        <LoaderIcon
            role="status"
            aria-label="Loading"
            className={cn("size-4 animate-spin", className)}
            {...props}
        />
    );
}

// Komponen kecil terpisah supaya bisa memanggil useSidebar() (hanya boleh di dalam <SidebarProvider>).
function MobileSidebarReset() {
    const { isMobile, setOpenMobile } = useSidebar();

    useEffect(() => {
        if (!isMobile) {
            setOpenMobile(false);
        }
    }, [isMobile, setOpenMobile]);

    return null;
}

// Membaca media query CSS (lebar layar, kemampuan hover, dll) dan ikut berubah saat jendela diubah ukurannya.
function useMediaQuery(query) {
    return useSyncExternalStore(
        (notify) => {
            const mql = window.matchMedia(query);
            mql.addEventListener("change", notify);
            return () => mql.removeEventListener("change", notify);
        },
        () => window.matchMedia(query).matches,
        () => false
    );
}

// Mengatur mode "mengintip": sidebar terbuka sementara selama kursor ada di tombol toggle (navbar) atau di sidebar.
// - enter/leave : kursor masuk/keluar. Ada jeda kecil supaya tidak berkedip kalau kursor cuma lewat.
// - lock        : dipanggil saat tombol DIKLIK. Mencegah sidebar mengintip lagi seketika setelah ditutup,
//                 karena tombol navbar muncul tepat di bawah kursor yang masih diam di tempat.
// - unlock      : kunci dilepas begitu kursor benar-benar meninggalkan tombol navbar.
function usePeek() {
    const [peek, setPeek] = useState(false);
    const openTimer = useRef(null);
    const closeTimer = useRef(null);
    const unlockTimer = useRef(null);
    const locked = useRef(false);

    const clearTimers = useCallback(() => {
        clearTimeout(openTimer.current);
        clearTimeout(closeTimer.current);
    }, []);

    const enter = useCallback(() => {
        clearTimeout(closeTimer.current);
        if (locked.current) return;
        clearTimeout(openTimer.current);
        openTimer.current = setTimeout(() => setPeek(true), 120);
    }, []);

    const leave = useCallback(() => {
        clearTimeout(openTimer.current);
        clearTimeout(closeTimer.current);
        closeTimer.current = setTimeout(() => setPeek(false), 250);
    }, []);

    const lock = useCallback(() => {
        clearTimers();
        setPeek(false);
        locked.current = true;
        clearTimeout(unlockTimer.current);
        unlockTimer.current = setTimeout(() => {
            locked.current = false;
        }, 1500);
    }, [clearTimers]);

    const unlock = useCallback(() => {
        locked.current = false;
        clearTimeout(unlockTimer.current);
    }, []);

    const reset = useCallback(() => {
        clearTimers();
        setPeek(false);
    }, [clearTimers]);

    // bersihkan semua timer saat komponen dilepas
    useEffect(
        () => () => {
            clearTimeout(openTimer.current);
            clearTimeout(closeTimer.current);
            clearTimeout(unlockTimer.current);
        },
        []
    );

    return { peek, enter, leave, lock, unlock, reset };
}

// Tombol yang sama dipakai di navbar dan di dalam sidebar, sehingga tampilannya identik.
function SidebarToggleButton(props) {
    return (
        <Button variant="ghost" size="icon-sm" aria-label="Buka atau tutup sidebar" {...props}>
            <PanelLeftIcon />
        </Button>
    );
}

// Ikon menu dipilih dari path/nama menu (menu dibaca dari database, jadi pemetaannya ada di sini).
function menuIcon(menu) {
    const key = `${menu.path ?? ""} ${menu.name}`.toLowerCase();
    if (key.includes("dashboard")) return LayoutDashboardIcon;
    if (key.includes("rekap")) return CalendarDaysIcon;
    if (key.includes("/admin/absensi") || key.includes("data absensi")) return ClipboardListIcon;
    if (key.includes("absensi")) return MapPinIcon;
    if (key.includes("role")) return ShieldCheckIcon;
    if (key.includes("user") || key.includes("pengguna")) return UsersIcon;
    if (key.includes("transaksi")) return ArrowLeftRightIcon;
    return FileTextIcon;
}

// Isi sidebar (header, menu, profil). Dipakai oleh panel sidebar di semua lebar layar.
function SidebarBody({ user, menus, onLogout, toggleProps }) {
    const location = useLocation();
    const topLevelMenus = menus.filter((m) => m.parentId === null);
    const getSubMenus = (parentId) => menus.filter((m) => m.parentId === parentId);
    const noSubMenus = topLevelMenus.filter((m) => getSubMenus(m.id).length === 0);
    const groupedMenus = topLevelMenus.filter((m) => getSubMenus(m.id).length > 0);

    const renderItem = (menu) => {
        const Icon = menuIcon(menu);
        return (
            <SidebarMenuItem key={menu.id}>
                <SidebarMenuButton
                    render={<NavLink to={menu.path} />}
                    isActive={location.pathname === menu.path}
                    className={MENU_BUTTON_CLASS}
                >
                    <Icon />
                    <span>{menu.name}</span>
                </SidebarMenuButton>
            </SidebarMenuItem>
        );
    };

    return (
        <>
            <SidebarHeader className="gap-0 p-0">
                {/* Setinggi dan sepadding navbar (h-14, px-2.5): tombol toggle jatuh di titik yang sama.
                    px-2.5 juga membuat ikon toggle sekolom dengan ikon menu di bawahnya. */}
                <div className="flex h-14 items-center gap-2 px-2.5">
                    <SidebarToggleButton {...toggleProps} />
                    <img src={LOGO_SRC} alt={`Logo ${APP_NAME}`} className="h-7 w-7 object-contain" />
                    <h2 className="truncate text-[15px] font-semibold tracking-tight">{APP_NAME}</h2>
                </div>
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupContent>
                        <SidebarMenu className="gap-0.5">
                            {renderItem({ id: "dashboard", name: "Dashboard", path: "/dashboard" })}
                            {noSubMenus.map((menu) => renderItem(menu))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>

                {groupedMenus.map((menu) => (
                    <SidebarGroup key={menu.id}>
                        <SidebarGroupLabel>{menu.name}</SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu className="gap-0.5">
                                {getSubMenus(menu.id).map((sub) => renderItem(sub))}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                ))}
            </SidebarContent>

            {/* Profil di bawah, seperti Claude: avatar + nama + peran, dan logout berupa ikon */}
            <SidebarFooter className="gap-0 border-t p-2">
                <div className="flex items-center gap-2.5 rounded-lg p-2">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
                        {user.username.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1 leading-tight">
                        <p className="truncate text-sm font-medium">{user.username}</p>
                        <p className="truncate text-xs text-muted-foreground">{user.role}</p>
                    </div>
                    <Button variant="ghost" size="icon-sm" onClick={onLogout} aria-label="Logout" title="Logout">
                        <LogOutIcon />
                    </Button>
                </div>
            </SidebarFooter>
        </>
    );
}

// Kerangka halaman: navbar tetap di atas, sidebar, dan konten. Semua lebar layar memakai SATU panel yang sama:
// - Layar lebar  : pin = panel menetap dan MENDORONG konten. Mengintip (hover) = panel melayang di atas konten.
// - Layar sempit : pin = panel melayang dengan latar gelap (scrim). Mengintip = melayang tanpa latar gelap.
// Hover hanya aktif di perangkat yang punya kursor (mouse/trackpad), berapa pun lebar layarnya.
function Shell({ user, menus, onLogout }) {
    const { open, openMobile, isMobile, toggleSidebar, setOpenMobile } = useSidebar();
    const location = useLocation();
    const canHover = useMediaQuery("(hover: hover) and (pointer: fine)");
    const { peek, enter, leave, lock, unlock, reset } = usePeek();

    const pinned = isMobile ? openMobile : open;    // sidebar dibuka permanen?
    const pushContent = !isMobile && open;          // lebar + terbuka: konten didorong ke kanan
    const overlayPinned = isMobile && openMobile;   // sempit + terbuka: panel menutupi konten
    const hoverEnabled = canHover && !pinned;
    const panelVisible = pinned || peek;

    // Sidebar yang sudah di-pin tidak butuh mode mengintip
    useEffect(() => {
        if (pinned) reset();
    }, [pinned, reset]);

    // Di layar sempit: tutup panel setelah pindah halaman
    useEffect(() => {
        setOpenMobile(false);
    }, [location.pathname, setOpenMobile]);

    // Panel melayang yang di-pin: Esc menutup, dan halaman di belakangnya dikunci dari scroll
    useEffect(() => {
        if (!overlayPinned) return;
        const onKeyDown = (e) => {
            if (e.key === "Escape") setOpenMobile(false);
        };
        const previousOverflow = document.body.style.overflow;
        window.addEventListener("keydown", onKeyDown);
        document.body.style.overflow = "hidden";
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [overlayPinned, setOpenMobile]);

    const pin = () => {
        lock();
        toggleSidebar();
    };

    const pageTitle =
        location.pathname === "/dashboard"
            ? "Dashboard"
            : (menus.find((m) => m.path === location.pathname)?.name ?? "");

    // Tombol di navbar: kalau perangkatnya bisa hover, hover juga memicu mode mengintip
    const navToggleProps = {
        onClick: pin,
        ...(hoverEnabled && {
            onMouseEnter: enter,
            onMouseLeave: () => {
                leave();
                unlock();
            },
        }),
    };
    const sideToggleProps = { onClick: pin };

    return (
        <>
            <aside
                aria-label="Menu navigasi"
                inert={!panelVisible}
                onMouseEnter={hoverEnabled ? enter : undefined}
                onMouseLeave={hoverEnabled ? leave : undefined}
                className={cn(
                    "fixed inset-y-0 left-0 z-40 flex flex-col border-r bg-sidebar text-sidebar-foreground transition-transform duration-200 ease-linear",
                    isMobile ? "w-72 max-w-[85vw]" : "w-64",
                    panelVisible ? "translate-x-0" : "-translate-x-full",
                    panelVisible && !pushContent && "shadow-2xl"
                )}
            >
                <SidebarBody user={user} menus={menus} onLogout={onLogout} toggleProps={sideToggleProps} />
            </aside>

            {/* Latar gelap, hanya saat panel melayang di-pin di layar sempit. Klik = tutup. */}
            <div
                aria-hidden="true"
                onClick={() => setOpenMobile(false)}
                className={cn(
                    "fixed inset-0 z-35 bg-black/10 transition-opacity duration-200",
                    overlayPinned ? "opacity-100" : "pointer-events-none opacity-0"
                )}
            />

            {/* Navbar: menempel di atas (fixed). Hanya bergeser kalau sidebar di-pin di layar lebar. */}
            <header
                inert={overlayPinned}
                className={cn(
                    "fixed top-0 right-0 z-30 flex h-14 items-center gap-2 border-b bg-background px-2.5 transition-[left] duration-200 ease-linear",
                    pushContent ? "left-64" : "left-0"
                )}
            >
                {!pushContent && <SidebarToggleButton {...navToggleProps} />}
                <h1 className="truncate text-sm font-medium">{pageTitle}</h1>
            </header>

            <div
                inert={overlayPinned}
                className={cn(
                    "flex min-h-svh min-w-0 flex-1 flex-col pt-14 transition-[padding] duration-200 ease-linear",
                    pushContent && "pl-64"
                )}
            >
                <main className="flex-1 p-4 sm:p-6">
                    <Outlet />
                </main>
            </div>
        </>
    );
}

function Layout({ user, onLogout }) {
    const [menus, setMenus] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        fetch("http://localhost:8080/api/menus/me", {
            headers: { Authorization: `Bearer ${user.token}` },
        })
            .then((res) => {
                if (!res.ok) throw new Error("Token tidak valid atau kadaluarsa");
                return res.json();
            })
            .then((data) => {
                setMenus(data);
                setLoading(false);
            })
            .catch(() => {
                navigate("/login");
            });
    }, [user.token, navigate]);

    if (loading) {
        return (
            <div className="flex min-h-svh items-center justify-center">
                <Spinner />
            </div>
        );
    }

    return (
        <SidebarProvider>
            <MobileSidebarReset />
            <Shell user={user} menus={menus} onLogout={onLogout} />
        </SidebarProvider>
    );
}

export default Layout;