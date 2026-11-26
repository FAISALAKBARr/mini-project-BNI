package org.example.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.example.config.AttendanceProperties;
import org.example.dto.ArchiveResult;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;

/** Job terjadwal: tiap malam merapikan rekap bulanan lalu memindahkan data lama ke arsip. */
@Slf4j
@Component
@RequiredArgsConstructor
public class AttendanceArchiveJob {

    private final AttendanceArchiveService archiveService;
    private final AttendanceProperties props;
    private final Clock clock;

    @Scheduled(cron = "${attendance.archive.cron}", zone = "${attendance.timezone}")
    public void run() {
        if (!props.getArchive().isEnabled()) {
            return;
        }
        try {
            // Rekap bulan berjalan dan bulan lalu diperbarui tiap malam, karena datanya masih bisa bertambah.
            YearMonth thisMonth = YearMonth.from(LocalDate.now(clock));
            archiveService.rebuildMonth(thisMonth);
            archiveService.rebuildMonth(thisMonth.minusMonths(1));

            ArchiveResult result = archiveService.runNow();
            log.info("Pengarsipan selesai: {} baris dipindahkan (batas {}), {} bulan direkap ulang",
                    result.movedRows(), result.cutoff(), result.rebuiltMonths());
        } catch (Exception e) {
            log.error("Pengarsipan gagal, tidak ada data yang berubah", e);
        }
    }
}
