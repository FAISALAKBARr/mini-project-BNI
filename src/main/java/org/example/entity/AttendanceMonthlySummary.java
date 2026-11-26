package org.example.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/** Ringkasan absensi per pegawai per bulan. Tetap ada di tabel utama walaupun baris detailnya sudah diarsipkan. */
@Entity
@Table(
        name = "attendance_monthly_summary",
        uniqueConstraints = @UniqueConstraint(name = "uk_summary_user_period", columnNames = {"user_id", "period"})
)
@Getter
@Setter
@NoArgsConstructor
public class AttendanceMonthlySummary {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "period", nullable = false, length = 7)   // "2026-10"
    private String period;

    @Column(name = "present_days", nullable = false)
    private int presentDays;

    @Column(name = "late_days", nullable = false)
    private int lateDays;

    @Column(name = "total_work_minutes", nullable = false)
    private long totalWorkMinutes;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
