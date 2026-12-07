package org.example.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.ColumnDefault;

@Entity
@Table(name = "users")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) //PK. db auto generate.
    private Long id;

    @Column(nullable = false, unique = true)
    private String username;

    @Column(nullable = false)
    private String password;

    // Akun aktif? Akun nonaktif tidak bisa login dan token lamanya langsung ditolak.
    @Column(name = "active", nullable = false)
    @ColumnDefault("true")
    private boolean active = true;

    // Nomor sesi. Dinaikkan setiap sesi harus dicabut; token dengan nomor lama ditolak.
    @Column(name = "token_version", nullable = false)
    @ColumnDefault("0")
    private int tokenVersion = 0;

    @ManyToOne
    @JoinColumn(name = "role_id")
    private Role role;
}
