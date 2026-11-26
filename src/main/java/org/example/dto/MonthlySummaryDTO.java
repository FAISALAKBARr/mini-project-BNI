package org.example.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class MonthlySummaryDTO {
    private Long userId;
    private String username;
    private String period;  // "2026-10"
    private int presentDays;
    private int lateDays;
    private long totalWorkMinutes;
    private String updatedAt;  // kapan rekap ini terakhir dibangun
}
