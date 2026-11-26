package org.example.repository;

import org.example.entity.AttendanceArchive;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;

public interface AttendanceArchiveRepository extends JpaRepository<AttendanceArchive, Long> {

     boolean existsByUserId(Long userId);

     @EntityGraph(attributePaths = "user")
     Page<AttendanceArchive> findByWorkDateBetween(LocalDate from, LocalDate to, Pageable pageable);

     @EntityGraph(attributePaths = "user")
     Page<AttendanceArchive> findByUserIdAndWorkDateBetween(Long userId, LocalDate from, LocalDate to, Pageable pageable);

     @Query("select sum(a.workMinutes) from AttendanceArchive a where a.workDate between :startDate and :endDate")
     Long sumWorkMinutes(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

     @Query("select sum(a.workMinutes) from AttendanceArchive a "
             + "where a.user.id = :userId and a.workDate between :startDate and :endDate")
     Long sumWorkMinutesByUser(@Param("userId") Long userId,
                               @Param("startDate") LocalDate startDate,
                               @Param("endDate") LocalDate endDate);

     // Menyalin semua baris lama dari tabel aktif ke arsip dengan satu perintah SQL.
     @Modifying
     @Query(value = """
            INSERT INTO attendances_archive
                (id, user_id, work_date, check_in_at, check_in_lat, check_in_lng, check_in_distance_m,
                 check_in_status, check_out_at, check_out_lat, check_out_lng, check_out_distance_m,
                 work_minutes, archived_at)
            SELECT id, user_id, work_date, check_in_at, check_in_lat, check_in_lng, check_in_distance_m,
                   check_in_status, check_out_at, check_out_lat, check_out_lng, check_out_distance_m,
                   work_minutes, now()
            FROM attendances
            WHERE work_date < :cutoff
            """, nativeQuery = true)
     int copyOlderThan(@Param("cutoff") LocalDate cutoff);
}
