package org.example.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SetActiveRequest {
    // Boolean (bukan boolean): kalau field tidak dikirim nilainya null dan ditolak,
    // bukan diam-diam dianggap false (yang akan menonaktifkan akun tanpa disengaja).
    private Boolean active;
}
