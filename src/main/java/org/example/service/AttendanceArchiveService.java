package org.example.service;

import lombok.RequiredArgsConstructor;
import org.example.config.AttendanceProperties;
import org.example.dto.ArchiveResult;
import org.example.dto.MonthlySummaryDTO;
import org.example.entity.AttendanceMonthlySummary;
import org.example.repository.AttendanceArchiveRepository;
import org.example.repository.AttendanceRepository;
import org.example.repository.AttendanceSummaryRepository;
import org.example.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AttendanceArchiveService {

    private final AttendanceRepository attendanceRepository;
    private final AttendanceArchiveRepository archiveRepository;
    private final AttendanceSummaryRepository summaryRepository;
    private final UserRepository userRepository;
    private final AttendanceProperties props;
    private final Clock clock;

    /** Baris dengan work_date SEBELUM tanggal ini dipindahkan ke arsip: tanggal 1 bulan berjalan dikurangi N bulan. */
    public LocalDate cutoffFor(LocalDate today) {
        return today.withDayOfMonth(1).minusMonths(props.getArchive().getRetentionMonths());
    }

    /** Membangun ulang rekap satu bulan dari SEMUA sumber (aktif + arsip). Aman dijalankan berulang. */
    @Transactional
    public int rebuildMonth(YearMonth month) {
        String period = month.toString();
        List<Object[]> rows = summaryRepository.aggregateAllSources(month.atDay(1), month.atEndOfMonth());

        summaryRepository.deleteByPeriod(period);
        Instant now = Instant.now(clock);
        for (Object[] row : rows) {
            AttendanceMonthlySummary summary = new AttendanceMonthlySummary();
            summary.setUser(userRepository.getReferenceById(((Number) row[0]).longValue()));
            summary.setPeriod(period);
            summary.setPresentDays(((Number) row[1]).intValue());
            summary.setLateDays(((Number) row[2]).intValue());
            summary.setTotalWorkMinutes(((Number) row[3]).intValue());
            summary.setUpdatedAt(now);
            summaryRepository.save(summary);
        }
        return rows.size();
    }

    /**
     * Memindahkan baris absensi lama ke arsip.
     * Satu transaksi: rekap bulan-bulan terkait dibangun dulu, lalu baris disalin dan dihapus.
     * Kalau ada yang gagal atau jumlah baris tidak cocok, semuanya dibatalkan (rollback).
     */
    @Transactional
    public ArchiveResult archiveOlderThan(LocalDate cutoff){
        Set<YearMonth> months = new TreeSet<>();
        for (LocalDate date : attendanceRepository.findDistinctWorkDatesBefore(cutoff)) {
            months.add(YearMonth.from(date));
        }
        for (YearMonth month : months) {
            rebuildMonth(month);
        }

        int copied = archiveRepository.copyOlderThan(cutoff);
        int deleted = attendanceRepository.deleteOlderThan(cutoff);
        if (copied != deleted) {
            throw new IllegalStateException("Pengarsipan dibatalkan: " + copied
                    + " baris disalin, tetapi " + deleted + " baris dihapus");
        }
        return new ArchiveResult(cutoff.toString(), copied, months.size());
    }

    /** Pintu masuk untuk job terjadwal dan tombol manual admin. */
    @Transactional
    public ArchiveResult runNow() {
        return archiveOlderThan(cutoffFor(LocalDate.now(clock)));
    }

    @Transactional(readOnly = true)
    public List<MonthlySummaryDTO> getSummary(YearMonth month, Long userId) {
        String period = month.toString();
        List<AttendanceMonthlySummary> rows = (userId == null)
                ? summaryRepository.findByPeriodOrderByUserUsername(period)
                : summaryRepository.findByPeriodAndUserId(period, userId);

        return rows.stream()
                .map(s -> new MonthlySummaryDTO(
                        s.getUser().getId(),
                        s.getUser().getUsername(),
                        s.getPeriod(),
                        s.getPresentDays(),
                        s.getLateDays(),
                        s.getTotalWorkMinutes(),
                        s.getUpdatedAt().atZone(clock.getZone()).format(DateTimeFormatter.ISO_OFFSET_DATE_TIME)))
                .collect(Collectors.toList());
    }
}
