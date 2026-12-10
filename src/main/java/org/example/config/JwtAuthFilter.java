package org.example.config;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.example.entity.User;
import org.example.repository.UserRepository;
import org.jspecify.annotations.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil; //Membuat variabel untuk menyimpan objek JwtUtil.
    private final UserRepository userRepository;

    public JwtAuthFilter(JwtUtil jwtUtil, UserRepository userRepository) {
        this.jwtUtil = jwtUtil;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request, @NonNull HttpServletResponse response, @NonNull FilterChain filterChain)
            throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization"); //authHeader berisi nilai bearer token. dimana ini untuk mengambil authorization header

        if (authHeader != null && authHeader.startsWith("Bearer ")) { // format Authorization: Bearer <token>
//            String token = authHeader.substring(7); //menghapus 7 karakter pertama dari header, 'Bearer '. jdi sekarang 'token' hanya menyimpan jwt nya saja.
//
//            if (jwtUtil.isTokenValid(token)) { //manggil method istokenvalid, dari JwtUtil. cukup memeriksa boolean. Intinya: Jika token valid, if mlaku. jika token ga mlaku, if iki di lewati bos.
//                String username = jwtUtil.extractUsername(token);
//                String role = jwtUtil.extractRole(token); //ambil inpo sub ama claim role ning payload jwt bos.
//
//                UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken( // class iki implementasi Authentication soko Spring Security. nggo gawe objek Authentication
//                        username, null, List.of(new SimpleGrantedAuthority("ROLE_" + role)) // constructor e ono telu parameter: principal, credentials, authorities. class iki representasikan authority atau hak akses user soko Spring Security. ROLE_ soale nganggo .hasRole("ADMIN")
//                );
//                SecurityContextHolder.getContext().setAuthentication(authToken); // nyimpen Authentication ke SecurityContext
//            }
            authenticate(authHeader.substring(7)); //dipersingkat, artinya
        }
        filterChain.doFilter(request, response); //request dilanjutkan ke filter berikutnya dalam rantai filter.
    }

    // Token yang sah secara kriptografi belum tentu masih boleh dipakai: keadaan user di database yang menentukan.
    // Kalau salah satu syarat gagal, request dibiarkan tanpa autentikasi dan akhirnya dijawab 401.
    private void authenticate(String token) {
        Claims claims;
        try {
            claims = jwtUtil.parseClaims(token);
        } catch (JwtException | IllegalArgumentException e) {
            return; // tanda tangan salah, kedaluwarsa, atau rusak
        }

        User user = userRepository.findByUsername(claims.getSubject()).orElse(null);
        if (user == null || !user.isActive() || user.getRole() == null) {
            return; // user dihapus, username berubah, akun dinonaktifkan, atau tidak punya role
        }

//      mengelola pencabutan sesi.
        Integer tokenVersion = claims.get(JwtUtil.CLAIM_VERSION, Integer.class); //Integer.class meminta nilai claim ver dan mengonversinya ke tipe Integer
        if (tokenVersion == null || tokenVersion != user.getTokenVersion()) {
            return;
            // sesi sudah dicabut (logout, ganti password/role/username)
        }

        // Role selalu dari database, bukan dari token, sehingga perubahan role langsung berlaku.
        List<SimpleGrantedAuthority> authorities =
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().getName()));
        SecurityContextHolder.getContext().setAuthentication( //Menyimpan Authentication ke SecurityContext. SecurityContextHolder = class Spring Security yang menyediakan akses ke SecurityContext
                new UsernamePasswordAuthenticationToken(user.getUsername(), null, authorities)); //ini objek yang disimpan di SecurityContext
        // constructor menerima 3 parameter: principal, credentials, authorities. class iki representasikan authority atau hak akses user soko Spring Security. ROLE_ soale nganggo .hasRole("ADMIN")
    }
}

// Perbaikan yang sekarang: Objek UsernamePasswordAuthenticationToken memang dibuat, tapi tidak disimpan ke variabel bernama authToken. Objek tersebut langsung dikirim sebagai parameter ke method setAuthentication().