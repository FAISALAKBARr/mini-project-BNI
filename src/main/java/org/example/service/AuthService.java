package org.example.service;

import org.example.config.JwtUtil;
import org.example.dto.LoginRequest;
import org.example.dto.LoginResponse;
import org.example.entity.User;
import org.example.exception.ApiException;
import org.example.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.util.Locale;


@Service
public class AuthService {

    private static final String BAD_CREDENTIALS = "Username atau password salah";
    private static final int MAX_KEY_LENGTH = 100;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private LoginThrottle loginThrottle;

    // Batas per username ketat. Batas per IP sengaja lebih longgar: di jaringan kantor banyak pegawai bisa
    // berbagi satu IP, jadi beberapa salah ketik dari orang berbeda tidak boleh langsung mengunci semuanya.
    @Value("${security.login.max-failures:5}")
    private int maxFailuresPerUser;

    @Value("${security.login.ip-max-failures:20}")
    private int maxFailuresPerIp;

    public LoginResponse login(LoginRequest request, String clientIp) {
        String userKey = "user:" + normalize(request.getUsername());
        String ipKey = "ip:" + clientIp;

//        Optional<User> userOpt =userRepository.findByUsername(request.getUsername());
//
//        if (userOpt.isEmpty()) {
//            throw new ApiException(HttpStatus.UNAUTHORIZED, "Username tidak ditemukan"); //enum dari Spring yang merepresentasikan HTTP status code
//        }

        // 1. Sedang dikunci? Tolak SEBELUM memeriksa password, supaya penyerang tidak mendapat petunjuk apa pun.
        Duration remaining = longer(loginThrottle.lockRemaining(userKey), loginThrottle.lockRemaining(ipKey));
        if (!remaining.isZero()) {
            long minutes = Math.max(1, (remaining.toSeconds() + 59) / 60);
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "Terlalu banyak percobaan login. Coba lagi dalam " + minutes + " menit");
        }

        // 2. Periksa kredensial. Satu pesan yang sama untuk "username tidak ada" dan "password salah",
        //    supaya penyerang tidak bisa menebak username mana yang terdaftar.
        User user = null;
        if (request.getUsername() != null && request.getPassword() != null) {
            user = userRepository.findByUsername(request.getUsername())
                    .filter(u -> passwordEncoder.matches(request.getPassword(), u.getPassword()))
                    .orElse(null);
        }
        if (user == null) {
            loginThrottle.recordFailure(userKey, maxFailuresPerUser);
            loginThrottle.recordFailure(ipKey, maxFailuresPerIp);
            throw new ApiException(HttpStatus.UNAUTHORIZED, BAD_CREDENTIALS);
        }

//        if (request.getUsername() == null || request.getPassword() == null) {
//            throw new ApiException(HttpStatus.UNAUTHORIZED, BAD_CREDENTIALS);
//        }

        // Password benar: hitungan gagal untuk username ini dihapus. Hitungan IP sengaja TIDAK dihapus,
        // supaya penyerang tidak bisa mereset batasnya dengan login ke akunnya sendiri di sela-sela serangan.
        loginThrottle.recordSuccess(userKey);

        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Akun dinonaktifkan. Hubungi admin");
        }

        String token = jwtUtil.generateToken(user.getUsername(), user.getRole().getName(), user.getTokenVersion());

        return new LoginResponse(user.getUsername(), user.getRole().getId(), user.getRole().getName(), token, "Login berhasil");
    }

//        User user = userOpt.get();

//        // Sementara perbandingan teks biasaa, nanti diganti ama BCrypt.matches() pas masuk Spring Security
//        if (!user.getPassword().equals(request.getPassword())) {
//            throw new RuntimeException("Password salah bor");
//        }

//        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
//            throw new ApiException(HttpStatus.UNAUTHORIZED, "Password salah");
//        }
//
//        String token = jwtUtil.generateToken(user.getUsername(), user.getRole().getName());
//
//        return new LoginResponse(user.getUsername(), user.getRole().getId(), user.getRole().getName(), token,"Login Berhasil bor");
//    }
        // Satu pesan yang sama untuk "username tidak ada" dan "password salah",
        // supaya penyerang tidak bisa menebak username mana yang terdaftar.
//        User user = userRepository.findByUsername(request.getUsername())
//                .filter(u -> passwordEncoder.matches(request.getPassword(), u.getPassword()))
//                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, BAD_CREDENTIALS));
//
//        if (!user.isActive()) {
//            throw new ApiException(HttpStatus.FORBIDDEN, "Akun dinonaktifkan. Hubungi admin");
//        }
//
//        String token = jwtUtil.generateToken(user.getUsername(), user.getRole().getName(), user.getTokenVersion());
//
//        return new LoginResponse(user.getUsername(), user.getRole().getId(), user.getRole().getName(), token, "Login berhasil");
//    }

//    /** Mencabut semua token milik user: nomor sesinya dinaikkan, jadi token lama langsung ditolak. */
    @Transactional
    public void logout(String username) {
        userRepository.findByUsername(username)
                .ifPresent(u -> u.setTokenVersion(u.getTokenVersion() + 1));
    }

    // Huruf besar/kecil dan spasi tidak boleh dipakai untuk menghindari batas; panjangnya dibatasi agar memori aman.
    private static String normalize(String username) {
        if (username == null) {
            return "";
        }
        String s = username.trim().toLowerCase(Locale.ROOT);
        return s.length() > MAX_KEY_LENGTH ? s.substring(0, MAX_KEY_LENGTH) : s;
    }

    private static Duration longer(Duration a, Duration b) {
        return a.compareTo(b) >= 0 ? a : b;
    }
}
