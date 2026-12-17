<?php

/*
| Konfigurasi khusus aplikasi RepoKu.
| Bagian 'eprints' diisi di Minggu 2 berdasarkan hasil eksplorasi SWORD dari Orang 1.
*/

return [

    'upload' => [
        'disk' => env('UPLOAD_DISK', 'local'),
        'max_size_mb' => (int) env('UPLOAD_MAX_SIZE_MB', 20),
        'allowed_mimes' => ['pdf'],
    ],

    'eprints' => [
        'base_url' => env('EPRINTS_BASE_URL'),                 // mis. http://eprints.local
        'sword_service_document' => env('EPRINTS_SWORD_SERVICE_DOCUMENT'), // mis. {base_url}/sword-app/servicedocument
        'sword_collection' => env('EPRINTS_SWORD_COLLECTION'), // mis. {base_url}/id/contents
        'username' => env('EPRINTS_USERNAME'),
        'password' => env('EPRINTS_PASSWORD'),
        'timeout' => (int) env('EPRINTS_TIMEOUT', 60),
        'max_attempts' => (int) env('EPRINTS_MAX_ATTEMPTS', 3),
    ],

];
