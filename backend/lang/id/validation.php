<?php

// Pesan validasi Bahasa Indonesia (aturan yang dipakai aplikasi).
// Aturan yang belum ada di sini memakai pesan bahasa Inggris bawaan Laravel.

return [
    'accepted' => ':attribute harus disetujui.',
    'between' => [
        'numeric' => ':attribute harus antara :min dan :max.',
        'file' => ':attribute harus berukuran antara :min dan :max kilobyte.',
        'string' => ':attribute harus terdiri dari :min sampai :max karakter.',
    ],
    'boolean' => ':attribute harus bernilai true atau false.',
    'confirmed' => 'Konfirmasi :attribute tidak cocok.',
    'current_password' => 'Password saat ini salah.',
    'different' => ':attribute harus berbeda dengan :other.',
    'email' => ':attribute harus berupa alamat email yang valid.',
    'enum' => ':attribute yang dipilih tidak valid.',
    'exists' => ':attribute yang dipilih tidak ditemukan.',
    'file' => ':attribute harus berupa berkas.',
    'in' => ':attribute yang dipilih tidak valid.',
    'integer' => ':attribute harus berupa angka bulat.',
    'max' => [
        'numeric' => ':attribute tidak boleh lebih dari :max.',
        'file' => ':attribute tidak boleh lebih dari :max kilobyte.',
        'string' => ':attribute tidak boleh lebih dari :max karakter.',
    ],
    'mimes' => ':attribute harus berupa berkas bertipe: :values.',
    'mimetypes' => ':attribute harus berupa berkas bertipe: :values.',
    'min' => [
        'numeric' => ':attribute minimal :min.',
        'file' => ':attribute minimal :min kilobyte.',
        'string' => ':attribute minimal :min karakter.',
    ],
    'numeric' => ':attribute harus berupa angka.',
    'required' => ':attribute wajib diisi.',
    'required_if' => ':attribute wajib diisi jika :other adalah :value.',
    'string' => ':attribute harus berupa teks.',
    'unique' => ':attribute sudah digunakan.',
    'uploaded' => ':attribute gagal diunggah.',

    'attributes' => [
        'name' => 'nama',
        'email' => 'email',
        'password' => 'password',
        'current_password' => 'password saat ini',
        'role' => 'role',
        'is_active' => 'status aktif',
        'nim' => 'NIM',
        'nip' => 'NIP',
        'program_studi' => 'program studi',
        'fakultas' => 'fakultas',
        'angkatan' => 'angkatan',
        'no_hp' => 'nomor HP',
        'jabatan' => 'jabatan',
        'judul' => 'judul',
        'abstrak' => 'abstrak',
        'kata_kunci' => 'kata kunci',
        'jenis_karya' => 'jenis karya',
        'pembimbing' => 'pembimbing',
        'tahun' => 'tahun',
        'file' => 'berkas',
    ],
];
