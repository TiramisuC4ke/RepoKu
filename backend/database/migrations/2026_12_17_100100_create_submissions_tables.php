<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('submissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('mahasiswa_id')
                ->constrained('users')->cascadeOnUpdate()->restrictOnDelete();

            // Metadata karya
            $table->string('judul');
            $table->text('abstrak')->nullable();
            $table->string('kata_kunci')->nullable();
            $table->enum('jenis_karya', ['skripsi', 'tesis', 'disertasi', 'artikel', 'laporan', 'lainnya'])
                ->default('skripsi');
            $table->string('pembimbing', 150)->nullable();
            $table->unsignedSmallInteger('tahun');

            // Status di aplikasi (lihat App\Enums\SubmissionStatus)
            $table->enum('status', ['draft', 'diajukan', 'revisi', 'disetujui', 'ditolak', 'dipublikasikan'])
                ->default('draft')->index();
            $table->text('catatan_admin')->nullable();
            $table->foreignId('reviewed_by')->nullable()
                ->constrained('users')->cascadeOnUpdate()->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamp('submitted_at')->nullable();

            // Integrasi EPrints / SWORD (lihat App\Enums\SwordStatus)
            $table->uuid('deposit_key')->unique();        // kunci anti-pengiriman ganda
            $table->unsignedInteger('eprint_id')->nullable()->unique();
            $table->string('eprint_status', 20)->nullable(); // inbox | buffer | archive | deletion
            $table->string('sword_edit_iri', 500)->nullable();
            $table->enum('sword_status', ['belum_dikirim', 'mengirim', 'terkirim', 'gagal'])
                ->default('belum_dikirim')->index();
            $table->unsignedTinyInteger('sword_attempts')->default(0);
            $table->text('sword_last_error')->nullable();
            $table->timestamp('sword_deposited_at')->nullable();
            $table->timestamp('eprint_synced_at')->nullable();

            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('submission_files', function (Blueprint $table) {
            $table->id();
            $table->foreignId('submission_id')
                ->constrained()->cascadeOnUpdate()->cascadeOnDelete();
            $table->enum('file_type', ['naskah_lengkap', 'abstrak', 'lampiran', 'surat_pernyataan', 'lainnya'])
                ->default('naskah_lengkap');
            $table->string('original_name');
            $table->string('stored_path', 500);
            $table->string('mime_type', 100);
            $table->unsignedBigInteger('size_bytes');
            $table->char('checksum_sha256', 64)->nullable();
            $table->timestamps();
        });

        // Riwayat perubahan status pengajuan
        Schema::create('submission_status_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('submission_id')
                ->constrained()->cascadeOnUpdate()->cascadeOnDelete();
            $table->foreignId('changed_by')->nullable()
                ->constrained('users')->cascadeOnUpdate()->nullOnDelete();
            $table->string('from_status', 20)->nullable();
            $table->string('to_status', 20);
            $table->text('note')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });

        // Pencatatan transaksi ke SWORD API (setiap request/response)
        Schema::create('sword_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('submission_id')->nullable()
                ->constrained()->cascadeOnUpdate()->nullOnDelete();
            $table->string('action', 30);            // deposit | add_file | complete | status_check
            $table->string('http_method', 10);
            $table->string('url', 500);
            $table->unsignedSmallInteger('http_status')->nullable();
            $table->boolean('success')->default(false);
            $table->unsignedInteger('duration_ms')->nullable();
            $table->text('request_summary')->nullable();
            $table->mediumText('response_body')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamp('created_at')->useCurrent()->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sword_logs');
        Schema::dropIfExists('submission_status_logs');
        Schema::dropIfExists('submission_files');
        Schema::dropIfExists('submissions');
    }
};
