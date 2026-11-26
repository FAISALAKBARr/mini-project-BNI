import {Circle, CircleMarker, MapContainer, Marker, TileLayer, useMap} from "react-leaflet";
import {useEffect, useRef} from "react";
import "leaflet/dist/leaflet.css";
import "./AttendanceMap.css"
import {divIcon} from "leaflet";

// Samakan dengan attendance.max-accuracy-meters di backend. Lingkaran akurasi hanya tampil kalau lebih buruk dari ini.
const ACCURACY_WARN_METERS = 100;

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

export default function AttendanceMap({ office, radius, user, inside }) {
    return (
        <MapContainer center={[office.lat, office.lng]} zoom={17} className="isolate h-80 w-full rounded-lg">
            <TileLayer
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />
            {/* lingkaran radius kantor + titik pusat kantor */}
            <Circle center={[office.lat, office.lng]} radius={radius} pathOptions={{ color: "#16a34a", fillOpacity: 0.1 }} />
            <Marker position={[office.lat, office.lng]} icon={officeIcon} interactive={false} />
            {user && user.accuracy > ACCURACY_WARN_METERS && (
                <Circle center={[user.lat, user.lng]} radius={user.accuracy} pathOptions={{ color: "#2563eb", weight: 1, fillOpacity: 0.08 }} />
            )}
            {user && (
                <Marker position={[user.lat, user.lng]} icon={inside ? insideIcon : outsideIcon} interactive={false} />
            )}
            <FitOnce office={office} user={user} />
        </MapContainer>
    );
}