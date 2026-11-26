package org.example.controller;

import lombok.RequiredArgsConstructor;
import org.example.dto.ArchiveResult;
import org.example.dto.AttendanceHistoryResponse;
import org.example.dto.MonthlySummaryDTO;
import org.example.exception.ApiException;
import org.example.service.AttendanceArchiveService;
import org.example.service.AttendanceService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/attendance")
@RequiredArgsConstructor
public class AdminAttendanceController {

    private final AttendanceService attendanceService;
    private final AttendanceArchiveService archiveService;

    // source=active (default): tabel aktif. source=archive: tabel arsip.
    @GetMapping
    public AttendanceHistoryResponse all(
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "active") String source) {
        return attendanceService.getAllHistory(userId, from, to, page, size, "archive".equalsIgnoreCase(source));
    }

    @GetMapping("/summary")
    public List<MonthlySummaryDTO> summary(@RequestParam String month,
                                           @RequestParam(required = false) Long userId) {
        return archiveService.getSummary(parseMonth(month), userId);
    }

    @PostMapping("/summary/rebuild")
    public Map<String, Object> rebuild(@RequestParam String month) {
        YearMonth ym = parseMonth(month);
        int employees = archiveService.rebuildMonth(ym);
        return Map.of("month", ym.toString(), "employees", employees);
    }

    @PostMapping("/archive/run")
    public ArchiveResult runArchive() {
        return archiveService.runNow();
    }

    private YearMonth parseMonth(String month) {
        try {
            return YearMonth.parse(month);
        } catch (DateTimeParseException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Format bulan harus yyyy-MM, contoh 2026-10");
        }
    }
}