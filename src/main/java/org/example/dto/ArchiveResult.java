package org.example.dto;

/** Hasil satu kali pengarsipan. */
public record ArchiveResult (String cutoff, int movedRows, int rebuiltMonths) {
}
