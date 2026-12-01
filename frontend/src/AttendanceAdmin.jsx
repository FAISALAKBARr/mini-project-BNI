import {useEffect, useState} from "react";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "@/components/ui/table.jsx";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card.jsx";
import {Label} from "@/components/ui/label.jsx";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select.jsx";
import {Input} from "@/components/ui/input.jsx";
import {Badge} from "@/components/ui/badge";
import {Button} from "@/components/ui/button.jsx";

const API = "http://localhost:8080/api";
const PAGE_SIZE = 20;

// Backend mengirim waktu dalam zona kantor ("2026-10-05T08:10:00+07:00"), jadi bagian teksnya bisa diambil langsung.
const hhmm = (iso) => ( iso ? iso.substring(11, 16) : "-");
const formatDuration = (minutes) => `${Math.floor(minutes / 60)} jam ${minutes % 60} menit`;

// Tanggal lokal browser dalam format yyyy-MM-dd
const toIsoDate = (d) => d.toLocaleDateString("en-CA");
const daysAgo = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return toIsoDate(d);
};

const monthStart = () => {
    const d =new Date();
    return toIsoDate(new Date(d.getFullYear(), d.getMonth(), 1));
};

function AttendanceAdmin({ user }) {
    const [employees, setEmployees] = useState([]);
    const [draft, setDraft] = useState({userId: "all", from: daysAgo(29), to: daysAgo(0)}); //isian form
    const [applied, setApplied] = useState(draft);
    // filter yang sedang dipakai
    const [page, setPage] = useState(0);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Daftar pegawai untuk filter (hanya sekali)
    useEffect(() => {
        fetch(`${API}/users`, {
            headers: {Authorization: `Bearer ${user.token}`}
        })
            .then((res) => (res.ok ? res.json() : []))
            .then(setEmployees)
            .catch(() => setEmployees([]));
    }, [user.token]);

    // Data absensi: dimuat ulang tiap filter diterapkan atau halaman berganti
    useEffect(() => {
        const params = new URLSearchParams({from: applied.from, to: applied.to, page, size: PAGE_SIZE});
        if (applied.userId !== "all") params.set("userId", applied.userId);
        params.set("source", applied.source);

        setLoading(true);
        fetch(`${API}/admin/attendance?${params}`, {headers: {Authorization: `Bearer ${user.token}`}})
            .then(async (res) => {
                if (res.status === 403) throw new Error("Halaman ini hanya untuk ADMIN.");
                if (res.status === 401) throw new Error("Sesi login berakhir. Silahkan login ulang.");
                if (!res.ok) throw new Error((await res.text()) || "Gagal memuat data absensi.");
                return res.json();
            })
            .then((json) => {
                setData(json);
                setError("");
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, [applied, page, user.token]);

    const apply = () => {
        setPage(0);
        setApplied(draft);
    };
    const setRange = (from, to) => {
        const next = {...draft, from, to};
        setDraft(next);
        setPage(0);
        setApplied(next);
    };

    if (error && !data) return <p className="text-sm text-destructive">{error}</p>;

    return (
        <div className="flex flex-col gap-6">
            <Card>
                <CardHeader>
                    <CardTitle>Data Absensi</CardTitle>
                    <CardDescription>Riwayat absensi seluruh pegawai. Rentang maksimal 366 hari per pencarian.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                    <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
                        <div className="flex flex-col gap-2">
                            <Label>Pegawai</Label>
                            <Select value={draft.userId} onValueChange={(v) => setDraft({ ...draft, userId: v })}>
                                <SelectTrigger className="w-full sm:w-48">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua pegawai</SelectItem>
                                    {employees.map((e) => (
                                        <SelectItem key={e.id} value={String(e.id)}>{e.username}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col gap-2">
                            <Label>Sumber data</Label>
                            <Select value={draft.source} onValueChange={(v) => setDraft({ ...draft, source: v })}>
                                <SelectTrigger className="w-full sm:w-40">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="active">Data aktif</SelectItem>
                                    <SelectItem value="archive">Arsip</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="att-from">Dari tanggal</Label>
                            <Input id="att-from" type="date" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
                        </div>
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="att-to">Sampai tanggal</Label>
                            <Input id="att-to" type="date" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
                        </div>
                        <Button onClick={apply} disabled={!draft.from || !draft.to}>Terapkan</Button>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => setRange(daysAgo(29), daysAgo(0))}>30 hari terakhir</Button>
                        <Button variant="outline" size="sm" onClick={() => setRange(monthStart(), daysAgo(0))}>Bulan ini</Button>
                    </div>
                    {error && <p className="text-sm text-destructive">{error}</p>}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Hasil</CardTitle>
                    <CardDescription>
                        {data
                            ? `${applied.source === "archive" ? "Arsip" : "Data aktif"}: ${data.totalElements} catatan. Total jam kerja seluruh rentang: ${formatDuration(data.totalWorkMinutes)}`
                            : "Memuat..."}
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Tanggal</TableHead>
                                <TableHead>Pegawai</TableHead>
                                <TableHead>Check-in</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Dihitung mulai</TableHead>
                                <TableHead>Check-out</TableHead>
                                <TableHead>Jarak masuk / keluar</TableHead>
                                <TableHead className="text-right">Total jam kerja</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data && data.content.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center text-muted-foreground">
                                        Tidak ada data pada rentang ini.
                                    </TableCell>
                                </TableRow>
                            )}
                            {data && data.content.map((a) => (
                                <TableRow key={a.id}>
                                    <TableCell>{a.workDate}</TableCell>
                                    <TableCell>{a.username}</TableCell>
                                    <TableCell>{hhmm(a.checkInAt)}</TableCell>
                                    <TableCell>
                                        <Badge variant={a.checkInStatus === "LATE" ? "destructive" : "ijo"}>
                                            {a.checkInStatus === "LATE" ? "Terlambat" : "Tepat waktu"}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>{hhmm(a.countedFromAt)}</TableCell>
                                    <TableCell>{a.checkOutAt ? hhmm(a.checkOutAt) : <span className="text-muted-foreground">Belum</span>}</TableCell>
                                    <TableCell>
                                        {a.checkInDistanceMeters ?? "-"} m / {a.checkOutDistanceMeters != null ? `${a.checkOutDistanceMeters} m` : "-"}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {a.workMinutes != null ? formatDuration(a.workMinutes) : "-"}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>

                    <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">
                            {data ? `Halaman ${data.page + 1} dari ${Math.max(data.totalPages, 1)}` : ""}
                            {loading && " (memuat...)"}
                        </span>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" disabled={page === 0 || loading} onClick={() => setPage(page - 1)}>
                                Sebelumnya
                            </Button>
                            <Button variant="outline" size="sm" disabled={!data || page + 1 >= data.totalPages || loading} onClick={() => setPage(page + 1)}>
                                Berikutnya
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

export default AttendanceAdmin;