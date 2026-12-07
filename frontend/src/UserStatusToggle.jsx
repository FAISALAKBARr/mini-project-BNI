import {useState} from "react";
import {Button} from "@/components/ui/button.jsx";

const API = "/api/users"

// Tombol aktifkan/nonaktifkan akun. Aksi ini bisa dibalik, jadi tanpa dialog konfirmasi.
// - target    : user (objek dari daftar) yang akan diubah statusnya
// - onChanged : dipanggil dengan data user terbaru dari server
// - onError   : dipanggil dengan pesan galat (atau "" untuk menghapus pesan lama)
function UserStatusToggle({ target, token, onChanged, onError }) {
    const [busy, setBusy] = useState(false);

    const toggle = async () => {
        setBusy(true);
        onError("");
        try {
            const res = await fetch(`${API}/${target.id}/active`,{
                method: "PUT",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
                body: JSON.stringify({ active: !target.active }),
            });
            if (!res.ok) {
                onError((await res.text()) || "Gagal mengubah status user");
                return;
            }
            onChanged(await res.json());
        } catch {
            onError("Tidak bisa terhubung ke server");
        } finally {
            setBusy(false);
        }
    };

    return(
        <Button variant="outline" size="sm" disabled={busy} onClick={toggle}>
            {target.active ? "Nonaktifkan" : "Aktifkan"}
        </Button>
    );
}

export default UserStatusToggle;