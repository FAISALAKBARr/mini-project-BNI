package org.example.repository;

import org.example.entity.AttendanceMonthlySummary;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface AttendanceSummaryRepository extends JpaRepository<AttendanceMonthlySummary, Long> {

    boolean existsByUserId(Long userId);

    @EntityGraph(attributePaths = "user")
    List<AttendanceMonthlySummary> findByPeriodOrderByUserUsername(String period);

    @EntityGraph(attributePaths = "user")
    List<AttendanceMonthlySummary> findByPeriodAndUserId(String period, Long userId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from AttendanceMonthlySummary s where s.period = :period")
    int deleteByPeriod(@Param("period") String period);

    // Menghitung ringkasan dari tabel aktif DAN arsip sekaligus.
    // Kolom hasil: user_id, jumlah hari hadir, jumlah hari terlambat, total menit kerja.
    @Query(value = """
            SELECT t.user_id,
                   count(*),
                   sum(CASE WHEN t.check_in_status = 'LATE' THEN 1 ELSE 0 END),
                   coalesce(sum(t.work_minutes), 0)
            FROM (
                SELECT user_id, check_in_status, work_minutes, work_date FROM attendances
                UNION ALL
                SELECT user_id, check_in_status, work_minutes, work_date FROM attendances_archive
            ) t
            WHERE t.work_date BETWEEN :startDate AND :endDate
            GROUP BY t.user_id
            """, nativeQuery = true)
    List<Object[]> aggregateAllSources(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);
}
