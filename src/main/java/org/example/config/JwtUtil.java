package org.example.config;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Date;

@Component
public class JwtUtil {

    public static final String CLAIM_ROLE = "role";
    public static final String CLAIM_VERSION = "ver";
    private static final long EXPIRATION_MS = 1000 * 60 * 60; //1 jam
    private static final int MIN_SECRET_BYTES = 32;            // HS256 butuh minimal 256 bit

    @Value("${jwt.secret}")
    private String secretKeyString; //JWT membutuhkan secret key untuk membuat dan memverifikasi tanda tangan digital token.

    // Aplikasi menolak start kalau secret kosong atau terlalu pendek, daripada diam-diam memakai kunci yang lemah.
    @PostConstruct
    void validateSecret() {
        if (secretKeyString == null || secretKeyString.getBytes().length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("jwt.secret wajib diisi minimal " + MIN_SECRET_BYTES
                    + " karakter. Di produksi isi lewat environment variable JWT_SECRET.");
        }
    }

    private SecretKey getSigningKey() {
        return Keys.hmacShaKeyFor(secretKeyString.getBytes());
    } //mengubah String menjadi array byte (getBytes()), lalu ubah ke objek SecretKey (Keys.hmacShaKeyFor()).

//    /**
//     * @param tokenVersion nomor sesi user saat ini (kolom users.token_version). Kalau nomor itu dinaikkan di database,
//     *                     semua token yang membawa nomor lama otomatis ditolak oleh JwtAuthFilter.
//     */
    public String generateToken(String username, String role, int tokenVersion) {
        return Jwts.builder()
                .setSubject(username) //default subject claim standar JWT
                .claim(CLAIM_ROLE, role) // subject claim tambahan yang didefinisikan sendiri pake "claim". hak akses SELALU dibaca dari database
                .claim(CLAIM_VERSION, tokenVersion)
                .setIssuedAt(new Date()) // Waktu ketika token dibuat. new Date() menghasil objek tanggal dan waktu bray.
                .setExpiration(new Date(System.currentTimeMillis() + EXPIRATION_MS))
                .signWith(getSigningKey()) //Memberikan tanda tangan digital pada token menggunakan secret key yang dihitung dengan HMAC.
                .compact(); // Menyelesaikan proses pembuatan JWT dan menghasilkan token (String).
    }

//    Memverifikasi dan membaca JWT, yakni Memeriksa tanda tangan dan masa berlaku (expiration), lalu mengembalikan isi token. Melempar JwtException kalau tidak sah.
    public Claims parseClaims(String token) {
        return Jwts.parserBuilder().setSigningKey(getSigningKey()).build().parseClaimsJws(token).getBody();
    }

//    public boolean isTokenValid(String token) {
//        try {
//            Jwts.parserBuilder().setSigningKey(getSigningKey()).build().parseClaimsJws(token);
//            return true;
//        } catch (Exception e){
//            return false;
//        }
//    }

    public boolean isTokenValid(String token) {
        try {
            parseClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

//    public String extractUsername(String token) {
//        return extractClaims(token).getSubject();
//    } //ambil username yang disimpan dalam JWT

    public String extractUsername(String token) {
        return parseClaims(token).getSubject();
    } //ambil username yang disimpan dalam JWT

//    public String extractRole(String token){
//        return extractClaims(token).get("role", String.class);
//    }
//
//    private Claims extractClaims(String token) {
//        return Jwts.parserBuilder().setSigningKey(getSigningKey()).build().parseClaimsJws(token).getBody();
//    } //helper untuk mengambil seluruh payload JWT setelah token berhasil diparse dan diverifikasi.

    public String extractRole(String token) {
        return parseClaims(token).get(CLAIM_ROLE, String.class);
    }
}
