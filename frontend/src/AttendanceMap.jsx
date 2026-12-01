import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, Circle, Marker, useMap } from "react-leaflet";
import { DomEvent, divIcon } from "leaflet";
import { Building2Icon, LocateFixedIcon } from "lucide-react";
import "leaflet/dist/leaflet.css";
import "./AttendanceMap.css";

// Samakan dengan attendance.max-accuracy-meters di backend. Lingkaran akurasi hanya tampil kalau lebih buruk dari ini.
const ACCURACY_WARN_METERS = 100;
// Level zoom saat tombol navigasi ditekan (18 = tingkat gedung; radius 50 m terlihat jelas)
const FOCUS_ZOOM = 18;

// divIcon = ikon dari HTML biasa (tanpa file gambar), jadi tidak kena masalah ikon bawaan Leaflet di Vite.
// Dibuat sekali di luar komponen supaya animasinya tidak diulang dari awal setiap render.
const OFFICE_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>`;

const officeIcon = divIcon({
    className: "",
    html: `<div class="office-pin">${OFFICE_SVG}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
});

const userIcon = (cls) =>
    divIcon({
        className: "",
        html: `<div class="user-marker ${cls}"><span class="ring"></span><span class="core"></span></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
    });
const insideIcon = userIcon("inside");
const outsideIcon = userIcon("outside");

// Menyesuaikan tampilan peta sekali saja, agar kantor dan posisi pegawai sama-sama terlihat.
function FitOnce({ office, user }) {
    const map = useMap();
    const done = useRef(false);

    useEffect(() => {
        if (user && !done.current) {
            done.current = true;
            map.fitBounds(
                [[office.lat, office.lng], [user.lat, user.lng]],
                { padding: [40, 40], maxZoom: 18 }
            );
        }
    }, [map, office, user]);

    return null;
}

// Leaflet hanya tahu jendela berubah ukuran, bukan wadah petanya. Saat sidebar dibuka/ditutup atau layar
// dikecilkan, ukuran wadah berubah tanpa resize jendela, jadi dipantau di sini supaya peta tidak menyisakan area abu-abu.
function AutoResize() {
    const map = useMap();

    useEffect(() => {
        const observer = new ResizeObserver(() => map.invalidateSize());
        observer.observe(map.getContainer());
        return () => observer.disconnect();
    }, [map]);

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

// Tombol navigasi di sudut kanan atas peta: lompat ke titik kantor / ke posisi pegawai.
function MapNavigation({ office, user }) {
    const map = useMap();
    const box = useRef(null);

    // Supaya menekan/menarik di atas tombol tidak ikut menggeser atau men-zoom peta
    useEffect(() => {
        DomEvent.disableClickPropagation(box.current);
        DomEvent.disableScrollPropagation(box.current);
    }, []);

    const flyTo = (point) => map.flyTo([point.lat, point.lng], FOCUS_ZOOM, { duration: 0.6 });

    return (
        <div ref={box} className="absolute top-2 right-3 z-1000 flex flex-col gap-1">
            <MapButton label="Ke titik kantor" onClick={() => flyTo(office)}>
                <Building2Icon />
            </MapButton>
            <MapButton label="Ke posisi saya" disabled={!user} onClick={() => flyTo(user)}>
                <LocateFixedIcon />
            </MapButton>
        </div>
    );
}

export default function AttendanceMap({ office, radius, user, inside }) {
    return (
        <MapContainer center={[office.lat, office.lng]} zoom={17} className="isolate h-64 w-full rounded-lg sm:h-80">
            <TileLayer
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />
            <Circle center={[office.lat, office.lng]} radius={radius} pathOptions={{ color: "#16a34a", fillOpacity: 0.1 }} />
            <Marker position={[office.lat, office.lng]} icon={officeIcon} interactive={false} />
            {user && user.accuracy > ACCURACY_WARN_METERS && (
                <Circle center={[user.lat, user.lng]} radius={user.accuracy} pathOptions={{ color: "#2563eb", weight: 1, fillOpacity: 0.08 }} />
            )}
            {user && (
                <Marker position={[user.lat, user.lng]} icon={inside ? insideIcon : outsideIcon} interactive={false} />
            )}
            <FitOnce office={office} user={user} />
            <AutoResize />
            <MapNavigation office={office} user={user} />
        </MapContainer>
    );
}