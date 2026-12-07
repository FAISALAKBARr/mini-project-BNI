import { useEffect, useRef, useState } from "react";
import {
    APIProvider,
    AdvancedMarker,
    AdvancedMarkerAnchorPoint,
    Circle,
    ControlPosition,
    Map as GoogleMap,
    MapControl,
    useMap,
} from "@vis.gl/react-google-maps";
import { Building2Icon, LocateFixedIcon } from "lucide-react";
import "./AttendanceMap.css";

// Kunci API dibaca dari file .env di folder frontend (Vite hanya mengekspos variabel berawalan VITE_).
const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
// AdvancedMarker butuh Map ID. "DEMO_MAP_ID" cukup untuk development; untuk produksi buat Map ID sendiri di
// Google Cloud Console (Google Maps Platform > Map Management) dan isi VITE_GOOGLE_MAP_ID di .env.
const MAP_ID = import.meta.env.VITE_GOOGLE_MAP_ID || "DEMO_MAP_ID";

// Samakan dengan attendance.max-accuracy-meters di backend. Lingkaran akurasi hanya tampil kalau lebih buruk dari ini.
const ACCURACY_WARN_METERS = 100;
// Level zoom saat tombol navigasi ditekan (18 = tingkat gedung; radius 50 m terlihat jelas)
const FOCUS_ZOOM = 18;

function MapMessage({ children }) {
    return (
        <div className="flex h-64 w-full items-center justify-center rounded-lg border bg-muted p-4 text-center text-sm text-muted-foreground sm:h-80">
            {children}
        </div>
    );
}

// Menyesuaikan tampilan peta sekali saja, agar kantor dan posisi pegawai sama-sama terlihat.
function FitOnce({ office, user }) {
    const map = useMap();
    const done = useRef(false);

    useEffect(() => {
        if (!map || !user || done.current) return;
        done.current = true;
        map.fitBounds(
            {
                north: Math.max(office.lat, user.lat),
                south: Math.min(office.lat, user.lat),
                east: Math.max(office.lng, user.lng),
                west: Math.min(office.lng, user.lng),
            },
            40
        );
        // Kalau dua titik hampir sama, fitBounds memperbesar terlalu jauh: batasi sampai zoom FOCUS_ZOOM.
        const listener = map.addListener("idle", () => {
            if (map.getZoom() > FOCUS_ZOOM) map.setZoom(FOCUS_ZOOM);
            listener.remove();
        });
    }, [map, office, user]);

    return null;
}

function MapButton({ label, children, ...props }) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            className="flex w-9 h-9 items-center justify-center rounded-md border bg-white text-slate-700 shadow-md hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-4"
            {...props}
        >
            {children}
        </button>
    );
}

// Tombol navigasi di sudut kanan atas peta: pindah ke titik kantor / ke posisi pegawai.
// MapControl memasangkannya sebagai kontrol bawaan Google, jadi klik di tombol tidak ikut menggeser peta.
function MapNavigation({ office, user }) {
    const map = useMap();

    const goTo = (point) => {
        if (!map || !point) return;
        map.panTo({ lat: point.lat, lng: point.lng });
        map.setZoom(FOCUS_ZOOM);
    };

    return (
        <MapControl position={ControlPosition.TOP_RIGHT}>
            <div className="m-2 flex flex-col gap-1">
                <MapButton label="Ke titik kantor" onClick={() => goTo(office)}>
                    <Building2Icon />
                </MapButton>
                <MapButton label="Ke posisi saya" disabled={!user} onClick={() => goTo(user)}>
                    <LocateFixedIcon />
                </MapButton>
            </div>
        </MapControl>
    );
}

export default function AttendanceMap({ office, radius, user, inside }) {
    const [authFailed, setAuthFailed] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);

    // Google memanggil fungsi global ini kalau kunci API ditolak (salah, belum ada penagihan, atau referrer tidak diizinkan).
    useEffect(() => {
        window.gm_authFailure = () => setAuthFailed(true);
        return () => {
            delete window.gm_authFailure;
        };
    }, []);

    if (!API_KEY) {
        return (
            <MapMessage>
                Peta belum aktif: isi <code className="mx-1">VITE_GOOGLE_MAPS_API_KEY</code> di file{" "}
                <code className="mx-1">.env</code> (folder frontend), lalu restart <code className="mx-1">npm run dev</code>.
                Absensi tetap bisa dipakai tanpa peta.
            </MapMessage>
        );
    }
    if (authFailed) {
        return (
            <MapMessage>
                Google Maps menolak kunci API. Periksa di Google Cloud Console: Maps JavaScript API sudah diaktifkan, akun
                penagihan terpasang, dan pembatasan website mengizinkan alamat ini.
            </MapMessage>
        );
    }
    if (loadFailed) {
        return <MapMessage>Peta gagal dimuat. Periksa koneksi internet atau pemblokir iklan, lalu muat ulang halaman.</MapMessage>;
    }

    return (
        <div className="isolate h-64 w-full overflow-hidden rounded-lg sm:h-80">
            <APIProvider apiKey={API_KEY} language="en" region="ID" onError={() => setLoadFailed(true)}>
                <GoogleMap
                    mapId={MAP_ID}
                    defaultCenter={office}
                    defaultZoom={17}
                    disableDefaultUI
                    zoomControl
                    mapTypeControl
                    clickableIcons={false}
                    style={{ width: "100%", height: "100%" }}
                >
                    {/* lingkaran radius kantor */}
                    <Circle
                        center={office}
                        radius={radius}
                        strokeColor="#16a34a"
                        strokeWeight={2}
                        fillColor="#16a34a"
                        fillOpacity={0.1}
                        clickable={false}
                    />
                    {/* lingkaran akurasi GPS, hanya saat akurasinya buruk */}
                    {user && user.accuracy > ACCURACY_WARN_METERS && (
                        <Circle
                            center={{ lat: user.lat, lng: user.lng }}
                            radius={user.accuracy}
                            strokeColor="#2563eb"
                            strokeWeight={1}
                            fillColor="#2563eb"
                            fillOpacity={0.08}
                            clickable={false}
                        />
                    )}

                    <AdvancedMarker
                        position={office}
                        anchorPoint={AdvancedMarkerAnchorPoint.CENTER}
                        title="Titik kantor"
                        clickable={false}
                        zIndex={1}
                    >
                        <div className="office-pin">
                            <Building2Icon size={18} color="#fff" />
                        </div>
                    </AdvancedMarker>

                    {user && (
                        <AdvancedMarker
                            position={{ lat: user.lat, lng: user.lng }}
                            anchorPoint={AdvancedMarkerAnchorPoint.CENTER}
                            title="Posisi kamu"
                            clickable={false}
                            zIndex={2}
                        >
                            <div className={`user-marker ${inside ? "inside" : "outside"}`}>
                                <span className="ring" />
                                <span className="core" />
                            </div>
                        </AdvancedMarker>
                    )}

                    <FitOnce office={office} user={user} />
                    <MapNavigation office={office} user={user} />
                </GoogleMap>
            </APIProvider>
        </div>
    );
}