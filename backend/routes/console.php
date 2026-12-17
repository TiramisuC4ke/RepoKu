<?php

use Illuminate\Support\Facades\Schedule;

// Hapus token login yang sudah kedaluwarsa lebih dari 24 jam.
Schedule::command('sanctum:prune-expired --hours=24')->daily();
