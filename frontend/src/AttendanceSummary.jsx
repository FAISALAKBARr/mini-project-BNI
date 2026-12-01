import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const API = "http://localhost:8080/api/admin/attendance";

const formatDuration = (minutes) => `${Math.floor(minutes / 60)} jam ${minutes % 60} menit`;
const currentMonth = () => new Date().toLocaleDateString("en-CA").substring(0, 7); // "2026-10"

function AttendanceSummary({ user }) {
    const [month, setMonth] = useState(currentMonth());
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [info, setInfo] = useState("");

    const load = useCallback(() => {
        setLoading(true);
        fetch(`${API}/summary?month=${month}`, { headers: { Authorization: `Bearer ${user.token}` } })
            .then(async (res) => {
                if (res.status === 403) throw new Error("Halaman ini hanya untuk ADMIN.");
                if (res.status === 401) throw new Error("Sesi login berakhir. Silahkan login ulang.");
                if (!res.ok) throw new Error((await res.text()) || "Gagal memuat rekap.");
                return res.json();
            })
            .then((data) => {
                // console.log("Data rekap absensi:", JSON.stringify(data, null, 2));
                setRows(data);
                setError("");
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, [month, user.token]);

    useEffect(() => {
        load();
    }, [load]);

    // Membangun ulang rekap bulan terpilih dari data aktif + arsip. Aman diulang.
    const rebuild = async () => {
        setInfo("");
        setError("");
        try {
            const res = await fetch(`${API}/summary/rebuild?month=${month}`, {
                method: "POST",
                headers: { Authorization: `Bearer ${user.token}` },
            });
            if (!res.ok) {
                setError((await res.text()) || "Gagal membangun ulang rekap.");
                return;
            }
            setInfo("Rekap berhasil dibangun ulang dari data aktif dan arsip.");
            load();
        } catch {
            setError("Tidak bisa terhubung ke server");
        }
    };

    return (
        <div className="flex flex-col gap-6">
            <Card>
                <CardHeader>
                    <CardTitle>Rekap Absensi Bulanan</CardTitle>
                    <CardDescription>
                        Ringkasan per pegawai. Tetap tersedia walaupun baris detailnya sudah dipindahkan ke arsip.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="sum-month">Bulan</Label>
                            <Input id="sum-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
                        </div>
                        <Button variant="outline" onClick={rebuild} disabled={!month}>Bangun ulang rekap bulan ini</Button>
                    </div>
                    {info && <p className="text-sm text-green-600">{info}</p>}
                    {error && <p className="text-sm text-destructive">{error}</p>}
                </CardContent>
            </Card>

            <Card>
                <CardContent className="pt-6">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Pegawai</TableHead>
                                <TableHead>Hari hadir</TableHead>
                                <TableHead>Hari terlambat</TableHead>
                                <TableHead>Total jam kerja</TableHead>
                                <TableHead>Diperbarui</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {!loading && rows.length === 0 && !error && (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                                        Belum ada rekap untuk bulan ini. Rekap dibuat otomatis tiap malam, atau klik "Bangun ulang rekap".
                                    </TableCell>
                                </TableRow>
                            )}
                            {rows.map((r) => (
                                <TableRow key={`${r.userId}-${r.period}`}>
                                    <TableCell>{r.username}</TableCell>
                                    <TableCell>{r.presentDays}</TableCell>
                                    <TableCell>{r.lateDays}</TableCell>
                                    <TableCell>{formatDuration(r.totalWorkMinutes)}</TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {r.updatedAt.substring(0, 16).replace("T", " ")}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}

export default AttendanceSummary;