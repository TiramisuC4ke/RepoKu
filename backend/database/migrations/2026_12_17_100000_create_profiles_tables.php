<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1:1 dengan users ber-role mahasiswa
        Schema::create('mahasiswa_profiles', function (Blueprint $table) {
            $table->foreignId('user_id')->primary()
                ->constrained('users')->cascadeOnUpdate()->cascadeOnDelete();
            $table->string('nim', 20)->unique();
            $table->string('program_studi', 100);
            $table->string('fakultas', 100);
            $table->unsignedSmallInteger('angkatan');
            $table->string('no_hp', 20)->nullable();
            $table->timestamps();
        });

        // 1:1 dengan users ber-role admin
        Schema::create('admin_profiles', function (Blueprint $table) {
            $table->foreignId('user_id')->primary()
                ->constrained('users')->cascadeOnUpdate()->cascadeOnDelete();
            $table->string('nip', 30)->nullable()->unique();
            $table->string('jabatan', 100)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_profiles');
        Schema::dropIfExists('mahasiswa_profiles');
    }
};
