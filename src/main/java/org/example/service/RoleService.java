package org.example.service;

import org.example.config.SystemRoles;
import org.example.dto.CreateRoleRequest;
import org.example.entity.Role;
import org.example.exception.ApiException;
import org.example.repository.MenuRepository;
import org.example.repository.RoleRepository;
import org.example.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class RoleService {

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private MenuRepository menuRepository;

    public List<Role> getAllRoles() {
        return roleRepository.findAll();
    }

    public Role createRole(CreateRoleRequest request) {
        String name = request.getName() == null ? "" : request.getName().trim().toUpperCase();

        if (name.length() < 3) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Nama role minimal 3 karakter");
        }
        if (roleRepository.findByName(name).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Role sudah ada");
        }

        Role role = new Role();
        role.setName(name);
        return roleRepository.save(role);
    }

    public Role updateRole(Long id, CreateRoleRequest request) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Role tidak ditemukan"));
        String name = request.getName() == null ? "" : request.getName().trim().toUpperCase();

        if (name.length() < 3){
            throw new ApiException(HttpStatus.BAD_REQUEST, "Nama role minimal 3 karakter");
        }

        roleRepository.findByName(name).ifPresent(existing -> {
            if (!existing.getId().equals(id)) {
                throw new ApiException(HttpStatus.CONFLICT,"Role sudah ada");
            }
        });

        if (SystemRoles.ADMIN.equals(role.getName()) && !SystemRoles.ADMIN.equals(name)) {
            throw new ApiException(HttpStatus.CONFLICT, "Role ADMIN adalah role sistem, namanya tidak boleh diubah");
        }

        role.setName(name);
        return roleRepository.save(role);
    }

    public void deleteRole(Long id) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Role tidak ditemukan"));

        if (SystemRoles.ADMIN.equals(role.getName())) {
            throw new ApiException(HttpStatus.CONFLICT, "Role ADMIN adalah role sistem, tidak boleh dihapus");
        }

        if (userRepository.existsByRoleId(id)) {
            throw new ApiException(HttpStatus.CONFLICT, "Role masih dipakai oleh user, tidak bisa dihapus");
        }
        if (menuRepository.existsByRoleId(id)) {
            throw new ApiException(HttpStatus.CONFLICT, "Role masih dipakai oleh menu, tidak bisa dihapus");
        }

        roleRepository.delete(role);
    }
}

//.toUpperCase() supaya nama role konsisten dengan ADMIN/STAFF yang sudah ada, apa pun huruf besar-kecil yang diketik di form nanti.
// beda dari createRole, di sini harus mengecualikan dirinya sendiri — kalau nggak, coba simpan ulang role yang sama persis tanpa ganti nama bakal selalu dianggap "duplikat", padahal itu role yang sedang diedit.
